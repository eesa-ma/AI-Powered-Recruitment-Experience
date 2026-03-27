import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, Eye, Download, Share2, Plus, CheckCircle, Edit3 } from 'lucide-react';
import Navbar from '../components/shared/Navbar';
import useAuthStore from '../store/authStore';
import api from '../utils/api';

const STEPS = [
  { key: 'headline', label: 'Add headline', done: p => !!p?.headline },
  { key: 'summary',  label: 'Write summary', done: p => !!p?.summary },
  { key: 'exp',      label: 'Add experience', done: p => p?.experience?.length > 0 },
  { key: 'skills',   label: 'Add skills', done: p => p?.skills?.length >= 3 },
  { key: 'projects', label: 'Add a project', done: p => p?.projects?.length > 0 },
  { key: 'edu',      label: 'Add education', done: p => p?.education?.length > 0 },
];

export default function CandidateDashboard() {
  const { user } = useAuthStore();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    api.get('/profile/me').then(r => setProfile(r.data.profile)).finally(() => setLoading(false));
  }, []);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const copyShareLink = () => {
    const url = `${window.location.origin}/profile/public/${profile.share_token}`;
    navigator.clipboard.writeText(url);
    showToast('Profile link copied!');
  };

  const downloadResume = () => {
    window.open('/api/export/resume', '_blank');
    showToast('Downloading your resume PDF…', 'info');
  };

  if (loading) return (
    <div className="page">
      <Navbar />
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <span className="spinner spinner-lg" />
      </div>
    </div>
  );

  const pct = profile?.completion_pct || 0;
  const completedSteps = STEPS.filter(s => s.done(profile)).length;

  return (
    <div className="page">
      <Navbar />

      <div className="container" style={{ padding: '32px 24px', maxWidth: 900 }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 32 }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', marginBottom: 4 }}>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
            <p style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>{profile?.headline || 'Your profile is waiting to be built'}</p>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-outline btn-sm" onClick={copyShareLink}><Share2 size={14} /> Share</button>
            <button className="btn btn-secondary btn-sm" onClick={downloadResume}><Download size={14} /> Resume PDF</button>
            <Link to="/profile/preview" className="btn btn-secondary btn-sm"><Eye size={14} /> Preview</Link>
          </div>
        </div>

        {/* Completion card */}
        <div className="card" style={{ marginBottom: 24, background: pct >= 80 ? 'linear-gradient(135deg, #EEE9FF, #E0F7F1)' : '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <h3 style={{ marginBottom: 2 }}>Profile Strength</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--gray-500)' }}>{completedSteps} of {STEPS.length} sections complete</p>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--brand)' }}>{pct}%</div>
          </div>
          <div className="progress-bar" style={{ marginBottom: 16 }}>
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
            {STEPS.map(step => {
              const done = step.done(profile);
              return (
                <div key={step.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: done ? 'var(--teal)' : 'var(--gray-500)' }}>
                  <CheckCircle size={14} color={done ? 'var(--teal)' : 'var(--gray-300)'} fill={done ? 'var(--teal)' : 'none'} />
                  {step.label}
                </div>
              );
            })}
          </div>
        </div>

        {/* Main CTA */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
          <Link to="/build-profile" className="card card-hover" style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: 12, border: '2px solid var(--brand)', background: 'var(--brand-light)' }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={22} color="#fff" fill="#fff" />
            </div>
            <div>
              <h3 style={{ color: 'var(--brand-dark)', marginBottom: 4 }}>AI Profile Builder</h3>
              <p style={{ fontSize: '0.875rem', color: 'var(--brand-dark)', opacity: 0.8 }}>Chat with AI to build your profile — just talk naturally about your experience</p>
            </div>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--brand)' }}>Open builder →</span>
          </Link>

          <Link to="/profile/preview" className="card card-hover" style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Edit3 size={22} color="var(--gray-600)" />
            </div>
            <div>
              <h3 style={{ marginBottom: 4 }}>Edit Profile Sections</h3>
              <p style={{ fontSize: '0.875rem' }}>Manually edit and refine your experience, skills, and projects</p>
            </div>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--gray-600)' }}>Edit sections →</span>
          </Link>
        </div>

        {/* Quick stats */}
        {profile && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {[
              { label: 'Experience', value: profile.experience?.length || 0, unit: 'roles' },
              { label: 'Skills', value: profile.skills?.length || 0, unit: 'listed' },
              { label: 'Projects', value: profile.projects?.length || 0, unit: 'added' },
              { label: 'Profile', value: `${pct}%`, unit: 'complete' },
            ].map(stat => (
              <div key={stat.label} className="card" style={{ textAlign: 'center', padding: 16 }}>
                <div style={{ fontSize: '1.6rem', fontWeight: 700, color: 'var(--brand)' }}>{stat.value}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)', fontWeight: 500 }}>{stat.label}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--gray-300)' }}>{stat.unit}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
