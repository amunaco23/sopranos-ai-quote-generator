'use client';

import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { BorderBeam } from 'border-beam';
import QuoteCard from './QuoteCard';
import { CHARACTER_IMAGES, getInitials } from '@/lib/characterData';
import { Quote } from '@/lib/types';

interface Props {
  allCharacters: string[];
  quoteCounts: Record<string, number>;
  allQuotes: Quote[];
  onClose: () => void; // grid → default
}

// Override display names for characters where first name isn't the right label
const GRID_DISPLAY_NAMES: Record<string, string> = {
  'Uncle Junior': 'Junior',
  'Ralph Cifaretto': 'Ralphie',
  'Big Pussy Bonpensiero': 'Pussy',
  'Dr. Jennifer Melfi': 'Dr. Melfi',
  'Little Carmine Lupertazzi': 'Carmine',
  "Anthony 'A.J.' Soprano Jr.": 'AJ',
  "Herman 'Hesh' Rabkin": 'Hesh',
};

function getGridFirstName(name: string): string {
  if (GRID_DISPLAY_NAMES[name]) return GRID_DISPLAY_NAMES[name];
  return name.replace(/^Dr\.\s*/, '').split(' ')[0];
}

// ── Shared back button ───────────────────────────────────────────────────────
function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 text-[#555] text-sm hover:text-white transition-colors"
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
        <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Back
    </button>
  );
}

// ── Internal grid cell ───────────────────────────────────────────────────────
function CharacterGridCell({ name, onClick, animationDelay = 0 }: { name: string; onClick: () => void; animationDelay?: number }) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const imgSrc = CHARACTER_IMAGES[name];
  const firstName = getGridFirstName(name);

  return (
    <div
      className="flex flex-col items-center gap-1.5"
      style={{
        animationName: 'gridCellIn',
        animationDuration: '280ms',
        animationTimingFunction: 'cubic-bezier(0.34, 1.4, 0.64, 1)',
        animationDelay: `${animationDelay}ms`,
        animationFillMode: 'both',
      }}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onMouseLeave={() => { setPressed(false); setHovered(false); }}
    >
      <BorderBeam
        size="sm"
        colorVariant="mono"
        duration={1.5}
        active={hovered}
        borderRadius={46}
        className={['rounded-full flex-shrink-0', !hovered ? 'ring-1 ring-white/10' : ''].join(' ')}
        style={{
          width: 92,
          height: 92,
          transform: pressed ? 'scale(0.88)' : hovered ? 'scale(1.07)' : 'scale(1)',
          transition: pressed ? 'transform 80ms ease' : 'transform 220ms cubic-bezier(0.34, 1.4, 0.64, 1)',
          boxShadow: pressed
            ? '0 1px 4px rgba(0,0,0,0.8)'
            : hovered
            ? '0 8px 24px rgba(0,0,0,0.7)'
            : '0 4px 12px rgba(0,0,0,0.5)',
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <button
          onClick={onClick}
          className="w-full h-full rounded-full overflow-hidden focus:outline-none block"
          style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.6))' }}
        >
          {imgSrc ? (
            <Image src={imgSrc} alt={name} width={184} height={184} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#2a2a2a] text-white text-sm font-semibold">
              {getInitials(name)}
            </div>
          )}
        </button>
      </BorderBeam>
      <span className="text-[11px] text-[#888] text-center leading-tight font-bold">{firstName}</span>
    </div>
  );
}

// ── Spotlight view (scroll container + sticky header as siblings) ─────────────
interface SpotlightViewProps {
  selectedChar: string;
  characterQuotes: Quote[];
  quoteCounts: Record<string, number>;
  onBack: () => void;
}

