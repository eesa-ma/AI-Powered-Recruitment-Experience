import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Star, Users, Filter } from 'lucide-react';
import Navbar from '../components/shared/Navbar';
import api from '../utils/api';

const LEVEL_COLOR = { beginner: 'badge-gray', intermediate: 'badge-purple', expert: 'badge-teal' };

export default function RecruiterDashboard() {
  const [candidates, setCandidates] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState('all'); // 'all' | 'shortlisted'
  const [shortlisted, setShortlisted] = useState([]);
  const [toast, setToast] = useState(null);

  const load = async (q = search, p = page) => {
    setLoading(true);
    try {
      const { data } = await api.get(`/recruiter/candidates?search=${q}&page=${p}&limit=12`);
      setCandidates(data.candidates);
      setTotal(data.total);
    } finally { setLoading(false); }
  };

  const loadShortlist = async () => {
    const { data } = await api.get('/recruiter/shortlist');
    setShortlisted(data.shortlisted);
  };

  useEffect(() => { load(); loadShortlist(); }, []);

  const showToast = (msg, type = 'success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3000); };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    load(search, 1);
  };

  const toggleShortlist = async (candidateId, currentStatus) => {
    try {
      if (currentStatus) {
        await api.delete(`/recruiter/shortlist/${candidateId}`);
        showToast('Removed from shortlist');
      } else {
        await api.post('/recruiter/shortlist', { candidate_id: candidateId, status: 'shortlisted' });
        showToast('Added to shortlist ⭐');
      }
      load();
      loadShortlist();
    } catch { showToast('Action failed', 'error'); }
  };

  const displayList = tab === 'shortlisted' ? shortlisted : candidates;

  return (
    <div className="page">
      <Navbar />
      <div className="container" style={{ paddingTop: 32, paddingBottom: 48 }}>

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: '1.6rem', marginBottom: 4 }}>Candidate Pool</h1>
            <p style={{ color: 'var(--gray-500)', fontSize: '0.9rem' }}>{total} candidates available</p>
          </div>
          {/* Tabs */}
          <div style={{ display: 'flex', gap: 0, background: 'var(--gray-100)', borderRadius: 'var(--radius-md)', padding: 4 }}>
            {[['all', `All Candidates`, Users], ['shortlisted', `Shortlisted (${shortlisted.length})`, Star]].map(([key, label, Icon]) => (
              <button key={key} onClick={() => setTab(key)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 16px', borderRadius: 8, fontSize: '0.875rem', fontWeight: 500, border: 'none', cursor: 'pointer', transition: 'all 0.15s',
                  background: tab === key ? '#fff' : 'transparent',
                  color: tab === key ? 'var(--brand)' : 'var(--gray-500)',
                  boxShadow: tab === key ? '0 1px 4px rgba(0,0,0,0.1)' : 'none' }}>
                <Icon size={14} />{label}
              </button>
            ))}
          </div>
        </div>

        {/* Search bar */}
        {tab === 'all' && (
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, marginBottom: 24, maxWidth: 480 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
              <input className="form-input" placeholder="Search by name, role, or skill…"
                value={search} onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: 38 }} />
            </div>
            <button type="submit" className="btn btn-primary btn-sm">Search</button>
          </form>
        )}

        {/* Grid */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><span className="spinner spinner-lg" /></div>
        ) : displayList.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: 'var(--gray-400)' }}>
            <Users size={40} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
            <p>{tab === 'shortlisted' ? 'No candidates shortlisted yet' : 'No candidates found'}</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {displayList.map(c => (
              <CandidateCard key={c.id} candidate={c} onShortlist={toggleShortlist} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {tab === 'all' && total > 12 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 32 }}>
            <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => { setPage(p => p-1); load(search, page-1); }}>← Prev</button>
            <span style={{ padding: '6px 16px', fontSize: '0.875rem', color: 'var(--gray-500)' }}>Page {page} of {Math.ceil(total/12)}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= Math.ceil(total/12)} onClick={() => { setPage(p => p+1); load(search, page+1); }}>Next →</button>
          </div>
        )}
      </div>

      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
    </div>
  );
}

function CandidateCard({ candidate: c, onShortlist }) {
  const initials = c.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const isShortlisted = !!c.shortlist_status;

  return (
    <div className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div className="avatar">{initials}</div>
          <div>
            <h4 style={{ marginBottom: 2, fontSize: '0.95rem' }}>{c.name}</h4>
            {c.headline && <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--gray-500)', lineClamp: 1 }}>{c.headline.slice(0, 44)}{c.headline.length > 44 ? '…' : ''}</p>}
          </div>
        </div>
        <button onClick={() => onShortlist(c.id, isShortlisted)} className="btn btn-ghost btn-icon btn-sm"
          title={isShortlisted ? 'Remove from shortlist' : 'Shortlist'}>
          <Star size={16} fill={isShortlisted ? 'var(--amber)' : 'none'} color={isShortlisted ? 'var(--amber)' : 'var(--gray-300)'} />
        </button>
      </div>

      {/* Skills */}
      {c.skills?.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {c.skills.slice(0, 5).map(s => <span key={s.name} className={`badge ${LEVEL_COLOR[s.level] || 'badge-gray'}`}>{s.name}</span>)}
          {c.skills.length > 5 && <span className="badge badge-gray">+{c.skills.length - 5}</span>}
        </div>
      )}

      {/* Completion + CTA */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
        <div style={{ flex: 1, marginRight: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--gray-400)', marginBottom: 4 }}>
            <span>Profile strength</span><span style={{ fontWeight: 600, color: 'var(--brand)' }}>{c.completion_pct}%</span>
          </div>
          <div className="progress-bar"><div className="progress-fill" style={{ width: `${c.completion_pct}%` }} /></div>
        </div>
        <Link to={`/recruiter/candidate/${c.id}`} className="btn btn-outline btn-sm">View →</Link>
      </div>
    </div>
  );
}
