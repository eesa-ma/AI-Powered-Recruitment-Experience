const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// Helper: get full profile object
const getFullProfile = (userId) => {
  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(userId);
  if (!profile) return null;

  const experience = db.prepare('SELECT * FROM experience WHERE profile_id = ? ORDER BY sort_order, start_date DESC').all(profile.id);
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

// Calculate completion percentage
const calcCompletion = (profileId) => {
  const profile = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
  const expCount = db.prepare('SELECT COUNT(*) as c FROM experience WHERE profile_id = ?').get(profileId).c;
  const skillCount = db.prepare('SELECT COUNT(*) as c FROM skills WHERE profile_id = ?').get(profileId).c;
  const projCount = db.prepare('SELECT COUNT(*) as c FROM projects WHERE profile_id = ?').get(profileId).c;
  const eduCount = db.prepare('SELECT COUNT(*) as c FROM education WHERE profile_id = ?').get(profileId).c;

  let pct = 0;
  if (profile?.headline) pct += 15;
  if (profile?.summary) pct += 20;
  if (expCount > 0) pct += 25;
  if (skillCount >= 3) pct += 20;
  if (projCount > 0) pct += 10;
  if (eduCount > 0) pct += 10;

  return Math.min(pct, 100);
};

// GET /api/profile/me — candidate's own profile
router.get('/me', authenticate, requireRole('candidate'), (req, res) => {
  const profile = getFullProfile(req.user.id);
  if (!profile) return res.status(404).json({ error: 'Profile not found' });
  res.json({ profile });
});

// PATCH /api/profile/me — update basic info
router.patch('/me', authenticate, requireRole('candidate'), (req, res) => {
  const { headline, summary, location, phone, linkedin_url, github_url, portfolio_url } = req.body;

  const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(req.user.id);
  if (!profile) return res.status(404).json({ error: 'Profile not found' });

  db.prepare(`
    UPDATE profiles SET
      headline = COALESCE(?, headline),
      summary = COALESCE(?, summary),
      location = COALESCE(?, location),
      phone = COALESCE(?, phone),
      linkedin_url = COALESCE(?, linkedin_url),
      github_url = COALESCE(?, github_url),
      portfolio_url = COALESCE(?, portfolio_url),
      updated_at = datetime('now')
    WHERE id = ?
  `).run(headline, summary, location, phone, linkedin_url, github_url, portfolio_url, profile.id);

  const pct = calcCompletion(profile.id);
  db.prepare('UPDATE profiles SET completion_pct = ? WHERE id = ?').run(pct, profile.id);

  res.json({ profile: getFullProfile(req.user.id) });
});

// ─── Experience ──────────────────────────────────────────────────────────────

// POST /api/profile/experience
router.post('/experience', authenticate, requireRole('candidate'), (req, res) => {
  const { role, company, duration, start_date, end_date, is_current, description, skills } = req.body;
  if (!role || !company) return res.status(400).json({ error: 'Role and company are required' });

  const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(req.user.id);
  const id = uuidv4();

  db.prepare(`
    INSERT INTO experience (id, profile_id, role, company, duration, start_date, end_date, is_current, description, skills)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, profile.id, role, company, duration, start_date, end_date, is_current ? 1 : 0, description, JSON.stringify(skills || []));

  const pct = calcCompletion(profile.id);
  db.prepare('UPDATE profiles SET completion_pct = ? WHERE id = ?').run(pct, profile.id);

  res.status(201).json({ id, message: 'Experience added' });
});

// DELETE /api/profile/experience/:id
router.delete('/experience/:id', authenticate, requireRole('candidate'), (req, res) => {
  const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(req.user.id);
  db.prepare('DELETE FROM experience WHERE id = ? AND profile_id = ?').run(req.params.id, profile.id);
  res.json({ message: 'Deleted' });
});

// ─── Skills ─────────────────────────────────────────────────────────────────

// POST /api/profile/skills — bulk replace skills
router.post('/skills', authenticate, requireRole('candidate'), (req, res) => {
  const { skills } = req.body; // [{ name, level, category }]
  if (!Array.isArray(skills)) return res.status(400).json({ error: 'Skills must be an array' });

  const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(req.user.id);

  db.prepare('DELETE FROM skills WHERE profile_id = ?').run(profile.id);
  const insert = db.prepare('INSERT INTO skills (id, profile_id, name, level, category, sort_order) VALUES (?, ?, ?, ?, ?, ?)');

  const insertMany = db.transaction((skillList) => {
    skillList.forEach((s, i) => insert.run(uuidv4(), profile.id, s.name, s.level || 'intermediate', s.category || 'General', i));
  });
  insertMany(skills);

  const pct = calcCompletion(profile.id);
  db.prepare('UPDATE profiles SET completion_pct = ? WHERE id = ?').run(pct, profile.id);

  res.json({ message: 'Skills updated', count: skills.length });
});

// ─── Projects ────────────────────────────────────────────────────────────────

// POST /api/profile/projects
router.post('/projects', authenticate, requireRole('candidate'), (req, res) => {
  const { title, description, tech_stack, link, github_url } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(req.user.id);
  const id = uuidv4();

  db.prepare(`
    INSERT INTO projects (id, profile_id, title, description, tech_stack, link, github_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, profile.id, title, description, JSON.stringify(tech_stack || []), link, github_url);

  const pct = calcCompletion(profile.id);
  db.prepare('UPDATE profiles SET completion_pct = ? WHERE id = ?').run(pct, profile.id);

  res.status(201).json({ id, message: 'Project added' });
});

// DELETE /api/profile/projects/:id
router.delete('/projects/:id', authenticate, requireRole('candidate'), (req, res) => {
  const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(req.user.id);
  db.prepare('DELETE FROM projects WHERE id = ? AND profile_id = ?').run(req.params.id, profile.id);
  res.json({ message: 'Deleted' });
});

// ─── Education ───────────────────────────────────────────────────────────────

// POST /api/profile/education
router.post('/education', authenticate, requireRole('candidate'), (req, res) => {
  const { institution, degree, field, start_year, end_year, grade } = req.body;
  if (!institution) return res.status(400).json({ error: 'Institution is required' });

  const profile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(req.user.id);
  const id = uuidv4();

  db.prepare(`
    INSERT INTO education (id, profile_id, institution, degree, field, start_year, end_year, grade)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, profile.id, institution, degree, field, start_year, end_year, grade);

  const pct = calcCompletion(profile.id);
  db.prepare('UPDATE profiles SET completion_pct = ? WHERE id = ?').run(pct, profile.id);

  res.status(201).json({ id, message: 'Education added' });
});

// ─── Public profile (shareable link) ─────────────────────────────────────────

// GET /api/profile/public/:token
router.get('/public/:token', (req, res) => {
  const profile = db.prepare('SELECT user_id FROM profiles WHERE share_token = ? AND is_public = 1').get(req.params.token);
  if (!profile) return res.status(404).json({ error: 'Profile not found or not public' });
  res.json({ profile: getFullProfile(profile.user_id) });
});

module.exports = router;
