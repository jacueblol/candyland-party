import { useState, useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import NameEntry   from './components/NameEntry.jsx';
import WaitingRoom from './components/WaitingRoom.jsx';
import GameScreen  from './components/GameScreen.jsx';
import AdminPanel  from './components/AdminPanel.jsx';
import WinScreen   from './components/WinScreen.jsx';

const serverUrl = import.meta.env.DEV ? 'http://localhost:3000' : '/';

export default function App() {
  const socketRef   = useRef(null);
  const [screen,    setScreen]    = useState('name');
  const [myPlayer,  setMyPlayer]  = useState(null);
  const [gameState, setGameState] = useState(null);
  const [error,     setError]     = useState('');
  const [toast,     setToast]     = useState('');
  const [adminAuthed, setAdminAuthed] = useState(false);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  }, []);

  // ── Socket setup ──────────────────────────────────────────────────────────
  useEffect(() => {
    const s = io(serverUrl, { transports: ['websocket'] });
    socketRef.current = s;

    s.on('game_state', (state) => {
      setGameState(state);
      // Update myPlayer from the authoritative state
      setMyPlayer(prev => {
        if (!prev) return prev;
        return state.players.find(p => p.id === prev.id) || prev;
      });
      // Auto-transition screens
      setScreen(prev => {
        if (state.status === 'playing'  && prev === 'waiting') return 'game';
        if (state.status === 'ended'    && prev === 'game')    return 'win';
        return prev;
      });
    });

    s.on('joined', ({ player, reconnected }) => {
      setMyPlayer(player);
      setScreen(prev => {
        if (prev === 'admin') return 'admin';
        return 'waiting';
      });
      if (reconnected) showToast('👋 Reconnected!');
    });

    s.on('join_error', (msg) => setError(msg));
    s.on('not_your_turn', () => showToast("⏳ Not your turn yet!"));
    s.on('admin_authorized', (ok) => {
      if (ok) { setAdminAuthed(true); setScreen('admin'); }
      else     setError('Wrong password');
    });

    return () => s.disconnect();
  }, [showToast]);

  // ── Actions ───────────────────────────────────────────────────────────────
  const joinGame = useCallback((name, mode) => {
    setError('');
    socketRef.current?.emit('join_game', { name, mode });
  }, []);

  const drawCard = useCallback(() => {
    if (myPlayer) socketRef.current?.emit('draw_card', { playerId: myPlayer.id });
  }, [myPlayer]);

  const adminAuth = useCallback((password) => {
    setError('');
    socketRef.current?.emit('admin_auth', { password });
  }, []);

  const goAdmin = useCallback(() => {
    setError('');
    setScreen('admin');
  }, []);

  const goBack = useCallback(() => {
    setScreen(myPlayer ? 'waiting' : 'name');
  }, [myPlayer]);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="app">
      {toast && <div className="toast">{toast}</div>}

      {screen === 'name' &&
        <NameEntry onJoin={joinGame} error={error} onAdmin={goAdmin} />}

      {screen === 'waiting' &&
        <WaitingRoom gameState={gameState} myPlayer={myPlayer} onAdmin={goAdmin} />}

      {screen === 'game' &&
        <GameScreen gameState={gameState} myPlayer={myPlayer} onDraw={drawCard} />}

      {screen === 'win' &&
        <WinScreen gameState={gameState} myPlayer={myPlayer} />}

      {screen === 'admin' &&
        <AdminPanel
          gameState={gameState}
          socket={socketRef.current}
          authed={adminAuthed}
          onAuth={adminAuth}
          error={error}
          onBack={goBack}
        />}
    </div>
  );
}
