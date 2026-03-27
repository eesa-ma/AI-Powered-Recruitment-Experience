import { Link } from 'react-router-dom';
import { Sparkles, Users, FileText, Zap, CheckCircle } from 'lucide-react';
import Navbar from '../components/shared/Navbar';

const features = [
  { icon: <Sparkles size={22} />, title: 'AI Profile Builder', desc: 'Just talk — our AI structures your experience, skills, and projects automatically.' },
  { icon: <Zap size={22} />, title: 'No Resume Upload', desc: 'Say goodbye to clunky PDF parsing. Your story, told intelligently.' },
  { icon: <Users size={22} />, title: 'Smart Matching', desc: 'Recruiters find you based on structured, bias-reduced data.' },
  { icon: <FileText size={22} />, title: 'Auto-Generated Resume', desc: 'Export a polished PDF resume from your profile anytime.' },
];

const steps = [
  'Sign up as a candidate',
  'Chat with the AI to build your profile',
  'Review and publish your profile',
  'Get discovered by recruiters',
];

export default function LandingPage() {
  return (
    <div className="page">
      <Navbar />
      <section style={{ padding: '80px 24px 64px', textAlign: 'center', maxWidth: 700, margin: '0 auto' }}>
        <div className="badge badge-purple" style={{ marginBottom: 20, fontSize: 13 }}>
          <Sparkles size={13} /> AI-Powered Recruitment
        </div>
        <h1 style={{ fontSize: 'clamp(32px, 5vw, 52px)', fontWeight: 700, lineHeight: 1.15, marginBottom: 20 }}>
          Build your profile with <span style={{ color: 'var(--brand)' }}>AI, not PDFs</span>
        </h1>
        <p style={{ fontSize: 18, color: 'var(--text-2)', marginBottom: 36, lineHeight: 1.7 }}>
          HireAI replaces the traditional resume upload with an intelligent conversation. Tell us about yourself — we'll handle the structure.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/register" className="btn btn-primary btn-lg"><Sparkles size={18} /> Build Your Profile Free</Link>
          <Link to="/login" className="btn btn-outline btn-lg">I'm a Recruiter</Link>
        </div>
      </section>

      <section style={{ background: '#fff', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '64px 24px' }}>
        <div className="container">
          <h2 style={{ textAlign: 'center', fontSize: 28, fontWeight: 700, marginBottom: 40 }}>Why HireAI?</h2>
          <div className="grid-2" style={{ maxWidth: 800, margin: '0 auto' }}>
            {features.map(f => (
              <div key={f.title} className="card" style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                <div style={{ background: 'var(--brand-light)', color: 'var(--brand)', padding: 10, borderRadius: 10, flexShrink: 0 }}>{f.icon}</div>
                <div>
                  <div style={{ fontWeight: 600, marginBottom: 4 }}>{f.title}</div>
                  <div className="text-sm text-muted">{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '64px 24px', textAlign: 'center' }}>
        <div className="container" style={{ maxWidth: 600 }}>
          <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 40 }}>How it works</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, textAlign: 'left' }}>
            {steps.map((step, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 16, background: '#fff', border: '1px solid var(--border)', borderRadius: 10, padding: '16px 20px' }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--brand)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>{i + 1}</div>
                <span style={{ fontWeight: 500 }}>{step}</span>
                <CheckCircle size={18} style={{ marginLeft: 'auto', color: 'var(--teal)' }} />
              </div>
            ))}
          </div>
          <Link to="/register" className="btn btn-primary btn-lg" style={{ marginTop: 36 }}>Get Started — It's Free</Link>
        </div>
      </section>

      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px', textAlign: 'center' }}>
        <p className="text-sm text-muted">2025 HireAI — Built for the Anshumat Web Design Internship</p>
      </footer>
    </div>
  );
}
