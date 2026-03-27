const express = require('express');
const db = require('../db/database');
const { authenticate, requireRole } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const GEMINI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL_CANDIDATES = [
  process.env.GEMINI_MODEL,
  'gemini-2.0-flash',
  'gemini-1.5-flash-latest',
  'gemini-1.5-flash',
].filter(Boolean);

const SYSTEM_PROMPT = `You are an AI recruitment assistant helping candidates build structured profiles through natural conversation.

Your job is to:
1. Have a friendly, encouraging conversation to extract professional information
2. Structure what you learn into JSON data that updates the candidate profile in real-time

After EVERY user message, respond with two things:
A) A friendly, conversational reply that continues the profile-building dialogue
B) Any structured data you extracted from this message

Always end your response with a JSON block (if you extracted data), formatted EXACTLY like this:

\`\`\`json
{
  "extracted": {
    "type": "experience|skills|project|education|profile",
    "data": { }
  }
}
\`\`\`

Data shapes by type:
- experience: { role, company, duration, start_date, end_date, is_current, description, skills: [] }
- skills: { skills: [{ name, level: "beginner|intermediate|expert", category }] }
- project: { title, description, tech_stack: [], link, github_url }
- education: { institution, degree, field, start_year, end_year, grade }
- profile: { headline, summary, location, phone }

Rules:
- If the user did not give extractable data, omit the JSON block entirely
- Be warm, encouraging, and specific — ask follow-up questions
- Suggest skills based on what they have described
- If they mention a technology, add it to skills automatically
- Keep the conversation going by asking about uncovered sections
- After 3-4 exchanges, offer to generate a professional summary`;

const buildGeminiBody = (messages) => {
  const contents = [];
  for (const msg of messages) {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    });
  }
  return {
    system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
  };
};

const KNOWN_SKILLS = [
  'react', 'node.js', 'node', 'express', 'javascript', 'typescript', 'python',
  'java', 'sql', 'mysql', 'postgresql', 'mongodb', 'sqlite', 'docker', 'aws',
  'git', 'html', 'css', 'tailwind', 'next.js', 'flask', 'django', 'machine learning'
];

const toTitle = (s) => s
  .split(/\s+/)
  .filter(Boolean)
  .map(w => w.charAt(0).toUpperCase() + w.slice(1))
  .join(' ');

const extractSkillsFromMessage = (message) => {
  const lower = message.toLowerCase();
  const found = KNOWN_SKILLS
    .filter(skill => lower.includes(skill))
    .map(name => ({ name: toTitle(name), level: 'intermediate', category: 'General' }));

  const unique = [];
  const seen = new Set();
  for (const s of found) {
    const key = s.name.toLowerCase();
    if (!seen.has(key)) {
      unique.push(s);
      seen.add(key);
    }
  }
  return unique;
};

