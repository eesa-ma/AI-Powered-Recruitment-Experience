import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Zap, User, Briefcase } from 'lucide-react';
import useAuthStore from '../store/authStore';

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'candidate' });
  const { register, loading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const handleChange = e => {
    clearError();
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async e => {
    e.preventDefault();
    try {
      const user = await register(form.name, form.email, form.password, form.role);
      navigate(user.role === 'recruiter' ? '/recruiter' : '/build-profile');
    } catch {}
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #f5f3ff 0%, #eff6ff 100%)', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 440 }}>

        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link to="/" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 24, fontWeight: 700, color: 'var(--brand)' }}>
            <Zap size={28} fill="currentColor" /> HireAI
          </Link>
          <p style={{ marginTop: 8, color: 'var(--gray-500)', fontSize: '0.9rem' }}>Create your free account</p>
        </div>

        <div className="card">
          {/* Role picker */}
          <div style={{ marginBottom: 20 }}>
            <p className="form-label" style={{ marginBottom: 10 }}>I am a...</p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { value: 'candidate', label: 'Job Seeker', desc: 'Build my AI profile', Icon: User },
                { value: 'recruiter', label: 'Recruiter', desc: 'Find top talent', Icon: Briefcase },
              ].map(({ value, label, desc, Icon }) => (
                <button key={value} type="button"
                  onClick={() => { clearError(); setForm(f => ({ ...f, role: value })); }}
                  style={{
                    padding: '14px 12px', border: `2px solid ${form.role === value ? 'var(--brand)' : 'var(--gray-200)'}`,
                    borderRadius: 'var(--radius-md)', background: form.role === value ? 'var(--brand-light)' : '#fff',
                    cursor: 'pointer', textAlign: 'center', transition: 'all 0.15s',
                  }}>
                  <Icon size={20} color={form.role === value ? 'var(--brand)' : 'var(--gray-400)'} style={{ margin: '0 auto 4px' }} />
                  <div style={{ fontWeight: 600, fontSize: '0.875rem', color: form.role === value ? 'var(--brand-dark)' : 'var(--gray-700)' }}>{label}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--gray-400)' }}>{desc}</div>
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full name</label>
              <input name="name" className="form-input" placeholder="Alex Morgan"
                value={form.name} onChange={handleChange} required autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input name="email" type="email" className="form-input" placeholder="you@example.com"
                value={form.email} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input name="password" type="password" className="form-input" placeholder="Min. 8 characters"
                value={form.password} onChange={handleChange} required minLength={8} />
            </div>

            {error && <p className="form-error" style={{ marginBottom: 12 }}>{error}</p>}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
              {loading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Creating account...</> : 'Create account →'}
            </button>
          </form>
        </div>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: '0.875rem', color: 'var(--gray-500)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--brand)', fontWeight: 500, textDecoration: 'none' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
