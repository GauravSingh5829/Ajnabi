import React from 'react';

export const TOON_SHAPES = ['blob', 'cat', 'frog', 'shroom', 'ghost'];
export const TOON_COLORS = [
  '#c6f432', // ajnabi lime
  '#4cc9f0', // sky cyan
  '#ff7aa8', // bubblegum pink
  '#ffd23f', // arcade sun
  '#b197fc', // lavender
  '#ff8a3d', // tangerine
  '#63e6be', // mint
  '#a9e34b', // moss
  '#ff6b4a', // coral
  '#ffffff', // paper white
];
export const TOON_EYES = ['shine', 'tall', 'dot', 'shades', 'sleepy'];
export const TOON_MOUTHS = ['smile', 'cat', 'open', 'fang', 'flat'];
export const TOON_HATS = ['none', 'crown', 'sprout', 'horns', 'halo', 'beanie', 'headphones', 'antenna'];

export function getRandomToon() {
  return {
    shape: TOON_SHAPES[Math.floor(Math.random() * TOON_SHAPES.length)],
    color: TOON_COLORS[Math.floor(Math.random() * TOON_COLORS.length)],
    eyes: TOON_EYES[Math.floor(Math.random() * TOON_EYES.length)],
    mouth: TOON_MOUTHS[Math.floor(Math.random() * TOON_MOUTHS.length)],
    hat: TOON_HATS[Math.floor(Math.random() * TOON_HATS.length)],
    cheeks: Math.random() > 0.25,
  };
}

export function getToonFromSeed(seed = 'ajnabi') {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return {
    shape: TOON_SHAPES[h % TOON_SHAPES.length],
    color: TOON_COLORS[(h >> 3) % TOON_COLORS.length],
    eyes: TOON_EYES[(h >> 6) % TOON_EYES.length],
    mouth: TOON_MOUTHS[(h >> 9) % TOON_MOUTHS.length],
    hat: TOON_HATS[(h >> 12) % TOON_HATS.length],
    cheeks: true,
  };
}

export function getPalIndexFromSeed(seed = 'ajnabi') {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return h % TOON_COLORS.length;
}

