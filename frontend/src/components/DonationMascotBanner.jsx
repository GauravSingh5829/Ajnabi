import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_SPRITE_URLS,
  MASCOT_SPRITES,
  resolveMascotReaction,
} from './mascotConfig';

// Subtle raindrop coordinates inside the window panes (percentage-based)
const RAIN_DROPS = [
  { left: '19%', delay: '0s', dur: '1.1s', h: '14%' },
  { left: '24%', delay: '0.4s', dur: '0.95s', h: '10%' },
  { left: '31%', delay: '0.2s', dur: '1.2s', h: '12%' },
  { left: '38%', delay: '0.7s', dur: '1.0s', h: '15%' },
  { left: '44%', delay: '0.1s', dur: '1.15s', h: '11%' },
  { left: '54%', delay: '0.5s', dur: '1.05s', h: '14%' },
  { left: '61%', delay: '0.8s', dur: '0.9s', h: '10%' },
  { left: '68%', delay: '0.3s', dur: '1.25s', h: '13%' },
  { left: '75%', delay: '0.6s', dur: '1.0s', h: '12%' },
  { left: '84%', delay: '0.15s', dur: '1.1s', h: '14%' },
  { left: '91%', delay: '0.55s', dur: '0.95s', h: '11%' },
];

// Subtle flickering distant city lights (aligned with Mumbai skyline windows)
const CITY_LIGHTS = [
  { left: '55.4%', top: '46.5%', delay: '0.4s', dur: '4.6s', color: '#ffd8a8' },
  { left: '64.2%', top: '39.2%', delay: '1.9s', dur: '5.8s', color: '#ff9eb5' },
  { left: '66.1%', top: '45.0%', delay: '3.1s', dur: '4.2s', color: '#ffe38f' },
  { left: '74.8%', top: '47.5%', delay: '0.9s', dur: '6.3s', color: '#ffcf70' },
  { left: '83.5%', top: '49.8%', delay: '2.4s', dur: '5.1s', color: '#ffae7b' },
  { left: '95.8%', top: '33.0%', delay: '1.2s', dur: '4.9s', color: '#ffd8a8' },
];

const PRELOAD_DONE = { current: false };

const PRIORITY_ASSETS = [
  '/mumbai-banner.jpg',
  '/mumbai-foreground.png',
  '/ajnabi-logo.png',
  '/mascots/mascot-07.png',
];

const EXTRA_ASSETS = [
  ...ALL_SPRITE_URLS.filter((u) => u !== '/mascots/mascot-07.png'),
  '/mascots/mascot-08-body.png',
  '/mascots/mascot-08-hand.png',
  '/mascots/mascot-08-arcs.png',
];

function loadLowPriority(urls) {
  urls.forEach((src) => {
    const img = new Image();
    img.decoding = 'async';
    try {
      img.fetchPriority = 'low';
    } catch {
      // Ignore browsers that don't support fetchPriority on Image
    }
    img.src = src;
  });
}

export function preloadDonationAssets() {
  if (PRELOAD_DONE.current || typeof window === 'undefined') return;
  PRELOAD_DONE.current = true;
  loadLowPriority(PRIORITY_ASSETS);
  // Stagger secondary poses slightly so even background preload never spikes network
  setTimeout(() => loadLowPriority(EXTRA_ASSETS), 250);
}

