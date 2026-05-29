import { useState } from 'react';

export default function NameEntry({ onJoin, error, onAdmin }) {
  const [name, setName] = useState('');

  function handleJoin() {
    if (name.trim()) onJoin(name.trim(), 'online');
  }

  return (
    <div className="screen gap-24" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '100%' }}>

      {/* Header */}
      <div style={{ textAlign: 'center', paddingTop: 8 }}>
        <div style={{ fontSize: '3.5rem', marginBottom: 8 }}>🍬</div>
        <div className="title">Candy Land</div>
        <div className="subtitle" style={{ marginTop: 6 }}>
          The sweetest party game
        </div>
      </div>

      {/* Form */}
      <div className="gap-16">
        <div className="gap-8">
          <div className="section-label">Your name</div>
          <input
            className="input"
            placeholder="Enter your name..."
            value={name}
            onChange={e => setName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleJoin()}
            maxLength={24}
            autoFocus
          />
        </div>

        {/* MODE SELECTION — disabled until game format is decided.
            To re-enable: uncomment this block, change useState('online') back to useState('physical'),
            and restore the mode state + setMode calls above.
        <div className="gap-8">
          <div className="section-label">How are you playing?</div>
          <div className="mode-toggle">
            <button
              className={`mode-btn ${mode === 'physical' ? 'active' : ''}`}
              onClick={() => setMode('physical')}
            >
              🏠 Physical
              <div style={{ fontSize: '0.75rem', fontWeight: 600, marginTop: 2, opacity: 0.8 }}>
                Walking around
              </div>
            </button>
            <button
              className={`mode-btn ${mode === 'online' ? 'active' : ''}`}
              onClick={() => setMode('online')}
            >
              📱 Online
              <div style={{ fontSize: '0.75rem', fontWeight: 600, marginTop: 2, opacity: 0.8 }}>
                Phone only
              </div>
            </button>
          </div>
        </div>
        */}

        {error && (
          <div style={{
            background: 'rgba(255,61,90,0.15)',
            border: '1px solid var(--red)',
            color: 'var(--red)',
            borderRadius: 10,
            padding: '10px 14px',
            fontSize: '0.9rem',
            fontWeight: 600,
          }}>
            {error}
          </div>
        )}

        <button
          className="btn btn-primary"
          onClick={handleJoin}
          disabled={!name.trim()}
        >
          Join the Game →
        </button>
      </div>

      {/* Admin link */}
      <div style={{ textAlign: 'center' }}>
        <button
          onClick={onAdmin}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--muted)',
            fontSize: '0.85rem',
            cursor: 'pointer',
            fontFamily: 'var(--font-body)',
            fontWeight: 600,
            textDecoration: 'underline',
          }}
        >
          🎛️ Host / Admin Panel
        </button>
      </div>
    </div>
  );
}
