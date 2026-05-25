export default function WaitingRoom({ gameState, myPlayer, onAdmin }) {
  const players = gameState?.players || [];
  const mode = gameState?.mode;

  return (
    <div className="screen gap-20">
      {/* Header */}
      <div style={{ textAlign: 'center', paddingTop: 12 }}>
        <div style={{ fontSize: '2.5rem' }}>⏳</div>
        <div className="title" style={{ fontSize: '1.8rem', marginTop: 6 }}>
          Waiting for host
        </div>
        <div className="subtitle" style={{ marginTop: 4 }}>
          The game will start when the host is ready
        </div>
      </div>

      {/* Your player card */}
      {myPlayer && (
        <div className="card" style={{ border: '2px solid var(--blue)', background: 'rgba(76,201,240,0.07)' }}>
          <div className="section-label" style={{ marginBottom: 6 }}>You</div>
          <div className="row gap-8">
            <div className="player-avatar" style={{ fontSize: '2rem' }}>{myPlayer.avatar}</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>{myPlayer.name}</div>
              <div className="subtitle" style={{ fontSize: '0.82rem' }}>
                {mode === 'physical' ? '🏠 Physical mode' : mode === 'online' ? '📱 Online mode' : 'Waiting for mode...'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Player list */}
      <div className="gap-12">
        <div className="section-label">Players joined ({players.length})</div>
        <div className="gap-8">
          {players.length === 0 && (
            <div className="card-sm" style={{ color: 'var(--muted)', textAlign: 'center', padding: 20 }}>
              No one here yet...
            </div>
          )}
          {players.map(p => (
            <div key={p.id} className={`player-row ${p.id === myPlayer?.id ? 'is-me' : ''}`}>
              <div className="player-avatar">{p.avatar}</div>
              <div className="player-name">{p.name}</div>
              {p.id === myPlayer?.id && (
                <span style={{ fontSize: '0.75rem', color: 'var(--blue)', fontWeight: 700 }}>YOU</span>
              )}
              {!p.connected && (
                <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>offline</span>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tip */}
      <div className="card-sm" style={{ color: 'var(--muted)', fontSize: '0.85rem', lineHeight: 1.5 }}>
        💡 Share the QR code or URL with other players so they can join on their phones.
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
          🎛️ Go to Admin Panel
        </button>
      </div>
    </div>
  );
}
