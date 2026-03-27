const express = require('express');
const PDFDocument = require('pdfkit');
const db = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const buildResumePDF = (res, profile) => {
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${profile.user.name.replace(/\s+/g, '_')}_resume.pdf"`);
  doc.pipe(res);

  const { user, headline, summary, location, experience, skills, projects, education } = profile;

  // Header
  doc.fontSize(22).font('Helvetica-Bold').text(user.name, { align: 'center' });
  if (headline) doc.fontSize(12).font('Helvetica').fillColor('#555').text(headline, { align: 'center' });
  const contact = [user.email, location].filter(Boolean).join(' · ');
  doc.fontSize(10).fillColor('#777').text(contact, { align: 'center' });
  doc.moveDown();
  doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#ddd').stroke();
  doc.moveDown(0.5);

  const section = (title) => {
    doc.fontSize(13).font('Helvetica-Bold').fillColor('#222').text(title);
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#ddd').stroke();
    doc.moveDown(0.3);
  };

  // Summary
  if (summary) {
    section('Summary');
    doc.fontSize(10).font('Helvetica').fillColor('#333').text(summary);
    doc.moveDown();
  }

  // Experience
  if (experience?.length) {
    section('Experience');
    experience.forEach(e => {
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#222').text(`${e.role} — ${e.company}`);
      if (e.duration || e.start_date) {
        const dates = e.duration || `${e.start_date || ''} – ${e.is_current ? 'Present' : e.end_date || ''}`;
        doc.fontSize(9).font('Helvetica').fillColor('#777').text(dates);
      }
      if (e.description) doc.fontSize(10).fillColor('#333').text(e.description, { indent: 10 });
      if (e.skills?.length) {
        doc.fontSize(9).fillColor('#555').text(`Skills: ${e.skills.join(', ')}`, { indent: 10 });
      }
      doc.moveDown(0.5);
    });
  }

  // Skills
  if (skills?.length) {
    section('Skills');
    const grouped = {};
    skills.forEach(s => { (grouped[s.category || 'General'] = grouped[s.category || 'General'] || []).push(s.name); });
    Object.entries(grouped).forEach(([cat, names]) => {
      doc.fontSize(10).font('Helvetica-Bold').fillColor('#333').text(`${cat}: `, { continued: true });
      doc.font('Helvetica').fillColor('#555').text(names.join(', '));
    });
    doc.moveDown();
  }

  // Projects
  if (projects?.length) {
    section('Projects');
    projects.forEach(p => {
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#222').text(p.title);
      if (p.description) doc.fontSize(10).font('Helvetica').fillColor('#333').text(p.description, { indent: 10 });
      if (p.tech_stack?.length) doc.fontSize(9).fillColor('#555').text(`Tech: ${p.tech_stack.join(', ')}`, { indent: 10 });
      if (p.link) doc.fontSize(9).fillColor('#3B8BD4').text(p.link, { indent: 10 });
      doc.moveDown(0.5);
    });
  }

  // Education
  if (education?.length) {
    section('Education');
    education.forEach(e => {
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#222').text(e.institution);
      const degree = [e.degree, e.field].filter(Boolean).join(', ');
      if (degree) doc.fontSize(10).font('Helvetica').fillColor('#333').text(degree);
      const years = [e.start_year, e.end_year].filter(Boolean).join(' – ');
      if (years || e.grade) doc.fontSize(9).fillColor('#777').text([years, e.grade].filter(Boolean).join(' · '));
      doc.moveDown(0.5);
    });
  }

  doc.end();
};

// GET /api/export/resume — candidate downloads own resume
router.get('/resume', authenticate, requireRole('candidate'), (req, res) => {
  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  if (!profile) return res.status(404).json({ error: 'Profile not found' });

  const experience = db.prepare('SELECT * FROM experience WHERE profile_id = ? ORDER BY sort_order').all(profile.id).map(e => ({ ...e, skills: JSON.parse(e.skills || '[]') }));
  const skills = db.prepare('SELECT * FROM skills WHERE profile_id = ? ORDER BY sort_order').all(profile.id);
  const projects = db.prepare('SELECT * FROM projects WHERE profile_id = ? ORDER BY sort_order').all(profile.id).map(p => ({ ...p, tech_stack: JSON.parse(p.tech_stack || '[]') }));
  const education = db.prepare('SELECT * FROM education WHERE profile_id = ? ORDER BY sort_order').all(profile.id);
  const user = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(req.user.id);

  buildResumePDF(res, { ...profile, user, experience, skills, projects, education });
});

module.exports = router;
