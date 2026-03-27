const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

const getFullProfile = (userId) => {
  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
  if (!profile) return null;
  const experience = db.prepare('SELECT * FROM experience WHERE profile_id = ? ORDER BY sort_order').all(profile.id);
  const skills = db.prepare('SELECT * FROM skills WHERE profile_id = ? ORDER BY sort_order').all(profile.id);
  const projects = db.prepare('SELECT * FROM projects WHERE profile_id = ? ORDER BY sort_order').all(profile.id);
  const education = db.prepare('SELECT * FROM education WHERE profile_id = ? ORDER BY sort_order').all(profile.id);
  const user = db.prepare('SELECT id, name, email FROM users WHERE id = ?').get(userId);
  return {
    ...profile,
    user,
    experience: experience.map(e => ({ ...e, skills: JSON.parse(e.skills || '[]') })),
    skills,
    projects: projects.map(p => ({ ...p, tech_stack: JSON.parse(p.tech_stack || '[]') })),
    education,
  };
};

// GET /api/recruiter/candidates — paginated candidate list
router.get('/candidates', authenticate, requireRole('recruiter'), (req, res) => {
  const { page = 1, limit = 12, search = '', skill = '' } = req.query;
  const offset = (page - 1) * limit;

  let query = `
    SELECT u.id, u.name, u.email, p.headline, p.summary, p.location, p.completion_pct, p.share_token
    FROM users u
    JOIN profiles p ON p.user_id = u.id
    WHERE u.role = 'candidate'
  `;
  const params = [];

  if (search) {
    query += ` AND (u.name LIKE ? OR p.headline LIKE ? OR p.summary LIKE ?)`;
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  query += ` ORDER BY p.completion_pct DESC LIMIT ? OFFSET ?`;
  params.push(Number(limit), Number(offset));

  const candidates = db.prepare(query).all(...params);

  // Attach top skills to each candidate
  const enriched = candidates.map(c => {
    const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(c.id);
    const skills = profile
      ? db.prepare('SELECT name, level FROM skills WHERE profile_id = ? LIMIT 6').all(profile.id)
      : [];
    const shortlist = db.prepare('SELECT status FROM shortlists WHERE recruiter_id = ? AND candidate_id = ?').get(req.user.id, c.id);
    return { ...c, skills, shortlist_status: shortlist?.status || null };
  });

  const total = db.prepare(`SELECT COUNT(*) as c FROM users u JOIN profiles p ON p.user_id = u.id WHERE u.role = 'candidate'`).get().c;

  res.json({ candidates: enriched, total, page: Number(page), limit: Number(limit) });
});

// GET /api/recruiter/candidates/:id — full candidate profile
router.get('/candidates/:id', authenticate, requireRole('recruiter'), (req, res) => {
  const user = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'candidate'").get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Candidate not found' });

  const profile = getFullProfile(req.params.id);
  const shortlist = db.prepare('SELECT * FROM shortlists WHERE recruiter_id = ? AND candidate_id = ?').get(req.user.id, req.params.id);

  res.json({ profile, shortlist_status: shortlist?.status || null, shortlist_notes: shortlist?.notes || '' });
});

// GET /api/recruiter/compare?ids=id1,id2 — compare up to 3 candidates
router.get('/compare', authenticate, requireRole('recruiter'), (req, res) => {
  const ids = (req.query.ids || '').split(',').filter(Boolean).slice(0, 3);
  if (ids.length < 2) return res.status(400).json({ error: 'Provide at least 2 candidate IDs' });

  const profiles = ids.map(id => getFullProfile(id)).filter(Boolean);
  res.json({ profiles });
});

// POST /api/recruiter/shortlist — shortlist or update status
router.post('/shortlist', authenticate, requireRole('recruiter'), (req, res) => {
  const { candidate_id, status = 'shortlisted', notes = '' } = req.body;
  if (!candidate_id) return res.status(400).json({ error: 'candidate_id required' });

  const candidate = db.prepare("SELECT id FROM users WHERE id = ? AND role = 'candidate'").get(candidate_id);
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });

  db.prepare(`
    INSERT INTO shortlists (id, recruiter_id, candidate_id, status, notes)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(recruiter_id, candidate_id) DO UPDATE SET status=excluded.status, notes=excluded.notes
  `).run(uuidv4(), req.user.id, candidate_id, status, notes);

  res.json({ message: `Candidate ${status}` });
});

// DELETE /api/recruiter/shortlist/:candidateId — remove from shortlist
router.delete('/shortlist/:candidateId', authenticate, requireRole('recruiter'), (req, res) => {
  db.prepare('DELETE FROM shortlists WHERE recruiter_id = ? AND candidate_id = ?').run(req.user.id, req.params.candidateId);
  res.json({ message: 'Removed from shortlist' });
});

// GET /api/recruiter/shortlist — get recruiter's shortlisted candidates
router.get('/shortlist', authenticate, requireRole('recruiter'), (req, res) => {
  const shortlisted = db.prepare(`
    SELECT s.status, s.notes, s.created_at, u.id, u.name, u.email, p.headline, p.completion_pct
    FROM shortlists s
    JOIN users u ON u.id = s.candidate_id
    JOIN profiles p ON p.user_id = u.id
    WHERE s.recruiter_id = ?
    ORDER BY s.created_at DESC
  `).all(req.user.id);

  res.json({ shortlisted });
});

module.exports = router;
