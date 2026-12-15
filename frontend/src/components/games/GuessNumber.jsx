import React, { useState } from 'react';

function getHotColdMeta(diff) {
  if (diff === 0) return { label: 'EXACT MATCH!', emoji: '🎯', bg: 'var(--lime)', color: 'var(--dark)' };
  if (diff <= 5) return { label: 'SCORCHING HOT', emoji: '🔥', bg: 'var(--coral)', color: 'var(--dark)' };
  if (diff <= 15) return { label: 'WARM', emoji: '🌶️', bg: 'var(--sun)', color: 'var(--dark)' };
  if (diff <= 30) return { label: 'COOL', emoji: '🌤️', bg: 'var(--sky)', color: 'var(--dark)' };
  return { label: 'FREEZING COLD', emoji: '🧊', bg: 'var(--panel-2)', color: 'var(--ink)' };
}

export const GuessNumber = ({ board, onMove, winner, mySymbol, isMyTurn, statusMessage }) => {
  const [guessInput, setGuessInput] = useState('');

  const secret = board?.secret ?? null;
  const guesses = Array.isArray(board?.guesses) ? board.guesses : [];
  const tossWinner = board?.firstTurn ?? null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (winner || !isMyTurn || secret === null) return;
    const num = parseInt(guessInput, 10);
    if (isNaN(num) || num < 1 || num > 100) return;
    setGuessInput('');
    onMove({ guess: num });
  };

  return (
    <div
      className="flex flex-col flex-1 p-3 sm:p-4 items-center justify-between relative h-full overflow-hidden rounded-[14px]"
      style={{ backgroundColor: 'var(--panel)' }}
    >
      {statusMessage && (
        <div
          className="absolute inset-0 flex items-center justify-center z-10 f-px text-sm"
          style={{ backgroundColor: 'var(--scrim)', color: 'var(--ink)' }}
        >
          {statusMessage}
        </div>
      )}

      {/* Header */}
      <div className="w-full flex items-center justify-between gap-2 shrink-0">
        <div>
          <div className="f-px text-[10px]" style={{ color: 'var(--acc)' }}>
            HOT &amp; COLD · 1–100
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold m-0 leading-tight" style={{ color: 'var(--ink)' }}>
            guess the number
          </h3>
        </div>

        <div
          className="f-px px-2.5 py-1 rounded-lg text-[10px]"
          style={
            winner
              ? { backgroundColor: 'var(--lime)', color: 'var(--dark)', border: '1.6px solid var(--dark)' }
              : isMyTurn
              ? { backgroundColor: 'var(--lime)', color: 'var(--dark)', border: '1.6px solid var(--dark)' }
              : { backgroundColor: 'var(--panel-2)', color: 'var(--dim)', border: '1.6px solid var(--line-2)' }
          }
        >
          {winner
            ? winner === mySymbol
              ? 'you won!'
              : 'stranger won!'
            : isMyTurn
            ? 'your turn'
            : 'their turn'}
        </div>
      </div>

      {/* Toss Banner */}
      {tossWinner && (
        <div
          className="w-full text-center f-mono text-[11px] py-1.5 px-3 rounded-xl my-2 shrink-0"
          style={{
            backgroundColor: 'var(--panel-2)',
            border: '1.5px dashed var(--line-2)',
            color: 'var(--soft)',
          }}
        >
          🪙 coin toss: <strong style={{ color: 'var(--ink)' }}>{tossWinner === mySymbol ? 'you go first!' : 'stranger goes first!'}</strong>
        </div>
      )}

      {/* Guess History Log */}
      <div className="w-full flex-1 overflow-y-auto space-y-1.5 my-1 pr-1 min-h-0">
        {guesses.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4">
            <div className="text-3xl mb-1.5">🔢</div>
            <p className="f-mono text-xs m-0" style={{ color: 'var(--dim)' }}>
              {secret === null
                ? 'flipping coin & picking a secret number...'
                : 'pick any number from 1 to 100. first to hit it wins!'}
            </p>
          </div>
        ) : (
          guesses.map((g, idx) => {
            const diff = secret !== null ? Math.abs(g.value - secret) : 99;
            const meta = getHotColdMeta(diff);
            const isMine = g.symbol === mySymbol;
            return (
              <div
                key={idx}
                className="flex items-center justify-between px-3 py-2 rounded-xl text-xs anim-rise"
                style={{
                  backgroundColor: 'var(--panel-2)',
                  border: '1.5px solid var(--line-2)',
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="arc-ccb">{isMine ? 'YOU' : 'THEM'}</span>
                  <span className="font-extrabold text-base f-mono" style={{ color: 'var(--ink)' }}>
                    {g.value}
                  </span>
                </div>
                <span
                  className="f-px px-2 py-0.5 rounded-md text-[10px]"
                  style={{
                    backgroundColor: meta.bg,
                    color: meta.color,
                    border: '1.4px solid var(--dark)',
                  }}
                >
                  {meta.emoji} {meta.label}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Input Bar */}
      {!winner && (
        <form onSubmit={handleSubmit} className="w-full flex items-center gap-2 pt-2 shrink-0">
          <input
            type="number"
            min={1}
            max={100}
            value={guessInput}
            onChange={(e) => setGuessInput(e.target.value)}
            disabled={!isMyTurn || secret === null}
            placeholder={isMyTurn ? '1 - 100...' : 'wait for stranger...'}
            className="arc-input flex-1 text-center f-mono font-bold text-base py-2.5"
          />
          <button
            type="submit"
            disabled={!isMyTurn || secret === null || !guessInput}
            className="arc-btn lime px-5 py-2.5 text-sm shrink-0"
          >
            guess →
          </button>
        </form>
      )}
    </div>
  );
};

export default GuessNumber;
