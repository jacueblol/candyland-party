import { useState, useEffect } from 'react';
import Board from './Board.jsx';

export default function AdminPanel({ gameState, socket, authed, onAuth, error, onBack }) {
  const [password, setPassword] = useState('');
  const [qrSrc, setQrSrc] = useState('');
  const [moveTarget, setMoveTarget] = useState({});
  const [newPlayerName, setNewPlayerName] = useState('');
  // MODE SELECTION disabled — hardcoded to 'online' until game format is decided.
  // To re-enable: restore useState('physical') and uncomment the mode-toggle block below.
  const selectedMode = 'online';

  // Generate QR code using qrserver API fallback or qrcode library
  useEffect(() => {
    if (!authed) return;
    const url = window.location.origin;
    // Use the free qrserver.com API (works offline on LAN if the phone can reach the server)
    // For true offline, install the `qrcode` npm package and import it.
    try {
      import('qrcode').then(QRCode => {
        QRCode.default.toDataURL(url, { width: 180, margin: 2 }).then(setQrSrc).catch(() => {});
      }).catch(() => {
        setQrSrc(`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(url)}`);
      });
    } catch {
      setQrSrc(`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(url)}`);
    }
  }, [authed]);

  function emit(event, data) { socket?.emit(event, data); }

  if (!authed) {
    return (
      <div className="screen gap-24" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '100%' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2.5rem' }}>🎛️</div>
          <div className="title" style={{ fontSize: '1.8rem', marginTop: 8 }}>Admin Panel</div>
          <div className="subtitle" style={{ marginTop: 4 }}>Enter the host password</div>
        </div>

        <div className="gap-12">
          <input
            className="input"
            type="password"
            placeholder="Password..."
            value={password}
            onChange={e => setPassword(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && onAuth(password)}
            autoFocus
          />
          {error && (
            <div style={{ color: 'var(--red)', fontWeight: 700, textAlign: 'center', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}
          <button className="btn btn-primary" onClick={() => onAuth(password)} disabled={!password}>
            Unlock Admin →
          </button>
          <button className="btn btn-ghost" onClick={onBack}>← Back</button>
        </div>
      </div>
    );
  }

  const players = gameState?.players || [];
  const status  = gameState?.status || 'lobby';
  const mode    = gameState?.mode;
  const networkUrl = window.location.origin;

  return (
    <div className="screen gap-20">
      {/* Header */}
      <div className="admin-header">
        <div>
          <div className="title" style={{ fontSize: '1.5rem' }}>🎛️ Admin</div>
          <div className="subtitle" style={{ fontSize: '0.8rem' }}>
            Status: <strong style={{ color: status === 'playing' ? 'var(--green)' : status === 'ended' ? 'var(--accent)' : 'var(--muted)' }}>{status}</strong>
            {mode && <> · Mode: <strong>{mode}</strong></>}
          </div>
        </div>
        <button className="btn btn-ghost btn-sm" style={{ width: 'auto' }} onClick={onBack}>← Back</button>
      </div>

      {/* QR code */}
      <div className="card" style={{ textAlign: 'center' }}>
        <div className="section-label" style={{ marginBottom: 8 }}>Share this with players</div>
        {qrSrc && <img src={qrSrc} alt="QR Code" className="qr-img" style={{ display: 'block', margin: '0 auto 10px' }} />}
        <div style={{
          background: 'var(--surface2)',
          border: '1px solid var(--border)',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: '0.85rem',
          fontWeight: 700,
          wordBreak: 'break-all',
          color: 'var(--accent)',
        }}>
          {networkUrl}
        </div>
        <div className="subtitle" style={{ marginTop: 6, fontSize: '0.78rem' }}>
          Players must be on the same WiFi network
        </div>
      </div>

      {/* Game controls */}
      <div className="gap-12">
        <div className="section-label">Game Controls</div>

        {status === 'lobby' || status === 'ended' ? (
          <>
            {/* MODE TOGGLE — disabled until game format is decided.
                To re-enable: change selectedMode back to useState('physical') above,
                and uncomment this block.
            <div className="mode-toggle">
              <button className={`mode-btn ${selectedMode === 'physical' ? 'active' : ''}`} onClick={() => setSelectedMode('physical')}>
                🏠 Physical
              </button>
              <button className={`mode-btn ${selectedMode === 'online' ? 'active' : ''}`} onClick={() => setSelectedMode('online')}>
                📱 Online
              </button>
            </div>
            */}
            <button
              className="btn btn-primary"
              onClick={() => emit('admin_start_game', { mode: selectedMode })}
              disabled={players.length < 1}
            >
              ▶ Start Game ({selectedMode} mode)
            </button>
          </>
        ) : (
          <div className="card-sm" style={{ color: 'var(--green)', fontWeight: 700, textAlign: 'center' }}>
            ● Game in progress ({mode} mode)
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button className="btn btn-ghost" onClick={() => { if (confirm('Reset positions? Players stay.')) emit('admin_reset'); }}>
            🔄 Reset Board
          </button>
          <button className="btn btn-danger" style={{ background: 'rgba(255,61,90,0.2)', color: 'var(--red)', border: '1px solid var(--red)' }}
            onClick={() => { if (confirm('Remove ALL players and reset?')) emit('admin_full_reset'); }}>
            💀 Full Reset
          </button>
        </div>
      </div>

      {/* Add player manually */}
      <div className="gap-8">
        <div className="section-label">Add player manually</div>
        <div className="row" style={{ gap: 8 }}>
          <input
            className="input"
            placeholder="Player name..."
            value={newPlayerName}
            onChange={e => setNewPlayerName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && newPlayerName.trim()) { emit('admin_add_player', { name: newPlayerName.trim() }); setNewPlayerName(''); }}}
            style={{ flex: 1 }}
          />
          <button
            className="btn btn-primary btn-sm"
            style={{ width: 'auto', flexShrink: 0, padding: '14px 18px' }}
            onClick={() => { if (newPlayerName.trim()) { emit('admin_add_player', { name: newPlayerName.trim() }); setNewPlayerName(''); }}}
            disabled={!newPlayerName.trim()}
          >
            Add
          </button>
        </div>
      </div>

      {/* Player management */}
      <div className="gap-12">
        <div className="section-label">Players ({players.length})</div>
        {players.length === 0 && (
          <div className="card-sm" style={{ color: 'var(--muted)', textAlign: 'center' }}>No players yet</div>
        )}
        <div className="gap-8">
          {players.map(p => (
            <div key={p.id} className="card-sm gap-8">
              {/* Player info row */}
              <div className="row" style={{ gap: 8 }}>
                <span style={{ fontSize: '1.4rem' }}>{p.avatar}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.name}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span>Space {p.position}</span>
                    {p.skipNextTurn && <span style={{ color: 'var(--red)' }}>🍫 stuck</span>}
                    {!p.connected && <span>🔴 offline</span>}
                  </div>
                </div>
                <button
                  className="btn btn-sm"
                  style={{ width: 'auto', background: 'rgba(255,61,90,0.15)', color: 'var(--red)', border: '1px solid var(--red)', padding: '6px 10px' }}
                  onClick={() => { if (confirm(`Kick ${p.name}?`)) emit('admin_kick', { playerId: p.id }); }}
                >
                  Kick
                </button>
              </div>

              {/* Move player row */}
              <div className="row" style={{ gap: 6 }}>
                <span style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 700, flexShrink: 0 }}>Move to:</span>
                <input
                  className="input"
                  type="number"
                  min="0"
                  max={gameState?.board?.endPosition || 134}
                  placeholder="space #"
                  value={moveTarget[p.id] ?? ''}
                  onChange={e => setMoveTarget(prev => ({ ...prev, [p.id]: e.target.value }))}
                  style={{ flex: 1, padding: '8px 10px', fontSize: '0.85rem' }}
                />
                <button
                  className="btn btn-sm btn-ghost"
                  style={{ width: 'auto', padding: '8px 12px' }}
                  onClick={() => {
                    const pos = parseInt(moveTarget[p.id]);
                    if (!isNaN(pos)) { emit('admin_move_player', { playerId: p.id, position: pos }); }
                  }}
                >
                  Go
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Board view */}
      <div className="gap-8">
        <div className="section-label">Board</div>
        <Board players={players} board={gameState?.board} />
      </div>

      {/* Game log */}
      <div className="gap-8">
        <div className="section-label">Game Log</div>
        {(!gameState?.log || gameState.log.length === 0) ? (
          <div className="card-sm" style={{ color: 'var(--muted)', textAlign: 'center' }}>No activity yet</div>
        ) : (
          <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
            {gameState.log.map((entry, i) => (
              <div key={i} style={{
                fontSize: '0.8rem', display: 'flex', gap: 8, alignItems: 'baseline',
                padding: '4px 0', borderBottom: '1px solid var(--border)',
              }}>
                <span style={{ color: 'var(--muted)', flexShrink: 0, fontSize: '0.68rem' }}>{entry.time}</span>
                <span>{entry.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Instructions */}
      <div className="card-sm" style={{ color: 'var(--muted)', fontSize: '0.82rem', lineHeight: 1.6 }}>
        Set the password via the <code>ADMIN_PASSWORD</code> environment variable before starting the server.
      </div>
    </div>
  );
}
