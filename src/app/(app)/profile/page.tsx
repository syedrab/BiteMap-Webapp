'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser()
      .then(({ data }) => setUser(data.user))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <p style={{ color: '#666' }}>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ padding: 24 }}>
        <p style={{ color: '#666' }}>Not logged in</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Profile</h1>
      </div>

      {/* User Info */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: 20,
        background: '#f9f9f9',
        borderRadius: 8,
        marginBottom: 24
      }}>
        {/* Avatar */}
        <div style={{
          width: 64,
          height: 64,
          borderRadius: '50%',
          background: '#e0e0e0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 24,
          fontWeight: 600,
          color: '#666',
          overflow: 'hidden'
        }}>
          {user.user_metadata?.avatar_url ? (
            <img
              src={user.user_metadata.avatar_url}
              alt=""
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            user.email?.charAt(0).toUpperCase() || 'U'
          )}
        </div>

        <div>
          <p style={{ fontSize: 18, fontWeight: 500, marginBottom: 4 }}>
            {user.user_metadata?.full_name || user.email?.split('@')[0] || 'User'}
          </p>
          <p style={{ fontSize: 14, color: '#666' }}>{user.email}</p>
        </div>
      </div>

      {/* Sections */}
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={{ padding: 16, border: '1px solid #eee', borderRadius: 8 }}>
          <h3 style={{ fontWeight: 500, marginBottom: 8 }}>Saved Places</h3>
          <p style={{ fontSize: 14, color: '#666' }}>Coming soon</p>
        </div>

        <div style={{ padding: 16, border: '1px solid #eee', borderRadius: 8 }}>
          <h3 style={{ fontWeight: 500, marginBottom: 8 }}>Liked Videos</h3>
          <p style={{ fontSize: 14, color: '#666' }}>Coming soon</p>
        </div>

        <div style={{ padding: 16, border: '1px solid #eee', borderRadius: 8 }}>
          <h3 style={{ fontWeight: 500, marginBottom: 8 }}>Watch History</h3>
          <p style={{ fontSize: 14, color: '#666' }}>Coming soon</p>
        </div>
      </div>
    </div>
  );
}
