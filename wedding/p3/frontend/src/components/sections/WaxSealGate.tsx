import { useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, Heart, Sparkles, Volume2 } from 'lucide-react';
import { LANGUAGES } from '../../config/site';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';
import { fireSealBreakBurst } from '../../utils/confetti';
import { GoldenParticles, MandalaWatermark, ROYAL_EASE } from '../ui/RoyalPrimitives';

const PETALS = [
  { left: '8%', size: 13, dur: '13s', delay: '0s', bg: 'rgba(242,211,200,0.5)' },
  { left: '22%', size: 15, dur: '16s', delay: '1.8s', bg: 'rgba(224,150,48,0.42)' },
  { left: '38%', size: 11, dur: '12s', delay: '3.2s', bg: 'rgba(251,240,207,0.48)' },
  { left: '54%', size: 14, dur: '14.5s', delay: '0.9s', bg: 'rgba(227,181,165,0.52)' },
  { left: '70%', size: 12, dur: '13.5s', delay: '2.5s', bg: 'rgba(182,45,70,0.44)' },
  { left: '86%', size: 15, dur: '15.5s', delay: '1.1s', bg: 'rgba(251,240,207,0.5)' },
];

type SealStage = 'sealed' | 'cracking' | 'opening' | 'rising' | 'done';

