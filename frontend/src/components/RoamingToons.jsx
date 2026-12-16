import React from 'react';
import { PixelPal } from './PixelPal';

const ROAMERS = [
  { variant: 0, top: '16%', dur: '22s', delay: '0s', rev: false },
  { variant: 1, top: '28%', dur: '26s', delay: '-7s', rev: true },
  { variant: 2, top: '76%', dur: '24s', delay: '-4s', rev: false },
  { variant: 3, top: '84%', dur: '28s', delay: '-12s', rev: true },
  { variant: 4, top: '12%', dur: '30s', delay: '-15s', rev: false },
  { variant: 5, top: '54%', dur: '25s', delay: '-9s', rev: true },
  { variant: 6, top: '44%', dur: '27s', delay: '-19s', rev: false },
  { variant: 8, top: '89%', dur: '23s', delay: '-2s', rev: true },
];

export const RoamingToons = () => {
  return (
    <div
      className="fixed inset-0 pointer-events-none z-20 overflow-hidden select-none"
      aria-hidden="true"
    >
      {ROAMERS.map((r, idx) => (
        <div
          key={idx}
          className={`absolute pointer-events-auto ${r.rev ? 'anim-pal-patrol-rev' : 'anim-pal-patrol'}`}
          style={{
            top: r.top,
            animationDuration: r.dur,
            animationDelay: r.delay,
            willChange: 'left, transform',
          }}
        >
          <PixelPal variant={r.variant} size={34} hop interactive />
        </div>
      ))}
    </div>
  );
};
