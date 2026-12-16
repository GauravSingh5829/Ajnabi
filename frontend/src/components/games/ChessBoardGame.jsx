import React, { useState, useEffect, useRef } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';

// Crisp, sharp turn notification sound via Web Audio API (zero external asset lag)
function playSharpTurnSound() {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1320, now + 0.06);

        gain.gain.setValueAtTime(0.28, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.17);
    } catch {
        // Ignore if audio context is blocked before user gesture
    }
}

export const ChessBoardGame = ({ 
    gameState, 
    onMove, 
    mySymbol, 
    isMyTurn, 
    statusMessage, 
    onGameEnd,
    onOfferDraw,
    drawStatusMessage
}) => {
    const [game, setGame] = useState(new Chess());
    const [optionSquares, setOptionSquares] = useState({});
    const [selectedSquare, setSelectedSquare] = useState(null);
    
    // Promotion state
    const [pendingPromotion, setPendingPromotion] = useState(null); // { from, to }
    const [lastMove, setLastMove] = useState(null); // { from, to }
    const prevFenRef = useRef('start');
    
    // Timer state
    const [whiteTime, setWhiteTime] = useState(null);
    const [blackTime, setBlackTime] = useState(null);
    const onGameEndRef = useRef(onGameEnd);
    const gameEndedRef = useRef(false);

    useEffect(() => {
        onGameEndRef.current = onGameEnd;
    }, [onGameEnd]);

    // Sync board from incoming gameState
    useEffect(() => {
        const newGame = new Chess();
        if (gameState && gameState.fen && gameState.fen !== 'start') {
            try { newGame.load(gameState.fen); } catch(e) { console.error('FEN load error:', e); }
        }
        setGame(newGame);
        setLastMove(gameState?.lastMove || null);

        // Play sharp turn sound when opponent just made a move and it becomes my turn
        const incomingFen = gameState?.fen || 'start';
        const amIWhiteLocal = mySymbol === 'X';
        const myColorLocal = amIWhiteLocal ? 'w' : 'b';
        if (incomingFen !== 'start' && incomingFen !== prevFenRef.current && newGame.turn() === myColorLocal && !newGame.isGameOver()) {
            playSharpTurnSound();
        }
        prevFenRef.current = incomingFen;

        // Clear any selection when board updates from opponent
        setSelectedSquare(null);
        setOptionSquares({});
        setPendingPromotion(null);

        if (gameState) {
            if (gameState.whiteTime !== undefined) setWhiteTime(gameState.whiteTime);
            if (gameState.blackTime !== undefined) setBlackTime(gameState.blackTime);
            if (incomingFen === 'start') gameEndedRef.current = false;
        }
    }, [gameState, mySymbol]);

    // Timer countdown
    useEffect(() => {
        if (whiteTime === null || blackTime === null) return;
        if (game.isGameOver()) return;

        const interval = setInterval(() => {
            if (game.turn() === 'w') {
                setWhiteTime(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
            } else {
                setBlackTime(prev => (prev !== null && prev > 0 ? prev - 1 : 0));
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [game, whiteTime, blackTime]);

    // Detect timeout without calling parent setState inside a state updater
    useEffect(() => {
        if (gameEndedRef.current || game.isGameOver()) return;
        if (whiteTime === 0) {
            gameEndedRef.current = true;
            onGameEndRef.current?.(mySymbol === 'X' ? 'my_timeout' : 'opponent_timeout');
        } else if (blackTime === 0) {
            gameEndedRef.current = true;
            onGameEndRef.current?.(mySymbol === 'O' ? 'my_timeout' : 'opponent_timeout');
        }
    }, [whiteTime, blackTime, mySymbol, game]);

    // Detect checkmate/draw
    useEffect(() => {
        if (gameEndedRef.current) return;
        if (game.isCheckmate()) {
            gameEndedRef.current = true;
            const winnerIsWhite = game.turn() === 'b';
            const amIWhite = mySymbol === 'X';
            onGameEndRef.current?.(winnerIsWhite === amIWhite ? 'me' : 'opponent');
        } else if (game.isDraw()) {
            gameEndedRef.current = true;
            onGameEndRef.current?.('draw');
        }
    }, [game, mySymbol]);

    const formatTime = (seconds) => {
        if (seconds === null) return null;
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    // Determine whose turn it is based on the engine, not socket state
    const amIWhite = mySymbol === 'X';
    const myColor = amIWhite ? 'w' : 'b';
    const isMyTurnNow = game.turn() === myColor;

    const showMoveOptions = (square) => {
        const moves = game.moves({ square, verbose: true });
        if (moves.length === 0) {
            setOptionSquares({});
            return false;
        }
        const newSquares = {};
        moves.forEach(move => {
            const targetPiece = game.get(move.to);
            const isCapture = targetPiece !== null || move.flags.includes('e');
            if (isCapture) {
                // Red tint on the entire tile for captures
                newSquares[move.to] = { background: 'rgba(239, 68, 68, 0.45)' };
            } else {
                // Solid black dot for normal moves
                newSquares[move.to] = {
                    background: 'radial-gradient(circle, rgba(0, 0, 0, 0.65) 22%, transparent 23%)',
                    borderRadius: '50%',
                };
            }
        });
        newSquares[square] = { background: 'rgba(255, 255, 0, 0.4)' };
        setOptionSquares(newSquares);
        return true;
    };

    // Execute a move (used for normal moves and after promotion choice)
    const executeMove = (from, to, promotionPiece) => {
        const gameCopy = new Chess(game.fen());
        try {
            const move = gameCopy.move({ from, to, promotion: promotionPiece || undefined });
            if (move) {
                const moveMark = { from, to };
                prevFenRef.current = gameCopy.fen();
                setGame(gameCopy);
                setLastMove(moveMark);
                onMove({ fen: gameCopy.fen(), whiteTime, blackTime, lastMove: moveMark });
            }
        } catch (e) {
            console.error('Move error:', e);
        }
        setSelectedSquare(null);
        setOptionSquares({});
    };

    // Handle promotion piece choice from dialog
    const handlePromotionChoice = (piece) => {
        if (!pendingPromotion) return;
        executeMove(pendingPromotion.from, pendingPromotion.to, piece);
        setPendingPromotion(null);
    };

    // Click handler — receives { piece, square } from react-chessboard v5
    const handleSquareClick = (clickData) => {
        const square = typeof clickData === 'object' ? clickData.square : clickData;
        if (!square) return;

        if (pendingPromotion) return; // Block clicks while promotion dialog is open
        if (!isMyTurnNow) return;
        
        const clickedPiece = game.get(square);

        // No piece selected yet — try to select one
        if (!selectedSquare) {
            if (clickedPiece && clickedPiece.color === myColor) {
                setSelectedSquare(square);
                showMoveOptions(square);
            }
            return;
        }

        // If clicking another own piece, switch selection
        if (clickedPiece && clickedPiece.color === myColor) {
            setSelectedSquare(square);
            showMoveOptions(square);
            return;
        }

        // Check if this is a promotion move
        const movingPiece = game.get(selectedSquare);
        const isPromotion = movingPiece && movingPiece.type === 'p' && 
            ((myColor === 'w' && square[1] === '8') || (myColor === 'b' && square[1] === '1'));

        if (isPromotion) {
            // Validate move is legal before showing dialog
            const testGame = new Chess(game.fen());
            try {
                const testMove = testGame.move({ from: selectedSquare, to: square, promotion: 'q' });
                if (testMove) {
                    setPendingPromotion({ from: selectedSquare, to: square });
                    return; // Wait for user choice
                }
            } catch(e) {}
            setSelectedSquare(null);
            setOptionSquares({});
            return;
        }

        // Normal move
        executeMove(selectedSquare, square, undefined);
    };

    const isCheck = game.inCheck();
    const isMate = game.isCheckmate();
    const isDraw = game.isDraw();
    const boardOrientation = amIWhite ? 'white' : 'black';
    
    let displayMessage = '';
    if (drawStatusMessage) {
        displayMessage = drawStatusMessage;
    } else if (isMate) {
        displayMessage = game.turn() === myColor ? 'You got Checkmated 😢' : 'You Won by Checkmate! 🎉';
    } else if (isDraw) {
        displayMessage = 'Draw! 🤝';
    } else if (isCheck) {
        displayMessage = game.turn() === myColor ? '🚨 YOU ARE IN CHECK!' : '🚨 OPPONENT IN CHECK!';
    } else {
        displayMessage = isMyTurnNow ? '👇 YOUR TURN' : '⏳ OPPONENT\'S TURN...';
    }

    const oppTime = amIWhite ? formatTime(blackTime) : formatTime(whiteTime);
    const myTime = amIWhite ? formatTime(whiteTime) : formatTime(blackTime);
    const isOppTurn = game.turn() !== myColor;

    // Combine last-move highlights underneath active move-option highlights
    const combinedSquareStyles = {
        ...(lastMove?.from
            ? {
                  [lastMove.from]: {
                      background: 'rgba(255, 210, 63, 0.45)',
                      boxShadow: 'inset 0 0 0 2.5px #17121f',
                  },
              }
            : {}),
        ...(lastMove?.to
            ? {
                  [lastMove.to]: {
                      background: 'rgba(255, 210, 63, 0.7)',
                      boxShadow: 'inset 0 0 0 3px #17121f',
                  },
              }
            : {}),
        ...optionSquares,
    };

    const promotionPieces = [
        { piece: 'q', label: '♛', name: 'Queen' },
        { piece: 'r', label: '♜', name: 'Rook' },
        { piece: 'b', label: '♝', name: 'Bishop' },
        { piece: 'n', label: '♞', name: 'Knight' },
    ];

    return (
        <div
            className="flex flex-col flex-1 p-2 sm:p-3 items-center justify-between relative h-full overflow-y-auto rounded-[14px]"
            style={{ backgroundColor: 'var(--panel)' }}
        >
             {statusMessage && (
                 <div className="absolute inset-0 flex items-center justify-center z-10 f-px text-sm rounded-[14px]" style={{ backgroundColor: 'var(--scrim)', color: 'var(--ink)' }}>
                     {statusMessage}
                 </div>
             )}
             
             {/* PROMOTION DIALOG */}
             {pendingPromotion && (
                  <div className="absolute inset-0 flex items-center justify-center z-30 rounded-[14px]" style={{ backgroundColor: 'var(--scrim)' }}>
                      <div
                          className="rounded-[18px] p-5 text-center"
                          style={{
                              backgroundColor: 'var(--panel)',
                              border: 'var(--b) solid var(--acc-line)',
                              boxShadow: '0 4px 0 0 var(--sh)',
                          }}
                      >
                          <div className="f-px mb-3" style={{ color: 'var(--acc)' }}>PROMOTE PAWN</div>
                          <div className="flex gap-2.5">
                              {promotionPieces.map(({ piece, label, name }) => (
                                  <button
                                      key={piece}
                                      type="button"
                                      onClick={() => handlePromotionChoice(piece)}
                                      className="arc-btn w-14 h-14 text-3xl p-0"
                                      title={name}
                                  >
                                      {label}
                                  </button>
                              ))}
                          </div>
                      </div>
                  </div>
             )}

             {/* ALWAYS-VISIBLE TOP HUD: Opponent Clock + Status + My Clock */}
             <div className="w-full max-w-[300px] sm:max-w-[330px] flex items-center justify-between gap-1.5 mb-1.5 shrink-0">
                  <div
                      className="f-mono text-[11px] sm:text-xs font-bold px-2 py-1 rounded-lg shrink-0"
                      style={
                          oppTime && isOppTurn
                              ? { backgroundColor: 'var(--sun)', color: 'var(--dark)', border: '1.5px solid var(--dark)' }
                              : { backgroundColor: 'var(--panel-2)', color: 'var(--dim)', border: '1.5px solid var(--line-2)' }
                      }
                      title="Opponent Timer"
                  >
                      ⏱ {oppTime ? `OPP ${oppTime}` : 'OPP ∞'}
                  </div>

                  <div
                      className="f-px text-[9px] sm:text-[10px] px-2 py-1 rounded-lg truncate"
                      style={
                          isCheck || isMate
                              ? { backgroundColor: 'var(--coral)', color: 'var(--dark)', border: '1.5px solid var(--dark)' }
                              : isMyTurnNow
                              ? { backgroundColor: 'var(--lime)', color: 'var(--dark)', border: '1.5px solid var(--dark)' }
                              : { backgroundColor: 'var(--panel-2)', color: 'var(--dim)', border: '1.5px solid var(--line-2)' }
                      }
                  >
                      {displayMessage}
                  </div>

                  <div
                      className="f-mono text-[11px] sm:text-xs font-bold px-2 py-1 rounded-lg shrink-0"
                      style={
                          myTime && isMyTurnNow
                              ? { backgroundColor: 'var(--lime)', color: 'var(--dark)', border: '1.5px solid var(--dark)' }
                              : { backgroundColor: 'var(--panel-2)', color: 'var(--dim)', border: '1.5px solid var(--line-2)' }
                      }
                      title="Your Timer"
                  >
                      ⏱ {myTime ? `YOU ${myTime}` : 'YOU ∞'}
                  </div>
              </div>
              
              {/* CHESSBOARD — sized to fit cleanly on both mobile & laptop */}
              <div className="w-[min(100%,215px)] sm:w-[min(100%,285px)] md:w-[min(100%,300px)] mx-auto shrink-0">
                   <div
                       className="rounded-[12px] overflow-hidden"
                       style={{
                           border: 'var(--b) solid var(--acc-line)',
                           boxShadow: '0 3px 0 0 var(--sh)',
                       }}
                   >
                       <Chessboard 
                          options={{
                              position: game.fen(),
                              onSquareClick: handleSquareClick,
                              squareStyles: combinedSquareStyles,
                              boardOrientation: boardOrientation,
                              allowDragging: false,
                              darkSquareStyle: { backgroundColor: '#86a915' },
                              lightSquareStyle: { backgroundColor: '#f3eee3' },
                          }}
                       />
                   </div>
              </div>

              {/* BOTTOM BAR: Offer Draw */}
              <div className="w-full max-w-[300px] sm:max-w-[330px] flex justify-between items-center mt-1.5 shrink-0">
                  <span className="f-px text-[10px]" style={{ color: 'var(--dim)' }}>
                      {amIWhite ? '♔ white' : '♚ black'}
                  </span>
                  {onOfferDraw && !game.isGameOver() && (
                      <button 
                          type="button"
                          onClick={onOfferDraw}
                          className="arc-btn px-3 py-1 text-[11px]"
                      >
                          🤝 offer draw
                      </button>
                  )}
              </div>
        </div>
    );
};

export default ChessBoardGame;
