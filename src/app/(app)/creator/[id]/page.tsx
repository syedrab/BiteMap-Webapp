'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface Creator {
  id: string;
  name: string | null;
  full_name: string | null;
  image_url: string | null;
  profiles?: Array<{
    platform: string;
    username: string;
    follower_count: number;
  }>;
  videos?: Array<{
    id: string;
    caption: string | null;
    bunny_cdn_url: string | null;
    views: number | null;
    place?: {
      id: string;
      name: string | null;
    };
  }>;
}

export default function CreatorPage() {
  const params = useParams();
  const [creator, setCreator] = useState<Creator | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params.id) return;

    fetch(`https://lqslpgiibpcvknfehdlr.supabase.co/functions/v1/get-creator-by-id?id=${params.id}`)
      .then(res => {
        if (!res.ok) throw new Error('Creator not found');
        return res.json();
      })
      .then(setCreator)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <p style={{ color: '#666' }}>Loading creator...</p>
      </div>
    );
  }

  if (error || !creator) {
    return (
      <div style={{ padding: 24 }}>
        <p style={{ color: '#666' }}>{error || 'Creator not found'}</p>
        <Link href="/creators" style={{ color: '#007AFF', fontSize: 14 }}>
          ← Back to creators
        </Link>
      </div>
    );
  }

  const profile = creator.profiles?.[0];
  const videos = creator.videos || [];

  return (
    <div style={{ padding: 24 }}>
      {/* Back link */}
      <Link href="/creators" style={{ color: '#666', fontSize: 14, textDecoration: 'none' }}>
        ← Back
      </Link>

      {/* Creator Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        marginTop: 16,
        marginBottom: 24,
        padding: 20,
        background: '#f9f9f9',
        borderRadius: 12
      }}>
        {/* Avatar */}
        <div style={{
          width: 80,
          height: 80,
          borderRadius: '50%',
          background: '#e0e0e0',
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
              fontSize: 28,
              fontWeight: 600,
              color: '#999'
            }}>
              {(creator.name || 'C').charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4 }}>
            {creator.full_name || creator.name}
          </h1>
          {profile?.username && (
            <p style={{ fontSize: 14, color: '#666', marginBottom: 8 }}>
              @{profile.username}
            </p>
          )}
          <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
            <span><strong>{videos.length}</strong> videos</span>
            {profile?.follower_count && (
              <span><strong>{profile.follower_count.toLocaleString()}</strong> followers</span>
            )}
          </div>
        </div>
      </div>

      {/* Videos */}
      <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Videos</h2>

      {videos.length === 0 ? (
        <p style={{ color: '#666' }}>No videos yet</p>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: 16
        }}>
          {videos.map((video) => (
            <div
              key={video.id}
              style={{
                borderRadius: 10,
                overflow: 'hidden',
                background: '#fff',
                boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
              }}
            >
              {/* Thumbnail */}
              <div style={{
                aspectRatio: '9/16',
                background: '#e0e0e0',
                position: 'relative'
              }}>
                {video.bunny_cdn_url && (
                  <img
                    src={`${video.bunny_cdn_url}/thumbnail.jpg`}
                    alt={video.caption || 'Video'}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover'
                    }}
                  />
                )}
                {video.views && (
                  <div style={{
                    position: 'absolute',
                    bottom: 6,
                    right: 6,
                    background: 'rgba(0,0,0,0.7)',
                    color: '#fff',
                    fontSize: 11,
                    padding: '3px 6px',
                    borderRadius: 4
                  }}>
                    {video.views.toLocaleString()} views
                  </div>
                )}
              </div>

              {/* Info */}
              <div style={{ padding: 10 }}>
                {video.place?.name && (
                  <p style={{
                    fontSize: 13,
                    fontWeight: 500,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}>
                    {video.place.name}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
