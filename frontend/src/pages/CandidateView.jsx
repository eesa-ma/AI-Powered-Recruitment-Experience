import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Star, X, CheckCircle, MapPin, Mail, ExternalLink, Briefcase, Code, GraduationCap, MessageSquare } from 'lucide-react';
import Navbar from '../components/shared/Navbar';
import api from '../utils/api';

const LEVEL_DOTS = { beginner: 1, intermediate: 2, expert: 3 };

export default function CandidateView() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState(null);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    api.get(`/recruiter/candidates/${id}`).then(r => {
      setData(r.data);
      setStatus(r.data.shortlist_status);
      setNotes(r.data.shortlist_notes || '');
    }).finally(() => setLoading(false));
  }, [id]);

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const updateStatus = async (newStatus) => {
    setSaving(true);
    try {
      await api.post('/recruiter/shortlist', { candidate_id: id, status: newStatus, notes });
      setStatus(newStatus);
      showToast(`Candidate ${newStatus}`);
    } catch { showToast('Action failed', 'error'); } finally { setSaving(false); }
  };

  const removeFromList = async () => {
    await api.delete(`/recruiter/shortlist/${id}`);
    setStatus(null);
    showToast('Removed from shortlist');
  };

  if (loading) return <div className="page"><Navbar /><div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><span className="spinner spinner-lg" /></div></div>;
  if (!data) return <div className="page"><Navbar /><p style={{ textAlign: 'center', padding: 80 }}>Candidate not found</p></div>;

  const { profile } = data;

  return (
    <div className="page" style={{ background: 'var(--gray-50)' }}>
      <Navbar />
      <div className="container" style={{ maxWidth: 920, paddingTop: 28, paddingBottom: 48 }}>

        <Link to="/recruiter" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}><ArrowLeft size={15} /> Back to candidates</Link>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 20, alignItems: 'start' }}>

          {/* Left: Profile */}
          <div>
            {/* Header */}
            <div className="card" style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                <div className="avatar" style={{ width: 64, height: 64, fontSize: '1.4rem' }}>
                  {profile?.user?.name?.split(' ').map(w => w[0]).join('').slice(0,2)}
                </div>
                <div style={{ flex: 1 }}>
                  <h2 style={{ fontSize: '1.3rem', marginBottom: 4 }}>{profile?.user?.name}</h2>
                  {profile?.headline && <p style={{ margin: 0, color: 'var(--gray-600)', fontWeight: 500, fontSize: '0.95rem' }}>{profile.headline}</p>}
                  <div style={{ display: 'flex', gap: 12, marginTop: 6, flexWrap: 'wrap' }}>
                    {profile?.location && <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', color: 'var(--gray-400)' }}><MapPin size={12} />{profile.location}</span>}
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', color: 'var(--gray-400)' }}><Mail size={12} />{profile?.user?.email}</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--brand)' }}>{profile?.completion_pct || 0}%</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)' }}>profile complete</div>
                </div>
              </div>
              {profile?.summary && (
                <p style={{ marginTop: 14, fontSize: '0.9rem', lineHeight: 1.7, color: 'var(--gray-600)', borderTop: '1px solid var(--gray-100)', paddingTop: 14 }}>{profile.summary}</p>
              )}
            </div>

            {/* Skills */}
            {profile?.skills?.length > 0 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: '0.95rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}><Star size={15} color="var(--brand)" /> Skills</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {profile.skills.map(s => (
                    <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px', background: 'var(--gray-50)', border: '1px solid var(--gray-200)', borderRadius: 'var(--radius-md)' }}>
                      <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>{s.name}</span>
                      <div className="skill-level">{[1,2,3].map(n => <div key={n} className={`skill-dot ${n <= (LEVEL_DOTS[s.level]||1) ? 'filled' : ''}`} />)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Experience */}
            {profile?.experience?.length > 0 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: '0.95rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}><Briefcase size={15} color="var(--brand)" /> Experience</h3>
                {profile.experience.map((e, i) => (
                  <div key={e.id} style={{ paddingBottom: 14, borderBottom: i < profile.experience.length - 1 ? '1px solid var(--gray-100)' : 'none', marginBottom: 14 }}>
                    <h4 style={{ marginBottom: 2 }}>{e.role}</h4>
                    <p style={{ margin: 0, fontWeight: 500, color: 'var(--gray-700)', fontSize: '0.875rem' }}>{e.company}</p>
                    <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--gray-400)' }}>{e.duration || [e.start_date, e.is_current ? 'Present' : e.end_date].filter(Boolean).join(' – ')}</p>
                    {e.description && <p style={{ marginTop: 6, fontSize: '0.875rem', lineHeight: 1.6 }}>{e.description}</p>}
                    {e.skills?.length > 0 && <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 6 }}>{e.skills.map(s => <span key={s} className="badge badge-gray">{s}</span>)}</div>}
                  </div>
                ))}
              </div>
            )}

            {/* Projects */}
            {profile?.projects?.length > 0 && (
              <div className="card" style={{ marginBottom: 16 }}>
                <h3 style={{ fontSize: '0.95rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}><Code size={15} color="var(--brand)" /> Projects</h3>
                {profile.projects.map((p, i) => (
                  <div key={p.id} style={{ paddingBottom: 12, borderBottom: i < profile.projects.length - 1 ? '1px solid var(--gray-100)' : 'none', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <h4 style={{ fontSize: '0.9rem' }}>{p.title}</h4>
                      {p.link && <a href={p.link} target="_blank" rel="noreferrer" style={{ color: 'var(--brand)' }}><ExternalLink size={12} /></a>}
                    </div>
                    {p.description && <p style={{ fontSize: '0.85rem', lineHeight: 1.6 }}>{p.description}</p>}
                    {p.tech_stack?.length > 0 && <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 6 }}>{p.tech_stack.map(t => <span key={t} className="badge badge-purple">{t}</span>)}</div>}
                  </div>
                ))}
              </div>
            )}

            {/* Education */}
            {profile?.education?.length > 0 && (
              <div className="card">
                <h3 style={{ fontSize: '0.95rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}><GraduationCap size={15} color="var(--brand)" /> Education</h3>
                {profile.education.map(e => (
                  <div key={e.id} style={{ marginBottom: 10 }}>
                    <h4 style={{ fontSize: '0.9rem', marginBottom: 2 }}>{e.institution}</h4>
                    {(e.degree || e.field) && <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--gray-600)' }}>{[e.degree, e.field].filter(Boolean).join(', ')}</p>}
                    <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--gray-400)' }}>{[e.start_year, e.end_year].filter(Boolean).join(' – ')}{e.grade ? ` · ${e.grade}` : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Actions panel */}
          <div style={{ position: 'sticky', top: 84 }}>
            <div className="card" style={{ marginBottom: 12 }}>
              <h4 style={{ marginBottom: 14, fontSize: '0.9rem' }}>Recruiter Actions</h4>

              {/* Status */}
              {status && (
                <div style={{ marginBottom: 12, padding: '8px 12px', borderRadius: 'var(--radius-md)', background: status === 'shortlisted' ? 'var(--brand-light)' : status === 'hired' ? 'var(--teal-light)' : '#FEE2E2', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, color: status === 'shortlisted' ? 'var(--brand-dark)' : status === 'hired' ? '#0B9571' : '#B91C1C', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <CheckCircle size={13} /> {status.charAt(0).toUpperCase() + status.slice(1)}
                  </span>
                  <button onClick={removeFromList} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--gray-400)' }}><X size={13} /></button>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button className="btn btn-primary btn-sm" style={{ justifyContent: 'center' }} onClick={() => updateStatus('shortlisted')} disabled={saving || status === 'shortlisted'}>
                  <Star size={14} /> {status === 'shortlisted' ? 'Shortlisted ✓' : 'Shortlist'}
                </button>
                <button className="btn btn-teal btn-sm" style={{ justifyContent: 'center' }} onClick={() => updateStatus('hired')} disabled={saving || status === 'hired'}>
                  <CheckCircle size={14} /> Mark as Hired
                </button>
                <button className="btn btn-danger btn-sm" style={{ justifyContent: 'center' }} onClick={() => updateStatus('rejected')} disabled={saving || status === 'rejected'}>
                  <X size={14} /> Reject
                </button>
              </div>

              <div className="divider" />

              <div className="form-group" style={{ marginBottom: 10 }}>
                <label className="form-label" style={{ fontSize: '0.8rem' }}>Internal notes</label>
                <textarea className="form-textarea" rows={3} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add private notes about this candidate…" />
              </div>
              <button className="btn btn-secondary btn-sm" style={{ width: '100%', justifyContent: 'center' }}
                onClick={() => status ? updateStatus(status) : showToast('Shortlist candidate first')} disabled={saving}>
                Save notes
              </button>
            </div>

            {/* Quick stats */}
            <div className="card">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  ['Experience', profile?.experience?.length || 0, 'roles'],
                  ['Skills', profile?.skills?.length || 0, 'listed'],
                  ['Projects', profile?.projects?.length || 0, 'built'],
                  ['Strength', `${profile?.completion_pct || 0}%`, ''],
                ].map(([label, val, unit]) => (
                  <div key={label} style={{ textAlign: 'center', padding: '10px 6px', background: 'var(--gray-50)', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--brand)' }}>{val}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--gray-400)' }}>{label}</div>
                    {unit && <div style={{ fontSize: '0.65rem', color: 'var(--gray-300)' }}>{unit}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}
