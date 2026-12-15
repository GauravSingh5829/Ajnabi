import React from 'react';
import {
  PixelPal,
  TOON_SHAPES,
  TOON_COLORS,
  TOON_EYES,
  TOON_MOUTHS,
  TOON_HATS,
  getRandomToon,
} from './PixelPal';

export const PixelPalEditorModal = ({ isOpen, toon, onChange, onClose }) => {
  if (!isOpen) return null;

  const update = (key, val) => onChange({ ...toon, [key]: val });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Edit your Ajnabi toon"
        className="w-full sm:max-w-md rounded-t-[20px] sm:rounded-[20px] p-5 sm:p-6 anim-sheet max-h-[90vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--panel)',
          border: 'var(--b) solid var(--acc-line)',
          boxShadow: '0 6px 0 0 var(--sh)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <span className="f-px" style={{ color: 'var(--acc)' }}>
            AJNABI TOON STUDIO
          </span>
          <button type="button" onClick={onClose} className="arc-btn px-2.5 py-1 text-xs">
            ✕
          </button>
        </div>

        {/* Live Preview Stage */}
        <div
          className="flex flex-col items-center justify-center py-4 rounded-[16px] mb-4"
          style={{
            backgroundColor: 'var(--panel-2)',
            border: 'var(--b) dashed var(--line-2)',
          }}
        >
          <PixelPal toon={toon} size={72} />
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => onChange(getRandomToon())}
              className="arc-btn sun text-xs px-3.5 py-1.5"
            >
              🎲 random toon
            </button>
            <button
              type="button"
              onClick={() => update('cheeks', !toon.cheeks)}
              className={`arc-btn text-xs px-3 py-1.5 ${toon.cheeks ? 'lime' : ''}`}
            >
              {toon.cheeks ? '🌸 cheeks on' : 'cheeks off'}
            </button>
          </div>
        </div>

        {/* Color Swatches */}
        <div className="mb-3.5">
          <div className="f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
            BODY COLOR
          </div>
          <div className="flex flex-wrap gap-2">
            {TOON_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => update('color', c)}
                className="w-7 h-7 rounded-lg cursor-pointer transition-transform active:scale-90"
                style={{
                  backgroundColor: c,
                  border: toon.color === c ? '2.5px solid var(--ink)' : '1.5px solid var(--line-2)',
                  transform: toon.color === c ? 'scale(1.12)' : undefined,
                }}
                aria-label={`Color ${c}`}
              />
            ))}
          </div>
        </div>

        {/* Shape */}
        <div className="mb-3.5">
          <div className="f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
            BODY SHAPE
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TOON_SHAPES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => update('shape', s)}
                className={`arc-chip text-xs py-1 px-2.5 ${toon.shape === s ? 'on' : ''}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {/* Eyes */}
        <div className="mb-3.5">
          <div className="f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
            EYES
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TOON_EYES.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => update('eyes', e)}
                className={`arc-chip text-xs py-1 px-2.5 ${toon.eyes === e ? 'on' : ''}`}
              >
                {e}
              </button>
            ))}
          </div>
        </div>

        {/* Mouth */}
        <div className="mb-3.5">
          <div className="f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
            MOUTH
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TOON_MOUTHS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => update('mouth', m)}
                className={`arc-chip text-xs py-1 px-2.5 ${toon.mouth === m ? 'on' : ''}`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Hat / Accessory */}
        <div className="mb-4">
          <div className="f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
            HAT / ACCESSORY
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TOON_HATS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => update('hat', h)}
                className={`arc-chip text-xs py-1 px-2.5 ${toon.hat === h ? 'on' : ''}`}
              >
                {h}
              </button>
            ))}
          </div>
        </div>

        <button type="button" onClick={onClose} className="arc-btn lime w-full py-2.5 text-sm">
          save toon →
        </button>
      </div>
    </div>
  );
};
