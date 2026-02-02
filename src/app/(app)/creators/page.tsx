'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Creator {
  id: string;
  name: string | null;
  full_name: string | null;
  image_url: string | null;
  profiles?: Array<{
    username: string;
    follower_count: number;
  }>;
  video_count?: number;
}

export default function CreatorsPage() {
  const [creators, setCreators] = useState<Creator[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('https://lqslpgiibpcvknfehdlr.supabase.co/functions/v1/get-trending-creators')
      .then(res => res.json())
      .then(setCreators)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <p style={{ color: '#666' }}>Loading...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 4 }}>Creators</h1>
        <p style={{ color: '#666', fontSize: 14 }}>Food creators you can trust</p>
      </div>

      {creators.length === 0 ? (
        <p style={{ color: '#666' }}>No creators found</p>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: 16
        }}>
          {creators.map((creator) => {
            const profile = creator.profiles?.[0];
            return (
              <Link
                key={creator.id}
                href={`/creator/${creator.id}`}
                style={{
                  display: 'block',
                  padding: 16,
                  borderRadius: 12,
                  background: '#fff',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                  textDecoration: 'none',
                  color: 'inherit'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  {/* Avatar */}
                  <div style={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    background: '#f0f0f0',
                    overflow: 'hidden',
                    flexShrink: 0
                  }}>
                    {creator.image_url ? (
                      <img
                        src={creator.image_url}
                        alt={creator.name || ''}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div style={{
                        width: '100%',
                        height: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 20,
                        fontWeight: 600,
                        color: '#999'
                      }}>
                        {(creator.name || 'C').charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: 600, marginBottom: 2, fontSize: 15 }}>
                      {creator.full_name || creator.name}
                    </p>
                    <p style={{ fontSize: 13, color: '#666', marginBottom: 4 }}>
                      @{profile?.username || creator.name}
                    </p>
                    <div style={{ fontSize: 12, color: '#999' }}>
                      {creator.video_count && <span>{creator.video_count} videos</span>}
                      {creator.video_count && profile?.follower_count && <span> · </span>}
                      {profile?.follower_count && <span>{profile.follower_count.toLocaleString()} followers</span>}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
