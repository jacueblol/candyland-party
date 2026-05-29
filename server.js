const fs = require('fs');
const crypto = require('crypto');

if (!fs.existsSync('.env')) {
  const generated = crypto.randomBytes(10).toString('hex');
  fs.writeFileSync('.env', `ADMIN_PASSWORD=${generated}\nPORT=3000\n`);
  console.log(`\n🔑  No .env found — created one with a generated password: ${generated}`);
  console.log(`    You can change it anytime by editing .env\n`);
}

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');
const config = require('./board.json');

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
if (!ADMIN_PASSWORD) {
  console.error('ERROR: ADMIN_PASSWORD environment variable is required');
  process.exit(1);
}
const PORT = process.env.PORT || 3000;

// ─── Board Generation ─────────────────────────────────────────────────────────
function generateBoard() {
  const colorMap = {};
  config.colors.forEach(c => (colorMap[c] = []));
  const specialByPos = {};
  config.specialLocations.forEach(loc => (specialByPos[loc.position] = loc));
  const licoriceSet = new Set(config.licoricePositions);
  const spaces = [{ index: 0, type: 'start', label: 'Start' }];

  for (let i = 1; i < config.endPosition; i++) {
    const color = config.colors[(i - 1) % config.colors.length];
    colorMap[color].push(i);
    spaces.push({
      index: i,
      type: 'color',
      color,
      licorice: licoriceSet.has(i),
      specialLocation: specialByPos[i] || null,
    });
  }
  spaces.push({ index: config.endPosition, type: 'end', label: 'Candy Castle', emoji: '🏰' });
  return { spaces, colorMap };
}

const { colorMap: COLOR_MAP } = generateBoard();

// ─── Deck ─────────────────────────────────────────────────────────────────────
function generateDeck() {
  const deck = [];
  config.colors.forEach(color => {
    for (let i = 0; i < config.cardCounts.singlePerColor; i++) deck.push({ type: 'single', color });
    for (let i = 0; i < config.cardCounts.doublePerColor; i++) deck.push({ type: 'double', color });
  });
  config.specialLocations.forEach(loc =>
    deck.push({ type: 'location', locationId: loc.id, label: loc.label, emoji: loc.emoji, position: loc.position, description: loc.description })
  );
  return shuffle(deck);
}

function shuffle(arr) {
  const d = [...arr];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

// ─── Game State ───────────────────────────────────────────────────────────────
const PLAYER_AVATARS = ['🐱','🐶','🐰','🦊','🐻','🐼','🐸','🐧','🦄','🐮','🦋','🐯'];
const PLAYER_COLORS = ['#ff3d5a','#b44df7','#ffd60a','#4cc9f0','#ff8c42','#50fa7b','#ff79c6','#8be9fd','#f1fa8c','#bd93f9'];

let gameState = {
  mode: null,
  status: 'lobby',
  players: [],
  deck: generateDeck(),
  deckIndex: 0,
  currentPlayerIndex: 0,
  winner: null,
  log: [],
};

function addLog(message) {
  const time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  gameState.log.unshift({ time, message });
  if (gameState.log.length > 200) gameState.log.length = 200;
}

// ─── Player Utils ─────────────────────────────────────────────────────────────
function normalizeName(name) {
  return name.toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9]/g, '');
}

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
  return dp[m][n];
}

function findExistingPlayer(name) {
  const norm = normalizeName(name);
  return (
    gameState.players.find(p => p.normalizedName === norm) ||
    gameState.players.find(p => levenshtein(p.normalizedName, norm) <= 2) ||
    null
  );
}

// ─── Game Logic ───────────────────────────────────────────────────────────────
function peekCard() {
  if (gameState.deckIndex >= gameState.deck.length) {
    gameState.deck = generateDeck();
    gameState.deckIndex = 0;
  }
  return gameState.deck[gameState.deckIndex++];
}

function resolveMove(player, card) {
  if (card.type === 'location') return card.position;
  const spaces = COLOR_MAP[card.color] || [];
  const ahead = spaces.filter(i => i > player.position);
  if (card.type === 'single') return ahead.length > 0 ? ahead[0] : config.endPosition;
  if (card.type === 'double') {
    if (ahead.length >= 2) return ahead[1];
    if (ahead.length === 1) return config.endPosition;
    return config.endPosition;
  }
  return player.position;
}

