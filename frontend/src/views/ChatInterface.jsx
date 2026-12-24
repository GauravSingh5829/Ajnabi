import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import { Gamepad2, Shield, X, Repeat, Flag, ArrowLeft } from 'lucide-react';

// Components
import { LobbyScreen } from './LobbyScreen';
import { PixelPal, getPalIndexFromSeed, getRandomToon, getToonFromSeed } from '../components/PixelPal';
import { SwipeableMessage } from '../components/SwipeableMessage';
import { GameBoard } from '../components/games/GameBoard';
import { ChessBoardGame } from '../components/games/ChessBoardGame';
import { ReactionBoard } from '../components/games/ReactionBoard';

// Win logic checks
import { checkTicTacToeWinner, checkConnect4Winner, checkDotsBoxesWinner } from '../components/games/winLogic';

const CITIES = ['karachi', 'lagos', 'tokyo', 'mumbai', 'london', 'berlin', 'seoul', 'cairo', 'toronto', 'manila'];

const ICEBREAKERS = [
    "what's an unpopular food opinion you'll defend forever?",
    "if you could teleport anywhere for 1 hour right now, where?",
    "what song has been stuck in your head lately?",
    "morning person or 3am overthinker?",
    "what's the best movie or series you watched recently?",
    "cats, dogs, or chaotic raccoons?",
    "what's a tiny thing that instantly ruins your mood?",
    "if you won $10M today, what's the very first dumb thing you'd buy?",
    "tea, coffee, or iced water at 2am?",
    "what's a skill you wish you could download into your brain?",
];

const QUICK_EMOJIS = ['❤️', '😂', '🔥', '👍', '😮'];
const MORE_EMOJIS = [
    '😢', '👏', '🎉', '💯', '🙏',
    '😍', '🤯', '😎', '🤣', '🥳',
    '🤝', '💀', '👀', '🙌', '✨',
    '🤡', '🥶', '😈', '🤔', '🫡',
    '😭', '😡', '🤩', '🫶', '⚡',
];

const POLL_PRESETS = [
    { question: "Would you rather...", optionA: "Never use social media again", optionB: "Never watch movies/shows again" },
    { question: "Which superpower?", optionA: "Read minds", optionB: "Turn invisible" },
    { question: "Best late-night snack?", optionA: "Instant noodles", optionB: "Ice cream" },
    { question: "Travel forever...", optionA: "Mountains & snow", optionB: "Beaches & sun" },
];

// --- SOUND UTILS ---
const playTone = (freqStart, freqEnd, vol = 0.22, dur = 0.14) => {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freqStart, now);
        osc.frequency.exponentialRampToValueAtTime(freqEnd, now + dur * 0.6);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.01);
    } catch {}
};

const playConnectSound = () => playTone(520, 880, 0.25, 0.15);
const playMessageSound = () => playTone(660, 780, 0.14, 0.1);

// --- USER ID SESSION GENERATOR ---
const getOrCreateUserId = () => {
    let id = localStorage.getItem("ajnabi_user_id");
    if (!id) {
        id = 'user_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
        localStorage.setItem("ajnabi_user_id", id);
    }
    return id;
};

const ConnectionStatusBanner = ({ isConnected, isReconnecting, show }) => {
    if (!show || (isConnected && !isReconnecting)) return null;

    return (
        <div
            className="w-full py-1.5 px-4 text-center text-xs f-px shrink-0"
            style={{
                backgroundColor: isReconnecting ? 'var(--sun)' : 'var(--coral)',
                color: 'var(--dark)',
                borderBottom: 'var(--b) solid var(--dark)',
            }}
        >
            {isReconnecting ? 'reconnecting to server...' : 'connection lost — attempting to reconnect...'}
        </div>
    );
};

const ReportModal = ({ isOpen, onClose, reportData, setReportData, onSubmit, isSending }) => {
    if (!isOpen) return null;
    return (
        <div
            className="fixed inset-0 flex items-center justify-center z-[60] p-4"
            style={{ backgroundColor: 'var(--scrim)' }}
            onClick={onClose}
        >
            <div
                className="w-full max-w-md p-6 rounded-[18px] anim-sheet"
                style={{
                    backgroundColor: 'var(--panel)',
                    border: 'var(--b) solid var(--acc-line)',
                    boxShadow: '0 6px 0 0 var(--sh)',
                }}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-4">
                    <span className="f-px" style={{ color: 'var(--acc)' }}>
                        REPORT / FEEDBACK
                    </span>
                    <button type="button" onClick={onClose} className="arc-btn px-2 py-1 text-xs">
                        ✕
                    </button>
                </div>
                <form onSubmit={onSubmit} className="flex flex-col gap-3">
                    <select
                        className="arc-select"
                        value={reportData.type}
                        onChange={(e) => setReportData({ ...reportData, type: e.target.value })}
                    >
                        <option value="Bug Report">🐛 Bug Report</option>
                        <option value="Harassment / Abuse">🚨 Harassment / Abuse</option>
                        <option value="Spam">🚫 Spam / Bot</option>
                        <option value="Feature Request">💡 Feature Request</option>
                    </select>
                    <input
                        className="arc-input"
                        placeholder="title..."
                        value={reportData.title}
                        onChange={(e) => setReportData({ ...reportData, title: e.target.value })}
                        required
                    />
                    <textarea
                        className="arc-input resize-none"
                        placeholder="describe what happened..."
                        rows={4}
                        value={reportData.description}
                        onChange={(e) => setReportData({ ...reportData, description: e.target.value })}
                        required
                    />
                    <button type="submit" disabled={isSending} className="arc-btn lime w-full py-3 mt-1">
                        {isSending ? 'sending...' : 'submit report →'}
                    </button>
                </form>
            </div>
        </div>
    );
};

const RevealCardPanel = ({ card, myUserId, onSubmit, onNext, onForceReveal, onClose }) => {
    const [answer, setAnswer] = useState('');
    if (!card) return null;
    const submittedIds = Array.isArray(card.submittedUserIds) ? card.submittedUserIds : [];
    const hasSubmitted = submittedIds.includes(myUserId);

    const handleSend = (e) => {
        e.preventDefault();
        if (!answer.trim()) return;
        onSubmit(card.id, answer.trim());
        setAnswer('');
    };

    return (
        <div
            className="shrink-0 mb-2.5 p-3.5 rounded-[14px] anim-rise"
            style={{
                backgroundColor: 'var(--panel)',
                border: 'var(--b) solid var(--acc-line)',
                boxShadow: '0 3px 0 0 var(--sh)',
            }}
        >
            <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="f-px text-[10px]" style={{ color: 'var(--acc)' }}>
                    🃏 REVEAL TOGETHER · BY {card.createdBy}
                </span>
                <div className="flex items-center gap-1.5">
                    <span className="f-mono text-[10px]" style={{ color: 'var(--dim)' }}>
                        {card.submittedCount}/{card.totalMembers} locked
                    </span>
                    <button
                        type="button"
                        onClick={onNext}
                        className="arc-btn sun px-2 py-0.5 text-[10px]"
                        title="Draw a new card"
                    >
                        🎲 next
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="arc-btn px-2 py-0.5 text-[10px]"
                        title="Close card"
                    >
                        ✕
                    </button>
                </div>
            </div>

            <div className="text-xs sm:text-sm font-bold mb-2.5" style={{ color: 'var(--ink)' }}>
                {card.prompt}
            </div>

            {card.revealed ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(card.answers || []).map((a, idx) => (
                        <div
                            key={a.userId || idx}
                            className="p-2.5 rounded-xl text-xs anim-rise"
                            style={{
                                backgroundColor: a.userId === myUserId ? 'var(--tint)' : 'var(--panel-2)',
                                border: '1.4px solid var(--acc-line)',
                                color: 'var(--ink)',
                            }}
                        >
                            <div className="f-px text-[9px] mb-1" style={{ color: 'var(--acc)' }}>
                                {a.userId === myUserId ? 'you' : a.name}
                            </div>
                            <div className="font-semibold break-words">{a.answer}</div>
                        </div>
                    ))}
                </div>
            ) : hasSubmitted ? (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs f-mono" style={{ backgroundColor: 'var(--panel-2)', border: '1.4px dashed var(--line-2)', color: 'var(--soft)' }}>
                    <span>🔒 answer locked — waiting for everyone else...</span>
                    {card.submittedCount > 0 && (
                        <button type="button" onClick={() => onForceReveal(card.id)} className="arc-btn px-2.5 py-1 text-[10px] shrink-0">
                            reveal now
                        </button>
                    )}
                </div>
            ) : (
                <form onSubmit={handleSend} className="flex items-center gap-2">
                    <input
                        type="text"
                        maxLength={240}
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        placeholder="write your answer (hidden until all submit)..."
                        className="arc-input flex-1 text-xs sm:text-sm py-2"
                        required
                    />
                    <button type="submit" disabled={!answer.trim()} className="arc-btn lime px-4 py-2 text-xs shrink-0">
                        lock 🔒
                    </button>
                </form>
            )}
        </div>
    );
};

const ToastBanner = ({ toast, onDismiss }) => {
    if (!toast) return null;
    const bg = toast.type === 'error' ? 'var(--coral)' : toast.type === 'success' ? 'var(--lime)' : 'var(--sun)';
    return (
        <div
            onClick={onDismiss}
            className="fixed bottom-5 right-5 z-[70] px-4 py-2.5 rounded-[12px] f-mono text-xs font-bold cursor-pointer anim-sheet"
            style={{
                backgroundColor: bg,
                color: 'var(--dark)',
                border: 'var(--b) solid var(--dark)',
                boxShadow: '0 4px 0 0 var(--sh)',
            }}
        >
            {toast.text}
        </div>
    );
};

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
const PROD_BACKEND_URL = import.meta.env.VITE_BACKEND_URL || window.location.origin;
const SERVER_URL = isLocal ? 'http://localhost:3001' : PROD_BACKEND_URL;
const API_URL = isLocal ? 'http://localhost:3002' : PROD_BACKEND_URL;

const DEFAULT_TITLE = 'ajnabi — meet a stranger. play a game. leave no trace 😉';