export const DonationMascotBanner = ({
  amount,
  hasInteracted = false,
  isPaymentVerified = false,
}) => {
  const reaction = useMemo(
    () =>
      resolveMascotReaction({
        amount,
        hasInteracted,
        isPaymentVerified,
      }),
    [amount, hasInteracted, isPaymentVerified]
  );

  // Sprite swap transition: anticipation dip -> instant swap -> settling bounce (260ms total)
  const [displayedSprite, setDisplayedSprite] = useState(reaction.sprite);
  const [swapPhase, setSwapPhase] = useState('idle'); // 'idle' | 'out' | 'in'
  const swapTimerRef = useRef(null);
  const settleTimerRef = useRef(null);

  // Typewriter text reveal (~25ms/char)
  const [typedText, setTypedText] = useState(reaction.text);
  const [bubbleKey, setBubbleKey] = useState(0);
  const typingTimerRef = useRef(null);

  // Preload all 9 mascot sprites & foreground occlusion once
  useEffect(() => {
    preloadDonationAssets();
  }, []);

  // Coordinate mascot pose transition when sprite changes
  useEffect(() => {
    if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);

    if (reaction.sprite === displayedSprite) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayedSprite(reaction.sprite);
      setSwapPhase('idle');
      return;
    }

    setSwapPhase('out');
    swapTimerRef.current = setTimeout(() => {
      setDisplayedSprite(reaction.sprite);
      setSwapPhase('in');
      settleTimerRef.current = setTimeout(() => {
        setSwapPhase('idle');
      }, 170);
    }, 85);

    return () => {
      if (swapTimerRef.current) clearTimeout(swapTimerRef.current);
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    };
  }, [reaction.sprite, displayedSprite]);

  // Coordinate speech bubble pop-in & typewriter reveal (~25ms/char)
  useEffect(() => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }

    setBubbleKey((k) => k + 1);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const fullText = reaction.text;
    if (prefersReduced) {
      setTypedText(fullText);
      return;
    }

    setTypedText('');
    let index = 0;
    typingTimerRef.current = setInterval(() => {
      index += 1;
      setTypedText(fullText.slice(0, index));
      if (index >= fullText.length) {
        clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    }, 25);

    return () => {
      if (typingTimerRef.current) {
        clearInterval(typingTimerRef.current);
        typingTimerRef.current = null;
      }
    };
  }, [reaction.id, reaction.text]);

  const spriteClass =
    swapPhase === 'out'
      ? 'dm-mascot-out'
      : swapPhase === 'in'
      ? 'dm-mascot-in'
      : 'dm-mascot-idle';

  return (
    <div
      className="relative w-full overflow-hidden rounded-[12px] select-none"
      style={{
        aspectRatio: '2000 / 690',
        border: 'var(--b) solid var(--acc-line)',
        backgroundColor: '#1a162b',
      }}
    >
      {/* Layer 1: Rainy Mumbai background artwork */}
      <img
        src="/mumbai-banner.jpg"
        alt="Rainy Mumbai night skyline with chai, laptop, and sleeping cat"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Layer 2: Environmental animations (rain, steam, flickering city lights, cat Zs) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {/* Subtle falling rain outside window panes (above desk sill) */}
        <div className="absolute left-[15.6%] top-0 w-[83%] h-[74%] overflow-hidden">
          {RAIN_DROPS.map((drop, i) => (
            <span
              key={i}
              className="dm-raindrop"
              style={{
                left: drop.left,
                height: drop.h,
                animationDelay: drop.delay,
                animationDuration: drop.dur,
              }}
            />
          ))}
        </div>

        {/* Occasional distant city light flicker */}
        {CITY_LIGHTS.map((light, i) => (
          <span
            key={i}
            className="dm-city-light"
            style={{
              left: light.left,
              top: light.top,
              backgroundColor: light.color,
              animationDelay: light.delay,
              animationDuration: light.dur,
            }}
          />
        ))}

        {/* Gentle steam wisps rising from the chai glass */}
        <div className="absolute left-[26.8%] top-[43%] w-[2.4%] h-[20%]">
          <span className="dm-steam dm-steam-1" />
          <span className="dm-steam dm-steam-2" />
        </div>

        {/* Subtle sleeping cat glow / tiny Z */}
        <span className="dm-cat-breathe" />
        <span className="dm-cat-z">z</span>
      </div>

      {/* Layer 3: Dynamic mascot sprite (anchored between chai glass and laptop) */}
      <div
        className="absolute pointer-events-none"
        style={{
          left: '31.4%',
          bottom: '18.84%',
          width: '17%',
          aspectRatio: '1 / 1',
          zIndex: 2,
        }}
      >
        <img
          src={MASCOT_SPRITES[displayedSprite]}
          alt={reaction.text}
          draggable={false}
          className={`w-full h-full object-contain block ${spriteClass}`}
          style={{
            imageRendering: 'pixelated',
            transformOrigin: 'center bottom',
          }}
        />
      </div>

      {/* Layer 4: Foreground desk & laptop occlusion */}
      <img
        src="/mumbai-foreground.png"
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        style={{ imageRendering: 'pixelated', zIndex: 3 }}
      />

      {/* Layer 5: Temporary reaction particles (pixel Zs / hearts / sparkles) */}
      <div
        className="absolute pointer-events-none"
        style={{ left: '30%', top: '12%', width: '20%', height: '42%', zIndex: 4 }}
        aria-hidden="true"
      >
        {reaction.particles === 'zzz' && (
          <>
            <span className="dm-particle-z dm-pz-1">Z</span>
            <span className="dm-particle-z dm-pz-2">z</span>
            <span className="dm-particle-z dm-pz-3">z</span>
          </>
        )}
        {reaction.particles === 'hearts' && (
          <>
            <span className="dm-particle-heart dm-ph-1">♥</span>
            <span className="dm-particle-heart dm-ph-2">♥</span>
            <span className="dm-particle-heart dm-ph-3">♥</span>
          </>
        )}
        {reaction.particles === 'sparkles' && (
          <>
            <span className="dm-particle-spark dm-ps-1">✦</span>
            <span className="dm-particle-spark dm-ps-2">✦</span>
            <span className="dm-particle-spark dm-ps-3">✦</span>
          </>
        )}
      </div>

      {/* Layer 6: In-banner retro pixel-art speech bubble (above laptop, upper-right of mascot) */}
      <div
        className="absolute pointer-events-none"
        style={{
          left: '48.2%',
          top: '8%',
          maxWidth: '41%',
          zIndex: 5,
        }}
      >
        <div
          key={bubbleKey}
          className="dm-speech-bubble"
          role="status"
          aria-live="polite"
        >
          <span className="sr-only">{reaction.text}</span>
          <span aria-hidden="true" className="dm-speech-text">
            {typedText || '\u00A0'}
          </span>
          {/* Stepped pixel-art tail pointing down-left toward the mascot */}
          <span className="dm-speech-tail" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
};

export default DonationMascotBanner;