export const PixelPal = ({
  toon,
  variant = 0,
  size = 38,
  flip = false,
  className = '',
  walking = false,
  hop = false,
  interactive = false,
}) => {
  const [popping, setPopping] = React.useState(false);

  const handleClick = () => {
    if (!interactive) return;
    setPopping(true);
    setTimeout(() => setPopping(false), 450);
  };

  // Support either explicit `toon` object or numeric `variant`
  const resolved = toon || {
    shape: TOON_SHAPES[Math.abs(variant) % TOON_SHAPES.length],
    color: TOON_COLORS[Math.abs(variant) % TOON_COLORS.length],
    eyes: TOON_EYES[Math.abs(variant) % TOON_EYES.length],
    mouth: TOON_MOUTHS[Math.abs(variant) % TOON_MOUTHS.length],
    hat: TOON_HATS[Math.abs(variant) % TOON_HATS.length],
    cheeks: true,
  };

  const ink = '#1b1226';
  const body = resolved.color || '#c6f432';
  const cheek = '#ff7aa8';
  const hatColor = body === '#ffd23f' ? '#4cc9f0' : '#ffd23f';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 17"
      shapeRendering="crispEdges"
      onClick={handleClick}
      className={`inline-block shrink-0 select-none transition-transform duration-200 ${walking ? 'animate-bounce' : ''} ${hop ? 'anim-pal-hop' : ''} ${interactive ? 'cursor-pointer hover:scale-110' : ''} ${className}`}
      style={{
        transform: `${flip ? 'scaleX(-1) ' : ''}${popping ? 'translateY(-10px) scale(1.18)' : ''}`.trim() || undefined,
        animationDuration: walking ? '0.52s' : undefined,
      }}
      aria-hidden="true"
    >
      {/* SHAPE TOPPERS (Cat ears / Frog eyes / Shroom cap) */}
      {resolved.shape === 'cat' && (
        <>
          <rect x="3" y="2" width="2" height="3" fill={ink} />
          <rect x="11" y="2" width="2" height="3" fill={ink} />
          <rect x="4" y="3" width="1" height="2" fill={body} />
          <rect x="11" y="3" width="1" height="2" fill={body} />
        </>
      )}
      {resolved.shape === 'frog' && (
        <>
          <rect x="3" y="3" width="3" height="2" fill={ink} />
          <rect x="10" y="3" width="3" height="2" fill={ink} />
          <rect x="4" y="4" width="2" height="1" fill={body} />
          <rect x="10" y="4" width="2" height="1" fill={body} />
        </>
      )}
      {resolved.shape === 'shroom' && (
        <>
          <rect x="2" y="3" width="12" height="3" fill={ink} />
          <rect x="3" y="4" width="10" height="2" fill="#ff6b4a" />
          <rect x="5" y="4" width="2" height="1" fill="#ffffff" />
          <rect x="10" y="4" width="1" height="1" fill="#ffffff" />
        </>
      )}

      {/* HATS / ACCESSORIES */}
      {resolved.hat === 'crown' && (
        <>
          <rect x="5" y="1" width="6" height="3" fill={ink} />
          <rect x="5" y="2" width="6" height="2" fill="#ffd23f" />
          <rect x="6" y="1" width="1" height="1" fill="#ffd23f" />
          <rect x="9" y="1" width="1" height="1" fill="#ffd23f" />
        </>
      )}
      {resolved.hat === 'sprout' && (
        <>
          <rect x="7" y="1" width="2" height="3" fill="#4d6b00" />
          <rect x="5" y="1" width="2" height="1" fill="#c6f432" />
          <rect x="9" y="1" width="2" height="1" fill="#c6f432" />
        </>
      )}
      {resolved.hat === 'horns' && (
        <>
          <rect x="3" y="1" width="2" height="3" fill={ink} />
          <rect x="11" y="1" width="2" height="3" fill={ink} />
          <rect x="3" y="2" width="1" height="2" fill="#ff6b4a" />
          <rect x="12" y="2" width="1" height="2" fill="#ff6b4a" />
        </>
      )}
      {resolved.hat === 'halo' && (
        <>
          <rect x="5" y="1" width="6" height="1" fill="#ffd23f" />
          <rect x="4" y="2" width="1" height="1" fill="#ffd23f" />
          <rect x="11" y="2" width="1" height="1" fill="#ffd23f" />
        </>
      )}
      {resolved.hat === 'beanie' && (
        <>
          <rect x="4" y="2" width="8" height="3" fill={ink} />
          <rect x="5" y="2" width="6" height="2" fill={hatColor} />
          <rect x="7" y="1" width="2" height="1" fill="#ffffff" />
        </>
      )}
      {resolved.hat === 'headphones' && (
        <>
          <rect x="4" y="3" width="8" height="1" fill={ink} />
          <rect x="1" y="6" width="2" height="4" fill={ink} />
          <rect x="13" y="6" width="2" height="4" fill={ink} />
          <rect x="1" y="7" width="1" height="2" fill="#4cc9f0" />
          <rect x="14" y="7" width="1" height="2" fill="#4cc9f0" />
        </>
      )}
      {resolved.hat === 'antenna' && (
        <>
          <rect x="7" y="2" width="2" height="2" fill={ink} />
          <rect x="7" y="1" width="2" height="1" fill="#4cc9f0" />
        </>
      )}

      {/* BODY OUTLINE (16x17 compact chibi silhouette) */}
      <rect x="4" y="4" width="8" height="1" fill={ink} />
      <rect x="3" y="5" width="1" height="1" fill={ink} />
      <rect x="12" y="5" width="1" height="1" fill={ink} />
      <rect x="2" y="6" width="1" height="6" fill={ink} />
      <rect x="13" y="6" width="1" height="6" fill={ink} />
      <rect x="3" y="12" width="1" height="1" fill={ink} />
      <rect x="12" y="12" width="1" height="1" fill={ink} />
      <rect x="4" y="13" width="8" height="1" fill={ink} />

      {/* BODY FILL */}
      <rect x="4" y="5" width="8" height="8" fill={body} />
      <rect x="3" y="6" width="1" height="6" fill={body} />
      <rect x="12" y="6" width="1" height="6" fill={body} />

      {/* TOP-LEFT PIXEL SPECULAR HIGHLIGHT */}
      <rect x="4" y="5" width="3" height="1" fill="#ffffff" opacity="0.45" />
      <rect x="3" y="6" width="1" height="2" fill="#ffffff" opacity="0.35" />

      {/* STUBBY ARMS */}
      <rect x="1" y="9" width="1" height="2" fill={ink} />
      <rect x="14" y="9" width="1" height="2" fill={ink} />

      {/* EYES */}
      {resolved.eyes === 'dot' && (
        <>
          <rect x="5" y="8" width="1" height="1" fill={ink} />
          <rect x="10" y="8" width="1" height="1" fill={ink} />
        </>
      )}
      {resolved.eyes === 'tall' && (
        <>
          <rect x="5" y="7" width="1" height="2" fill={ink} />
          <rect x="10" y="7" width="1" height="2" fill={ink} />
        </>
      )}
      {resolved.eyes === 'shine' && (
        <>
          <rect x="5" y="7" width="2" height="2" fill={ink} />
          <rect x="9" y="7" width="2" height="2" fill={ink} />
          <rect x="5" y="7" width="1" height="1" fill="#ffffff" />
          <rect x="9" y="7" width="1" height="1" fill="#ffffff" />
        </>
      )}
      {resolved.eyes === 'shades' && (
        <>
          <rect x="4" y="7" width="8" height="2" fill={ink} />
          <rect x="5" y="7" width="2" height="1" fill="#4cc9f0" />
          <rect x="9" y="7" width="2" height="1" fill="#4cc9f0" />
        </>
      )}
      {resolved.eyes === 'sleepy' && (
        <>
          <rect x="4" y="8" width="2" height="1" fill={ink} />
          <rect x="10" y="8" width="2" height="1" fill={ink} />
        </>
      )}
      {resolved.eyes === 'wink' && (
        <>
          <rect x="5" y="7" width="2" height="2" fill={ink} />
          <rect x="5" y="7" width="1" height="1" fill="#ffffff" />
          <rect x="10" y="8" width="2" height="1" fill={ink} />
        </>
      )}

      {/* CHEEKS */}
      {resolved.cheeks !== false && (
        <>
          <rect x="4" y="9" width="2" height="1" fill={cheek} />
          <rect x="10" y="9" width="2" height="1" fill={cheek} />
        </>
      )}

      {/* MOUTH */}
      {resolved.mouth === 'smile' && <rect x="7" y="10" width="2" height="1" fill={ink} />}
      {resolved.mouth === 'flat' && <rect x="6" y="10" width="4" height="1" fill={ink} />}
      {resolved.mouth === 'open' && (
        <>
          <rect x="7" y="10" width="2" height="2" fill={ink} />
          <rect x="7" y="11" width="2" height="1" fill="#ff7aa8" />
        </>
      )}
      {resolved.mouth === 'cat' && (
        <>
          <rect x="6" y="10" width="1" height="1" fill={ink} />
          <rect x="9" y="10" width="1" height="1" fill={ink} />
          <rect x="7" y="11" width="2" height="1" fill={ink} />
        </>
      )}
      {resolved.mouth === 'fang' && (
        <>
          <rect x="6" y="10" width="4" height="1" fill={ink} />
          <rect x="6" y="11" width="1" height="1" fill="#ffffff" />
          <rect x="9" y="11" width="1" height="1" fill="#ffffff" />
        </>
      )}

      {/* FEET / GHOST TAIL */}
      {resolved.shape === 'ghost' ? (
        <>
          <rect x="3" y="13" width="2" height="2" fill={body} />
          <rect x="7" y="13" width="2" height="2" fill={body} />
          <rect x="11" y="13" width="2" height="2" fill={body} />
        </>
      ) : (
        <>
          <rect x="4" y="14" width="2" height="2" fill={ink} />
          <rect x="10" y="14" width="2" height="2" fill={ink} />
        </>
      )}
    </svg>
  );
};

const STREET_WALKERS = [
  { variant: 0, rev: false, delay: '0s', dur: '16s' },
  { variant: 3, rev: true, delay: '-4s', dur: '19s' },
  { variant: 2, rev: false, delay: '-7s', dur: '21s' },
  { variant: 4, rev: true, delay: '-11s', dur: '17s' },
  { variant: 8, rev: false, delay: '-13s', dur: '23s' },
  { variant: 1, rev: true, delay: '-2s', dur: '20s' },
  { variant: 6, rev: false, delay: '-9s', dur: '18s' },
  { variant: 5, rev: true, delay: '-15s', dur: '22s' },
];

export const WalkingStreet = () => {
  return (
    <div className="relative w-full h-[58px] arc-floor overflow-hidden my-6 flex items-end select-none">
      {STREET_WALKERS.map((w, idx) => (
        <div
          key={idx}
          className={`absolute bottom-[1px] ${w.rev ? 'anim-pal-patrol-rev' : 'anim-pal-patrol'}`}
          style={{
            animationDelay: w.delay,
            animationDuration: w.dur,
          }}
        >
          <PixelPal variant={w.variant} size={32} hop interactive />
        </div>
      ))}
    </div>
  );
};
