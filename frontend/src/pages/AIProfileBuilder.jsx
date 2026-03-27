import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Send, Zap, RotateCcw, ArrowRight, Sparkles, CheckCircle } from 'lucide-react';
import Navbar from '../components/shared/Navbar';
import api from '../utils/api';

const GREETING = `Hi! I'm your AI profile builder. I'll help you create a standout profile just by chatting — no forms to fill. 

Tell me about yourself: your background, what you've worked on, and what kind of roles you're interested in. We'll build your profile together! 🚀`;

export default function AIProfileBuilder() {
  const [messages, setMessages] = useState([{ role: 'ai', content: GREETING }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [extractions, setExtractions] = useState([]);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Load existing session
  useEffect(() => {
    api.get('/ai/session').then(r => {
      if (r.data.messages?.length > 0) {
        const formatted = r.data.messages.map(m => ({ role: m.role === 'user' ? 'user' : 'ai', content: m.content }));
        setMessages([{ role: 'ai', content: GREETING }, ...formatted]);
      }
      setSessionLoaded(true);
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setInput('');
    setMessages(m => [...m, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const { data } = await api.post('/ai/chat', { message: text });

      setMessages(m => [...m, { role: 'ai', content: data.reply }]);

      // Handle extracted data — auto-save it
      if (data.extracted) {
        await saveExtracted(data.extracted);
        setExtractions(prev => [...prev, data.extracted]);
      }
    } catch (err) {
      const detail = err?.response?.data?.detail || err?.response?.data?.error;
      const message = detail ? `Sorry, I hit an issue: ${detail}` : 'Sorry, something went wrong. Please try again.';
      setMessages(m => [...m, { role: 'ai', content: message }]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const saveExtracted = async (extracted) => {
    const { type, data } = extracted;
    try {
      if (type === 'experience') await api.post('/profile/experience', data);
      else if (type === 'skills') await api.post('/profile/skills', data);
      else if (type === 'project') await api.post('/profile/projects', data);
      else if (type === 'education') await api.post('/profile/education', data);
      else if (type === 'profile') await api.patch('/profile/me', data);
    } catch (e) {
      console.warn('Auto-save failed:', e);
    }
  };

  const handleReset = async () => {
    if (!confirm('Reset your chat session? Your saved profile data will not be deleted.')) return;
    await api.delete('/ai/session');
    setMessages([{ role: 'ai', content: GREETING }]);
    setExtractions([]);
  };

  const generateSummary = async () => {
    setLoading(true);
    try {
      const { data } = await api.post('/ai/generate-summary');
      setMessages(m => [...m, {
        role: 'ai',
        content: `✨ I've generated and saved your professional summary:\n\n"${data.summary}"\n\nYou can edit it anytime in your profile preview.`
      }]);
      setExtractions(prev => [...prev, { type: 'profile', data: { summary: data.summary } }]);
    } catch {
      setMessages(m => [...m, { role: 'ai', content: 'Could not generate summary. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  const QUICK_PROMPTS = [
    "I worked at a startup for 1 year as a React developer",
    "My skills include Python, SQL, and machine learning",
    "I built an e-commerce app as a side project",
    "I'm a B.Tech CSE graduate from 2024",
  ];

  const typeLabel = (type) => {
    const map = { experience: '💼 Experience saved', skills: '⚡ Skills updated', project: '🚀 Project added', education: '🎓 Education saved', profile: '✅ Profile updated' };
    return map[type] || '✅ Saved';
  };

  return (
    <div className="page" style={{ display: 'flex', flexDirection: 'column' }}>
      <Navbar />

      <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 320px', gap: 0, maxWidth: 1100, width: '100%', margin: '0 auto', padding: '24px 24px 0', alignItems: 'start' }}>

        {/* Chat panel */}
        <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Zap size={18} color="#fff" fill="#fff" />
              </div>
              <div>
                <h3 style={{ fontSize: '1rem', marginBottom: 0 }}>AI Profile Builder</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--gray-400)', margin: 0 }}>Auto-saves as you chat</p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost btn-sm" onClick={handleReset} title="Reset session"><RotateCcw size={14} /> Reset</button>
              <Link to="/profile/preview" className="btn btn-outline btn-sm">Preview profile <ArrowRight size={14} /></Link>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start', alignItems: 'flex-end', gap: 8 }}>
                {msg.role === 'ai' && (
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginBottom: 2 }}>
                    <Zap size={13} color="#fff" fill="#fff" />
                  </div>
                )}
                <div className={`chat-bubble ${msg.role === 'ai' ? 'ai' : 'user'}`} style={{ whiteSpace: 'pre-wrap' }}>
                  {msg.content}
                </div>
              </div>
            ))}

            {loading && (
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--brand)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Zap size={13} color="#fff" fill="#fff" />
                </div>
                <div className="chat-bubble ai" style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '12px 16px' }}>
                  <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick prompts — show only at start */}
          {messages.length <= 2 && (
            <div style={{ marginBottom: 12 }}>
              <p style={{ fontSize: '0.75rem', color: 'var(--gray-400)', marginBottom: 8 }}>Quick starters:</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {QUICK_PROMPTS.map(p => (
                  <button key={p} className="btn btn-secondary btn-sm" style={{ fontSize: '0.78rem' }}
                    onClick={() => setInput(p)}>{p}</button>
                ))}
              </div>
            </div>
          )}

          {/* Generate summary button */}
          {messages.length >= 6 && (
            <button className="btn btn-secondary btn-sm" style={{ marginBottom: 10, alignSelf: 'center' }} onClick={generateSummary} disabled={loading}>
              <Sparkles size={14} /> Generate professional summary
            </button>
          )}

          {/* Input */}
          <div style={{ display: 'flex', gap: 10, paddingBottom: 24 }}>
            <input ref={inputRef} className="form-input" placeholder="Tell me about your experience, skills, or projects…"
              value={input} onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
              disabled={loading} style={{ flex: 1 }} />
            <button className="btn btn-primary btn-icon" onClick={handleSend} disabled={loading || !input.trim()}>
              <Send size={18} />
            </button>
          </div>
        </div>

        {/* Right panel — extracted data log */}
        <div style={{ paddingLeft: 24, borderLeft: '1px solid var(--gray-100)', paddingBottom: 24, position: 'sticky', top: 84 }}>
          <h4 style={{ marginBottom: 16, color: 'var(--gray-600)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle size={15} color="var(--teal)" /> Auto-saved data
          </h4>

          {extractions.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--gray-300)' }}>
              <Zap size={28} style={{ margin: '0 auto 8px' }} />
              <p style={{ fontSize: '0.8rem', color: 'var(--gray-400)' }}>Chat to start building your profile. Data will auto-save here.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {extractions.map((e, i) => (
                <div key={i} style={{ padding: '10px 12px', borderRadius: 'var(--radius-md)', background: 'var(--gray-50)', border: '1px solid var(--gray-100)', fontSize: '0.8rem' }}>
                  <div style={{ fontWeight: 600, color: 'var(--teal)', marginBottom: 4 }}>{typeLabel(e.type)}</div>
                  <div style={{ color: 'var(--gray-600)', lineHeight: 1.4 }}>
                    {e.type === 'experience' && `${e.data.role} at ${e.data.company}`}
                    {e.type === 'skills' && `${e.data.skills?.length || 0} skills added`}
                    {e.type === 'project' && e.data.title}
                    {e.type === 'education' && e.data.institution}
                    {e.type === 'profile' && 'Profile details updated'}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="divider" />
          <Link to="/profile/preview" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
            View full profile →
          </Link>
        </div>
      </div>
    </div>
  );
}