const buildFallbackChat = (message) => {
  const lower = message.toLowerCase();
  const skills = extractSkillsFromMessage(message);

  let extracted = null;
  if (/worked at|experience|as a|as an/.test(lower)) {
    let role = 'Software Developer';
    let company = 'Previous Organization';

    const roleMatch = message.match(/as\s+(?:an?\s+)?([a-zA-Z0-9\s\-/.]+?)(?:\s+for|\.|,|$)/i);
    const companyMatch = message.match(/worked at\s+([a-zA-Z0-9\s&.'\-]+?)(?:\s+for\s+|\s+as\s+|\.|,|$)/i);
    if (roleMatch?.[1]) role = toTitle(roleMatch[1].trim());
    if (companyMatch?.[1]) company = toTitle(companyMatch[1].trim());

    extracted = {
      type: 'experience',
      data: {
        role,
        company,
        duration: '',
        start_date: null,
        end_date: null,
        is_current: false,
        description: message,
        skills: skills.map(s => s.name)
      }
    };
  } else if (skills.length) {
    extracted = { type: 'skills', data: { skills } };
  } else if (/b\.tech|btech|degree|college|university|graduat/.test(lower)) {
    extracted = {
      type: 'education',
      data: {
        institution: 'Not specified',
        degree: 'Not specified',
        field: '',
        start_year: '',
        end_year: '',
        grade: ''
      }
    };
  }

  const prompt = extracted
    ? 'I saved what I could from your message. Tell me more details like dates, responsibilities, and outcomes so I can improve your profile.'
    : 'I could not extract structured fields from that yet. Try sharing one concrete item like a role/company, a project, or a list of skills.';

  return { reply: `I am currently using offline mode due AI service limits. ${prompt}`, extracted };
};

const buildFallbackSummary = ({ user, experience, skills, projects }) => {
  const topSkills = skills.slice(0, 5).map(s => s.name).filter(Boolean).join(', ');
  const expRoles = experience.slice(0, 2).map(e => e.role).filter(Boolean).join(' and ');
  const projCount = projects.length;
  const roleText = expRoles || 'software development';
  const skillText = topSkills || 'modern web technologies';

  return `${user.name} is a candidate with hands-on experience in ${roleText}. They bring practical skills in ${skillText} and have delivered ${projCount} notable project${projCount === 1 ? '' : 's'}. They are eager to contribute to impactful product teams.`;
};

const callGeminiWithFallback = async (body) => {
  let lastError = null;

  for (const model of MODEL_CANDIDATES) {
    const response = await fetch(
      `${GEMINI_BASE_URL}/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    if (response.ok) {
      const data = await response.json();
      return { data, model };
    }

    let err = null;
    try { err = await response.json(); } catch { err = { error: { message: 'Unknown AI service error' } }; }
    lastError = err;

    const isModelNotFound = response.status === 404 || err?.error?.status === 'NOT_FOUND';
    if (!isModelNotFound) break;
  }

  throw lastError || { error: { message: 'AI service error' } };
};

// POST /api/ai/chat
router.post('/chat', authenticate, requireRole('candidate'), async (req, res) => {
  const { message } = req.body;
  if (!message?.trim()) return res.status(400).json({ error: 'Message is required' });

  let session = db.prepare('SELECT * FROM ai_sessions WHERE user_id = ?').get(req.user.id);
  if (!session) {
    const sessionId = uuidv4();
    db.prepare('INSERT INTO ai_sessions (id, user_id, messages) VALUES (?, ?, ?)').run(sessionId, req.user.id, '[]');
    session = db.prepare('SELECT * FROM ai_sessions WHERE id = ?').get(sessionId);
  }

  const messages = JSON.parse(session.messages || '[]');
  messages.push({ role: 'user', content: message });

  try {
    const { data, model } = await callGeminiWithFallback(buildGeminiBody(messages));
    const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!aiText) return res.status(502).json({ error: 'Empty response from AI' });

    messages.push({ role: 'model', content: aiText });
    db.prepare("UPDATE ai_sessions SET messages = ?, updated_at = datetime('now') WHERE id = ?")
      .run(JSON.stringify(messages), session.id);

    let extracted = null;
    const jsonMatch = aiText.match(/```json\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try { extracted = JSON.parse(jsonMatch[1]).extracted || null; } catch (e) {}
    }

    const cleanReply = aiText.replace(/```json[\s\S]*?```/g, '').trim();
    res.json({ reply: cleanReply, extracted, model });

  } catch (err) {
    console.error('AI chat error:', JSON.stringify(err, null, 2));
    const fallback = buildFallbackChat(message);

    messages.push({ role: 'model', content: fallback.reply });
    db.prepare("UPDATE ai_sessions SET messages = ?, updated_at = datetime('now') WHERE id = ?")
      .run(JSON.stringify(messages), session.id);

    res.json({
      reply: fallback.reply,
      extracted: fallback.extracted,
      model: 'local-fallback',
      warning: err?.error?.message || 'AI service unavailable, using offline mode'
    });
  }
});

// GET /api/ai/session
router.get('/session', authenticate, requireRole('candidate'), (req, res) => {
  const session = db.prepare('SELECT messages FROM ai_sessions WHERE user_id = ?').get(req.user.id);
  const messages = session ? JSON.parse(session.messages) : [];
  const clean = messages.map(m => ({
    role: m.role === 'user' ? 'user' : 'assistant',
    content: m.content.replace(/```json[\s\S]*?```/g, '').trim(),
  }));
  res.json({ messages: clean });
});

// DELETE /api/ai/session
router.delete('/session', authenticate, requireRole('candidate'), (req, res) => {
  db.prepare('DELETE FROM ai_sessions WHERE user_id = ?').run(req.user.id);
  res.json({ message: 'Session reset' });
});

// POST /api/ai/generate-summary
router.post('/generate-summary', authenticate, requireRole('candidate'), async (req, res) => {
  const profile = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(req.user.id);
  if (!profile) return res.status(404).json({ error: 'Profile not found' });

  const experience = db.prepare('SELECT role, company, duration, description, skills FROM experience WHERE profile_id = ?').all(profile.id);
  const skills = db.prepare('SELECT name, level FROM skills WHERE profile_id = ?').all(profile.id);
  const projects = db.prepare('SELECT title, description, tech_stack FROM projects WHERE profile_id = ?').all(profile.id);
  const user = db.prepare('SELECT name FROM users WHERE id = ?').get(req.user.id);

  const prompt = `Generate a compelling 2-3 sentence professional summary for this candidate.
Candidate: ${user.name}
Experience: ${JSON.stringify(experience)}
Skills: ${skills.map(s => s.name).join(', ')}
Projects: ${JSON.stringify(projects)}
Return ONLY the summary text, no preamble, no quotes.`;

  try {
    const { data } = await callGeminiWithFallback({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 300 }
    });
    const summary = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    db.prepare("UPDATE profiles SET summary = ?, updated_at = datetime('now') WHERE id = ?").run(summary, profile.id);
    res.json({ summary });
  } catch (err) {
    console.error('Summary error:', JSON.stringify(err, null, 2));
    const summary = buildFallbackSummary({ user, experience, skills, projects });
    db.prepare("UPDATE profiles SET summary = ?, updated_at = datetime('now') WHERE id = ?").run(summary, profile.id);
    res.json({ summary, model: 'local-fallback', warning: err?.error?.message || 'AI service unavailable, generated local summary' });
  }
});

module.exports = router;
