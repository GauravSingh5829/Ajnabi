import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PixelPal } from './PixelPal';
import { SupportModal } from './SupportModal';

export const HeaderBar = ({
  onlineCount,
  theme = 'light',
  onToggleTheme,
  soundEnabled = true,
  onToggleSound,
  onOpenSafety,
  onLogoClick,
}) => {
  const [showSupport, setShowSupport] = useState(false);

  return (
    <>
    <header className="arc-bar">
      <div className="arc-bar-inner">
        {/* Brand */}
        <Link
          to="/"
          onClick={onLogoClick}
          className="flex items-center gap-2.5 no-underline group select-none shrink-0"
        >
          <PixelPal variant={6} size={28} className="transition-transform duration-200 group-hover:-translate-y-0.5" />
          <span
            className="text-[20px] sm:text-[22px] font-extrabold tracking-[-0.04em]"
            style={{ color: 'var(--ink)' }}
          >
            aj<span style={{ color: 'var(--acc)' }}>nabi</span>
          </span>
        </Link>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => setShowSupport(true)}
            className="arc-btn sun text-xs sm:text-sm px-2.5 sm:px-3.5 py-1.5"
            title="Sponsor my sleep via UPI"
          >
            <span>😴</span>
            <span className="hidden md:inline">sponsor my sleep!</span>
            <span className="hidden sm:inline md:hidden">sleep!</span>
          </button>

          {onOpenSafety && (
            <button
              type="button"
              onClick={onOpenSafety}
              className="arc-btn text-xs sm:text-sm px-2.5 sm:px-3 py-1.5"
              title="How we keep Ajnabi safe"
            >
              <span>🛡️</span>
              <span className="hidden md:inline">safe</span>
            </button>
          )}

          {typeof onlineCount === 'number' && (
            <div className="arc-pill">
              <span className="arc-blink" />
              <span>{onlineCount} online</span>
            </div>
          )}

          {onToggleSound && (
            <button
              type="button"
              onClick={onToggleSound}
              className="arc-btn px-2.5 py-1.5 text-base leading-none"
              aria-label={soundEnabled ? 'Mute sound effects' : 'Unmute sound effects'}
              title={soundEnabled ? 'Mute sounds' : 'Unmute sounds'}
            >
              {soundEnabled ? '🔊' : '🔇'}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="arc-btn px-2.5 py-1.5 text-base leading-none"
            aria-label="Toggle light/dark theme"
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to paper light mode'}
          >
            {theme === 'light' ? '☾' : '✸'}
          </button>
        </div>
      </div>
    </header>
    <SupportModal isOpen={showSupport} onClose={() => setShowSupport(false)} />
    </>
  );
};
