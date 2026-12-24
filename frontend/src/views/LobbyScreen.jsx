import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { HeaderBar } from '../components/HeaderBar';
import { PixelPal, getRandomToon } from '../components/PixelPal';
import { RoamingToons } from '../components/RoamingToons';
import { PixelPalEditorModal } from '../components/PixelPalEditorModal';
import { SafetyModal } from '../components/SafetyModal';

const CROWD_COUNTRIES = [
  { code: 'IN', flag: '🇮🇳', label: 'India' },
  { code: 'US', flag: '🇺🇸', label: 'United States' },
  { code: 'GB', flag: '🇬🇧', label: 'United Kingdom' },
  { code: 'CA', flag: '🇨🇦', label: 'Canada' },
  { code: 'DE', flag: '🇩🇪', label: 'Germany' },
  { code: 'AU', flag: '🇦🇺', label: 'Australia' },
  { code: 'JP', flag: '🇯🇵', label: 'Japan' },
  { code: 'KR', flag: '🇰🇷', label: 'South Korea' },
  { code: 'ID', flag: '🇮🇩', label: 'Indonesia' },
  { code: 'BR', flag: '🇧🇷', label: 'Brazil' },
  { code: 'FR', flag: '🇫🇷', label: 'France' },
  { code: 'SG', flag: '🇸🇬', label: 'Singapore' },
];

