import React, { useEffect, useRef, useState } from 'react';
import { PixelPal } from './PixelPal';

const INITIAL_ROAMERS = [
  { variant: 0, x: 8, y: 18, vx: 0.032, vy: 0.018 },
  { variant: 1, x: 85, y: 24, vx: -0.028, vy: 0.022 },
  { variant: 2, x: 18, y: 78, vx: 0.025, vy: -0.02 },
  { variant: 3, x: 76, y: 82, vx: -0.03, vy: -0.015 },
  { variant: 4, x: 48, y: 12, vx: 0.022, vy: 0.026 },
  { variant: 5, x: 92, y: 55, vx: -0.026, vy: -0.022 },
  { variant: 6, x: 5, y: 48, vx: 0.029, vy: 0.017 },
  { variant: 8, x: 60, y: 90, vx: -0.024, vy: -0.019 },
];

export const RoamingToons = () => {
  const [roamers, setRoamers] = useState(INITIAL_ROAMERS);
  const animRef = useRef(null);

  useEffect(() => {
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;

      setRoamers((prev) =>
        prev.map((r) => {
          let nx = r.x + r.vx * (dt / 16);
          let ny = r.y + r.vy * (dt / 16);
          let nvx = r.vx;
          let nvy = r.vy;

          if (nx <= 2 || nx >= 95) {
            nvx = -nvx;
            nx = Math.max(2, Math.min(95, nx));
          }
          if (ny <= 8 || ny >= 92) {
            nvy = -nvy;
            ny = Math.max(8, Math.min(92, ny));
          }

          return { ...r, x: nx, y: ny, vx: nvx, vy: nvy };
        })
      );

      animRef.current = requestAnimationFrame(tick);
    };

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 pointer-events-none z-20 overflow-hidden select-none"
      aria-hidden="true"
    >
      {roamers.map((r, idx) => (
        <div
          key={idx}
          className="absolute pointer-events-auto"
          style={{
            left: `${r.x}%`,
            top: `${r.y}%`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <PixelPal
            variant={r.variant}
            size={34}
            flip={r.vx < 0}
            hop
            interactive
          />
        </div>
      ))}
    </div>
  );
};
