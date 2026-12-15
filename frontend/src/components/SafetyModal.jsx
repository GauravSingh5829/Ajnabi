import React from 'react';

const SAFETY_RULES = [
  {
    num: '01',
    text: 'no accounts, no profiles, no history. everything vanishes the moment you leave the room.',
  },
  {
    num: '02',
    text: 'tap report anytime inside a room if someone crosses a line. bugs or toxic users go straight to our team.',
  },
  {
    num: '03',
    text: 'be decent. harassment, hate speech, spam, and inappropriate content result in immediate removal.',
  },
  {
    num: '04',
    text: 'you can leave any conversation or switch to a new stranger with one tap on next →.',
  },
  {
    num: '05',
    text: 'nobody legit will ask you for money, verification codes, passwords, or personal photos.',
  },
];

export const SafetyModal = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ backgroundColor: 'var(--scrim)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="How we keep Ajnabi safe"
        className="w-full sm:max-w-md rounded-t-[20px] sm:rounded-[20px] p-6 anim-sheet max-h-[88vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--panel)',
          border: 'var(--b) solid var(--acc-line)',
          boxShadow: '0 6px 0 0 var(--sh)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <span className="f-px" style={{ color: 'var(--acc)' }}>
            HOW WE KEEP IT SAFE
          </span>
          <button
            type="button"
            onClick={onClose}
            className="arc-btn px-2.5 py-1 text-xs"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--line)' }}>
          {SAFETY_RULES.map((rule) => (
            <div key={rule.num} className="py-3.5 flex items-start gap-3.5" style={{ borderColor: 'var(--line)' }}>
              <span className="f-px pt-0.5 shrink-0" style={{ color: 'var(--acc)' }}>
                {rule.num}
              </span>
              <p className="m-0 text-sm leading-relaxed" style={{ color: 'var(--ink)' }}>
                {rule.text}
              </p>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="arc-btn lime w-full mt-5 py-3 text-base"
        >
          got it
        </button>

        <p className="mt-4 text-center f-mono text-[11px] leading-relaxed" style={{ color: 'var(--dim)' }}>
          ajnabi is free, anonymous, and built for real conversations &amp; games.
        </p>
      </div>
    </div>
  );
};
