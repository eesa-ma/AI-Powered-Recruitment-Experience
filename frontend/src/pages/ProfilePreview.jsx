import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Share2, Edit3, Plus, Trash2, MapPin, Mail, ExternalLink, Briefcase, Code, GraduationCap, Star } from 'lucide-react';
import Navbar from '../components/shared/Navbar';
import api from '../utils/api';

const LEVEL_DOTS = { beginner: 1, intermediate: 2, expert: 3 };

export default function ProfilePreview() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // which section is open for editing
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({});

  const load = () => api.get('/profile/me').then(r => setProfile(r.data.profile)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const saveBasic = async () => {
    try {
      await api.patch('/profile/me', form);
      await load();
      setEditing(null);
      showToast('Profile updated');
    } catch { showToast('Save failed', 'error'); }
  };

  const deleteExp = async (id) => {
    await api.delete(`/profile/experience/${id}`);
    await load(); showToast('Experience removed');
  };

  const deleteProject = async (id) => {
    await api.delete(`/profile/projects/${id}`);
    await load(); showToast('Project removed');
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/profile/public/${profile.share_token}`);
    showToast('Link copied!');
  };

  if (loading) return <div className="page"><Navbar /><div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><span className="spinner spinner-lg" /></div></div>;

  return (
    <div className="page" style={{ background: 'var(--gray-50)' }}>
      <Navbar />
      <div className="container" style={{ maxWidth: 800, paddingTop: 32, paddingBottom: 48 }}>

        {/* Actions bar */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginBottom: 20 }}>
          <button className="btn btn-secondary btn-sm" onClick={copyShareLink}><Share2 size={14} /> Share</button>
          <button className="btn btn-secondary btn-sm" onClick={() => window.open('/api/export/resume', '_blank')}><Download size={14} /> PDF</button>
          <Link to="/build-profile" className="btn btn-primary btn-sm"><Edit3 size={14} /> Edit with AI</Link>
        </div>

        {/* Profile header */}
        <div className="card" style={{ marginBottom: 16 }}>
          {editing === 'basic' ? (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Headline</label>
                  <input className="form-input" placeholder="e.g. Full Stack Developer | React · Node.js" value={form.headline || ''} onChange={e => setForm(f => ({ ...f, headline: e.target.value }))} />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Location</label>
                  <input className="form-input" placeholder="e.g. Bengaluru, India" value={form.location || ''} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
                </div>
              </div>
              <div className="form-group" style={{ marginTop: 12, marginBottom: 0 }}>
                <label className="form-label">Summary</label>
                <textarea className="form-textarea" rows={3} placeholder="Brief professional summary..." value={form.summary || ''} onChange={e => setForm(f => ({ ...f, summary: e.target.value }))} />
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <button className="btn btn-primary btn-sm" onClick={saveBasic}>Save</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <div className="avatar" style={{ width: 60, height: 60, fontSize: '1.3rem' }}>
                    {profile?.user?.name?.split(' ').map(w => w[0]).join('').slice(0,2)}
                  </div>
                  <div>
                    <h2 style={{ fontSize: '1.4rem', marginBottom: 4 }}>{profile?.user?.name}</h2>
                    {profile?.headline && <p style={{ color: 'var(--gray-600)', fontWeight: 500, margin: 0, fontSize: '0.95rem' }}>{profile.headline}</p>}
                    <div style={{ display: 'flex', gap: 14, marginTop: 6, flexWrap: 'wrap' }}>
                      {profile?.location && <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', color: 'var(--gray-400)' }}><MapPin size={12} />{profile.location}</span>}
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.82rem', color: 'var(--gray-400)' }}><Mail size={12} />{profile?.user?.email}</span>
                    </div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--brand)' }}>{profile?.completion_pct || 0}%</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)' }}>complete</div>
                  </div>
                  <button className="btn btn-ghost btn-icon" onClick={() => { setEditing('basic'); setForm({ headline: profile?.headline || '', summary: profile?.summary || '', location: profile?.location || '' }); }}>
                    <Edit3 size={15} />
                  </button>
                </div>
              </div>
              {profile?.summary && <p style={{ marginTop: 14, color: 'var(--gray-600)', lineHeight: 1.7, fontSize: '0.9rem', borderTop: '1px solid var(--gray-100)', paddingTop: 14 }}>{profile.summary}</p>}
            </div>
          )}
        </div>

        {/* Experience */}
        <Section icon={<Briefcase size={16} />} title="Experience" count={profile?.experience?.length}>
          {profile?.experience?.length > 0 ? profile.experience.map(e => (
            <div key={e.id} style={{ position: 'relative', paddingBottom: 16, borderBottom: '1px solid var(--gray-100)', marginBottom: 16, lastChild: { border: 'none' } }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h4 style={{ marginBottom: 2 }}>{e.role}</h4>
                  <p style={{ margin: 0, fontWeight: 500, color: 'var(--gray-700)', fontSize: '0.9rem' }}>{e.company}</p>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--gray-400)' }}>{e.duration || [e.start_date, e.is_current ? 'Present' : e.end_date].filter(Boolean).join(' – ')}</p>
                </div>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => deleteExp(e.id)}><Trash2 size={13} /></button>
              </div>
              {e.description && <p style={{ marginTop: 8, fontSize: '0.875rem', lineHeight: 1.6 }}>{e.description}</p>}
              {e.skills?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {e.skills.map(s => <span key={s} className="badge badge-gray">{s}</span>)}
                </div>
              )}
            </div>
          )) : <EmptySection msg="No experience added yet" link="/build-profile" />}
        </Section>

        {/* Skills */}
        <Section icon={<Star size={16} />} title="Skills" count={profile?.skills?.length}>
          {profile?.skills?.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {profile.skills.map(s => (
                <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{s.name}</span>
                  <div className="skill-level">
                    {[1,2,3].map(n => <div key={n} className={`skill-dot ${n <= (LEVEL_DOTS[s.level] || 1) ? 'filled' : ''}`} />)}
                  </div>
                </div>
              ))}
            </div>
          ) : <EmptySection msg="No skills added yet" link="/build-profile" />}
        </Section>

        {/* Projects */}
        <Section icon={<Code size={16} />} title="Projects" count={profile?.projects?.length}>
          {profile?.projects?.length > 0 ? profile.projects.map(p => (
            <div key={p.id} style={{ paddingBottom: 16, borderBottom: '1px solid var(--gray-100)', marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <h4 style={{ marginBottom: 2 }}>{p.title}</h4>
                  {p.link && <a href={p.link} target="_blank" rel="noreferrer" style={{ color: 'var(--brand)' }}><ExternalLink size={13} /></a>}
                </div>
                <button className="btn btn-ghost btn-icon btn-sm" onClick={() => deleteProject(p.id)}><Trash2 size={13} /></button>
              </div>
              {p.description && <p style={{ fontSize: '0.875rem', lineHeight: 1.6, marginTop: 4 }}>{p.description}</p>}
              {p.tech_stack?.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {p.tech_stack.map(t => <span key={t} className="badge badge-purple">{t}</span>)}
                </div>
              )}
            </div>
          )) : <EmptySection msg="No projects added yet" link="/build-profile" />}
        </Section>

        {/* Education */}
        <Section icon={<GraduationCap size={16} />} title="Education" count={profile?.education?.length}>
          {profile?.education?.length > 0 ? profile.education.map(e => (
            <div key={e.id} style={{ paddingBottom: 12, borderBottom: '1px solid var(--gray-100)', marginBottom: 12 }}>
              <h4 style={{ marginBottom: 2 }}>{e.institution}</h4>
              {(e.degree || e.field) && <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--gray-600)' }}>{[e.degree, e.field].filter(Boolean).join(', ')}</p>}
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--gray-400)' }}>{[e.start_year, e.end_year].filter(Boolean).join(' – ')}{e.grade ? ` · ${e.grade}` : ''}</p>
            </div>
          )) : <EmptySection msg="No education added" link="/build-profile" />}
        </Section>
      </div>

      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}

function Section({ icon, title, count, children }) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <span style={{ color: 'var(--brand)' }}>{icon}</span>
        <h3 style={{ fontSize: '1rem', margin: 0 }}>{title}</h3>
        {count > 0 && <span className="badge badge-gray" style={{ fontSize: '0.7rem' }}>{count}</span>}
      </div>
      {children}
    </div>
  );
}

function EmptySection({ msg, link }) {
  return (
    <div style={{ textAlign: 'center', padding: '20px 0' }}>
      <p style={{ color: 'var(--gray-400)', fontSize: '0.875rem', marginBottom: 10 }}>{msg}</p>
      <Link to={link} className="btn btn-outline btn-sm"><Plus size={14} /> Add with AI</Link>
    </div>
  );
}