export function ChatInterface({ theme, onToggleTheme, soundEnabled = true, onToggleSound }) {
  const socketRef = useRef();
  const messagesEndRef = useRef(null);
  const isSenderRef = useRef(false);
  const roomIdRef = useRef(null);
  const statusRef = useRef('idle');
  const mySymbolRef = useRef(null);
  const [mobilePane, setMobilePane] = useState('split'); // 'split' | 'game' | 'chat'

  const [displayName, setDisplayName] = useState(
    () => localStorage.getItem("ajnabi_username") || ""
  );
  const [toon, setToon] = useState(() => {
    try {
      const saved = localStorage.getItem("ajnabi_toon");
      if (saved) return JSON.parse(saved);
    } catch {}
    return getRandomToon();
  });
  const handleChangeToon = (nextToon) => {
    setToon(nextToon);
    localStorage.setItem("ajnabi_toon", JSON.stringify(nextToon));
  };

  // 5-Person Crowd Room State
  const [crowdKey, setCrowdKey] = useState(null);
  const [crowdMembers, setCrowdMembers] = useState([]);
  const [crowdMessages, setCrowdMessages] = useState([]);
  const [crowdCounts, setCrowdCounts] = useState({});
  const [crowdPoll, setCrowdPoll] = useState(null);
  const [myPollVote, setMyPollVote] = useState(null);
  const [showPollModal, setShowPollModal] = useState(false);
  const [pollForm, setPollForm] = useState(POLL_PRESETS[0]);
  const [myCountry, setMyCountry] = useState('GLOBAL');
  const matchPrefsRef = useRef({ lang: 'any', matchWith: 'anywhere', myGender: 'any', targetGender: 'any', vibes: ['gaming'], country: 'GLOBAL' });
  const toonRef = useRef(toon);
  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => { toonRef.current = toon; }, [toon]);
  useEffect(() => { soundEnabledRef.current = soundEnabled; }, [soundEnabled]);

  const [unreadCount, setUnreadCount] = useState(0);
  const [revealCard, setRevealCard] = useState(null);
  const [sessionScore, setSessionScore] = useState({ me: 0, opp: 0, draws: 0 });
  const scoredGameRef = useRef(false);
  const myUserIdRef = useRef(getOrCreateUserId());

  const [isReconnecting, setIsReconnecting] = useState(false);

  // State
  const [idleCount, setIdleCount] = useState(1);
  const [busyCount, setBusyCount] = useState(0);
  const [status, setStatus] = useState("idle"); // 'idle' | 'searching' | 'chatting' | 'partner_left' | 'disconnected'
  const [roomId, setRoomId] = useState(null);
  const [partnerId, setPartnerId] = useState(null);
  const [partnerName, setPartnerName] = useState(null);
  const [partnerToon, setPartnerToon] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [partnerStatus, setPartnerStatus] = useState('active');
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [isPartnerTyping, setIsPartnerTyping] = useState(false);
  const [cityIndex, setCityIndex] = useState(0);

  const isTypingRef = useRef(false);
  const typingTimeoutRef = useRef(null);
  const [replyingTo, setReplyingTo] = useState(null);

  // Game State
  const [activeGameType, setActiveGameType] = useState(null);
  const [gameActive, setGameActive] = useState(false);
  const [board, setBoard] = useState([]);
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [mySymbol, setMySymbol] = useState(null);
  const [gameWinner, setGameWinner] = useState(null);
  const [chessGameOver, setChessGameOver] = useState(null);
  const [reactionState, setReactionState] = useState('waiting');
  const [reactionResult, setReactionResult] = useState(null);

  const [incomingRequest, setIncomingRequest] = useState(null);
  const [waitingForResponse, setWaitingForResponse] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [incomingDrawOffer, setIncomingDrawOffer] = useState(false);
  const [drawStatusMessage, setDrawStatusMessage] = useState("");

  // Modals & Notifications
  const [showGameSelector, setShowGameSelector] = useState(false);
  const [chessSubmenu, setChessSubmenu] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);
  const boardRef = useRef([]);
  const [reportData, setReportData] = useState({ title: "", description: "", type: "Bug Report" });
  const [isSendingReport, setIsSendingReport] = useState(false);

  const showToast = (text, type = 'info') => {
    setToast({ text, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    boardRef.current = board;
  }, [board]);

  const getSocket = () => socketRef.current;

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  // Rotate city ticker while searching
  useEffect(() => {
    if (status !== 'searching') return;
    const timer = setInterval(() => {
      setCityIndex((prev) => (prev + 1) % CITIES.length);
    }, 1400);
    return () => clearInterval(timer);
  }, [status]);

  useEffect(() => {
    roomIdRef.current = roomId;
    if (socketRef.current && socketRef.current.auth) {
      socketRef.current.auth.roomId = roomId;
    }
  }, [roomId]);

  useEffect(() => {
    if (roomId && messages.length > 0) {
      sessionStorage.setItem(`ajnabi_chat_${roomId}`, JSON.stringify(messages));
    }
  }, [messages, roomId]);

  useEffect(() => {
    if (!socketRef.current) {
      const currentUserId = getOrCreateUserId();
      const connPayload = { userId: currentUserId, name: displayName || 'Stranger' };
      if (roomId) connPayload.roomId = roomId;

      socketRef.current = io(SERVER_URL, {
        auth: connPayload,
        query: connPayload,
        reconnection: true,
        reconnectionAttempts: 15,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 20000,
        transports: ['websocket', 'polling'],
      });
    }

    const socket = socketRef.current;
    if (!socket.connected) socket.connect();

    socket.on('connect', () => {
      setIsConnected(true);
      if (statusRef.current === 'searching') {
        socket.emit('find_match', matchPrefsRef.current);
      }
    });

    socket.on('reconnect_attempt', () => setIsReconnecting(true));
    socket.on('reconnect', () => {
      setIsReconnecting(false);
      setIsConnected(true);
    });
    socket.on('disconnect', () => setIsConnected(false));
    socket.on('connect_error', () => setIsConnected(false));
    socket.on('reconnect_failed', () => {
      setIsConnected(false);
      if (statusRef.current === 'chatting') {
        showToast("Failed to reconnect. Please refresh the page.", "error");
      }
    });

    socket.on('connection_dead', () => {
      setStatus("partner_left");
    });

    const heartbeatInterval = setInterval(() => {
      if (socket.connected && statusRef.current === 'chatting') {
        socket.emit('ping');
      }
    }, 15000);

    socket.on('match_found', ({ roomId: newRoomId, partnerId: newPartnerId }) => {
      if (roomIdRef.current) sessionStorage.removeItem(`ajnabi_chat_${roomIdRef.current}`);
      setStatus("chatting");
      setRoomId(newRoomId);
      setPartnerId(newPartnerId);
      setPartnerStatus('active');
      setMessages([]);
      resetGame();
      setRevealCard(null);
      setSessionScore({ me: 0, opp: 0, draws: 0 });
      setPartnerName(null);
      setPartnerToon(null);
      if (soundEnabledRef.current) playConnectSound();
      const activeName = localStorage.getItem("ajnabi_username") || displayName || "Stranger";
      socket.emit('send_name', { roomId: newRoomId, name: activeName, toon: toonRef.current });
    });

    socket.on('rejoined_room', ({ roomId: rejoinedId, partnerId: pId, partnerName: pName }) => {
      try {
        const saved = sessionStorage.getItem(`ajnabi_chat_${rejoinedId}`);
        if (saved) setMessages(JSON.parse(saved));
      } catch {}
      setRoomId(rejoinedId);
      setPartnerId(pId);
      setPartnerName(pName);
      setStatus("chatting");
      setPartnerStatus('active');
    });

    socket.on('partner_status_change', ({ status: pStatus }) => {
      setPartnerStatus(pStatus);
    });

    socket.on('site_stats', (data) => {
      if (data) {
        if (typeof data.idle === 'number') setIdleCount(data.idle);
        if (typeof data.total === 'number' && typeof data.idle === 'number') {
          setBusyCount(Math.max(0, data.total - data.idle));
        }
        if (data.crowdCounts && typeof data.crowdCounts === 'object') {
          setCrowdCounts(data.crowdCounts);
        }
      }
    });

    socket.on('receive_name', (payload) => {
      if (payload && typeof payload === 'object') {
        setPartnerName(payload.name || 'Stranger');
        if (payload.toon && payload.toon.color) setPartnerToon(payload.toon);
      } else {
        setPartnerName(payload);
      }
    });

    socket.on('receive_message', (data) => {
      const text = typeof data === 'object' ? data.text : data;
      const id = typeof data === 'object' ? data.id : undefined;
      const replyTo = typeof data === 'object' ? data.replyTo : null;
      setMessages((prev) => [...prev, { id, text, sender: "stranger", replyTo, reactions: {} }]);
      setIsPartnerTyping(false);
      if (document.visibilityState === 'hidden') {
        setUnreadCount((c) => c + 1);
        if (soundEnabledRef.current) playMessageSound();
      }
    });

    socket.on('partner_disconnected', () => {
      if (roomIdRef.current) sessionStorage.removeItem(`ajnabi_chat_${roomIdRef.current}`);
      setStatus("partner_left");
      resetGame();
    });

    socket.on('draw_offered', () => setIncomingDrawOffer(true));
    socket.on('draw_declined', () => {
      setDrawStatusMessage("Draw offer declined.");
      setTimeout(() => setDrawStatusMessage(""), 3000);
    });
    socket.on('draw_accepted', () => {
      setChessGameOver('draw');
      setIncomingDrawOffer(false);
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setUnreadCount(0);
      }
      if (!socket.connected || !roomIdRef.current) return;
      const currentStatus = document.visibilityState === 'visible' ? 'active' : 'inactive';
      socket.emit('user_status_change', { status: currentStatus });
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    socket.on('display_typing', (isTyping) => setIsPartnerTyping(isTyping));
    socket.on('game_requested', (gameType) => setIncomingRequest(gameType));

    socket.on('game_start', ({ gameType, starterId, firstTurn, prompt, authorSymbol }) => {
      setGameActive(true);
      setActiveGameType(gameType);

      if (gameType === 'tictactoe') setBoard(Array(9).fill(null));
      else if (gameType === 'connect4') setBoard(Array(42).fill(null));
      else if (gameType === 'dotsboxes') setBoard({ hLines: Array(30).fill(false), vLines: Array(30).fill(false), boxes: Array(25).fill(null) });
      else if (gameType.startsWith('chess')) {
        const tc = gameType.split('-')[1];
        const initialTime = tc === '3' ? 180 : tc === '10' ? 600 : null;
        setBoard({ fen: 'start', whiteTime: initialTime, blackTime: initialTime, timeControl: tc });
        setChessGameOver(null);
      } else if (gameType === 'reaction') {
        setReactionState('waiting');
        setReactionResult(null);
      } else if (gameType === 'guessnumber') {
        setBoard({ ready: true, guesses: [], firstTurn: firstTurn || 'X' });
      } else if (gameType === 'tugofwar') {
        setBoard({ position: 0, taps: { X: 0, O: 0 } });
      } else if (gameType === 'typing') {
        setBoard({ prompt: prompt || '', startTime: Date.now(), progress: { X: { wpm: 0, pct: 0, done: false }, O: { wpm: 0, pct: 0, done: false } } });
      } else if (gameType === 'twotruths') {
        setBoard({ phase: 'writing', authorSymbol: authorSymbol || 'X', statements: [], guessIndex: null, lieIndex: null, guesserCorrect: null, winnerSymbol: null });
      }

      setIncomingRequest(null);
      setWaitingForResponse(false);
      setStatusMessage("");
      setGameWinner(null);
      setMobilePane('split');

      const amIAccepter = socket.id === starterId;
      const assignedSymbol = amIAccepter ? 'O' : 'X';
      mySymbolRef.current = assignedSymbol;
      setMySymbol(assignedSymbol);

      if (gameType === 'guessnumber') {
        setIsMyTurn((firstTurn || 'X') === assignedSymbol);
      } else if (gameType === 'twotruths') {
        setIsMyTurn((authorSymbol || 'X') === assignedSymbol);
      } else if (gameType === 'tugofwar' || gameType === 'typing') {
        setIsMyTurn(true);
      } else {
        setIsMyTurn(!amIAccepter);
      }
    });

    socket.on('game_declined', () => {
      setWaitingForResponse(false);
      setStatusMessage("Stranger declined.");
      setTimeout(() => setStatusMessage(""), 2000);
    });

    socket.on('receive_move', ({ index, symbol, extraData }) => {
      if (extraData && extraData.game === 'chess') {
        setBoard(extraData.gameState);
        setIsMyTurn(true);
      } else if (extraData && extraData.game === 'guessnumber') {
        if (typeof extraData.guess === 'number') {
          setBoard((prev) => {
            const nextGuesses = [
              { value: extraData.guess, symbol, hint: extraData.hint || 'freezing', won: Boolean(extraData.won) },
              ...(prev?.guesses || []),
            ];
            return { ...prev, guesses: nextGuesses };
          });
          if (!extraData.won) {
            setIsMyTurn(symbol !== mySymbolRef.current);
          }
        }
      } else if (extraData && extraData.game === 'tugofwar') {
        setBoard((prev) => {
          const curPos = typeof prev?.position === 'number' ? prev.position : 0;
          const delta = symbol === 'X' ? -1 : 1;
          const nextPos = curPos + delta;
          const prevTaps = prev?.taps || { X: 0, O: 0 };
          const nextTaps = { ...prevTaps, [symbol]: (prevTaps[symbol] || 0) + 1 };
          return { position: nextPos, taps: nextTaps };
        });
      } else if (extraData && extraData.game === 'typing') {
        if (extraData.init) {
          setBoard({
            prompt: extraData.prompt,
            startTime: Date.now(),
            progress: { X: { wpm: 0, pct: 0, done: false }, O: { wpm: 0, pct: 0, done: false } },
          });
        } else {
          setBoard((prev) => ({
            ...prev,
            progress: {
              ...(prev?.progress || {}),
              [symbol]: { wpm: extraData.wpm || 0, pct: extraData.pct || 0, done: Boolean(extraData.done) },
            },
          }));
          if (extraData.done) setGameWinner(symbol);
        }
      } else if (extraData && extraData.game === 'twotruths') {
        if (extraData.phase === 'submitted') {
          setBoard((prev) => ({
            ...prev,
            phase: 'guessing',
            authorSymbol: extraData.authorSymbol,
            statements: Array.isArray(extraData.statements) ? extraData.statements : [],
          }));
          setIsMyTurn(extraData.authorSymbol !== mySymbolRef.current);
        } else if (extraData.phase === 'result') {
          setBoard((prev) => ({
            ...prev,
            phase: 'result',
            guessIndex: extraData.guessIndex,
            lieIndex: extraData.lieIndex,
            guesserCorrect: Boolean(extraData.guesserCorrect),
            winnerSymbol: extraData.winnerSymbol,
          }));
        }
      } else if (extraData && extraData.game === 'dotsboxes') {
        const { type, index: i } = extraData;
        const prev = boardRef.current;
        const next = { ...prev };
        if (type === 'h') { next.hLines = [...(prev.hLines || [])]; next.hLines[i] = true; }
        if (type === 'v') { next.vLines = [...(prev.vLines || [])]; next.vLines[i] = true; }
        const newBoxes = [...(prev.boxes || [])];
        let boxCompleted = false;
        const isBoxFull = (row, col, h, v) => {
          if (row < 0 || row >= 5 || col < 0 || col >= 5) return false;
          return h[row * 5 + col] && h[(row + 1) * 5 + col] && v[row * 6 + col] && v[row * 6 + col + 1];
        };
        for (let r = 0; r < 5; r++) {
          for (let c = 0; c < 5; c++) {
            const bIdx = r * 5 + c;
            if (!newBoxes[bIdx] && isBoxFull(r, c, next.hLines || prev.hLines, next.vLines || prev.vLines)) {
              newBoxes[bIdx] = symbol;
              boxCompleted = true;
            }
          }
        }
        next.boxes = newBoxes;
        boardRef.current = next;
        setBoard(next);
        setIsMyTurn(!boxCompleted);
      } else {
        setBoard((prev) => {
          const newBoard = [...prev];
          newBoard[index] = symbol;
          return newBoard;
        });
        setIsMyTurn(true);
      }
    });

    socket.on('reaction_green_light', () => setReactionState('ready'));
    socket.on('reaction_result', ({ winnerId, time, falseStart }) => {
      setReactionResult({ winner: winnerId === socket.id ? 'me' : 'opponent', time, falseStart: Boolean(falseStart) });
    });

    // ── 5-Person Crowd Room Events ─────────────────────────────────────────
    socket.on('crowd_joined', ({ roomId: cRoomId, roomKey: cKey, members }) => {
      setRoomId(cRoomId);
      setCrowdKey(cKey);
      setCrowdMembers(Array.isArray(members) ? members : []);
      setCrowdMessages([]);
      setCrowdPoll(null);
      setRevealCard(null);
      setMyPollVote(null);
      setStatus("crowd");
      if (soundEnabledRef.current) playConnectSound();
    });

    socket.on('crowd_members', ({ members }) => {
      if (Array.isArray(members)) setCrowdMembers(members);
    });

    socket.on('crowd_message', (msg) => {
      setCrowdMessages((prev) => [...prev, { ...msg, sender: 'other', reactions: {} }]);
      if (document.visibilityState === 'hidden') {
        setUnreadCount((c) => c + 1);
        if (soundEnabledRef.current) playMessageSound();
      }
    });

    socket.on('crowd_system', (text) => {
      setCrowdMessages((prev) => [...prev, { system: true, text }]);
    });

    socket.on('crowd_poll', (poll) => {
      setCrowdPoll(poll);
    });

    socket.on('reveal_card', (card) => {
      setRevealCard(card);
    });

    socket.on('reveal_card_closed', () => {
      setRevealCard(null);
    });

    socket.on('poll_error', (msg) => {
      showToast(msg || "Could not launch poll.", "error");
    });

    socket.on('message_reaction', ({ msgId, emoji, userId }) => {
      if (!msgId || !emoji) return;
      const toggleInList = (list) =>
        list.map((m) => {
          if (m.id !== msgId) return m;
          const prevReacts = m.reactions || {};
          const prevUsers = prevReacts[emoji] || [];
          const exists = prevUsers.includes(userId);
          const nextUsers = exists ? prevUsers.filter((u) => u !== userId) : [...prevUsers, userId];
          return { ...m, reactions: { ...prevReacts, [emoji]: nextUsers } };
        });
      setMessages(toggleInList);
      setCrowdMessages(toggleInList);
    });

    return () => {
      clearInterval(heartbeatInterval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      socket.off();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!gameActive || !activeGameType) return;
    let winner = null;
    if (activeGameType === 'tictactoe') winner = checkTicTacToeWinner(board);
    else if (activeGameType === 'connect4') winner = checkConnect4Winner(board);
    else if (activeGameType === 'dotsboxes') winner = checkDotsBoxesWinner(board);
    else if (activeGameType === 'guessnumber' && board?.guesses?.[0]?.won) {
      winner = board.guesses[0].symbol;
    } else if (activeGameType === 'tugofwar' && typeof board?.position === 'number' && Math.abs(board.position) >= 16) {
      winner = board.position <= -16 ? 'X' : 'O';
    } else if (activeGameType === 'twotruths' && board?.phase === 'result' && board?.winnerSymbol) {
      winner = board.winnerSymbol;
    }

    let isDraw = false;
    if (activeGameType !== 'dotsboxes' && Array.isArray(board) && !winner && board.length > 0 && !board.includes(null)) {
      isDraw = true;
    }
    if (winner || isDraw) setGameWinner(winner || 'draw');
  }, [board, activeGameType, gameActive]);

  useEffect(() => {
    document.title = unreadCount > 0 ? `(${unreadCount}) ajnabi` : DEFAULT_TITLE;
  }, [unreadCount]);

  // Tally 1:1 session scoreboard once per completed game
  useEffect(() => {
    if (scoredGameRef.current) return;
    if (gameWinner) {
      scoredGameRef.current = true;
      if (gameWinner === 'draw') setSessionScore((s) => ({ ...s, draws: s.draws + 1 }));
      else if (gameWinner === mySymbol) setSessionScore((s) => ({ ...s, me: s.me + 1 }));
      else setSessionScore((s) => ({ ...s, opp: s.opp + 1 }));
    } else if (chessGameOver) {
      scoredGameRef.current = true;
      if (chessGameOver === 'draw') setSessionScore((s) => ({ ...s, draws: s.draws + 1 }));
      else if (chessGameOver === 'me' || chessGameOver === 'opponent_timeout') setSessionScore((s) => ({ ...s, me: s.me + 1 }));
      else setSessionScore((s) => ({ ...s, opp: s.opp + 1 }));
    } else if (reactionResult) {
      scoredGameRef.current = true;
      if (reactionResult.winner === 'me') setSessionScore((s) => ({ ...s, me: s.me + 1 }));
      else setSessionScore((s) => ({ ...s, opp: s.opp + 1 }));
    }
  }, [gameWinner, chessGameOver, reactionResult, mySymbol]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isPartnerTyping, replyingTo]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (status === 'chatting') {
        e.preventDefault();
        e.returnValue = "Are you sure? You will lose your current chat.";
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [status]);

  const resetAll = () => {
    if (roomIdRef.current) sessionStorage.removeItem(`ajnabi_chat_${roomIdRef.current}`);
    setStatus("idle");
    setMessages([]);
    resetGame();
    setRevealCard(null);
    setSessionScore({ me: 0, opp: 0, draws: 0 });
    setPartnerId(null);
    setPartnerName(null);
    setRoomId(null);
  };

  const resetGame = () => {
    isSenderRef.current = false;
    scoredGameRef.current = false;
    setGameActive(false);
    setIncomingRequest(null);
    setShowGameSelector(false);
    setChessSubmenu(false);
    setWaitingForResponse(false);
    setBoard([]);
    setStatusMessage("");
    setGameWinner(null);
    setChessGameOver(null);
    setReactionResult(null);
    setReactionState('waiting');
    setActiveGameType(null);
    setIncomingDrawOffer(false);
    setDrawStatusMessage("");
  };

  const handleLobbyStart = ({ name, mode, toon: chosenToon, roomKey, country, lang, matchWith, myGender, targetGender, vibes }) => {
    localStorage.setItem("ajnabi_username", name);
    setDisplayName(name);
    if (chosenToon) handleChangeToon(chosenToon);
    const resolvedCountry = country || 'GLOBAL';
    setMyCountry(resolvedCountry);
    matchPrefsRef.current = {
      lang: lang || 'any',
      matchWith: matchWith || 'anywhere',
      myGender: myGender || 'any',
      targetGender: targetGender || 'any',
      vibes: Array.isArray(vibes) ? vibes : ['gaming'],
      country: resolvedCountry,
    };

    if (socketRef.current && socketRef.current.auth) {
      socketRef.current.auth.name = name;
    }

    if (mode === 'crowd_vibe' || mode === 'crowd_country') {
      setCrowdKey(roomKey);
      setStatus("searching");
      getSocket().emit("join_crowd", {
        roomKey,
        name,
        toon: chosenToon || toon,
        country: resolvedCountry,
      });
    } else {
      setStatus("searching");
      getSocket().emit("find_match", matchPrefsRef.current);
    }
  };

  const handleLeaveCrowd = () => {
    getSocket().emit("leave_crowd", {});
    setCrowdMembers([]);
    setCrowdMessages([]);
    setCrowdPoll(null);
    setRevealCard(null);
    setMyPollVote(null);
    setCrowdKey(null);
    resetAll();
  };

  const [activePickerMsgId, setActivePickerMsgId] = useState(null);
  const [expandedEmojiMsgId, setExpandedEmojiMsgId] = useState(null);

  useEffect(() => {
    if (!activePickerMsgId && !expandedEmojiMsgId) return;
    const handleOutside = (e) => {
      if (!e.target.closest?.('[data-emoji-zone]')) {
        setActivePickerMsgId(null);
        setExpandedEmojiMsgId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [activePickerMsgId, expandedEmojiMsgId]);

  const handleReactMessage = (msgId, emoji) => {
    if (!roomId || !msgId || !emoji) return;
    setActivePickerMsgId(null);
    setExpandedEmojiMsgId(null);
    getSocket().emit("react_message", { roomId, msgId, emoji });
  };

  const handleCreatePoll = (e) => {
    e.preventDefault();
    if (!roomId || !pollForm.question.trim() || !pollForm.optionA.trim() || !pollForm.optionB.trim()) return;
    getSocket().emit("create_poll", {
      roomId,
      question: pollForm.question.trim(),
      optionA: pollForm.optionA.trim(),
      optionB: pollForm.optionB.trim(),
    });
    setMyPollVote(null);
    setShowPollModal(false);
  };

  const handleVotePoll = (choice) => {
    if (!roomId || !crowdPoll?.id) return;
    setMyPollVote(choice);
    getSocket().emit("vote_poll", { roomId, pollId: crowdPoll.id, choice });
  };

  const handleDrawCard = () => {
    if (!roomId) return;
    getSocket().emit("draw_card", { roomId });
  };

  const handleSubmitCard = (cardId, answer) => {
    if (!roomId || !cardId || !answer) return;
    getSocket().emit("submit_card", { roomId, cardId, answer });
  };

  const handleForceRevealCard = (cardId) => {
    if (!roomId || !cardId) return;
    getSocket().emit("force_reveal_card", { roomId, cardId });
  };

  const handleCloseCard = () => {
    if (!roomId) return;
    getSocket().emit("close_card", { roomId });
  };

  const sendIcebreaker = () => {
    const prompt = ICEBREAKERS[Math.floor(Math.random() * ICEBREAKERS.length)];
    const msgId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (status === 'crowd' && roomId) {
      const text = `🎲 Icebreaker: ${prompt}`;
      setCrowdMessages((prev) => [
        ...prev,
        { id: msgId, sender: 'me', name: displayName || 'You', toon, country: myCountry, text, reactions: {} },
      ]);
      getSocket().emit("crowd_message", {
        id: msgId,
        roomId,
        text,
        name: displayName || 'Stranger',
        toon,
        country: myCountry,
      });
    } else if (status === 'chatting' && roomId) {
      const msgObject = { id: msgId, text: `🎲 Icebreaker: ${prompt}`, replyTo: null };
      setMessages((prev) => [...prev, { ...msgObject, sender: "me", reactions: {} }]);
      getSocket().emit("send_message", { roomId, message: msgObject });
    }
  };

  const sendCrowdMessage = (e) => {
    e.preventDefault();
    if (!message.trim() || status !== 'crowd' || !roomId) return;
    const text = message.trim();
    const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setCrowdMessages((prev) => [
      ...prev,
      { id, sender: 'me', name: displayName || 'You', toon, country: myCountry, text, reactions: {} },
    ]);
    getSocket().emit("crowd_message", {
      id,
      roomId,
      text,
      name: displayName || 'Stranger',
      toon,
      country: myCountry,
    });
    setMessage("");
  };

  const handleCancelSearch = () => {
    if (roomId) getSocket().emit('leave_room', { roomId });
    resetAll();
  };

  const handleInputChange = (e) => {
    setMessage(e.target.value);
    if (!roomId) return;
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      getSocket().emit('typing', { roomId, isTyping: true });
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      getSocket().emit('typing', { roomId, isTyping: false });
    }, 1000);
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (message.trim() && status === 'chatting' && roomId) {
      const id = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const msgObject = { id, text: message, replyTo: replyingTo };
      setMessages((prev) => [...prev, { ...msgObject, sender: "me", reactions: {} }]);
      getSocket().emit("send_message", { roomId, message: msgObject });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      isTypingRef.current = false;
      getSocket().emit('typing', { roomId, isTyping: false });
      setMessage("");
      setReplyingTo(null);
    }
  };

  const handleLeaveToHome = () => {
    if (roomId) {
      sessionStorage.removeItem(`ajnabi_chat_${roomId}`);
      getSocket().emit('leave_room', { roomId });
    }
    resetAll();
  };

  const handleNextStranger = () => {
    if (roomId && status === 'chatting') {
      sessionStorage.removeItem(`ajnabi_chat_${roomId}`);
      getSocket().emit('leave_room', { roomId });
    }
    setMessages([]);
    resetGame();
    setPartnerId(null);
    setPartnerName(null);
    setRoomId(null);
    setStatus("searching");
    getSocket().emit("find_match", matchPrefsRef.current);
  };

  const handleBlock = () => {
    if (!roomId || !partnerId) return;
    setShowBlockConfirm(true);
  };

  const confirmBlock = () => {
    setShowBlockConfirm(false);
    if (!roomId || !partnerId) return;
    getSocket().emit('block_user', { roomId, partnerId });
    resetAll();
    showToast("Stranger blocked for 10 minutes.", "info");
  };

  const submitReport = async (e) => {
    e.preventDefault();
    setIsSendingReport(true);
    try {
      await axios.post(`${API_URL}/api/report`, {
        ...reportData,
        roomId: roomId || undefined,
        partnerId: partnerId || undefined,
      });
      const wasAbuseInDuo = reportData.type === 'Harassment / Abuse' && roomId && partnerId && status === 'chatting';
      setShowReportModal(false);
      setReportData({ title: "", description: "", type: "Bug Report" });
      if (wasAbuseInDuo) {
        getSocket().emit('block_user', { roomId, partnerId });
        resetAll();
        showToast("Report sent and stranger blocked.", "success");
      } else {
        showToast("Report sent! Thank you.", "success");
      }
    } catch {
      showToast("Failed to send report. Please try again later.", "error");
    }
    setIsSendingReport(false);
  };

  const sendGameRequest = (gameType) => {
    // Handle simultaneous rematch / invite cleanly
    if (incomingRequest === gameType) {
      acceptGame();
      setShowGameSelector(false);
      return;
    }
    isSenderRef.current = true;
    setWaitingForResponse(true);
    setShowGameSelector(false);
    getSocket().emit("request_game", { roomId, gameType });
  };

  const acceptGame = () => {
    isSenderRef.current = false;
    getSocket().emit("accept_game", { roomId, gameType: incomingRequest });
  };

  const declineGame = () => {
    setIncomingRequest(null);
    getSocket().emit("decline_game", { roomId });
  };

  const handleReplay = () => {
    const gameToReplay = activeGameType;
    resetGame();
    sendGameRequest(gameToReplay);
  };

  const handleGameMove = (indexOrData) => {
    if (activeGameType && activeGameType.startsWith('chess')) {
      setBoard(indexOrData);
      setIsMyTurn(false);
      getSocket().emit("make_move", { roomId, index: 0, symbol: mySymbol, gameType: activeGameType, extraData: { game: 'chess', gameState: indexOrData } });
    } else if (activeGameType === 'guessnumber') {
      const guess = indexOrData?.guess;
      if (typeof guess !== 'number') return;
      setIsMyTurn(false);
      getSocket().emit("make_move", { roomId, index: 0, symbol: mySymbol, gameType: 'guessnumber', extraData: { game: 'guessnumber', guess } });
    } else if (activeGameType === 'tugofwar') {
      setBoard((prev) => {
        const curPos = typeof prev?.position === 'number' ? prev.position : 0;
        const delta = mySymbol === 'X' ? -1 : 1;
        const nextPos = curPos + delta;
        const prevTaps = prev?.taps || { X: 0, O: 0 };
        const nextTaps = { ...prevTaps, [mySymbol]: (prevTaps[mySymbol] || 0) + 1 };
        return { position: nextPos, taps: nextTaps };
      });
      getSocket().emit("make_move", { roomId, index: 0, symbol: mySymbol, gameType: 'tugofwar', extraData: { game: 'tugofwar', pull: true } });
    } else if (activeGameType === 'typing') {
      const { wpm, pct, done } = indexOrData || {};
      setBoard((prev) => ({
        ...prev,
        progress: {
          ...(prev?.progress || {}),
          [mySymbol]: { wpm: wpm || 0, pct: pct || 0, done: Boolean(done) },
        },
      }));
      if (done) setGameWinner(mySymbol);
      getSocket().emit("make_move", {
        roomId,
        index: 0,
        symbol: mySymbol,
        gameType: 'typing',
        extraData: { game: 'typing', wpm: wpm || 0, pct: pct || 0, done: Boolean(done) },
      });
    } else if (activeGameType === 'twotruths') {
      if (indexOrData?.phase === 'submit') {
        getSocket().emit("make_move", {
          roomId,
          index: 0,
          symbol: mySymbol,
          gameType: 'twotruths',
          extraData: { game: 'twotruths', phase: 'submit', statements: indexOrData.statements, lieIndex: indexOrData.lieIndex },
        });
      } else if (indexOrData?.phase === 'guess') {
        getSocket().emit("make_move", {
          roomId,
          index: 0,
          symbol: mySymbol,
          gameType: 'twotruths',
          extraData: { game: 'twotruths', phase: 'guess', guessIndex: indexOrData.guessIndex },
        });
      }
    } else if (activeGameType === 'dotsboxes') {
      const { type, index } = indexOrData;
      const prev = boardRef.current;
      let boxCompleted = false;
      const next = { ...prev };
      if (type === 'h') { next.hLines = [...(prev.hLines || [])]; next.hLines[index] = true; }
      if (type === 'v') { next.vLines = [...(prev.vLines || [])]; next.vLines[index] = true; }
      const newBoxes = [...(prev.boxes || [])];
      const isBoxFull = (row, col, h, v) => {
        if (row < 0 || row >= 5 || col < 0 || col >= 5) return false;
        return h[row * 5 + col] && h[(row + 1) * 5 + col] && v[row * 6 + col] && v[row * 6 + col + 1];
      };
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 5; c++) {
          const bIdx = r * 5 + c;
          if (!newBoxes[bIdx] && isBoxFull(r, c, next.hLines || prev.hLines, next.vLines || prev.vLines)) {
            newBoxes[bIdx] = mySymbol;
            boxCompleted = true;
          }
        }
      }
      next.boxes = newBoxes;
      boardRef.current = next;
      setBoard(next);
      setIsMyTurn(boxCompleted);
      getSocket().emit("make_move", { roomId, index: 0, symbol: mySymbol, gameType: 'dotsboxes', extraData: { game: 'dotsboxes', type, index } });
    } else {
      const newBoard = [...board];
      newBoard[indexOrData] = mySymbol;
      setBoard(newBoard);
      setIsMyTurn(false);
      getSocket().emit("make_move", { roomId, index: indexOrData, symbol: mySymbol });
    }
  };

  const handleReactionClick = () => {
    setReactionState('clicked');
    getSocket().emit("make_move", { roomId, symbol: 'click', gameType: 'reaction' });
  };

  const isChatEnded = status === "partner_left" || status === "disconnected";
  const myPal = getPalIndexFromSeed(displayName || 'me');
  const partnerPal = getPalIndexFromSeed(partnerName || partnerId || 'stranger');

  const totalOnline = Math.max(1, idleCount + busyCount);

  // 1. LOBBY SCREEN
  if (status === "idle") {
    return (
      <>
        <ConnectionStatusBanner isConnected={isConnected} isReconnecting={isReconnecting} show={false} />
        <LobbyScreen
          initialName={displayName}
          onlineCount={totalOnline}
          crowdCounts={crowdCounts}
          toon={toon}
          onChangeToon={handleChangeToon}
          theme={theme}
          onToggleTheme={onToggleTheme}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onStart={handleLobbyStart}
        />
      </>
    );
  }

  // 2. WAITING SCREEN ("SEARCHING THE PLANET")
  if (status === "searching") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <ConnectionStatusBanner isConnected={isConnected} isReconnecting={isReconnecting} show={true} />

        <div className="w-full max-w-xs mb-6">
          <div className="relative h-14 arc-floor overflow-hidden flex items-end justify-center">
            <div className="mb-[1px]">
              <PixelPal toon={toon} size={40} walking />
            </div>
          </div>
        </div>

        <div className="f-px mb-2" style={{ color: 'var(--acc)' }}>
          SEARCHING THE PLANET
        </div>

        <div className="flex items-center justify-center gap-2.5 text-3xl font-extrabold tracking-tight mb-2" style={{ color: 'var(--ink)' }}>
          <span style={{ color: 'var(--acc)' }}>→</span>
          <span className="f-mono lowercase">{CITIES[cityIndex]}</span>
        </div>

        <p className="f-mono text-xs mb-8" style={{ color: 'var(--dim)' }}>
          usually a few seconds
        </p>

        <button
          type="button"
          onClick={handleCancelSearch}
          className="arc-btn px-7 py-2.5 text-sm"
        >
          cancel
        </button>
      </div>
    );
  }

  // 2.5. 5-PERSON CROWD ROOM (CATEGORY OR COUNTRY)
  if (status === "crowd") {
    const roomLabel = crowdKey
      ? crowdKey.startsWith('vibe:')
        ? `#${crowdKey.replace('vibe:', '').toUpperCase()}`
        : `COUNTRY · ${crowdKey.replace('country:', '').toUpperCase()}`
      : '5-ROOM';

    return (
      <div className="h-[100dvh] flex flex-col overflow-hidden">
        <ConnectionStatusBanner isConnected={isConnected} isReconnecting={isReconnecting} show={true} />

        {/* Crowd Room Header */}
        <header className="arc-bar shrink-0">
          <div className="arc-bar-inner">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={handleLeaveCrowd}
                className="arc-btn px-2.5 py-2 shrink-0"
                title="Back to lobby"
              >
                <ArrowLeft size={16} />
              </button>
              <div className="min-w-0">
                <div className="f-px leading-none mb-1" style={{ color: 'var(--acc)' }}>
                  5-ROOM · {roomLabel}
                </div>
                <div className="text-xs sm:text-sm font-bold truncate" style={{ color: 'var(--ink)' }}>
                  {crowdMembers.length}/5 people inside
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowPollModal(true)}
                className="arc-btn sun text-xs px-2.5 py-1.5"
                title="Create a live poll"
              >
                <span>📊</span>
                <span className="hidden sm:inline">poll</span>
              </button>
              {onToggleSound && (
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="arc-btn px-2.5 py-1.5 text-xs"
                  title={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
                >
                  {soundEnabled ? '🔊' : '🔇'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="arc-btn px-2.5 py-1.5 text-xs"
                title="Report issue"
              >
                <Flag size={14} />
              </button>
              <button
                type="button"
                onClick={() => {
                  getSocket().emit("join_crowd", {
                    roomKey: crowdKey,
                    excludeRoomId: roomId,
                    name: displayName || 'Stranger',
                    toon,
                    country: myCountry,
                  });
                }}
                className="arc-btn lime text-xs sm:text-sm px-3.5 py-1.5"
              >
                <span>switch</span>
                <span className="arr">→</span>
              </button>
            </div>
          </div>
        </header>

        {/* 5-Seat Pixel Stage */}
        <div
          className="w-full shrink-0 arc-floor py-2.5 px-3 overflow-x-auto"
          style={{ backgroundColor: 'var(--panel)' }}
        >
          <div className="w-[min(860px,100%)] mx-auto flex items-end justify-center gap-4 sm:gap-8">
            {Array.from({ length: 5 }).map((_, idx) => {
              const member = crowdMembers[idx];
              if (!member) {
                return (
                  <div key={`empty-${idx}`} className="flex flex-col items-center opacity-40">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center f-px text-[10px]"
                      style={{ border: '1.5px dashed var(--line-2)', color: 'var(--dim)' }}
                    >
                      +
                    </div>
                    <span className="f-px text-[9px] mt-1" style={{ color: 'var(--dim)' }}>
                      open
                    </span>
                  </div>
                );
              }
              const mToon = member.toon && member.toon.color ? member.toon : getToonFromSeed(member.name || member.userId);
              return (
                <div key={member.userId || idx} className="flex flex-col items-center anim-drop shrink-0">
                  <PixelPal toon={mToon} size={36} interactive />
                  <div className="flex items-center gap-1 mt-1">
                    {member.country && <span className="arc-ccb text-[9px]">{member.country}</span>}
                    <span className="f-px text-[10px] max-w-[70px] truncate" style={{ color: 'var(--ink)' }}>
                      {member.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Crowd Chat Log + Composer */}
        <div className="flex-1 w-[min(860px,100%)] mx-auto flex flex-col min-h-0 p-3 sm:p-4 overflow-hidden">
          <RevealCardPanel
            card={revealCard}
            myUserId={myUserIdRef.current}
            onSubmit={handleSubmitCard}
            onNext={handleDrawCard}
            onForceReveal={handleForceRevealCard}
            onClose={handleCloseCard}
          />
          {crowdPoll && (
            <div
              className="shrink-0 mb-2.5 p-3 rounded-[14px] anim-rise"
              style={{
                backgroundColor: 'var(--panel)',
                border: 'var(--b) solid var(--acc-line)',
                boxShadow: '0 3px 0 0 var(--sh)',
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="f-px text-[10px]" style={{ color: 'var(--acc)' }}>
                  📊 LIVE POLL · BY {crowdPoll.createdBy}
                </span>
                <span className="f-mono text-[10px]" style={{ color: 'var(--dim)' }}>
                  {crowdPoll.total || 0} {crowdPoll.total === 1 ? 'vote' : 'votes'}
                </span>
              </div>
              <div className="text-xs sm:text-sm font-bold mb-2" style={{ color: 'var(--ink)' }}>
                {crowdPoll.question}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  { key: 'A', label: crowdPoll.optionA, count: crowdPoll.counts?.A || 0 },
                  { key: 'B', label: crowdPoll.optionB, count: crowdPoll.counts?.B || 0 },
                ].map((opt) => {
                  const pct = crowdPoll.total > 0 ? Math.round((opt.count / crowdPoll.total) * 100) : 0;
                  const picked = myPollVote === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleVotePoll(opt.key)}
                      className="relative overflow-hidden text-left px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-transform active:scale-[0.99]"
                      style={{
                        backgroundColor: 'var(--panel-2)',
                        border: picked ? '2px solid var(--acc-line)' : '1.4px solid var(--line-2)',
                        color: 'var(--ink)',
                      }}
                    >
                      <div
                        className="absolute inset-y-0 left-0 transition-all duration-200"
                        style={{ width: `${pct}%`, backgroundColor: 'var(--bar-fill)' }}
                      />
                      <div className="relative flex items-center justify-between gap-2">
                        <span className="truncate">{opt.label}</span>
                        <span className="f-mono text-[11px] shrink-0">{pct}%</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-1 py-2 space-y-2.5">
            <div
              className="mx-auto max-w-md text-center rounded-[14px] px-4 py-3 text-[13px] font-semibold leading-snug mb-3"
              style={{
                backgroundColor: 'var(--panel)',
                border: '1.6px dashed var(--line-2)',
                color: 'var(--ink)',
              }}
            >
              welcome to the 5-person <strong style={{ color: 'var(--acc)' }}>{roomLabel}</strong> room! up to 5 strangers matched by your pick.
            </div>

            {crowdMessages.map((m, idx) =>
              m.system ? (
                <div key={idx} className="text-center f-mono text-xs py-1" style={{ color: 'var(--dim)' }}>
                  &gt; {m.text}
                </div>
              ) : (
                <div
                  key={m.id || idx}
                  className={`group flex flex-col ${m.sender === 'me' ? 'items-end' : 'items-start'} anim-rise`}
                >
                  <span className="f-px text-[9px] mb-1 px-1" style={{ color: 'var(--dim)' }}>
                    {m.country ? `[${m.country}] ` : ''}
                    {m.name}
                  </span>
                  <div
                    data-emoji-zone
                    onDoubleClick={() => m.id && setActivePickerMsgId((prev) => (prev === m.id ? null : m.id))}
                    className="px-3.5 py-2.5 rounded-[14px] text-[14.5px] leading-snug max-w-[82%] break-words cursor-pointer"
                    style={
                      m.sender === 'me'
                        ? {
                            backgroundColor: 'var(--lime)',
                            color: 'var(--dark)',
                            border: 'var(--b) solid var(--dark)',
                            boxShadow: '0 2px 0 0 var(--lime-d)',
                            borderTopRightRadius: '4px',
                          }
                        : {
                            backgroundColor: 'var(--panel-2)',
                            color: 'var(--ink)',
                            border: 'var(--b) solid var(--line-2)',
                            boxShadow: '0 2px 0 0 var(--line)',
                            borderTopLeftRadius: '4px',
                          }
                    }
                  >
                    {m.text}
                  </div>
                  {m.reactions && Object.keys(m.reactions).length > 0 && (
                    <div className={`flex flex-wrap gap-1 pt-1 ${m.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
                      {Object.entries(m.reactions).map(([emoji, users]) => (
                        users.length > 0 && (
                          <button
                            key={emoji}
                            type="button"
                            onClick={() => m.id && handleReactMessage(m.id, emoji)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition-transform active:scale-95"
                            style={{ backgroundColor: 'var(--panel)', border: '1.2px solid var(--line-2)', color: 'var(--ink)' }}
                          >
                            <span>{emoji}</span>
                            {users.length > 1 && <span className="f-mono text-[10px]">{users.length}</span>}
                          </button>
                        )
                      ))}
                    </div>
                  )}
                  {m.id && (
                    <div data-emoji-zone className={`${activePickerMsgId === m.id || expandedEmojiMsgId === m.id ? 'flex flex-col' : 'hidden group-hover:flex flex-col'} ${m.sender === 'me' ? 'items-end' : 'items-start'} gap-1 pt-1`}>
                      <div className="flex items-center gap-1 px-2 py-1 rounded-full anim-rise" style={{ backgroundColor: 'var(--panel)', border: '1.4px solid var(--acc-line)', boxShadow: '0 2px 0 0 var(--sh)' }}>
                        {QUICK_EMOJIS.map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => handleReactMessage(m.id, em)}
                            className="bg-transparent border-0 p-1 text-sm leading-none cursor-pointer hover:scale-125 transition-transform"
                          >
                            {em}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setExpandedEmojiMsgId((prev) => (prev === m.id ? null : m.id))}
                          className="w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-extrabold cursor-pointer transition-transform active:scale-90"
                          style={{
                            backgroundColor: expandedEmojiMsgId === m.id ? 'var(--lime)' : 'var(--panel-2)',
                            color: expandedEmojiMsgId === m.id ? 'var(--dark)' : 'var(--ink)',
                            border: '1.2px solid var(--line-2)',
                          }}
                          title="More emojis"
                        >
                          {expandedEmojiMsgId === m.id ? '−' : '+'}
                        </button>
                      </div>
                      {expandedEmojiMsgId === m.id && (
                        <div className="grid grid-cols-5 gap-1 p-2 rounded-[14px] anim-rise" style={{ backgroundColor: 'var(--panel)', border: '1.4px solid var(--acc-line)', boxShadow: '0 3px 0 0 var(--sh)' }}>
                          {MORE_EMOJIS.map((em) => (
                            <button
                              key={em}
                              type="button"
                              onClick={() => handleReactMessage(m.id, em)}
                              className="bg-transparent border-0 p-1 text-base leading-none cursor-pointer hover:scale-125 transition-transform"
                            >
                              {em}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={sendCrowdMessage} className="shrink-0 pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={handleDrawCard}
              className="arc-btn px-3 py-3 text-sm shrink-0"
              title="Draw a Reveal Together question card"
            >
              🃏
            </button>
            <button
              type="button"
              onClick={sendIcebreaker}
              className="arc-btn sun px-3 py-3 text-sm shrink-0"
              title="Drop a random icebreaker"
            >
              🎲
            </button>
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`message ${roomLabel.toLowerCase()} room...`}
              className="arc-input flex-1"
            />
            <button type="submit" disabled={!message.trim()} className="arc-btn lime px-5 py-3 text-sm shrink-0">
              <span>send</span>
              <span className="arr">→</span>
            </button>
          </form>
        </div>

        <ReportModal
          isOpen={showReportModal}
          onClose={() => setShowReportModal(false)}
          reportData={reportData}
          setReportData={setReportData}
          onSubmit={submitReport}
          isSending={isSendingReport}
        />

        {showPollModal && (
          <div
            className="fixed inset-0 flex items-center justify-center z-[60] p-4"
            style={{ backgroundColor: 'var(--scrim)' }}
            onClick={() => setShowPollModal(false)}
          >
            <div
              className="w-full max-w-md p-6 rounded-[18px] anim-sheet"
              style={{
                backgroundColor: 'var(--panel)',
                border: 'var(--b) solid var(--acc-line)',
                boxShadow: '0 6px 0 0 var(--sh)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-4">
                <span className="f-px" style={{ color: 'var(--acc)' }}>
                  CREATE LIVE POLL
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPollForm(POLL_PRESETS[Math.floor(Math.random() * POLL_PRESETS.length)])}
                    className="arc-btn sun px-2.5 py-1 text-xs"
                  >
                    🎲 random
                  </button>
                  <button type="button" onClick={() => setShowPollModal(false)} className="arc-btn px-2 py-1 text-xs">
                    ✕
                  </button>
                </div>
              </div>
              <form onSubmit={handleCreatePoll} className="flex flex-col gap-3">
                <input
                  className="arc-input"
                  maxLength={120}
                  placeholder="question..."
                  value={pollForm.question}
                  onChange={(e) => setPollForm({ ...pollForm, question: e.target.value })}
                  required
                />
                <input
                  className="arc-input"
                  maxLength={50}
                  placeholder="option A..."
                  value={pollForm.optionA}
                  onChange={(e) => setPollForm({ ...pollForm, optionA: e.target.value })}
                  required
                />
                <input
                  className="arc-input"
                  maxLength={50}
                  placeholder="option B..."
                  value={pollForm.optionB}
                  onChange={(e) => setPollForm({ ...pollForm, optionB: e.target.value })}
                  required
                />
                <button type="submit" className="arc-btn lime w-full py-3 mt-1">
                  launch poll →
                </button>
              </form>
            </div>
          </div>
        )}

        <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  // 3. 1:1 ROOM SCREEN
  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden">
      <ConnectionStatusBanner isConnected={isConnected} isReconnecting={isReconnecting} show={true} />

      {/* Room Top Bar (.rbar) */}
      <header className="arc-bar shrink-0">
        <div className="arc-bar-inner">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={handleLeaveToHome}
              className="arc-btn px-2.5 py-2 shrink-0"
              title="Back to lobby"
              aria-label="Back to lobby"
            >
              <ArrowLeft size={16} />
            </button>
            <div className="min-w-0">
              <div className="f-px leading-none mb-1" style={{ color: 'var(--acc)' }}>
                1:1 · AJNABI
              </div>
              <div className="text-xs sm:text-sm font-bold truncate" style={{ color: 'var(--ink)' }}>
                {isChatEnded ? 'disconnected' : `with ${partnerName || 'stranger'}`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isChatEnded && !gameActive && (
              <button
                type="button"
                onClick={() => { setChessSubmenu(false); setShowGameSelector(true); }}
                disabled={waitingForResponse}
                className="arc-btn sun text-xs sm:text-sm px-3 py-1.5"
                title="Play a game"
              >
                <Gamepad2 size={15} />
                <span className="hidden sm:inline">{waitingForResponse ? 'invited...' : 'games'}</span>
              </button>
            )}
            {!isChatEnded && (
              <button
                type="button"
                onClick={handleBlock}
                className="arc-btn px-2.5 py-1.5 text-xs"
                title="Block stranger"
              >
                <Shield size={14} />
              </button>
            )}
            {onToggleSound && (
              <button
                type="button"
                onClick={onToggleSound}
                className="arc-btn px-2.5 py-1.5 text-xs"
                title={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
              >
                {soundEnabled ? '🔊' : '🔇'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              className="arc-btn px-2.5 py-1.5 text-xs"
              title="Report issue"
            >
              <Flag size={14} />
            </button>
            <button
              type="button"
              onClick={handleNextStranger}
              className="arc-btn lime text-xs sm:text-sm px-3.5 py-1.5"
            >
              <span>next</span>
              <span className="arr">→</span>
            </button>
          </div>
        </div>
      </header>

      {/* Seated Pixel Avatars Stage (.stage) */}
      <div
        className="w-full shrink-0 arc-floor py-2.5 px-4"
        style={{ backgroundColor: 'var(--panel)' }}
      >
        <div className="w-[min(860px,100%)] mx-auto flex items-center justify-center gap-6 sm:gap-12">
          {/* Me */}
          <div className="flex flex-col items-center anim-drop">
            <PixelPal toon={toon} size={38} interactive />
            <div className="flex items-center gap-1.5 mt-1">
              <span className="arc-ccb">YOU</span>
              <span className="f-px text-[10px]" style={{ color: 'var(--acc)' }}>
                {displayName || 'you'}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1">
            <span className="f-mono text-base font-bold" style={{ color: 'var(--dim)' }}>
              &amp;
            </span>
            {(sessionScore.me + sessionScore.opp + sessionScore.draws > 0) && (
              <span
                className="f-px text-[9px] px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: 'var(--panel-2)',
                  border: '1.4px solid var(--acc-line)',
                  color: 'var(--ink)',
                }}
                title="Session game score"
              >
                🏆 {sessionScore.me} - {sessionScore.opp}
              </span>
            )}
          </div>

          {/* Stranger */}
          <div className="flex flex-col items-center anim-drop">
            <PixelPal toon={partnerToon} variant={partnerPal} size={38} flip interactive />
            <div className="flex items-center gap-1.5 mt-1">
              <span
                className="arc-ccb"
                style={{
                  backgroundColor: isChatEnded ? 'var(--coral)' : partnerStatus === 'inactive' ? 'var(--sun)' : 'var(--ink)',
                  color: isChatEnded || partnerStatus === 'inactive' ? 'var(--dark)' : 'var(--bg)',
                }}
              >
                {isChatEnded ? 'LEFT' : partnerStatus === 'inactive' ? 'AWAY' : 'LIVE'}
              </span>
              <span className="f-px text-[10px]" style={{ color: 'var(--ink)' }}>
                {partnerName || 'stranger'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Split / Game / Chat Switcher when a game is active */}
      {gameActive && (
        <div className="md:hidden w-full px-3 pt-2 shrink-0 flex items-center justify-center gap-2">
          {[
            { id: 'split', label: '◫ both' },
            { id: 'game', label: '🎮 game' },
            { id: 'chat', label: '💬 chat' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setMobilePane(tab.id)}
              className={`arc-btn text-xs py-1 px-3 ${mobilePane === tab.id ? 'lime' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Content Area: Game Board (if active) + Chat Log */}
      <div className="flex-1 w-[min(960px,100%)] mx-auto flex flex-col md:flex-row gap-3 p-2.5 sm:p-4 overflow-hidden min-h-0">
        {gameActive && (
          <div
            className={`${
              mobilePane === 'chat'
                ? 'hidden md:flex'
                : mobilePane === 'game'
                ? 'flex flex-1'
                : 'flex flex-none h-[46dvh]'
            } md:h-auto md:w-[54%] md:flex-none flex-col min-h-0 relative rounded-[16px] p-1.5 overflow-hidden`}
            style={{
              backgroundColor: 'var(--panel)',
              border: 'var(--b) solid var(--acc-line)',
              boxShadow: '0 4px 0 0 var(--sh)',
            }}
          >
            {activeGameType && activeGameType.startsWith('chess') ? (
              <ChessBoardGame
                gameState={board}
                onMove={handleGameMove}
                mySymbol={mySymbol}
                isMyTurn={isMyTurn}
                statusMessage={statusMessage}
                onGameEnd={(winner) => { if (!chessGameOver) setChessGameOver(winner); }}
                onOfferDraw={() => {
                  if (roomId) {
                    setDrawStatusMessage("Draw offer sent...");
                    setTimeout(() => setDrawStatusMessage(""), 2000);
                    getSocket().emit('offer_draw', { roomId });
                  }
                }}
                drawStatusMessage={drawStatusMessage}
              />
            ) : activeGameType === 'reaction' ? (
              <ReactionBoard onClick={handleReactionClick} gameState={reactionState} result={reactionResult} />
            ) : (
              <GameBoard key={board?.startTime || activeGameType} gameType={activeGameType} board={board} onMove={handleGameMove} winner={gameWinner} mySymbol={mySymbol} isMyTurn={isMyTurn} statusMessage={statusMessage} />
            )}

            {((gameWinner || chessGameOver) || (reactionResult && activeGameType !== 'reaction')) && (
              <div className="absolute inset-0 flex flex-col items-center justify-center z-20 rounded-[14px]" style={{ backgroundColor: 'var(--scrim)', backdropFilter: 'blur(4px)' }}>
                <div
                  className="p-6 rounded-[18px] text-center max-w-xs w-[90%]"
                  style={{
                    backgroundColor: 'var(--panel)',
                    border: 'var(--b) solid var(--acc-line)',
                    boxShadow: '0 4px 0 0 var(--sh)',
                  }}
                >
                  <h3 className="text-2xl font-extrabold mb-4" style={{ color: 'var(--ink)' }}>
                    {activeGameType && activeGameType.startsWith('chess')
                      ? chessGameOver === 'draw'
                        ? "It's a Draw!"
                        : chessGameOver === 'me'
                        ? 'You Won! 🎉'
                        : chessGameOver === 'opponent_timeout'
                        ? 'Opponent Timeout! ⏳'
                        : chessGameOver === 'my_timeout'
                        ? "Time's Up! ⏳"
                        : 'You Lost! 💀'
                      : gameWinner === 'draw'
                      ? "It's a Draw!"
                      : gameWinner === mySymbol
                      ? 'You Won! 🎉'
                      : 'You Lost!'}
                  </h3>
                  <div className="flex gap-2.5 justify-center">
                    <button type="button" onClick={handleReplay} className="arc-btn lime text-xs">
                      <Repeat size={14} /> play again
                    </button>
                    <button type="button" onClick={resetGame} className="arc-btn text-xs">
                      close
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeGameType === 'reaction' && reactionResult && (
              <div className="absolute bottom-3 left-0 right-0 flex gap-2.5 justify-center z-20 px-4">
                <button type="button" onClick={handleReplay} className="arc-btn lime text-xs">
                  <Repeat size={14} /> play again
                </button>
                <button type="button" onClick={resetGame} className="arc-btn text-xs">
                  close
                </button>
              </div>
            )}
          </div>
        )}

        {/* Chat Log + Composer */}
        <div className={`${gameActive && mobilePane === 'game' ? 'hidden md:flex' : 'flex'} flex-1 flex-col min-h-0 overflow-hidden`}>
          <RevealCardPanel
            card={revealCard}
            myUserId={myUserIdRef.current}
            onSubmit={handleSubmitCard}
            onNext={handleDrawCard}
            onForceReveal={handleForceRevealCard}
            onClose={handleCloseCard}
          />
          <div className="flex-1 overflow-y-auto px-1 sm:px-2 py-2 space-y-2.5">
            {/* Dashed System Intro Card (.sys.big) */}
            <div
              className="mx-auto max-w-md text-center rounded-[14px] px-4 py-3 text-[13px] font-semibold leading-snug mb-4"
              style={{
                backgroundColor: 'var(--panel)',
                border: '1.6px dashed var(--line-2)',
                color: 'var(--ink)',
              }}
            >
              you&apos;re {displayName || 'Stranger'}, chatting with {partnerName || 'a stranger'}. say hi or tap{' '}
              <span className="font-extrabold" style={{ color: 'var(--acc)' }}>games</span> to play together 🎮
            </div>

            {messages.map((msg, index) => (
              <SwipeableMessage key={msg.id || index} msg={msg} onReply={setReplyingTo} onReact={handleReactMessage} />
            ))}

            {isPartnerTyping && (
              <div className="f-mono text-xs px-2 animate-pulse" style={{ color: 'var(--dim)' }}>
                &gt; {partnerName || 'stranger'} is typing...
              </div>
            )}

            {!isChatEnded && partnerStatus === 'inactive' && (
              <div className="text-center f-mono text-xs py-1" style={{ color: 'var(--warn)' }}>
                &gt; {partnerName || 'stranger'} switched tabs (away)
              </div>
            )}

            {!isChatEnded && partnerStatus === 'disconnected' && (
              <div className="text-center f-mono text-xs py-1" style={{ color: 'var(--hot)' }}>
                &gt; connection lost — reconnecting...
              </div>
            )}

            {status === "partner_left" && (
              <div className="text-center f-mono text-xs py-2" style={{ color: 'var(--dim)' }}>
                &gt; {partnerName || 'stranger'} disconnected
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Composer or Ended Bar */}
          {status === "chatting" ? (
            <div className="shrink-0 pt-2">
              {replyingTo && (
                <div
                  className="flex items-center justify-between px-3 py-2 mb-2 rounded-xl text-xs"
                  style={{
                    backgroundColor: 'var(--panel)',
                    border: 'var(--b) solid var(--line-2)',
                    borderLeft: '4px solid var(--acc)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="f-px text-[9px]" style={{ color: 'var(--acc)' }}>
                      replying to {replyingTo.sender === "me" ? "yourself" : partnerName || "stranger"}
                    </div>
                    <div className="truncate" style={{ color: 'var(--soft)' }}>
                      {replyingTo.text}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    className="bg-transparent border-0 cursor-pointer p-1"
                    style={{ color: 'var(--dim)' }}
                  >
                    <X size={15} />
                  </button>
                </div>
              )}

              <form onSubmit={sendMessage} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDrawCard}
                  className="arc-btn px-3 py-3 text-sm shrink-0"
                  title="Draw a Reveal Together question card"
                >
                  🃏
                </button>
                <button
                  type="button"
                  onClick={sendIcebreaker}
                  className="arc-btn sun px-3 py-3 text-sm shrink-0"
                  title="Send a random icebreaker"
                >
                  🎲
                </button>
                <input
                  type="text"
                  value={message}
                  onChange={handleInputChange}
                  placeholder="say something nice..."
                  className="arc-input flex-1"
                />
                <button
                  type="submit"
                  disabled={!message.trim()}
                  className="arc-btn lime px-5 py-3 text-sm shrink-0"
                >
                  <span>send</span>
                  <span className="arr">→</span>
                </button>
              </form>
            </div>
          ) : (
            <div
              className="shrink-0 pt-3 pb-2 text-center border-t"
              style={{ borderColor: 'var(--line)' }}
            >
              <p className="f-mono text-xs mb-3" style={{ color: 'var(--dim)' }}>
                chat ended. plenty more strangers out there.
              </p>
              <div className="flex items-center justify-center gap-3">
                <button type="button" onClick={handleNextStranger} className="arc-btn lime px-6 py-2.5">
                  <span>next stranger</span>
                  <span className="arr">→</span>
                </button>
                <button type="button" onClick={handleLeaveToHome} className="arc-btn px-5 py-2.5">
                  home
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* MODALS */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        reportData={reportData}
        setReportData={setReportData}
        onSubmit={submitReport}
        isSending={isSendingReport}
      />

      {incomingRequest && (
        <div className="fixed inset-0 flex items-center justify-center z-[60] p-4" style={{ backgroundColor: 'var(--scrim)' }}>
          <div
            className="p-6 rounded-[18px] text-center max-w-sm w-full anim-sheet"
            style={{
              backgroundColor: 'var(--panel)',
              border: 'var(--b) solid var(--acc-line)',
              boxShadow: '0 6px 0 0 var(--sh)',
            }}
          >
            <div className="f-px mb-2" style={{ color: 'var(--acc)' }}>
              GAME INVITE
            </div>
            <h3 className="text-xl font-extrabold mb-2" style={{ color: 'var(--ink)' }}>
              {partnerName || 'Stranger'} wants to play!
            </h3>
            <p className="text-sm mb-6" style={{ color: 'var(--soft)' }}>
              {incomingRequest.startsWith('chess-')
                ? `Chess (${incomingRequest.split('-')[1] === '3' ? '3 Min Blitz' : incomingRequest.split('-')[1] === '10' ? '10 Min Rapid' : 'Unlimited'})`
                : incomingRequest === 'tictactoe'
                ? 'Tic-Tac-Toe'
                : incomingRequest === 'connect4'
                ? 'Connect 4'
                : incomingRequest === 'dotsboxes'
                ? 'Dots & Boxes'
                : incomingRequest === 'reaction'
                ? 'Reaction Time'
                : incomingRequest === 'guessnumber'
                ? 'Guess the Number (Hot & Cold)'
                : incomingRequest === 'tugofwar'
                ? 'Tug of War (Tap Battle)'
                : incomingRequest === 'typing'
                ? 'Typing Speed Race'
                : incomingRequest === 'twotruths'
                ? '2 Truths & a Lie'
                : incomingRequest}
            </p>
            <div className="flex gap-3 justify-center">
              <button type="button" onClick={acceptGame} className="arc-btn lime px-6">
                accept
              </button>
              <button type="button" onClick={declineGame} className="arc-btn coral px-6">
                decline
              </button>
            </div>
          </div>
        </div>
      )}

      {incomingDrawOffer && (
        <div className="fixed inset-0 flex items-center justify-center z-[60] p-4" style={{ backgroundColor: 'var(--scrim)' }}>
          <div
            className="p-6 rounded-[18px] text-center max-w-sm w-full anim-sheet"
            style={{
              backgroundColor: 'var(--panel)',
              border: 'var(--b) solid var(--acc-line)',
              boxShadow: '0 6px 0 0 var(--sh)',
            }}
          >
            <div className="text-3xl mb-2">🤝</div>
            <h3 className="text-xl font-extrabold mb-2" style={{ color: 'var(--ink)' }}>
              Draw Offered
            </h3>
            <p className="text-sm mb-6" style={{ color: 'var(--soft)' }}>
              Stranger wants to end the game in a draw.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                type="button"
                onClick={() => { if (roomId) { getSocket().emit('accept_draw', { roomId }); setIncomingDrawOffer(false); } }}
                className="arc-btn lime"
              >
                yes, draw
              </button>
              <button
                type="button"
                onClick={() => { if (roomId) { getSocket().emit('decline_draw', { roomId }); setIncomingDrawOffer(false); } }}
                className="arc-btn coral"
              >
                continue
              </button>
            </div>
          </div>
        </div>
      )}

      {showGameSelector && (
        <div
          className="fixed inset-0 flex items-center justify-center z-[60] p-4"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setShowGameSelector(false)}
        >
          <div
            className="p-6 max-w-md w-full rounded-[18px] anim-sheet"
            style={{
              backgroundColor: 'var(--panel)',
              border: 'var(--b) solid var(--acc-line)',
              boxShadow: '0 6px 0 0 var(--sh)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <span className="f-px" style={{ color: 'var(--acc)' }}>
                {chessSubmenu ? 'CHESS TIME CONTROL' : 'PICK A GAME'}
              </span>
              <button type="button" onClick={() => setShowGameSelector(false)} className="arc-btn px-2 py-1 text-xs">
                ✕
              </button>
            </div>

            {!chessSubmenu ? (
              <div className="grid grid-cols-2 gap-2.5">
                <button type="button" onClick={() => sendGameRequest('tictactoe')} className="arc-btn flex-col py-3.5 text-xs sm:text-sm">
                  <span className="text-2xl">❌⭕</span>
                  <span>tic-tac-toe</span>
                </button>
                <button type="button" onClick={() => sendGameRequest('connect4')} className="arc-btn flex-col py-3.5 text-xs sm:text-sm">
                  <span className="text-2xl">🔴🟡</span>
                  <span>connect 4</span>
                </button>
                <button type="button" onClick={() => sendGameRequest('guessnumber')} className="arc-btn flex-col py-3.5 text-xs sm:text-sm">
                  <span className="text-2xl">🔢</span>
                  <span>guess number</span>
                </button>
                <button type="button" onClick={() => sendGameRequest('tugofwar')} className="arc-btn flex-col py-3.5 text-xs sm:text-sm">
                  <span className="text-2xl">🪢</span>
                  <span>tug of war</span>
                </button>
                <button type="button" onClick={() => sendGameRequest('dotsboxes')} className="arc-btn flex-col py-3.5 text-xs sm:text-sm">
                  <span className="text-2xl">🟦</span>
                  <span>dots &amp; boxes</span>
                </button>
                <button type="button" onClick={() => sendGameRequest('reaction')} className="arc-btn flex-col py-3.5 text-xs sm:text-sm">
                  <span className="text-2xl">⚡</span>
                  <span>reaction</span>
                </button>
                <button type="button" onClick={() => sendGameRequest('typing')} className="arc-btn flex-col py-3 text-xs sm:text-sm">
                  <span className="text-2xl">⌨️</span>
                  <span>typing speed</span>
                </button>
                <button type="button" onClick={() => sendGameRequest('twotruths')} className="arc-btn flex-col py-3 text-xs sm:text-sm">
                  <span className="text-2xl">🕵️</span>
                  <span>2 truths &amp; a lie</span>
                </button>
                <button type="button" onClick={() => setChessSubmenu(true)} className="arc-btn lime col-span-2 flex-col py-3.5 text-sm">
                  <span className="text-2xl">♟️</span>
                  <span>chess (blitz / rapid / unlimited)</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => sendGameRequest('chess-3')} className="arc-btn flex-col py-4">
                  <span className="text-2xl">⚡</span>
                  <span>3 min blitz</span>
                </button>
                <button type="button" onClick={() => sendGameRequest('chess-10')} className="arc-btn flex-col py-4">
                  <span className="text-2xl">⏱️</span>
                  <span>10 min rapid</span>
                </button>
                <button type="button" onClick={() => sendGameRequest('chess-unlimited')} className="arc-btn col-span-2 flex-col py-4">
                  <span className="text-2xl">♾️</span>
                  <span>unlimited</span>
                </button>
                <button type="button" onClick={() => setChessSubmenu(false)} className="arc-btn col-span-2 py-2.5 text-xs">
                  ← back
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showBlockConfirm && (
        <div
          className="fixed inset-0 flex items-center justify-center z-[60] p-4"
          style={{ backgroundColor: 'var(--scrim)' }}
          onClick={() => setShowBlockConfirm(false)}
        >
          <div
            className="p-6 rounded-[18px] text-center max-w-sm w-full anim-sheet"
            style={{
              backgroundColor: 'var(--panel)',
              border: 'var(--b) solid var(--acc-line)',
              boxShadow: '0 6px 0 0 var(--sh)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="f-px mb-2" style={{ color: 'var(--hot)' }}>
              BLOCK STRANGER
            </div>
            <h3 className="text-xl font-extrabold mb-2" style={{ color: 'var(--ink)' }}>
              Block this stranger for 10 minutes?
            </h3>
            <p className="text-xs f-mono mb-6" style={{ color: 'var(--dim)' }}>
              you will leave this room and won&apos;t be matched with them again for 10 minutes.
            </p>
            <div className="flex gap-3 justify-center">
              <button type="button" onClick={confirmBlock} className="arc-btn coral px-5">
                yes, block
              </button>
              <button type="button" onClick={() => setShowBlockConfirm(false)} className="arc-btn px-5">
                cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default ChatInterface;
