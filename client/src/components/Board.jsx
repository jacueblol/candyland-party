const COLOR_HEX = {
  red:    '#ff3d5a',
  purple: '#b44df7',
  yellow: '#ffd60a',
  blue:   '#4cc9f0',
  orange: '#ff8c42',
  green:  '#50fa7b',
};

export default function Board({ board, players = [] }) {
  if (!board) return null;
  const { endPosition, specialLocations = [], licoricePositions = [], colors = [] } = board;
  const licoriceSet = new Set(licoricePositions);
  const specialByPos = {};
  specialLocations.forEach(s => { specialByPos[s.position] = s; });

  const byPos = {};
  players.forEach(p => {
    if (!byPos[p.position]) byPos[p.position] = [];
    byPos[p.position].push(p);
  });

  return (
    <div>
      <div className="section-label">Board</div>
      <div className="board-track">
        {Array.from({ length: endPosition + 1 }, (_, i) => {
          const isStart  = i === 0;
          const isEnd    = i === endPosition;
          const color    = !isStart && !isEnd ? colors[(i - 1) % colors.length] : null;
          const isLicorice = licoriceSet.has(i);
          const special  = specialByPos[i];
          const here     = byPos[i] || [];

          const bg = isStart ? 'rgba(255,255,255,0.2)'
                   : isEnd   ? '#ffd60a'
                   : color   ? COLOR_HEX[color] + (special ? '' : '99')
                   : '#333';

          let emoji = null;
          if (!special && !isLicorice && !isEnd) emoji = null;
          else if (special)    emoji = special.emoji;
          else if (isLicorice) emoji = '🍫';
          else if (isEnd)      emoji = '🏰';

          return (
            <div
              key={i}
              className={`board-space ${isLicorice ? 'licorice' : ''} ${here.length ? 'has-players' : ''}`}
              style={{ background: bg, border: special ? '2px solid white' : 'none' }}
              title={special ? special.label : isLicorice ? 'Licorice!' : isEnd ? 'Candy Castle' : ''}
            >
              {here.length > 0
                ? <span className="space-emoji-badge">{here.length === 1 ? here[0].avatar : here.length}</span>
                : emoji ? <span className="space-emoji-badge">{emoji}</span> : null}
            </div>
          );
        })}
      </div>
      <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
        {specialLocations.map(s => (
          <div key={s.id} style={{ fontSize: '0.7rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 3 }}>
            {s.emoji} <span>{s.label}</span>
          </div>
        ))}
        <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>🍫 Licorice (skip)</div>
      </div>
    </div>
  );
}