const LANGUAGES = [
  { value: 'any', label: 'any language' },
  { value: 'en', label: 'english' },
  { value: 'hi', label: 'हिंदी / hinglish' },
  { value: 'es', label: 'español' },
  { value: 'pt', label: 'português' },
  { value: 'fr', label: 'français' },
  { value: 'de', label: 'deutsch' },
  { value: 'ar', label: 'العربية' },
  { value: 'id', label: 'bahasa' },
  { value: 'tr', label: 'türkçe' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
];

const VIBES = [
  { id: 'music', emoji: '🎧', label: 'music' },
  { id: 'gaming', emoji: '🎮', label: 'gaming' },
  { id: 'movies', emoji: '🎬', label: 'movies' },
  { id: 'sports', emoji: '⚽', label: 'sports' },
  { id: 'tech', emoji: '💻', label: 'tech' },
  { id: 'travel', emoji: '✈️', label: 'travel' },
  { id: 'food', emoji: '🍜', label: 'food' },
  { id: 'books', emoji: '📚', label: 'books' },
  { id: 'memes', emoji: '🐸', label: 'memes' },
  { id: 'vent', emoji: '🫂', label: 'vent' },
  { id: 'language', emoji: '🗣️', label: 'language' },
  { id: 'art', emoji: '🎨', label: 'art' },
];

const GAME_PILLS = ['♟️ chess', '🕵️ 2 truths', '⌨️ typing', '🔢 guess #', '🪢 tug of war', '🔴 connect 4', '❌ ttt', '🟦 dots', '⚡ reaction'];

const RANDOM_NAMES = ['Kaba', 'Momo', 'Zuzu', 'Nori', 'Piko', 'Tofay', 'Lumi', 'Boba', 'Koko', 'Riku'];

export const LobbyScreen = ({
  initialName = '',
  onlineCount = 1,
  crowdCounts = {},
  toon,
  onChangeToon,
  theme,
  onToggleTheme,
  soundEnabled = true,
  onToggleSound,
  onStart,
}) => {
  const [name, setName] = useState(initialName);
  const [mode, setMode] = useState('duo'); // 'duo' | 'crowd_vibe' | 'crowd_country'
  const [lang, setLang] = useState('any');
  const [matchWith, setMatchWith] = useState('anywhere');
  const [myGender, setMyGender] = useState(() => localStorage.getItem('ajnabi_gender') || 'any');
  const [targetGender, setTargetGender] = useState(() => localStorage.getItem('ajnabi_target_gender') || 'any');
  const [selectedVibes, setSelectedVibes] = useState(['gaming']);
  const [selectedCountry, setSelectedCountry] = useState('IN');
  const [showSafety, setShowSafety] = useState(false);
  const [showToonEditor, setShowToonEditor] = useState(false);
  const [detectedCountry, setDetectedCountry] = useState('Global');
  const [detectedCode, setDetectedCode] = useState('GLOBAL');

  useEffect(() => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const tzMap = [
        ['Kolkata', 'IN', 'India'],
        ['Calcutta', 'IN', 'India'],
        ['America/Toronto', 'CA', 'Canada'],
        ['America/Vancouver', 'CA', 'Canada'],
        ['America/Sao_Paulo', 'BR', 'Brazil'],
        ['America/', 'US', 'United States'],
        ['Europe/London', 'GB', 'United Kingdom'],
        ['Europe/Berlin', 'DE', 'Germany'],
        ['Europe/Paris', 'FR', 'France'],
        ['Asia/Tokyo', 'JP', 'Japan'],
        ['Asia/Seoul', 'KR', 'South Korea'],
        ['Asia/Jakarta', 'ID', 'Indonesia'],
        ['Asia/Singapore', 'SG', 'Singapore'],
        ['Australia/', 'AU', 'Australia'],
      ];
      const hit = tzMap.find(([prefix]) => tz.includes(prefix));
      if (hit) {
        setDetectedCode(hit[1]);
        setSelectedCountry(hit[1]);
        setDetectedCountry(hit[2]);
        return;
      }
      const langTag = navigator.language || '';
      const region = langTag.includes('-') ? langTag.split('-')[1].toUpperCase() : '';
      if (region && region.length === 2) {
        const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });
        setDetectedCode(region);
        setDetectedCountry(regionNames.of(region) || region);
      }
    } catch {
      // Ignore timezone/locale errors
    }
  }, []);

  const toggleVibe = (vibeId) => {
    if (mode === 'crowd_vibe') {
      setSelectedVibes([vibeId]);
      return;
    }
    setSelectedVibes((prev) => {
      if (prev.includes(vibeId)) {
        return prev.length > 1 ? prev.filter((id) => id !== vibeId) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), vibeId];
      }
      return [...prev, vibeId];
    });
  };

  const handleSubmit = (e) => {
    if (e) e.preventDefault();
    const chosenName = name.trim() || RANDOM_NAMES[Math.floor(Math.random() * RANDOM_NAMES.length)];
    const primaryVibe = selectedVibes[0] || 'gaming';
    const roomKey =
      mode === 'crowd_vibe'
        ? `vibe:${primaryVibe}`
        : mode === 'crowd_country'
        ? `country:${selectedCountry}`
        : null;

    localStorage.setItem('ajnabi_gender', myGender);
    localStorage.setItem('ajnabi_target_gender', targetGender);

    onStart({
      name: chosenName,
      mode,
      toon,
      roomKey,
      country: mode === 'crowd_country' ? selectedCountry : detectedCode,
      lang,
      matchWith,
      myGender,
      targetGender,
      vibes: selectedVibes,
    });
  };

  return (
    <div className="min-h-screen flex flex-col relative">
      {/* Toons roaming freely across the entire screen */}
      <RoamingToons />

      <div className="relative z-30 flex flex-col min-h-screen">
        <HeaderBar
          onlineCount={onlineCount}
          theme={theme}
          onToggleTheme={onToggleTheme}
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenSafety={() => setShowSafety(true)}
        />

        <main className="w-[min(740px,100%-24px)] mx-auto pt-8 pb-12 flex-1 flex flex-col items-center">
          {/* Centered Ajnabi Hero */}
          <div className="text-center mb-7">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full mb-3 f-px text-[10px]" style={{ backgroundColor: 'var(--panel)', border: 'var(--b) solid var(--line-2)', color: 'var(--acc)' }}>
              <span className="arc-blink" />
              <span>{onlineCount} {onlineCount === 1 ? 'person' : 'people'} live · zero logs</span>
            </div>

            <h1
              className="f-pixel font-bold tracking-tight leading-[0.95] m-0"
              style={{ fontSize: 'clamp(42px, 8vw, 72px)', color: 'var(--ink)' }}
            >
              aj<span style={{ color: 'var(--acc)' }}>nabi</span>
            </h1>

            <p className="f-mono text-xs sm:text-sm font-semibold mt-2.5 mb-1" style={{ color: 'var(--acc)' }}>
              meet a stranger. play a game. leave no trace 😉
            </p>
            <p className="text-sm sm:text-base mt-1 mb-0 max-w-lg mx-auto" style={{ color: 'var(--soft)' }}>
              A safe, anonymous space to connect, chat, and play games.
            </p>
          </div>

          {/* AJNABI.EXE Arcade Console Window */}
          <form
            onSubmit={handleSubmit}
            className="w-full rounded-[22px] overflow-hidden mb-6"
            style={{
              backgroundColor: 'var(--panel)',
              border: 'var(--b) solid var(--acc-line)',
              boxShadow: '0 6px 0 0 var(--sh)',
            }}
          >
            {/* Retro Window Titlebar */}
            <div
              className="px-4 py-2.5 flex items-center justify-between border-b"
              style={{ backgroundColor: 'var(--panel-2)', borderColor: 'var(--line-2)' }}
            >
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: 'var(--coral)', border: '1.2px solid var(--dark)' }} />
                <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: 'var(--sun)', border: '1.2px solid var(--dark)' }} />
                <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: 'var(--lime)', border: '1.2px solid var(--dark)' }} />
              </div>
              <span className="f-px text-[10px]" style={{ color: 'var(--dim)' }}>
                AJNABI.EXE // PORTAL
              </span>
              <span className="f-mono text-[10px]" style={{ color: 'var(--acc)' }}>
                v2.0
              </span>
            </div>

            {/* Segmented 3-Tab Portal Switcher */}
            <div className="p-3 sm:p-4 border-b grid grid-cols-3 gap-2" style={{ borderColor: 'var(--line)' }}>
              {[
                { id: 'duo', icon: '⚡', title: '1:1 + games' },
                { id: 'crowd_vibe', icon: '🌀', title: '5-room vibe' },
                { id: 'crowd_country', icon: '🌍', title: '5-room country' },
              ].map((tab) => {
                const active = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setMode(tab.id)}
                    className={`arc-btn text-xs sm:text-sm py-2.5 px-2 ${active ? 'lime' : ''}`}
                  >
                    <span>{tab.icon}</span>
                    <span className="truncate">{tab.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Console Body */}
            <div className="p-4 sm:p-6 space-y-5">
              {/* Identity Bar: Avatar + Name + Random/Edit */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowToonEditor(true)}
                    className="w-14 h-14 rounded-2xl flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                    style={{
                      backgroundColor: 'var(--panel-2)',
                      border: 'var(--b) solid var(--acc-line)',
                      boxShadow: '0 3px 0 0 var(--sh)',
                    }}
                    title="Click to customize your toon"
                  >
                    <PixelPal toon={toon} size={40} hop />
                  </button>
                  <div className="flex sm:flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeToon(getRandomToon())}
                      className="arc-btn sun text-[11px] py-1 px-2.5"
                    >
                      🎲 random
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowToonEditor(true)}
                      className="arc-btn text-[11px] py-1 px-2.5"
                    >
                      ✏️ edit
                    </button>
                  </div>
                </div>

                <div className="flex-1">
                  <label htmlFor="ajnabi-name" className="block f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
                    NICKNAME
                  </label>
                  <input
                    id="ajnabi-name"
                    type="text"
                    maxLength={24}
                    placeholder="enter your name (or leave blank for random)..."
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="arc-input"
                  />
                </div>
              </div>

              {/* Dynamic Tab Content */}
              {mode === 'crowd_country' ? (
                <div>
                  <div className="f-px text-[10px] mb-2.5" style={{ color: 'var(--dim)' }}>
                    PICK YOUR COUNTRY (5-PERSON ROOM)
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {CROWD_COUNTRIES.map((c) => {
                      const active = selectedCountry === c.code;
                      const count = crowdCounts[`country:${c.code}`] || 0;
                      return (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => setSelectedCountry(c.code)}
                          className={`arc-chip justify-between text-xs py-2 px-3 ${active ? 'on' : ''}`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <span>{c.flag}</span>
                            <span className="truncate">{c.label}</span>
                          </span>
                          {count > 0 && (
                            <span className="arc-ccb text-[9px] shrink-0">{count}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <>
                  {mode === 'duo' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="ajnabi-lang" className="block f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
                          LANGUAGE
                        </label>
                        <select
                          id="ajnabi-lang"
                          value={lang}
                          onChange={(e) => setLang(e.target.value)}
                          className="arc-select"
                        >
                          {LANGUAGES.map((l) => (
                            <option key={l.value} value={l.value}>
                              {l.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="ajnabi-match" className="block f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
                          DISTANCE
                        </label>
                        <select
                          id="ajnabi-match"
                          value={matchWith}
                          onChange={(e) => setMatchWith(e.target.value)}
                          className="arc-select"
                        >
                          <option value="anywhere">anyone, anywhere</option>
                          <option value="near">people near me</option>
                          <option value="far">far away only</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="ajnabi-my-gender" className="block f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
                          I AM
                        </label>
                        <select
                          id="ajnabi-my-gender"
                          value={myGender}
                          onChange={(e) => setMyGender(e.target.value)}
                          className="arc-select"
                        >
                          <option value="any">prefer not to say</option>
                          <option value="male">male</option>
                          <option value="female">female</option>
                          <option value="other">non-binary</option>
                        </select>
                      </div>
                      <div>
                        <label htmlFor="ajnabi-target-gender" className="block f-px text-[10px] mb-1.5" style={{ color: 'var(--dim)' }}>
                          LOOKING FOR
                        </label>
                        <select
                          id="ajnabi-target-gender"
                          value={targetGender}
                          onChange={(e) => setTargetGender(e.target.value)}
                          className="arc-select"
                        >
                          <option value="any">anyone</option>
                          <option value="male">male</option>
                          <option value="female">female</option>
                          <option value="other">non-binary</option>
                        </select>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="f-px text-[10px] mb-2" style={{ color: 'var(--dim)' }}>
                      {mode === 'crowd_vibe'
                        ? 'PICK 1 CATEGORY FOR YOUR 5-PERSON ROOM'
                        : 'PICK YOUR VIBES (UP TO 3)'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {VIBES.map((vibe) => {
                        const isOn =
                          mode === 'crowd_vibe'
                            ? selectedVibes[0] === vibe.id
                            : selectedVibes.includes(vibe.id);
                        const count = mode === 'crowd_vibe' ? (crowdCounts[`vibe:${vibe.id}`] || 0) : 0;
                        return (
                          <button
                            key={vibe.id}
                            type="button"
                            onClick={() => toggleVibe(vibe.id)}
                            className={`arc-chip text-xs py-1.5 px-2.5 ${isOn ? 'on' : ''}`}
                          >
                            <span>{vibe.emoji}</span>
                            <span>{vibe.label}</span>
                            {count > 0 && (
                              <span className="arc-ccb text-[9px] ml-0.5">{count}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}

              {/* XL Launch CTA */}
              <button type="submit" className="arc-btn lime xl">
                <span>
                  {mode === 'crowd_vibe'
                    ? `join #${selectedVibes[0] || 'gaming'} 5-room`
                    : mode === 'crowd_country'
                    ? `join ${selectedCountry} 5-room`
                    : 'launch into 1:1 ajnabi'}
                </span>
                <span className="arr">→</span>
              </button>
            </div>
          </form>

          {/* Mini 8-Game Strip */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 mb-6">
            {GAME_PILLS.map((g) => (
              <span
                key={g}
                className="f-mono text-[11px] font-semibold px-2.5 py-1 rounded-full"
                style={{
                  backgroundColor: 'var(--panel)',
                  border: '1.4px solid var(--line-2)',
                  color: 'var(--soft)',
                }}
              >
                {g}
              </span>
            ))}
          </div>

          {/* Footer */}
          <footer className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 f-mono text-[12px]" style={{ color: 'var(--dim)' }}>
            <span>from {detectedCountry}</span>
            <span>·</span>
            <button
              type="button"
              onClick={() => setShowSafety(true)}
              className="underline bg-transparent border-0 p-0 cursor-pointer font-inherit"
              style={{ color: 'var(--ink)' }}
            >
              safety rules
            </button>
            <span>·</span>
            <Link to="/privacy" className="underline" style={{ color: 'var(--dim)' }}>
              privacy
            </Link>
            <span>·</span>
            <Link to="/terms" className="underline" style={{ color: 'var(--dim)' }}>
              terms
            </Link>
            <span>·</span>
            <Link to="/about" className="underline" style={{ color: 'var(--dim)' }}>
              about
            </Link>
          </footer>
        </main>
      </div>

      <SafetyModal isOpen={showSafety} onClose={() => setShowSafety(false)} />
      <PixelPalEditorModal
        isOpen={showToonEditor}
        toon={toon}
        onChange={onChangeToon}
        onClose={() => setShowToonEditor(false)}
      />
    </div>
  );
};

export default LobbyScreen;
