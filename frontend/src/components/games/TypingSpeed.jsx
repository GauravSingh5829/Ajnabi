import React, { useState, useRef } from 'react';

export const TYPING_PROMPTS = [
  'two strangers walk into an ajnabi room and start a chess duel',
  'the quick pixel frog hops across the dotted paper arcade',
  'zero profiles zero logs just fast fingers and good vibes',
  'tap fast play smart and watch your opponent race the bar',
  'bright lime buttons click cleanly under midnight neon lights',
  'every keystroke counts when you are racing a stranger live',
  'tiny pixel creatures wander freely across the glowing screen',
  'connect four in a row before your rival spots the trap',
];

export const TypingSpeed = ({ board, onMove, winner, mySymbol, statusMessage }) => {
  const [typed, setTyped] = useState('');
  const lastEmitRef = useRef(0);

  const prompt = board?.prompt || '';
  const startTime = board?.startTime || Date.now();
  const oppSymbol = mySymbol === 'X' ? 'O' : 'X';
  const myStats = board?.progress?.[mySymbol] || { wpm: 0, pct: 0, done: false };
  const oppStats = board?.progress?.[oppSymbol] || { wpm: 0, pct: 0, done: false };

  const handleChange = (e) => {
    if (winner || !prompt) return;
    const val = e.target.value;
    setTyped(val);

    // Count matching prefix characters
    let correct = 0;
    for (let i = 0; i < val.length && i < prompt.length; i++) {
      if (val[i] === prompt[i]) correct++;
      else break;
    }

    const pct = Math.min(100, Math.round((correct / prompt.length) * 100));
    const elapsedMin = Math.max(0.02, (Date.now() - startTime) / 60000);
    const wpm = Math.round((correct / 5) / elapsedMin);
    const done = val === prompt;

    const now = Date.now();
    if (done || now - lastEmitRef.current > 280) {
      lastEmitRef.current = now;
      onMove({ wpm, pct, done });
    }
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
            LIVE RACE · FIRST TO 100%
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold m-0 leading-tight" style={{ color: 'var(--ink)' }}>
            typing speed
          </h3>
        </div>
        <div
          className="f-px px-2.5 py-1 rounded-lg text-[10px]"
          style={
            winner
              ? { backgroundColor: 'var(--lime)', color: 'var(--dark)', border: '1.5px solid var(--dark)' }
              : { backgroundColor: 'var(--sun)', color: 'var(--dark)', border: '1.5px solid var(--dark)' }
          }
        >
          {winner ? (winner === mySymbol ? 'you won!' : 'stranger won!') : `${myStats.wpm} WPM`}
        </div>
      </div>

      {/* Live Racer Progress Bars */}
      <div className="w-full space-y-2 mb-2.5 shrink-0">
        <div>
          <div className="flex justify-between f-mono text-[11px] mb-1">
            <span style={{ color: 'var(--acc)', fontWeight: 700 }}>YOU ({myStats.wpm} wpm)</span>
            <span style={{ color: 'var(--ink)' }}>{myStats.pct}%</span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--panel-2)', border: '1.4px solid var(--line-2)' }}>
            <div className="h-full transition-all duration-150" style={{ width: `${myStats.pct}%`, backgroundColor: 'var(--lime)' }} />
          </div>
        </div>

        <div>
          <div className="flex justify-between f-mono text-[11px] mb-1">
            <span style={{ color: 'var(--hot)', fontWeight: 700 }}>STRANGER ({oppStats.wpm} wpm)</span>
            <span style={{ color: 'var(--ink)' }}>{oppStats.pct}%</span>
          </div>
          <div className="w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--panel-2)', border: '1.4px solid var(--line-2)' }}>
            <div className="h-full transition-all duration-150" style={{ width: `${oppStats.pct}%`, backgroundColor: 'var(--coral)' }} />
          </div>
        </div>
      </div>

      {/* Prompt Box */}
      <div
        className="w-full p-3 rounded-[14px] f-mono text-sm sm:text-base leading-relaxed mb-2.5 select-none"
        style={{
          backgroundColor: 'var(--panel-2)',
          border: 'var(--b) solid var(--line-2)',
        }}
      >
        {!prompt ? (
          <span style={{ color: 'var(--dim)' }}>loading race prompt...</span>
        ) : (
          prompt.split('').map((ch, idx) => {
            let style = { color: 'var(--dim)' };
            if (idx < typed.length) {
              if (typed[idx] === ch) {
                style = { color: 'var(--acc)', fontWeight: 700 };
              } else {
                style = { backgroundColor: 'var(--coral)', color: 'var(--dark)', borderRadius: '2px' };
              }
            } else if (idx === typed.length) {
              style = { color: 'var(--ink)', borderBottom: '2.5px solid var(--acc)', fontWeight: 700 };
            }
            return (
              <span key={idx} style={style}>
                {ch}
              </span>
            );
          })
        )}
      </div>

      {/* Typing Input */}
      <input
        type="text"
        value={typed}
        onChange={handleChange}
        onPaste={(e) => e.preventDefault()}
        disabled={Boolean(winner) || !prompt}
        autoFocus
        placeholder={prompt ? 'type the sentence above as fast as you can...' : 'waiting...'}
        className="arc-input f-mono text-sm shrink-0"
      />
    </div>
  );
};

export default TypingSpeed;
