import { useState, useEffect } from 'react';
import Board from './Board.jsx';

const COLOR_HEX = {
  red:    '#ff3d5a',
  purple: '#b44df7',
  yellow: '#ffd60a',
  blue:   '#4cc9f0',
  orange: '#ff8c42',
  green:  '#50fa7b',
};

const COLOR_LABEL = {
  red:    'RED',
  purple: 'PURPLE',
  yellow: 'YELLOW',
  blue:   'BLUE',
  orange: 'ORANGE',
  green:  'GREEN',
};

// ── Card Display ──────────────────────────────────────────────────────────────
function CardReveal({ card, isPhysical }) {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setFlipped(false);
    if (card) {
      const t = setTimeout(() => setFlipped(true), 80);
      return () => clearTimeout(t);
    }
  }, [card]);

  if (!card) return null;

  let emoji = '🎴';
  let label = '';
  let sublabel = '';
  let bgColor = 'var(--surface2)';
  let borderColor = 'var(--border)';

  if (card.type === 'single' || card.type === 'double') {
    emoji = card.type === 'double' ? '✌️' : '☝️';
    label = `${card.type === 'double' ? 'DOUBLE ' : ''}${COLOR_LABEL[card.color] || card.color}`;
    bgColor = COLOR_HEX[card.color] + '22';
    borderColor = COLOR_HEX[card.color];
    if (isPhysical) {
      sublabel = card.type === 'double'
        ? `Walk to the 2nd ${COLOR_LABEL[card.color]} sticker ahead`
        : `Walk to the next ${COLOR_LABEL[card.color]} sticker`;
    } else {
      sublabel = card.type === 'double'
        ? `Move forward 2 ${COLOR_LABEL[card.color]} spaces`
        : `Move forward to ${COLOR_LABEL[card.color]}`;
    }
  } else if (card.type === 'location') {
    emoji = card.emoji;
    label = card.label;
    sublabel = card.description || (isPhysical ? `Go to ${card.label}!` : `Jump to ${card.label}!`);
    bgColor = 'rgba(255,214,10,0.15)';
    borderColor = 'var(--accent)';
  } else if (card.type === 'skip') {
    emoji = '🍫';
    label = 'STUCK!';
    sublabel = 'You were stuck on Licorice. Skipping your turn.';
    bgColor = 'rgba(255,61,90,0.15)';
    borderColor = 'var(--red)';
  }

  return (
    <div className="card-reveal">
      <div className={`card-inner ${flipped ? 'flipped' : ''}`}>
        <div className="card-face card-back">
          <span style={{ fontSize: '2rem' }}>🎴</span>
          <span style={{ color: 'var(--muted)', fontSize: '0.85rem', fontWeight: 700 }}>Your card...</span>
        </div>
        <div className="card-face card-front" style={{ background: bgColor, border: `2px solid ${borderColor}` }}>
          <span className="card-emoji">{emoji}</span>
          <span className="card-label" style={{ color: borderColor }}>{label}</span>
          {sublabel && <span className="card-sublabel">{sublabel}</span>}
        </div>
      </div>
    </div>
  );
}

// ── Main Game Screen ──────────────────────────────────────────────────────────
export default function GameScreen({ gameState, myPlayer, onDraw }) {
  if (!gameState || !myPlayer) return null;

  const { players, board, mode, currentPlayerIndex } = gameState;
  const isPhysical = mode === 'physical';
  const isOnline   = mode === 'online';

  const myIndex       = players.findIndex(p => p.id === myPlayer.id);
  const isMyTurn      = isOnline ? myIndex === currentPlayerIndex : true;
  const currentPlayer = players[currentPlayerIndex];
  const myPos         = myPlayer?.position ?? 0;
  const endPos        = board?.endPosition ?? 134;
  const progressPct   = (myPos / endPos) * 100;

  return (
    <div className="screen gap-16">

      {/* Turn banner (online only) */}
      {isOnline && (
        <div className="card-sm" style={{
          background: isMyTurn ? 'rgba(255,214,10,0.12)' : 'rgba(0,0,0,0.2)',
          border: `1px solid ${isMyTurn ? 'var(--accent)' : 'var(--border)'}`,
          textAlign: 'center',
          fontWeight: 700,
        }}>
          {isMyTurn
            ? '⭐ It\'s YOUR turn!'
            : `⏳ ${currentPlayer?.name}'s turn`}
        </div>
      )}

      {/* My position */}
      <div className="card">
        <div className="section-label" style={{ marginBottom: 8 }}>Your position</div>
        <div className="row" style={{ gap: 10, marginBottom: 10 }}>
          <span style={{ fontSize: '2rem' }}>{myPlayer.avatar}</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: '1.05rem' }}>{myPlayer.name}</div>
            <div className="subtitle" style={{ fontSize: '0.8rem' }}>
              Space {myPos} of {endPos}
              {myPlayer.skipNextTurn && <span className="licorice-badge" style={{ marginLeft: 8 }}>🍫 Stuck!</span>}
            </div>
          </div>
          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--accent)' }}>
            {Math.round(progressPct)}%
          </div>
        </div>
        <div className="progress-bar-track">
          <div
            className="progress-bar-fill"
            style={{ width: `${progressPct}%`, background: myPlayer.color }}
          />
        </div>
      </div>

      {/* Draw card button */}
      {myPlayer.skipNextTurn ? (
        <button className="btn btn-primary draw-btn" onClick={onDraw} disabled={isOnline && !isMyTurn}>
          🍫 Skip Turn (Licorice)
        </button>
      ) : (
        <button
          className="btn btn-primary draw-btn"
          onClick={onDraw}
          disabled={isOnline && !isMyTurn}
        >
          {isOnline && !isMyTurn ? '⏳ Waiting...' : '🎴 Draw a Card!'}
        </button>
      )}

      {/* Last card */}
      {myPlayer.lastCard && (
        <div className="gap-8">
          <div className="section-label">Last card drawn</div>
          <CardReveal card={myPlayer.lastCard} isPhysical={isPhysical} />
        </div>
      )}

      {/* Board */}
      <Board board={board} players={players} />

      {/* All players */}
      <div className="gap-12">
        <div className="section-label">All players</div>
        <div className="gap-8">
          {[...players]
            .sort((a, b) => b.position - a.position)
            .map((p, rank) => {
              const pct = (p.position / endPos) * 100;
              const isCurrentTurn = isOnline && players.indexOf(p) === currentPlayerIndex;
              return (
                <div
                  key={p.id}
                  className={`player-row ${isCurrentTurn ? 'current-turn' : ''} ${p.id === myPlayer.id ? 'is-me' : ''}`}
                >
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)', width: 18, textAlign: 'center', fontWeight: 700 }}>
                    {rank + 1}
                  </div>
                  <div className="player-avatar" style={{ fontSize: '1.3rem', width: 28, height: 28 }}>
                    {p.avatar}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="row" style={{ gap: 6 }}>
                      <span className="player-name" style={{ fontSize: '0.88rem' }}>{p.name}</span>
                      {p.skipNextTurn && <span style={{ fontSize: '0.7rem' }}>🍫</span>}
                      {isCurrentTurn && <span style={{ fontSize: '0.7rem', color: 'var(--accent)', fontWeight: 700 }}>▶</span>}
                    </div>
                    <div className="progress-bar-track" style={{ marginTop: 4 }}>
                      <div className="progress-bar-fill" style={{ width: `${pct}%`, background: p.color }} />
                    </div>
                  </div>
                  <div className="position-badge">{p.position}</div>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