function SpotlightView({ selectedChar, characterQuotes, quoteCounts, onBack }: SpotlightViewProps) {
  const heroRef = useRef<HTMLDivElement>(null);
  const [stickyVisible, setStickyVisible] = useState(false);
  const imgSrc = CHARACTER_IMAGES[selectedChar];

  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setStickyVisible(!entry.isIntersecting),
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Scroll container */}
      <div className="absolute inset-0 overflow-y-auto">
        <div className="max-w-[640px] mx-auto px-4 pt-6 pb-16">
          <div className="mb-6">
            <BackButton onClick={onBack} />
          </div>

          {/* Hero row */}
          <div
            ref={heroRef}
            className="flex items-center gap-4 mb-6"
            style={{
              animationName: 'heroSlideIn',
              animationDuration: '250ms',
              animationTimingFunction: 'ease',
              animationDelay: '0ms',
              animationFillMode: 'both',
            }}
          >
            <BorderBeam
              size="sm"
              colorVariant="sunset"
              duration={8}
              strength={0.86}
              active={true}
              borderRadius={42}
              className="flex-shrink-0 rounded-full"
              style={{ width: 83, height: 83 }}
            >
              <div className="w-full h-full rounded-full overflow-hidden">
                {imgSrc ? (
                  <Image
                    src={imgSrc}
                    alt={selectedChar}
                    width={166}
                    height={166}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-[#2a2a2a] text-white text-base font-semibold">
                    {getInitials(selectedChar)}
                  </div>
                )}
              </div>
            </BorderBeam>
            <div>
              <p className="text-white text-xl font-bold leading-tight">{selectedChar}</p>
              <p className="text-[#555] text-sm mt-1">
                {quoteCounts[selectedChar] ?? characterQuotes.length} quote{(quoteCounts[selectedChar] ?? characterQuotes.length) !== 1 ? 's' : ''}
              </p>
            </div>
          </div>

          {/* Quote cards */}
          <div className="space-y-3">
            {characterQuotes.map((quote, i) => (
              <div
                key={quote.id ?? i}
                style={{
                  animationName: 'quoteCardIn',
                  animationDuration: '200ms',
                  animationTimingFunction: 'ease',
                  animationDelay: `${250 + i * 50}ms`,
                  animationFillMode: 'both',
                }}
              >
                <QuoteCard quote={quote} showAvatar={false} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sticky header — absolute at top of the fixed overlay, outside scroll container */}
      <div
        className="absolute top-0 left-0 right-0 z-20 flex items-center gap-3 px-4 border-b border-white/[0.06]"
        style={{
          height: 56,
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          backgroundColor: 'rgba(13,13,13,0.88)',
          opacity: stickyVisible ? 1 : 0,
          transform: stickyVisible ? 'translateY(0)' : 'translateY(-100%)',
          transition: 'opacity 180ms ease, transform 180ms ease',
          pointerEvents: stickyVisible ? 'auto' : 'none',
        }}
      >
        <BackButton onClick={onBack} />
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 ring-1 ring-white/10">
            {imgSrc ? (
              <Image src={imgSrc} alt={selectedChar} width={64} height={64} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-[#2a2a2a] flex items-center justify-center text-white text-xs font-semibold">
                {getInitials(selectedChar)}
              </div>
            )}
          </div>
          <span className="text-white text-sm font-bold truncate">{selectedChar}</span>
        </div>
      </div>
    </>
  );
}

// ── Main export ──────────────────────────────────────────────────────────────
export default function SpotlightCharacterMode({ allCharacters, quoteCounts, allQuotes, onClose }: Props) {
  const [view, setView] = useState<'grid' | 'spotlight'>('grid');
  const [selectedChar, setSelectedChar] = useState<string | null>(null);
  const [gridExiting, setGridExiting] = useState(false);
  const [spotlightKey, setSpotlightKey] = useState(0);

  const characterQuotes = useMemo(
    () => (selectedChar ? allQuotes.filter(q => q.character === selectedChar) : []),
    [allQuotes, selectedChar]
  );

  const handleCharacterTap = (name: string) => {
    setGridExiting(true);
    setSelectedChar(name);
  };

  const handleGridAnimationEnd = (e: React.AnimationEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (gridExiting) {
      setView('spotlight');
      setGridExiting(false);
      setSpotlightKey(k => k + 1);
    }
  };

  const handleBackToGrid = useCallback(() => {
    setGridExiting(false);
    setView('grid');
    setSelectedChar(null);
  }, []);

  // ESC key navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (view === 'spotlight') handleBackToGrid();
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, handleBackToGrid, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-[#0D0D0D]">

      {/* ── Grid view ── */}
      <div
        className="absolute inset-0 overflow-y-auto"
        style={{
          animationName: gridExiting ? 'gridFadeOut' : 'gridFadeIn',
          animationDuration: '200ms',
          animationTimingFunction: 'ease',
          animationFillMode: 'both',
          visibility: view === 'spotlight' && !gridExiting ? 'hidden' : 'visible',
          pointerEvents: view === 'spotlight' ? 'none' : 'auto',
        }}
        onAnimationEnd={handleGridAnimationEnd}
      >
        <div className="max-w-[640px] mx-auto px-4 pt-6 pb-16">
          <div className="relative flex items-center mb-6">
            <BackButton onClick={onClose} />
            <p className="absolute left-1/2 -translate-x-1/2 text-[#666] text-xs tracking-wide uppercase pointer-events-none whitespace-nowrap">
              Tap a character
            </p>
          </div>

          <div className="character-grid">
            {allCharacters.map((name, i) => (
              <CharacterGridCell
                key={name}
                name={name}
                onClick={() => handleCharacterTap(name)}
                animationDelay={Math.floor(i / 3) * 45}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── Spotlight view ── */}
      {view === 'spotlight' && selectedChar && (
        <SpotlightView
          key={spotlightKey}
          selectedChar={selectedChar}
          characterQuotes={characterQuotes}
          quoteCounts={quoteCounts}
          onBack={handleBackToGrid}
        />
      )}
    </div>
  );
}
