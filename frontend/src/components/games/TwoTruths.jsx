import React, { useState } from 'react';

export const TwoTruths = ({ board, onMove, winner, mySymbol, statusMessage }) => {
  const [stmts, setStmts] = useState(['', '', '']);
  const [lieIndex, setLieIndex] = useState(0);

  const phase = board?.phase || 'writing'; // 'writing' | 'guessing' | 'result'
  const authorSymbol = board?.authorSymbol || 'X';
  const amAuthor = mySymbol === authorSymbol;
  const statements = Array.isArray(board?.statements) ? board.statements : [];
  const guessIndex = board?.guessIndex ?? null;
  const actualLieIndex = board?.lieIndex ?? null;
  const guesserCorrect = board?.guesserCorrect ?? null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (stmts.some((s) => !s.trim())) return;
    onMove({
      phase: 'submit',
      statements: stmts.map((s) => s.trim()),
      lieIndex,
    });
  };

  const handleGuess = (idx) => {
    if (winner || amAuthor || phase !== 'guessing') return;
    onMove({ phase: 'guess', guessIndex: idx });
  };

  return (
    <div
      className="flex flex-col flex-1 p-3 sm:p-4 items-center justify-between relative h-full overflow-y-auto rounded-[14px]"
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
      <div className="w-full flex items-center justify-between gap-2 shrink-0 mb-2">
        <div>
          <div className="f-px text-[10px]" style={{ color: 'var(--acc)' }}>
            BLUFF &amp; GUESS · {amAuthor ? 'YOU WRITE' : 'YOU GUESS'}
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold m-0 leading-tight" style={{ color: 'var(--ink)' }}>
            2 truths &amp; a lie
          </h3>
        </div>
        <div
          className="f-px px-2.5 py-1 rounded-lg text-[10px]"
          style={{
            backgroundColor: phase === 'result' ? 'var(--lime)' : 'var(--sun)',
            color: 'var(--dark)',
            border: '1.5px solid var(--dark)',
          }}
        >
          {phase === 'writing' ? 'writing' : phase === 'guessing' ? 'spot the lie' : 'revealed'}
        </div>
      </div>

      {/* Body */}
      <div className="w-full flex-1 flex flex-col justify-center gap-2.5 my-1">
        {phase === 'writing' && amAuthor && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 w-full">
            <p className="f-mono text-[11px] m-0 text-center" style={{ color: 'var(--dim)' }}>
              write 2 true things and 1 lie, then mark which one is the lie:
            </p>
            {[0, 1, 2].map((i) => {
              const isLie = lieIndex === i;
              return (
                <div key={i} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setLieIndex(i)}
                    className="arc-btn px-2.5 py-2 text-[10px] shrink-0"
                    style={
                      isLie
                        ? { backgroundColor: 'var(--coral)', color: 'var(--dark)', borderColor: 'var(--dark)' }
                        : undefined
                    }
                    title="Mark as the lie"
                  >
                    {isLie ? '🤥 lie' : '✅ truth'}
                  </button>
                  <input
                    type="text"
                    maxLength={120}
                    required
                    value={stmts[i]}
                    onChange={(e) => {
                      const next = [...stmts];
                      next[i] = e.target.value;
                      setStmts(next);
                    }}
                    placeholder={`statement ${i + 1}...`}
                    className="arc-input flex-1 text-xs sm:text-sm py-2"
                  />
                </div>
              );
            })}
            <button type="submit" className="arc-btn lime w-full py-2.5 text-sm mt-1">
              lock it in →
            </button>
          </form>
        )}

        {phase === 'writing' && !amAuthor && (
          <div className="flex flex-col items-center justify-center text-center py-6 gap-2">
            <div className="text-4xl animate-bounce">🕵️</div>
            <p className="f-mono text-xs m-0" style={{ color: 'var(--soft)' }}>
              stranger is writing 2 truths and 1 lie...
            </p>
            <p className="f-mono text-[11px] m-0" style={{ color: 'var(--dim)' }}>
              get ready to spot the fake!
            </p>
          </div>
        )}

        {(phase === 'guessing' || phase === 'result') && (
          <div className="flex flex-col gap-2 w-full">
            <p className="f-mono text-[11px] m-0 text-center" style={{ color: 'var(--dim)' }}>
              {phase === 'result'
                ? guesserCorrect
                  ? '🕵️ lie busted!'
                  : '🎭 fooled!'
                : amAuthor
                ? 'waiting for stranger to spot your lie...'
                : 'tap the statement you think is the LIE:'}
            </p>
            {statements.map((s, idx) => {
              const isLie = phase === 'result' && actualLieIndex === idx;
              const wasPicked = phase === 'result' && guessIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleGuess(idx)}
                  disabled={amAuthor || phase !== 'guessing'}
                  className="w-full text-left px-3.5 py-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-between gap-2 transition-transform active:scale-[0.99]"
                  style={{
                    backgroundColor: isLie
                      ? 'var(--coral)'
                      : wasPicked
                      ? 'var(--sun)'
                      : 'var(--panel-2)',
                    color: isLie || wasPicked ? 'var(--dark)' : 'var(--ink)',
                    border: 'var(--b) solid var(--acc-line)',
                    cursor: !amAuthor && phase === 'guessing' ? 'pointer' : 'default',
                  }}
                >
                  <span>
                    <span className="f-px text-[10px] mr-2 opacity-70">0{idx + 1}</span>
                    {s}
                  </span>
                  {isLie && <span className="f-px text-[10px] shrink-0">🤥 LIE</span>}
                  {!isLie && wasPicked && <span className="f-px text-[10px] shrink-0">✗</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default TwoTruths;
