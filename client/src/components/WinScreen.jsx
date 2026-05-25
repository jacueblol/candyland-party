export default function WinScreen({ gameState, myPlayer }) {
  if (!gameState) return null;
  const winner = gameState.players.find(p => p.id === gameState.winner);
  const iWon = winner?.id === myPlayer?.id;
  const sorted = [...(gameState.players || [])].sort((a, b) => b.position - a.position);

  return (
    <div className="screen gap-20" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
      <div style={{ paddingTop: 24 }}>
        <div style={{ fontSize: '4rem', marginBottom: 8 }}>
          {iWon ? '🏆' : '🏰'}
        </div>
        <div className="title">
          {iWon ? 'You Won!' : `${winner?.name} Won!`}
        </div>
        <div className="subtitle" style={{ marginTop: 6 }}>
          {iWon
            ? 'You made it to Candy Castle first! 🍬'
            : `${winner?.name} reached Candy Castle first!`}
        </div>
      </div>

      {winner && (
        <div className="card" style={{ width: '100%', border: '2px solid var(--accent)', background: 'rgba(255,214,10,0.08)' }}>
          <div style={{ fontSize: '3rem', marginBottom: 4 }}>{winner.avatar}</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', color: 'var(--accent)' }}>
            {winner.name}
          </div>
          <div className="subtitle">🏰 Candy Castle — Space {gameState.board?.endPosition}</div>
        </div>
      )}

      {/* Final standings */}
      <div className="gap-12" style={{ width: '100%', textAlign: 'left' }}>
        <div className="section-label">Final Standings</div>
        <div className="gap-8">
          {sorted.map((p, i) => (
            <div key={p.id} className="player-row" style={i === 0 ? { border: '2px solid var(--accent)', background: 'rgba(255,214,10,0.08)' } : {}}>
              <div style={{ fontWeight: 800, width: 24, textAlign: 'center', color: i === 0 ? 'var(--accent)' : 'var(--muted)' }}>
                {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i+1}`}
              </div>
              <div className="player-avatar" style={{ fontSize: '1.4rem' }}>{p.avatar}</div>
              <div className="player-name">{p.name}</div>
              <div className="position-badge">Space {p.position}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="subtitle" style={{ fontSize: '0.85rem' }}>
        The host can reset the game for another round!
      </div>
    </div>
  );
}
