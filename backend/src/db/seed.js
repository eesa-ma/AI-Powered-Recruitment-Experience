require('dotenv').config();
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');

const seed = async () => {
  console.log('🌱 Seeding database...');

  // ─── Demo Candidate (required by assignment) ───────────────────────────────
  const candidateId = uuidv4();
  const candidateProfileId = uuidv4();
  const hashedPassword = bcrypt.hashSync('HireMe@2025!', 10);

  // Upsert demo candidate
  db.prepare(`
    INSERT INTO users (id, email, password, role, name)
    VALUES (?, ?, ?, 'candidate', 'Alex Morgan')
    ON CONFLICT(email) DO UPDATE SET password=excluded.password, name=excluded.name
  `).run(candidateId, 'hire-me@anshumat.org', hashedPassword);

  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get('hire-me@anshumat.org');
  const resolvedCandidateId = existingUser.id;

  // Create profile for demo candidate
  const existingProfile = db.prepare('SELECT id FROM profiles WHERE user_id = ?').get(resolvedCandidateId);
  const profileId = existingProfile?.id || candidateProfileId;

  if (!existingProfile) {
    db.prepare(`
      INSERT INTO profiles (id, user_id, headline, summary, location, completion_pct, share_token)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      profileId,
      resolvedCandidateId,
      'Full Stack Developer | React · Node.js · Python',
      'Passionate early-career developer with hands-on experience building web applications. Strong foundation in JavaScript and Python, eager to contribute to impactful products.',
      'Bengaluru, India',
      85,
      uuidv4()
    );

    // Demo experience
    db.prepare(`
      INSERT INTO experience (id, profile_id, role, company, duration, start_date, end_date, is_current, description, skills)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      uuidv4(), profileId,
      'Frontend Developer Intern', 'Startup XYZ',
      '6 months', '2023-06', '2023-12', 0,
      'Built responsive UI components with React, improved page load time by 30% through code splitting and lazy loading.',
      JSON.stringify(['React', 'JavaScript', 'CSS', 'Git'])
    );

    db.prepare(`
      INSERT INTO experience (id, profile_id, role, company, duration, start_date, end_date, is_current, description, skills)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      uuidv4(), profileId,
      'Full Stack Developer', 'Freelance',
      '1 year', '2024-01', null, 1,
      'Designed and developed end-to-end web applications for small businesses. Handled client communication, requirements, and deployment.',
      JSON.stringify(['React', 'Node.js', 'Express', 'SQLite', 'Deployment'])
    );

    // Demo skills
    const skills = [
      ['React', 'expert', 'Frontend'],
      ['JavaScript', 'expert', 'Frontend'],
      ['Node.js', 'intermediate', 'Backend'],
      ['Python', 'intermediate', 'Backend'],
      ['SQL', 'intermediate', 'Database'],
      ['Git', 'expert', 'Tools'],
      ['TypeScript', 'beginner', 'Frontend'],
      ['Docker', 'beginner', 'DevOps'],
    ];
    skills.forEach(([name, level, category], i) => {
      db.prepare(`INSERT INTO skills (id, profile_id, name, level, category, sort_order) VALUES (?, ?, ?, ?, ?, ?)`)
        .run(uuidv4(), profileId, name, level, category, i);
    });

    // Demo projects
    db.prepare(`
      INSERT INTO projects (id, profile_id, title, description, tech_stack, link)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      uuidv4(), profileId,
      'E-Commerce Dashboard',
      'A full-stack admin dashboard for managing products, orders, and customers with real-time analytics.',
      JSON.stringify(['React', 'Node.js', 'Chart.js', 'SQLite']),
      'https://github.com/alexmorgan/ecommerce-dashboard'
    );

    db.prepare(`
      INSERT INTO projects (id, profile_id, title, description, tech_stack, link)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      uuidv4(), profileId,
      'AI Study Buddy',
      'A chatbot that helps students quiz themselves on uploaded notes using NLP.',
      JSON.stringify(['Python', 'Flask', 'OpenAI API', 'React']),
      'https://github.com/alexmorgan/ai-study-buddy'
    );

    // Demo education
    db.prepare(`
      INSERT INTO education (id, profile_id, institution, degree, field, start_year, end_year, grade)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(uuidv4(), profileId, 'Manipal Institute of Technology', 'B.Tech', 'Computer Science', '2020', '2024', '8.4 CGPA');
  }

  // ─── Demo Recruiter ────────────────────────────────────────────────────────
  const recruiterId = uuidv4();
  const recruiterPassword = bcrypt.hashSync('Recruiter@2025!', 10);
  db.prepare(`
    INSERT INTO users (id, email, password, role, name)
    VALUES (?, ?, ?, 'recruiter', 'Sarah HR')
    ON CONFLICT(email) DO UPDATE SET name=excluded.name
  `).run(recruiterId, 'recruiter@anshumat.org', recruiterPassword);

  console.log('');
  console.log('✅ Seed complete!');
  console.log('');
  console.log('─── Demo Credentials ──────────────────────');
  console.log('Candidate → hire-me@anshumat.org / HireMe@2025!');
  console.log('Recruiter → recruiter@anshumat.org / Recruiter@2025!');
  console.log('───────────────────────────────────────────');
};

seed();
