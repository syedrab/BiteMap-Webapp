import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: 'system-ui, sans-serif'
    }}>
      <div style={{ textAlign: 'center' }}>
        <h1 style={{ fontSize: 48, fontWeight: 700, color: '#999', marginBottom: 8 }}>404</h1>
        <p style={{ color: '#666', marginBottom: 24 }}>Page not found</p>
        <Link href="/" style={{ color: '#000', textDecoration: 'underline' }}>
          Go home
        </Link>
      </div>
    </div>
  );
}
