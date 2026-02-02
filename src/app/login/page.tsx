'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
      },
    });

    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      setStep('code');
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: 'email',
    });

    setLoading(false);
    if (error) {
      setError(error.message);
    } else {
      window.location.href = '/';
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif'
    }}>
      <div style={{ width: '100%', maxWidth: 320, padding: 20 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 48,
            height: 48,
            background: '#000',
            borderRadius: 12,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16
          }}>
            <span style={{ color: '#fff', fontSize: 24, fontWeight: 700 }}>B</span>
          </div>
          <h1 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>
            {step === 'email' ? 'Sign in to BiteMap' : 'Enter code'}
          </h1>
          {step === 'code' && (
            <p style={{ color: '#666', fontSize: 14, marginTop: 8 }}>
              We sent a code to {email}
            </p>
          )}
        </div>

        {error && (
          <div style={{
            padding: 12,
            background: '#fee',
            color: '#c00',
            borderRadius: 8,
            marginBottom: 16,
            fontSize: 14
          }}>
            {error}
          </div>
        )}

        {step === 'email' ? (
          <form onSubmit={handleSendCode}>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              style={{
                width: '100%',
                padding: 12,
                fontSize: 16,
                border: '1px solid #ddd',
                borderRadius: 8,
                marginBottom: 12,
                boxSizing: 'border-box'
              }}
            />
            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: 12,
                fontSize: 16,
                fontWeight: 500,
                background: loading ? '#999' : '#000',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                cursor: loading ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Sending...' : 'Send code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode}>
            <input
              type="text"
              placeholder="Enter 6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              autoFocus
              maxLength={6}
              style={{
                width: '100%',
                padding: 12,
                fontSize: 24,
                fontWeight: 600,
                textAlign: 'center',
                letterSpacing: 8,
                border: '1px solid #ddd',
                borderRadius: 8,
                marginBottom: 12,
                boxSizing: 'border-box'
              }}
            />
            <button
              type="submit"
              disabled={loading || code.length < 6}
              style={{
                width: '100%',
                padding: 12,
                fontSize: 16,
                fontWeight: 500,
                background: (loading || code.length < 6) ? '#999' : '#000',
                color: '#fff',
                border: 'none',
                borderRadius: 8,
                cursor: (loading || code.length < 6) ? 'not-allowed' : 'pointer'
              }}
            >
              {loading ? 'Verifying...' : 'Verify'}
            </button>
            <button
              type="button"
              onClick={() => { setStep('email'); setCode(''); setError(''); }}
              style={{
                width: '100%',
                padding: 12,
                fontSize: 14,
                background: 'none',
                border: 'none',
                color: '#666',
                cursor: 'pointer',
                marginTop: 8
              }}
            >
              Use different email
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
