import { motion } from 'framer-motion';
import { ArrowUp, Heart, Lock } from 'lucide-react';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';
import { GoldenParticles, OrnamentalDivider, Reveal } from '../ui/RoyalPrimitives';

export function Footer({ lang, onOpenAdmin }: { lang: Lang; onOpenAdmin: () => void }) {
  const t = TRANSLATIONS[lang];
  return (
    <footer
      className="bg-velvet-blush-lotus no-print paper-grain"
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderTop: '2px solid rgba(227,181,165,0.4)',
        padding: '4.4rem 1.25rem 5.4rem',
        textAlign: 'center',
      }}
    >
      <GoldenParticles />
      <Reveal>
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '720px', margin: '0 auto' }}>
          <p style={{ margin: '0 0 0.5rem', fontSize: '0.84rem', letterSpacing: '0.18em', color: '#f2d3c8' }}>
            {t.mantra}
          </p>
          <h2
            className="gold-gradient-text font-display"
            style={{ fontSize: 'clamp(2.1rem, 4.5vw, 3.1rem)', margin: '0.25rem 0 0.5rem' }}
          >
            {t.thankYou.title}
          </h2>
          <OrnamentalDivider light />
          <p className="font-editorial" style={{ margin: '1rem auto 0.4rem', fontSize: '1.3rem', color: '#fff8eb' }}>
            {t.thankYou.subtitle}
          </p>
          <p style={{ margin: '0 0 1.9rem', fontSize: '0.94rem', color: 'rgba(251,240,207,0.82)' }}>
            {t.thankYou.note}
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.75rem' }}>
            <motion.button
              type="button"
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="btn-gold"
              style={{ padding: '0.72rem 1.5rem', fontSize: '0.88rem' }}
            >
              <ArrowUp size={15} /> {t.thankYou.backToTop}
            </motion.button>
            <button
              type="button"
              onClick={onOpenAdmin}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.72rem 1.25rem',
                borderRadius: '999px',
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(242,211,200,0.34)',
                color: '#fbece7',
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              <Lock size={14} /> {t.contact.hostPortal}
            </button>
          </div>
          <div
            style={{
              marginTop: '2.5rem',
              paddingTop: '1.25rem',
              borderTop: '1px solid rgba(227,181,165,0.2)',
              fontSize: '0.82rem',
              color: 'rgba(251,240,207,0.72)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.45rem',
              flexWrap: 'wrap',
            }}
          >
            <span>{t.coupleShort}</span>
            <span>·</span>
            <span>{t.weddingDateDisplay}</span>
            <span>·</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem' }}>
              <Heart size={12} fill="#f2d3c8" color="#f2d3c8" /> {t.thankYou.footerTag}
            </span>
          </div>
        </div>
      </Reveal>
    </footer>
  );
}