export function WaxSealGate({
  lang,
  setLang,
  onOpened,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  onOpened: () => void;
}) {
  const [stage, setStage] = useState<SealStage>('sealed');
  const t = TRANSLATIONS[lang];

  const handleBreakSeal = () => {
    if (stage !== 'sealed') return;
    setStage('cracking');
    fireSealBreakBurst();

    window.setTimeout(() => setStage('opening'), 360);
    window.setTimeout(() => setStage('rising'), 760);
    window.setTimeout(() => {
      setStage('done');
      onOpened();
    }, 1520);
  };

  const isCracked = stage !== 'sealed';
  const isFlapOpen = stage === 'opening' || stage === 'rising' || stage === 'done';
  const isCardRising = stage === 'rising' || stage === 'done';

  return (
    <motion.section
      className="seal-stage bg-velvet-blush-lotus paper-grain"
      initial={{ opacity: 0 }}
      animate={{ opacity: stage === 'done' ? 0 : 1, scale: stage === 'done' ? 1.04 : 1 }}
      exit={{ opacity: 0, scale: 1.05, filter: 'blur(6px)' }}
      transition={{ duration: 0.65, ease: ROYAL_EASE }}
      aria-label="Wedding Invitation Envelope"
    >
      {/* Subtle Canva Save-the-Date ambient backdrop */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 1.04 }}
        animate={{ scale: 1.12 }}
        transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'url(./images/lotus-save-the-date.svg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: 0.14,
          filter: 'blur(8px) saturate(1.15)',
        }}
      />

      <GoldenParticles />
      {PETALS.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={{
            left: p.left,
            width: p.size,
            height: p.size * 1.25,
            background: p.bg,
            animationDuration: p.dur,
            animationDelay: p.delay,
          }}
        />
      ))}

      <div
        aria-hidden="true"
        style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' }}
      >
        <MandalaWatermark size={760} opacity={0.14} color="#e3b5a5" />
      </div>

      {/* Top language switcher */}
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: isCardRising ? 0 : 1, y: 0 }}
        transition={{ duration: 0.5, ease: ROYAL_EASE }}
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'inline-flex',
          gap: '0.25rem',
          padding: '0.28rem',
          borderRadius: '999px',
          background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(242,211,200,0.36)',
          marginBottom: '1.5rem',
          backdropFilter: 'blur(8px)',
        }}
        role="group"
        aria-label="Language switcher"
      >
        {LANGUAGES.map((l) => {
          const active = lang === l.code;
          return (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              style={{
                position: 'relative',
                border: 'none',
                borderRadius: '999px',
                padding: '0.32rem 0.85rem',
                fontSize: '0.78rem',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
                background: 'transparent',
                color: active ? '#4a212a' : '#fbece7',
                zIndex: 1,
              }}
            >
              {active && (
                <motion.span
                  layoutId="sealLangPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  style={{
                    position: 'absolute',
                    inset: 0,
                    borderRadius: '999px',
                    background: 'linear-gradient(135deg, #f7e19c, #c9927e)',
                    zIndex: -1,
                  }}
                />
              )}
              {l.label}
            </button>
          );
        })}
      </motion.div>

      {/* Header copy above envelope */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: isCardRising ? 0 : 1, y: isCardRising ? -16 : 0 }}
        transition={{ duration: 0.55, ease: ROYAL_EASE }}
        style={{ position: 'relative', zIndex: 10, textAlign: 'center', marginBottom: '1.65rem' }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            color: '#f2d3c8',
            fontSize: '0.78rem',
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            fontWeight: 600,
          }}
        >
          <Crown size={14} />
          <span>{t.mantra}</span>
          <Crown size={14} />
        </div>
        <h1
          className="gold-gradient-text font-display"
          style={{ margin: '0.4rem 0 0.2rem', fontSize: 'clamp(1.7rem, 4.2vw, 2.55rem)', fontWeight: 700 }}
        >
          {t.brideShort}{' '}
          <Heart
            size={22}
            fill="#e8a5b2"
            color="#f2d3c8"
            style={{ display: 'inline', verticalAlign: 'middle', margin: '0 0.1rem' }}
          />{' '}
          {t.groomShort}
        </h1>
        <p className="font-editorial" style={{ margin: 0, color: 'rgba(251,240,207,0.85)', fontSize: '1.14rem' }}>
          {t.seal.eyebrow} · 12 Dec 2027
        </p>
      </motion.div>

      {/* 3D Royal Envelope with Interactive Wax Seal */}
      <motion.div
        className="envelope-shell"
        initial={{ opacity: 0, y: 34, scale: 0.92 }}
        animate={{
          opacity: 1,
          y: stage === 'sealed' ? [0, -6, 0] : isCardRising ? 36 : 0,
          scale: isCardRising ? 1.03 : 1,
        }}
        transition={
          stage === 'sealed'
            ? { y: { duration: 4.5, repeat: Infinity, ease: 'easeInOut' }, opacity: { duration: 0.8 }, scale: { duration: 0.8 } }
            : { duration: 0.6, ease: ROYAL_EASE }
        }
        onClick={handleBreakSeal}
      >
        {/* Envelope rear pocket + gold foil liner */}
        <div className="envelope-back">
          <div className="envelope-foil-liner" />
        </div>

        {/* Invitation card tucked inside, slides up dramatically once flap opens */}
        <motion.div
          className="envelope-card-inside"
          animate={{
            y: isCardRising ? '-68%' : isFlapOpen ? '-14%' : '0%',
            scale: isCardRising ? 1.06 : 1,
            boxShadow: isCardRising
              ? '0 32px 72px rgba(10,1,3,0.62)'
              : '0 14px 30px rgba(10,1,3,0.35)',
          }}
          transition={{ duration: 0.78, ease: ROYAL_EASE }}
          style={{ zIndex: isFlapOpen ? 6 : 2 }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '8px',
              border: '1px solid rgba(196,134,123,0.55)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.75rem',
              background: 'radial-gradient(circle at 50% 0%, #fffdf6, #f5e9d2)',
            }}
          >
            <Sparkles size={16} color="#b07865" />
            <span style={{ fontSize: '0.68rem', letterSpacing: '0.24em', textTransform: 'uppercase', color: '#8f5b4f', marginTop: '0.3rem', fontWeight: 700 }}>
              Shubh Vivah
            </span>
            <h2 className="font-display" style={{ margin: '0.25rem 0', fontSize: 'clamp(1.25rem, 3.4vw, 1.75rem)', color: '#67303c', lineHeight: 1.15 }}>
              {t.brideShort} &amp; {t.groomShort}
            </h2>
            <p className="font-editorial" style={{ margin: '0.15rem 0 0', fontSize: '0.96rem', color: '#7d4d42' }}>
              {t.weddingDateDisplay}
            </p>
            <span style={{ fontSize: '0.72rem', color: '#7a5c55', marginTop: '0.25rem' }}>
              Jaipur, Rajasthan
            </span>
          </div>
        </motion.div>

        {/* Left / Right / Bottom Envelope Flaps */}
        <div className="envelope-pocket">
          <div className="envelope-pocket-left" />
          <div className="envelope-pocket-right" />
          <div className="envelope-pocket-bottom" />
          <svg className="envelope-gold-v" viewBox="0 0 100 68" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0 L50 37 L100 0" stroke="rgba(227,181,165,0.3)" strokeWidth="0.35" fill="none" />
            <path d="M0 68 L50 31 L100 68" stroke="rgba(227,181,165,0.55)" strokeWidth="0.45" fill="none" />
          </svg>
        </div>

        {/* Silk gold ribbon band */}
        <motion.div
          className="silk-ribbon-h"
          animate={{ opacity: isCracked ? 0 : 1, scaleX: isCracked ? 1.12 : 1 }}
          transition={{ duration: 0.42, ease: ROYAL_EASE }}
        />

        {/* Top Flap — rotates open in true 3D */}
        <motion.div
          className="envelope-flap"
          animate={{ rotateX: isFlapOpen ? -176 : 0 }}
          transition={{ duration: 0.72, ease: ROYAL_EASE }}
          style={{ zIndex: isFlapOpen ? 1 : 5 }}
        >
          <div className="envelope-flap-face">
            <svg viewBox="0 0 100 58" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }} aria-hidden="true">
              <path d="M2 1 L50 55 L98 1" stroke="rgba(242,211,200,0.65)" strokeWidth="0.5" fill="none" />
            </svg>
          </div>
          <div className="envelope-flap-back" />
        </motion.div>

        {/* Interactive Embossed Wax Seal Button */}
        <button
          type="button"
          className="wax-seal-btn"
          onClick={(e) => {
            e.stopPropagation();
            handleBreakSeal();
          }}
          aria-label={t.seal.tapToBreak}
          style={{ pointerEvents: stage === 'sealed' ? 'auto' : 'none' }}
        >
          {stage === 'sealed' && <span className="wax-seal-halo" aria-hidden="true" />}

          {/* Gold flash ring on break */}
          {stage === 'cracking' && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.8, opacity: 0.95 }}
              animate={{ scale: 2.4, opacity: 0 }}
              transition={{ duration: 0.55, ease: ROYAL_EASE }}
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: '3px solid #f7e19c',
                boxShadow: '0 0 36px #f2d3c8',
              }}
            />
          )}

          {/* Left cracked half */}
          <motion.div
            className="wax-seal-disc animate-seal-breathe"
            animate={
              isCracked
                ? { x: -44, y: -12, rotate: -28, opacity: 0, scale: 0.86 }
                : { x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }
            }
            transition={{ duration: 0.48, ease: ROYAL_EASE }}
            style={{
              position: 'absolute',
              clipPath: isCracked ? 'polygon(0 0, 54% 0, 46% 32%, 56% 58%, 45% 100%, 0 100%)' : 'none',
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: '8px',
                borderRadius: '50%',
                border: '1.2px dashed rgba(242,211,200,0.72)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: '13px',
                borderRadius: '50%',
                border: '1px solid rgba(251,240,207,0.52)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fbece7',
                textShadow: '0 1px 4px rgba(0,0,0,0.65)',
              }}
            >
              <span className="font-display" style={{ fontSize: '1.28rem', fontWeight: 700, letterSpacing: '0.06em', lineHeight: 1 }}>
                M&amp;A
              </span>
              <span style={{ fontSize: '0.5rem', letterSpacing: '0.2em', textTransform: 'uppercase', marginTop: '3px', opacity: 0.88 }}>
                Open
              </span>
            </div>
          </motion.div>

          {/* Right cracked half (only visibly splits once clicked) */}
          {isCracked && (
            <motion.div
              className="wax-seal-disc"
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
              animate={{ x: 46, y: 12, rotate: 30, opacity: 0, scale: 0.86 }}
              transition={{ duration: 0.48, ease: ROYAL_EASE }}
              style={{
                position: 'absolute',
                clipPath: 'polygon(54% 0, 100% 0, 100% 100%, 45% 100%, 56% 58%, 46% 32%)',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  inset: '8px',
                  borderRadius: '50%',
                  border: '1.2px dashed rgba(242,211,200,0.72)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: '13px',
                  borderRadius: '50%',
                  border: '1px solid rgba(251,240,207,0.52)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fbece7',
                }}
              >
                <span className="font-display" style={{ fontSize: '1.28rem', fontWeight: 700, letterSpacing: '0.06em', lineHeight: 1 }}>
                  M&amp;A
                </span>
                <span style={{ fontSize: '0.5rem', letterSpacing: '0.2em', textTransform: 'uppercase', marginTop: '3px', opacity: 0.88 }}>
                  Open
                </span>
              </div>
            </motion.div>
          )}
        </button>
      </motion.div>

      {/* Bottom prompt pill */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: isCardRising ? 0 : 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.25, ease: ROYAL_EASE }}
        style={{ position: 'relative', zIndex: 10, textAlign: 'center', marginTop: '2.1rem' }}
      >
        <button
          type="button"
          onClick={handleBreakSeal}
          className="btn-gold"
          style={{ padding: '0.78rem 1.85rem', fontSize: '0.92rem' }}
        >
          <Sparkles size={16} />
          {stage === 'sealed' ? t.seal.tapToBreak : t.seal.opening}
        </button>
        <p
          style={{
            margin: '0.75rem 0 0',
            fontSize: '0.78rem',
            color: 'rgba(251,240,207,0.7)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
          }}
        >
          <Volume2 size={13} /> {t.seal.skipHint}
        </p>
      </motion.div>
    </motion.section>
  );
}
