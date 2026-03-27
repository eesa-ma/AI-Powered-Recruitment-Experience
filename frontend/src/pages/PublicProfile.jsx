import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Mail, ExternalLink, Zap } from 'lucide-react';
import api from '../utils/api';

export default function PublicProfile() {
  const { token } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    api.get(`/profile/public/${token}`)
      .then(r => setProfile(r.data.profile))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><span className="spinner spinner-lg" /></div>;
  if (notFound) return (
    <div style={{ textAlign: 'center', padding: 80 }}>
      <h2>Profile not found</h2>
      <p style={{ marginBottom: 20 }}>This profile may be private or the link may be invalid.</p>
      <Link to="/" className="btn btn-primary">Go to HireAI</Link>
    </div>
  );

  return (
    <div style={{ background: 'var(--gray-50)', minHeight: '100vh' }}>
      {/* Minimal header */}
      <div style={{ background: '#fff', borderBottom: '1px solid var(--gray-100)', padding: '12px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: 'var(--brand)' }}><Zap size={18} fill="currentColor" /> HireAI</Link>
        <Link to="/register" className="btn btn-primary btn-sm">Post your profile free</Link>
      </div>

      <div style={{ maxWidth: 720, margin: '32px auto', padding: '0 24px 48px' }}>
        <div className="card" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div className="avatar" style={{ width: 64, height: 64, fontSize: '1.4rem' }}>
              {profile?.user?.name?.split(' ').map(w => w[0]).join('').slice(0,2)}
            </div>
            <div>
              <h1 style={{ fontSize: '1.5rem', marginBottom: 4 }}>{profile?.user?.name}</h1>
              {profile?.headline && <p style={{ margin: 0, color: 'var(--gray-600)', fontWeight: 500 }}>{profile.headline}</p>}
              <div style={{ display: 'flex', gap: 12, marginTop: 6 }}>
                {profile?.location && <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', color: 'var(--gray-400)' }}><MapPin size={12} />{profile.location}</span>}
              </div>
            </div>
          </div>
          {profile?.summary && <p style={{ marginTop: 14, lineHeight: 1.7, fontSize: '0.9rem', borderTop: '1px solid var(--gray-100)', paddingTop: 14 }}>{profile.summary}</p>}
        </div>

        {profile?.skills?.length > 0 && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.95rem', marginBottom: 14 }}>Skills</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {profile.skills.map(s => <span key={s.id} className="badge badge-purple">{s.name}</span>)}
            </div>
          </div>
        )}

        {profile?.experience?.length > 0 && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.95rem', marginBottom: 14 }}>Experience</h3>
            {profile.experience.map((e, i) => (
              <div key={e.id} style={{ paddingBottom: 12, borderBottom: i < profile.experience.length - 1 ? '1px solid var(--gray-100)' : 'none', marginBottom: 12 }}>
                <h4 style={{ marginBottom: 2 }}>{e.role}</h4>
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--gray-600)' }}>{e.company} · {e.duration || ''}</p>
                {e.description && <p style={{ marginTop: 6, fontSize: '0.875rem', lineHeight: 1.6 }}>{e.description}</p>}
              </div>
            ))}
          </div>
        )}

        {profile?.projects?.length > 0 && (
          <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ fontSize: '0.95rem', marginBottom: 14 }}>Projects</h3>
            {profile.projects.map(p => (
              <div key={p.id} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <h4 style={{ fontSize: '0.9rem' }}>{p.title}</h4>
                  {p.link && <a href={p.link} target="_blank" rel="noreferrer" style={{ color: 'var(--brand)' }}><ExternalLink size={12} /></a>}
                </div>
                {p.description && <p style={{ fontSize: '0.875rem', lineHeight: 1.6 }}>{p.description}</p>}
                {p.tech_stack?.length > 0 && <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 6 }}>{p.tech_stack.map(t => <span key={t} className="badge badge-gray">{t}</span>)}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