// ─── Broadcast ────────────────────────────────────────────────────────────────
function boardMeta() {
  return {
    totalSpaces: config.endPosition + 1,
    endPosition: config.endPosition,
    specialLocations: config.specialLocations,
    licoricePositions: config.licoricePositions,
    colors: config.colors,
    boardName: config.name,
  };
}

function broadcast() {
  io.emit('game_state', {
    mode: gameState.mode,
    status: gameState.status,
    players: gameState.players,
    currentPlayerIndex: gameState.currentPlayerIndex,
    winner: gameState.winner,
    deckRemaining: gameState.deck.length - gameState.deckIndex,
    board: boardMeta(),
    log: gameState.log,
  });
}

// ─── Socket.io ────────────────────────────────────────────────────────────────
io.on('connection', socket => {
  // Send current state immediately
  socket.emit('game_state', {
    mode: gameState.mode,
    status: gameState.status,
    players: gameState.players,
    currentPlayerIndex: gameState.currentPlayerIndex,
    winner: gameState.winner,
    deckRemaining: gameState.deck.length - gameState.deckIndex,
    board: boardMeta(),
    log: gameState.log,
  });

  // ── Join ──
  socket.on('join_game', ({ name, mode }) => {
    if (!name || name.trim().length < 1) {
      socket.emit('join_error', 'Name cannot be empty.');
      return;
    }

    const existing = findExistingPlayer(name);
    if (existing) {
      existing.socketId = socket.id;
      existing.id = socket.id;
      existing.connected = true;
      addLog(`🔄 ${existing.name} reconnected`);
      socket.emit('joined', { player: existing, reconnected: true });
      broadcast();
      return;
    }

    if (gameState.status === 'playing' && gameState.mode === 'online') {
      socket.emit('join_error', 'Game is in progress. Ask the host to add you.');
      return;
    }

    if (mode && !gameState.mode) gameState.mode = mode;

    const idx = gameState.players.length;
    const player = {
      id: socket.id,
      socketId: socket.id,
      name: name.trim(),
      normalizedName: normalizeName(name),
      position: 0,
      color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
      avatar: PLAYER_AVATARS[idx % PLAYER_AVATARS.length],
      skipNextTurn: false,
      connected: true,
      lastCard: null,
    };

    gameState.players.push(player);
    addLog(`${player.avatar} ${player.name} joined`);
    socket.emit('joined', { player, reconnected: false });
    broadcast();
  });

  // ── Draw Card ──
  socket.on('draw_card', ({ playerId }) => {
    if (gameState.status !== 'playing') return;

    const playerIndex = gameState.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return;

    // Enforce turn order in online mode
    if (gameState.mode === 'online' && playerIndex !== gameState.currentPlayerIndex) {
      socket.emit('not_your_turn');
      return;
    }

    const player = gameState.players[playerIndex];

    // Licorice skip
    if (player.skipNextTurn) {
      player.skipNextTurn = false;
      player.lastCard = { type: 'skip', label: 'Stuck on Licorice! Skip your turn.' };
      addLog(`🍫 ${player.name} is stuck on licorice — skips their turn`);
      if (gameState.mode === 'online')
        gameState.currentPlayerIndex = (gameState.currentPlayerIndex + 1) % gameState.players.length;
      broadcast();
      return;
    }

    const card = peekCard();
    const newPos = Math.min(resolveMove(player, card), config.endPosition);
    player.position = newPos;
    player.lastCard = card;

    const cardDesc = card.type === 'location'
      ? `${card.emoji} ${card.label}`
      : `${card.type === 'double' ? 'double ' : ''}${card.color}`;
    addLog(`${player.avatar} ${player.name} drew ${cardDesc} → space ${newPos}`);

    if (config.licoricePositions.includes(newPos)) {
      player.skipNextTurn = true;
      addLog(`🍫 ${player.name} landed on licorice!`);
    }

    if (newPos >= config.endPosition) {
      gameState.status = 'ended';
      gameState.winner = player.id;
      addLog(`🏆 ${player.name} wins! Reached Candy Castle! 🏰`);
    } else if (gameState.mode === 'online') {
      gameState.currentPlayerIndex = (gameState.currentPlayerIndex + 1) % gameState.players.length;
    }

    broadcast();
  });

  // ── Admin Auth ──
  socket.on('admin_auth', ({ password }) => {
    if (password === ADMIN_PASSWORD) {
      socket.join('admin');
      socket.emit('admin_authorized', true);
    } else {
      socket.emit('admin_authorized', false);
    }
  });

  // ── Admin Actions ──
  socket.on('admin_start_game', ({ mode }) => {
    if (!socket.rooms.has('admin') || gameState.players.length < 1) return;
    gameState.status = 'playing';
    gameState.mode = mode || gameState.mode || 'online';
    gameState.currentPlayerIndex = 0;
    addLog(`▶ Game started`);
    broadcast();
  });

  socket.on('admin_reset', () => {
    if (!socket.rooms.has('admin')) return;
    addLog('🔄 Board reset');
    gameState = {
      mode: null,
      status: 'lobby',
      players: gameState.players.map(p => ({ ...p, position: 0, skipNextTurn: false, lastCard: null })),
      deck: generateDeck(),
      deckIndex: 0,
      currentPlayerIndex: 0,
      winner: null,
      log: gameState.log,
    };
    broadcast();
  });

  socket.on('admin_full_reset', () => {
    if (!socket.rooms.has('admin')) return;
    gameState = {
      mode: null,
      status: 'lobby',
      players: [],
      deck: generateDeck(),
      deckIndex: 0,
      currentPlayerIndex: 0,
      winner: null,
      log: [],
    };
    broadcast();
  });

  socket.on('admin_kick', ({ playerId }) => {
    if (!socket.rooms.has('admin')) return;
    const kicked = gameState.players.find(p => p.id === playerId);
    if (kicked) addLog(`👢 ${kicked.name} was kicked`);
    gameState.players = gameState.players.filter(p => p.id !== playerId);
    if (gameState.currentPlayerIndex >= gameState.players.length)
      gameState.currentPlayerIndex = 0;
    broadcast();
  });

  socket.on('admin_move_player', ({ playerId, position }) => {
    if (!socket.rooms.has('admin')) return;
    const p = gameState.players.find(pl => pl.id === playerId);
    if (p) {
      p.position = Math.max(0, Math.min(Number(position), config.endPosition));
      addLog(`📍 Admin moved ${p.name} to space ${p.position}`);
    }
    broadcast();
  });

  socket.on('admin_set_mode', ({ mode }) => {
    if (!socket.rooms.has('admin')) return;
    gameState.mode = mode;
    broadcast();
  });

  socket.on('admin_add_player', ({ name }) => {
    if (!socket.rooms.has('admin') || !name) return;
    addLog(`➕ ${name.trim()} added by admin`);
    const idx = gameState.players.length;
    gameState.players.push({
      id: 'admin-added-' + Date.now(),
      socketId: null,
      name: name.trim(),
      normalizedName: normalizeName(name),
      position: 0,
      color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
      avatar: PLAYER_AVATARS[idx % PLAYER_AVATARS.length],
      skipNextTurn: false,
      connected: false,
      lastCard: null,
    });
    broadcast();
  });

  socket.on('disconnect', () => {
    const p = gameState.players.find(pl => pl.socketId === socket.id);
    if (p) p.connected = false;
    broadcast();
  });
});

// ─── Static Files ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'client', 'dist')));
app.get('*', (req, res) =>
  res.sendFile(path.join(__dirname, 'client', 'dist', 'index.html'))
);

// ─── Start ────────────────────────────────────────────────────────────────────
httpServer.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  let localIp = 'localhost';
  for (const ifaces of Object.values(nets)) {
    for (const iface of ifaces) {
      if (iface.family === 'IPv4' && !iface.internal) {
        localIp = iface.address;
        break;
      }
    }
  }
  console.log('\n🍬  Candy Land Party Server\n');
  console.log(`   Local:   http://localhost:${PORT}`);
  console.log(`   Network: http://${localIp}:${PORT}  ← scan this as a QR code!\n`);
  console.log(`   Admin password: ${ADMIN_PASSWORD}`);
  console.log(`   (Change it in .env)\n`);
});
