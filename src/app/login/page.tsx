'use client';

import { useState, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { BookIcon, ChevronDownIcon } from '@/components/Icons';

const ADMINS = ['Tim', 'AiAi', 'Nathan', 'BBC_Other'];

const S = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'var(--bg)',
    padding: '24px',
  } as React.CSSProperties,
  glow: {
    position: 'fixed' as const,
    inset: 0,
    pointerEvents: 'none' as const,
    background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(217,119,87,0.07) 0%, transparent 70%)',
  },
  wrap: {
    width: '100%',
    maxWidth: '360px',
    animation: 'fadeUp .25s ease both',
  } as React.CSSProperties,
  logoWrap: {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    marginBottom: '32px',
    gap: '12px',
  },
  logoBox: {
    width: '44px',
    height: '44px',
    background: 'var(--accent-bg)',
    border: '1px solid var(--accent-bd)',
    borderRadius: '10px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--accent)',
  },
  card: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: '12px',
    padding: '24px',
  },
  form: { display: 'flex', flexDirection: 'column' as const, gap: '14px' },
  label: {
    display: 'block',
    fontSize: '12px',
    fontWeight: '500' as const,
    color: 'var(--txt-2)',
    marginBottom: '6px',
  },
  inputWrap: { position: 'relative' as const },
  select: {
    width: '100%',
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    padding: '9px 32px 9px 12px',
    fontSize: '13px',
    color: 'var(--txt)',
    appearance: 'none' as const,
    cursor: 'pointer',
    outline: 'none',
  },
  chevron: {
    position: 'absolute' as const,
    right: '10px',
    top: '50%',
    transform: 'translateY(-50%)',
    pointerEvents: 'none' as const,
    color: 'var(--txt-2)',
  },
  input: {
    width: '100%',
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: '8px',
    padding: '9px 12px',
    fontSize: '13px',
    color: 'var(--txt)',
    outline: 'none',
  },
  errBox: {
    padding: '9px 12px',
    background: 'var(--red-bg)',
    border: '1px solid var(--red-bd)',
    borderRadius: '8px',
    fontSize: '13px',
    color: 'var(--red)',
  },
  btn: (disabled: boolean) => ({
    width: '100%',
    marginTop: '4px',
    padding: '10px 16px',
    background: disabled ? 'var(--bg-hover)' : 'var(--accent)',
    border: 'none',
    borderRadius: '8px',
    fontSize: '13px',
    fontWeight: '600' as const,
    color: disabled ? 'var(--txt-3)' : '#fff',
    cursor: disabled ? 'not-allowed' : 'pointer',
    transition: 'background .12s',
  }),
  footer: {
    textAlign: 'center' as const,
    marginTop: '20px',
    fontSize: '12px',
    color: 'var(--txt-3)',
  },
};

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (data.success) {
        router.push('/admin');
        router.refresh();
      } else {
        setError(data.message || 'Invalid credentials');
      }
    } catch {
      setError('Connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={S.page}>
      <div style={S.glow} />
      <div style={S.wrap}>

        {/* Logo */}
        <div style={S.logoWrap}>
          <div style={S.logoBox}><BookIcon size={20} /></div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--txt)', letterSpacing: '-0.01em' }}>
              BBC Verse Challenge
            </div>
            <div style={{ fontSize: '13px', color: 'var(--txt-2)', marginTop: '2px' }}>
              Admin portal
            </div>
          </div>
        </div>

        {/* Card */}
        <div style={S.card}>
          <form onSubmit={handleSubmit} style={S.form}>

            {/* Name */}
            <div>
              <label style={S.label}>Your name</label>
              <div style={S.inputWrap}>
                <select
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  required
                  style={S.select}
                >
                  <option value="" disabled>Select admin…</option>
                  {ADMINS.map(a => (
                    <option key={a} value={a}>{a === 'BBC_Other' ? 'BBC Other' : a}</option>
                  ))}
                </select>
                <div style={S.chevron}><ChevronDownIcon size={14} /></div>
              </div>
            </div>

            {/* Password */}
            <div>
              <label style={S.label}>Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={S.input}
              />
            </div>

            {error && <div style={S.errBox}>{error}</div>}

            <button
              type="submit"
              disabled={loading || !username || !password}
              style={S.btn(loading || !username || !password)}
            >
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <p style={S.footer}>John 1 &amp; 2 · Memory Challenge</p>
      </div>
    </div>
  );
}
