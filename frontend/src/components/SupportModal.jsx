import React, { useState, useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { DonationMascotBanner, preloadDonationAssets } from './DonationMascotBanner';

const PRESET_AMOUNTS = [20, 50, 100, 200, 500];
const UPI_ID = import.meta.env.VITE_UPI_ID || '';
const UPI_NAME = import.meta.env.VITE_UPI_NAME || 'Yours Friendly Ajnabi';
const BMAC_URL = 'https://buymeacoffee.com/witchyy';

export const SupportModal = ({ isOpen, onClose }) => {
  const [amount, setAmount] = useState(50);
  const [customInput, setCustomInput] = useState('50');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [paymentClicked, setPaymentClicked] = useState(false);
  const [qrMascotHover, setQrMascotHover] = useState(false);
  const [copied, setCopied] = useState(false);

  // Quietly preload modal banner & sprites only after initial page load goes idle
  useEffect(() => {
    let idleId = null;
    let timerId = null;

    const scheduleIdlePreload = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(() => preloadDonationAssets(), { timeout: 4000 });
      } else {
        timerId = window.setTimeout(() => preloadDonationAssets(), 2000);
      }
    };

    if (document.readyState === 'complete') {
      scheduleIdlePreload();
    } else {
      window.addEventListener('load', scheduleIdlePreload, { once: true });
    }

    return () => {
      window.removeEventListener('load', scheduleIdlePreload);
      if (idleId !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  // Reset mascot to idle greeting ("Still awake. Somehow.") each time modal opens
  useEffect(() => {
    if (!isOpen) return;
    setHasInteracted(false);
    setPaymentClicked(false);
    setQrMascotHover(false);
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const numericAmount = Number(amount);
  const validAmount = Number.isFinite(numericAmount) && numericAmount >= 1 && numericAmount <= 100000;
  const formattedAmount = validAmount ? numericAmount.toFixed(2) : '';
  const displayAmount = numericAmount % 1 === 0 ? numericAmount : formattedAmount;

  const upiUrl = UPI_ID && validAmount
    ? `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(UPI_NAME)}&am=${encodeURIComponent(formattedAmount)}&cu=INR&tn=${encodeURIComponent('Support Ajnabi')}`
    : '';

  const handlePreset = (val) => {
    setHasInteracted(true);
    setPaymentClicked(false);
    setAmount(val);
    setCustomInput(String(val));
  };

  const handleInputChange = (e) => {
    const raw = e.target.value;
    if (!/^\d*\.?\d{0,2}$/.test(raw)) return;
    setHasInteracted(true);
    setPaymentClicked(false);
    setCustomInput(raw);
    const parsed = parseFloat(raw);
    setAmount(Number.isFinite(parsed) ? parsed : 0);
  };

  const handleCopyUpi = () => {
    if (!UPI_ID) return;
    navigator.clipboard?.writeText(UPI_ID).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 anim-backdrop"
      style={{ backgroundColor: 'var(--scrim)', backdropFilter: 'blur(3px)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Support Ajnabi via UPI"
        className="w-full max-w-[440px] rounded-[20px] p-3.5 anim-modal no-scrollbar max-h-[96vh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--panel)',
          border: 'var(--b) solid var(--acc-line)',
          boxShadow: '0 6px 0 0 var(--sh)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: Custom Logo + Ajnabi + Close */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <img
              src="/ajnabi-logo.png"
              alt="Ajnabi Logo"
              className="w-7 h-7 object-contain"
              style={{ imageRendering: 'pixelated' }}
            />
            <span className="text-base font-extrabold tracking-tight" style={{ color: 'var(--ink)' }}>
              Ajnabi
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="arc-btn px-2 py-0.5 text-xs"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Interactive Rainy Mumbai Mascot Banner */}
        <div className="mb-2">
          <DonationMascotBanner
            amount={numericAmount}
            hasInteracted={hasInteracted}
            isPaymentVerified={paymentClicked}
          />
        </div>

        {/* Heading */}
        <h2
          className="text-center text-xl font-extrabold tracking-tight m-0 mb-2"
          style={{ color: 'var(--ink)' }}
        >
          Even strangers need <span style={{ color: 'var(--acc)' }}>chai.</span>
        </h2>

        {/* Preset Amount Chips */}
        <div className="grid grid-cols-5 gap-1.5 mb-2">
          {PRESET_AMOUNTS.map((val) => {
            const active = numericAmount === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => handlePreset(val)}
                className={`arc-chip justify-center text-[11px] py-1 px-1 f-mono ${active ? 'on' : ''}`}
              >
                ₹{val}
              </button>
            );
          })}
        </div>

        {/* Custom Amount Input (flex layout — ₹ never overlaps digits) */}
        <div
          className="flex items-center gap-2 rounded-[10px] px-3 py-1.5 mb-2.5"
          style={{
            backgroundColor: 'var(--panel-2)',
            border: 'var(--b) solid var(--line-2)',
          }}
        >
          <span className="font-extrabold f-mono text-base shrink-0" style={{ color: 'var(--acc)' }}>
            ₹
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={customInput}
            onChange={handleInputChange}
            placeholder="enter amount..."
            className="w-full min-w-0 bg-transparent border-0 outline-none f-mono font-bold text-base"
            style={{ color: 'var(--ink)' }}
            aria-label="Custom tip amount in INR"
          />
          <span
            className="f-mono text-[10px] font-semibold uppercase tracking-wide shrink-0 select-none"
            style={{ color: 'var(--dim)' }}
          >
            custom amount
          </span>
        </div>

        {/* Ticket-Style QR Code Card */}
        <div
          className="relative flex flex-col items-center justify-center px-4 py-3 rounded-[14px] mb-2.5"
          style={{
            backgroundColor: '#ffffff',
            border: 'var(--b) solid var(--dark)',
            boxShadow: '0 3px 0 0 var(--sh)',
          }}
        >
          {/* Left & Right Ticket Notches */}
          <span
            className="absolute left-[-2px] top-1/2 -translate-y-1/2 w-2.5 h-5 rounded-r-full"
            style={{
              backgroundColor: 'var(--panel)',
              borderTop: 'var(--b) solid var(--dark)',
              borderRight: 'var(--b) solid var(--dark)',
              borderBottom: 'var(--b) solid var(--dark)',
            }}
            aria-hidden="true"
          />
          <span
            className="absolute right-[-2px] top-1/2 -translate-y-1/2 w-2.5 h-5 rounded-l-full"
            style={{
              backgroundColor: 'var(--panel)',
              borderTop: 'var(--b) solid var(--dark)',
              borderLeft: 'var(--b) solid var(--dark)',
              borderBottom: 'var(--b) solid var(--dark)',
            }}
            aria-hidden="true"
          />

          {UPI_ID && validAmount ? (
            <>
              <div className="flex items-center justify-center gap-3">
                {/* Left 3 Lime Whiskers */}
                <div className="flex flex-col gap-2.5" aria-hidden="true">
                  <span className="block w-3.5 h-[3px] rounded-full" style={{ backgroundColor: 'var(--lime)', transform: 'rotate(22deg)' }} />
                  <span className="block w-4 h-[3px] rounded-full" style={{ backgroundColor: 'var(--lime)' }} />
                  <span className="block w-3.5 h-[3px] rounded-full" style={{ backgroundColor: 'var(--lime)', transform: 'rotate(-22deg)' }} />
                </div>

                <QRCodeSVG
                  value={upiUrl}
                  size={130}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#17121f"
                />

                {/* Right 3 Lime Whiskers */}
                <div className="flex flex-col gap-2.5" aria-hidden="true">
                  <span className="block w-3.5 h-[3px] rounded-full" style={{ backgroundColor: 'var(--lime)', transform: 'rotate(-22deg)' }} />
                  <span className="block w-4 h-[3px] rounded-full" style={{ backgroundColor: 'var(--lime)' }} />
                  <span className="block w-3.5 h-[3px] rounded-full" style={{ backgroundColor: 'var(--lime)', transform: 'rotate(22deg)' }} />
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-center gap-2.5 w-full max-w-[230px]">
                <span className="flex-1 h-[1.5px]" style={{ backgroundColor: '#d6d2de' }} />
                <span className="f-mono text-[11px] font-bold whitespace-nowrap" style={{ color: '#17121f' }}>
                  Scan with any UPI app
                </span>
                <span className="flex-1 h-[1.5px]" style={{ backgroundColor: '#d6d2de' }} />
              </div>

              {/* Interactive QR Mascot: idles on bottom-left corner, waves hand on cursor proximity */}
              <div
                onMouseEnter={() => setQrMascotHover(true)}
                onMouseLeave={() => setQrMascotHover(false)}
                className="absolute bottom-0 left-1 w-[66px] h-[66px] sm:w-[82px] sm:h-[82px] flex items-end justify-center cursor-pointer"
                aria-hidden="true"
              >
                <div className="relative w-[48px] h-[48px] sm:w-[62px] sm:h-[62px] anim-mascot pointer-events-none select-none">
                  {qrMascotHover ? (
                    <>
                      <img
                        src="/mascots/mascot-08-body.png"
                        alt=""
                        draggable={false}
                        className="absolute inset-0 w-full h-full object-contain"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <img
                        src="/mascots/mascot-08-hand.png"
                        alt=""
                        draggable={false}
                        className="absolute inset-0 w-full h-full object-contain anim-hand-wave"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <img
                        src="/mascots/mascot-08-arcs.png"
                        alt=""
                        draggable={false}
                        className="absolute inset-0 w-full h-full object-contain anim-arcs-pulse"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    </>
                  ) : (
                    <img
                      src="/mascots/mascot-07.png"
                      alt=""
                      draggable={false}
                      className="w-full h-full object-contain"
                      style={{ imageRendering: 'pixelated' }}
                    />
                  )}
                </div>
              </div>
            </>
          ) : !UPI_ID ? (
            <div className="text-center py-5 px-3">
              <div className="text-2xl mb-1.5">⚙️</div>
              <p className="f-mono text-xs m-0" style={{ color: '#17121f' }}>
                Set <strong>VITE_UPI_ID</strong> in <code>frontend/.env</code> (and Vercel Env Vars) to activate your live QR code.
              </p>
            </div>
          ) : (
            <div className="text-center py-5 px-3">
              <p className="f-mono text-xs m-0" style={{ color: '#17121f' }}>
                Enter an amount between ₹1 and ₹1,00,000.
              </p>
            </div>
          )}
        </div>

        {/* Copy UPI ID + Mobile Deep Link */}
        {UPI_ID && (
          <div className="flex flex-col gap-1.5 mb-2">
            <button
              type="button"
              onClick={handleCopyUpi}
              className="arc-btn w-full py-1.5 text-[11px] f-mono"
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? 'UPI ID copied!' : UPI_ID}</span>
            </button>

            {validAmount && (
              paymentClicked ? (
                <button
                  type="button"
                  onClick={() => setPaymentClicked(false)}
                  className="arc-btn lime w-full py-2 text-xs sm:text-sm"
                >
                  <span>Try another amount</span>
                </button>
              ) : (
                <a
                  href={upiUrl}
                  onClick={() => setPaymentClicked(true)}
                  className="arc-btn lime w-full py-2 text-xs sm:text-sm"
                >
                  <span>Pay ₹{displayAmount} via UPI</span>
                  <span className="arr">→</span>
                </a>
              )
            )}
          </div>
        )}

        {/* International Fallback */}
        <div className="pt-1.5 border-t text-center" style={{ borderColor: 'var(--line)' }}>
          <a
            href={BMAC_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 f-mono text-[11px] underline"
            style={{ color: 'var(--dim)' }}
          >
            <span>Outside India? Buy Me a Coffee</span>
            <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </div>
  );
};

export default SupportModal;
