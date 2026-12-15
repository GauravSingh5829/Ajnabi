import React, { useEffect } from 'react';
import { PixelPal } from '../PixelPal';

const MAX_PULL = 16; // -16 = X wins, +16 = O wins

export const TugOfWar = ({ board, onMove, winner, mySymbol, statusMessage }) => {
  const position = typeof board?.position === 'number' ? board.position : 0; // -MAX_PULL .. +MAX_PULL
  const myTaps = board?.taps?.[mySymbol] ?? 0;
  const oppSymbol = mySymbol === 'X' ? 'O' : 'X';
  const oppTaps = board?.taps?.[oppSymbol] ?? 0;

  // Normalize so negative is always "MY SIDE (Left)" and positive is "STRANGER SIDE (Right)"
  const mySignedPos = mySymbol === 'X' ? position : -position;
  // Convert to 0..100% (50% = center, 0% = I win, 100% = Stranger wins)
  const knotPercent = Math.max(4, Math.min(96, 50 + (mySignedPos / MAX_PULL) * 46));

  const handlePull = () => {
    if (winner) return;
    onMove({ pull: true });
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' && !winner && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        handlePull();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [winner, mySymbol]);

  return (
    <div
      className="flex flex-col flex-1 p-3 sm:p-4 items-center justify-between relative h-full overflow-hidden rounded-[14px] select-none"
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
            TAP BATTLE · FIRST TO {MAX_PULL}
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold m-0 leading-tight" style={{ color: 'var(--ink)' }}>
            tug of war
          </h3>
        </div>
        <div className="flex items-center gap-2 f-mono text-xs">
          <span className="arc-ccb">YOU {myTaps}</span>
          <span style={{ color: 'var(--dim)' }}>vs</span>
          <span className="arc-ccb">{oppTaps} THEM</span>
        </div>
      </div>

      {/* Arena Rope Track */}
      <div className="w-full my-auto py-3 flex flex-col items-center gap-3">
        <div className="w-full flex items-center justify-between px-1">
          <div className="flex flex-col items-center">
            <PixelPal variant={0} size={36} />
            <span className="f-px text-[9px] mt-1" style={{ color: 'var(--acc)' }}>
              YOUR SIDE
            </span>
          </div>
          <div className="flex flex-col items-center">
            <PixelPal variant={5} size={36} flip />
            <span className="f-px text-[9px] mt-1" style={{ color: 'var(--hot)' }}>
              THEIR SIDE
            </span>
          </div>
        </div>

        {/* Rope Track Bar */}
        <div
          className="relative w-full h-9 rounded-full overflow-hidden flex items-center"
          style={{
            backgroundColor: 'var(--panel-2)',
            border: 'var(--b) solid var(--acc-line)',
            boxShadow: 'inset 0 2px 0 rgba(0,0,0,0.08)',
          }}
        >
          {/* Left (My) Half Fill */}
          <div
            className="h-full transition-all duration-75"
            style={{
              width: `${knotPercent}%`,
              backgroundColor: 'var(--lime)',
              opacity: 0.45,
            }}
          />
          {/* Center Marker */}
          <div
            className="absolute top-0 bottom-0 left-1/2 w-[2px] -translate-x-1/2"
            style={{ backgroundColor: 'var(--line-2)' }}
          />
          {/* Knot Flag */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-75"
            style={{
              left: `${knotPercent}%`,
              backgroundColor: 'var(--sun)',
              color: 'var(--dark)',
              border: 'var(--b) solid var(--dark)',
              boxShadow: '0 2px 0 0 var(--dark)',
            }}
          >
            🪢
          </div>
        </div>

        <p className="f-mono text-[11px] m-0" style={{ color: 'var(--dim)' }}>
          tap fast (or mash spacebar) to pull the knot to your side!
        </p>
      </div>

      {/* Tap CTA */}
      <button
        type="button"
        onClick={handlePull}
        disabled={Boolean(winner)}
        className="arc-btn lime xl py-3.5 text-lg shrink-0 active:scale-[0.98]"
      >
        <span>{winner ? (winner === mySymbol ? '🎉 YOU PULLED IT!' : '💀 STRANGER WON!') : '⚡ TAP TO PULL!'}</span>
      </button>
    </div>
  );
};

export default TugOfWar;
