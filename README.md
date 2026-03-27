# HireAI — AI-Powered Recruitment Platform

> A modern recruitment platform where candidates build structured profiles through natural AI conversation — no resume upload required.

---

## Demo Login

| Role      | Email                    | Password       |
|-----------|--------------------------|----------------|
| Candidate | hire-me@anshumat.org     | HireMe@2025!   |
| Recruiter | recruiter@anshumat.org   | Recruiter@2025!|

---

## Tech Stack

| Layer    | Technology | Justification |
|----------|-----------|---------------|
| Frontend | React + Vite | Fast HMR, component reusability, great ecosystem |
| State    | Zustand | Lightweight, no boilerplate vs Redux |
| Routing  | React Router v6 | Industry standard, nested route support |
| Backend  | Node.js + Express | Lightweight, ideal for REST + AI proxy |
| Database | SQLite (better-sqlite3) | Zero-config, synchronous API, perfect for prototypes |
| Auth     | JWT + bcryptjs | Stateless, scalable, widely used |
| AI       | Google Gemini API | Fast structured extraction from natural conversation |
| PDF      | pdfkit | Server-side PDF generation, no browser dependency |

---

## Project Structure

```
/
├── frontend/          # React + Vite app
│   └── src/
│       ├── pages/     # Route-level pages
│       ├── components/# Shared + feature components
│       ├── store/     # Zustand auth store
│       └── utils/     # Axios API client
│
├── backend/           # Node.js + Express API
│   └── src/
│       ├── routes/    # auth, profile, recruiter, ai, export
│       ├── middleware/ # JWT authentication
│       └── db/        # SQLite schema + seed script
│
└── README.md
```

---

## Setup Instructions

### Prerequisites
- Node.js v18+
- A Gemini API key (Google AI Studio)

### Quick Start (Run Both Apps Together)

```bash
# from project root
npm install
npm run install:all
npm run seed
npm run dev
```

This starts:
- Backend on http://localhost:5000
- Frontend on http://localhost:5173

### 1. Backend

```bash
cd backend
npm install

# Create .env from example
cp .env.example .env
# Edit .env and add your GEMINI_API_KEY

# Seed the demo users
npm run seed

# Start the server
npm run dev
# → Running on http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
# → Running on http://localhost:5173
```

Open **http://localhost:5173** in your browser.

---

## Deployment

This repo is now deployment-ready for:
- Backend: Render/Railway (Node web service)
- Frontend: Vercel/Netlify/Render static site

### Environment Variables

Backend (`backend/.env` in local, service env vars in production):
- `NODE_ENV=production`
- `PORT=5000`
- `JWT_SECRET=<strong-random-secret>`
- `GEMINI_API_KEY=<your-key>`
- `GEMINI_MODEL=gemini-2.0-flash` (optional)
- `DB_PATH=/var/data/recruiter.db` (use persistent disk path in production)
- `FRONTEND_URL=https://your-frontend-domain.vercel.app`

Frontend (`frontend/.env` in local, build env vars in production):
- `VITE_API_BASE_URL=https://your-backend-domain.onrender.com`

Notes:
- `VITE_API_BASE_URL` can be set with or without `/api`; the client normalizes it.
- `FRONTEND_URL` also supports comma-separated origins for multiple environments (preview + production).

### Files Added For Hosting

- `frontend/vercel.json` for SPA rewrite support on Vercel
- `frontend/public/_redirects` for SPA rewrite support on Netlify
- `render.yaml` for one-click Render blueprint (backend + static frontend + persistent disk)

### Render Deploy (Recommended)

1. Push this repo to GitHub.
2. In Render, create Blueprint deploy from `render.yaml`.
3. Update env vars after import:
	- `FRONTEND_URL`
	- `VITE_API_BASE_URL`
	- `JWT_SECRET`
	- `GEMINI_API_KEY`
4. Ensure backend has persistent disk mounted at `/var/data`.
5. Run seed once on backend shell:

```bash
npm run seed
```

### Vercel + Render Alternative

1. Deploy backend folder to Render web service.
2. Set backend env vars listed above.
3. Deploy frontend folder to Vercel.
4. Set `VITE_API_BASE_URL` in Vercel project settings.
5. Set `FRONTEND_URL` in backend to the Vercel domain.

---

## Key Features

### AI Profile Builder (Core Feature)
Candidates chat naturally with Gemini AI. The AI extracts structured data in real-time:

- *"I worked at TCS for 2 years as a Java developer"* → structured experience entry
- *"I know React, Node.js, and Python"* → skills list with inferred levels
- *"I built an e-commerce app"* → project entry with tech stack extraction
- Auto-generates professional summaries from collected data

### For Candidates
- AI-assisted profile creation through conversation
- Manual section editing (experience, skills, projects, education)
- Profile completion tracker
- PDF resume export
- Shareable public profile link

### For Recruiters
- Browse all candidates with skill filtering and search
- View full candidate profiles
- Shortlist, hire, or reject candidates
- Add private notes per candidate
- Compare profiles side by side

---

## Approach

Traditional hiring relies on PDF parsing which is lossy, inconsistent, and biased toward certain resume formats. This platform replaces that with:

1. **Structured data capture** — every piece of information is stored in normalized DB tables, not a blob of text
2. **AI-assisted input** — candidates describe themselves naturally; Gemini extracts and structures the data
3. **Progressive profile building** — gamified completion percentage encourages completeness
4. **Recruiter-first search** — structured data enables precise skill-based filtering

The AI interaction is designed to feel like talking to a friendly career coach, not filling out a form.
