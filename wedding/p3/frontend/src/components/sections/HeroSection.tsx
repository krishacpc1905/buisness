import { useRef } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { Calendar, CalendarCheck, Crown, ExternalLink, Heart, MapPin, Printer, QrCode, RotateCcw, Sparkles } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { TRANSLATIONS } from '../../data/i18n';
import { useCountdown } from '../../hooks/useCountdown';
import type { Lang } from '../../types/wedding';
import { CornerOrnament, MandalaWatermark, OrnamentalDivider, ROYAL_EASE } from '../ui/RoyalPrimitives';

export function CountdownTimer({ lang }: { lang: Lang }) {
  const c = useCountdown(SITE_CONFIG.weddingDateIso);
  const t = TRANSLATIONS[lang].home;

  if (c.finished) {
    return (
      <div
        style={{
          padding: '1.15rem 1.6rem',
          borderRadius: '18px',
          background: 'linear-gradient(135deg, #6e3440, #4a212a)',
          color: '#fbece7',
          fontWeight: 600,
          border: '1px solid rgba(227,181,165,0.52)',
          textAlign: 'center',
        }}
      >
        {t.celebratingNow}
      </div>
    );
  }

  const units = [
    { key: 'days', value: c.days, label: t.days },
    { key: 'hours', value: c.hours, label: t.hours },
    { key: 'minutes', value: c.minutes, label: t.minutes },
    { key: 'seconds', value: c.seconds, label: t.seconds },
  ];

  return (
    <div>
      <p
        style={{
          textTransform: 'uppercase',
          letterSpacing: '0.2em',
          fontSize: '0.72rem',
          fontWeight: 700,
          color: '#93505c',
          marginBottom: '0.85rem',
          textAlign: 'center',
        }}
      >
        {t.countdownTitle}
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(64px, 112px))', gap: '0.7rem', justifyContent: 'center' }}>
        {units.map((u) => {
          const formatted = String(u.value).padStart(2, '0');
          return (
            <motion.div
              key={u.key}
              whileHover={{ y: -4, scale: 1.03 }}
              transition={{ duration: 0.22, ease: ROYAL_EASE }}
              style={{
                position: 'relative',
                overflow: 'hidden',
                background: 'linear-gradient(165deg, #82404e 0%, #4a212a 100%)',
                border: '1px solid rgba(242,211,200,0.45)',
                borderRadius: '18px',
                padding: '0.9rem 0.45rem 0.8rem',
                textAlign: 'center',
                boxShadow: '0 14px 32px rgba(89,43,52,0.22), inset 0 1px 0 rgba(255,248,224,0.16)',
              }}
            >
              <div
                aria-hidden="true"
                style={{ position: 'absolute', inset: '4px', borderRadius: '14px', border: '1px solid rgba(242,211,200,0.14)', pointerEvents: 'none' }}
              />
              <div style={{ height: 'clamp(2.1rem, 3.6vw, 2.65rem)', display: 'grid', placeItems: 'center', overflow: 'hidden' }}>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div
                    key={formatted}
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -12, opacity: 0 }}
                    transition={{ duration: 0.25, ease: ROYAL_EASE }}
                    className="gold-gradient-text font-display"
                    style={{ fontSize: 'clamp(1.65rem, 3vw, 2.3rem)', fontWeight: 700, lineHeight: 1.05 }}
                  >
                    {formatted}
                  </motion.div>
                </AnimatePresence>
              </div>
              <div style={{ fontSize: '0.68rem', color: 'rgba(255,245,220,0.84)', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: '0.25rem', fontWeight: 600 }}>
                {u.label}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export function HeroSection({
  lang,
  onOpenQr,
  onPrint,
  onReplaySeal,
}: {
  lang: Lang;
  onOpenQr: () => void;
  onPrint: () => void;
  onReplaySeal: () => void;
}) {
  const t = TRANSLATIONS[lang];
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const yCard = useTransform(scrollYProgress, [0, 1], [0, 26]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section ref={ref} id="home" className="bg-ivory-atelier section-wrap paper-grain" style={{ overflow: 'hidden' }}>
      <motion.div aria-hidden="true" style={{ position: 'absolute', top: '-110px', left: '-110px', y: y1, pointerEvents: 'none' }}>
        <MandalaWatermark size={410} opacity={0.12} color="#93505c" />
      </motion.div>
      <motion.div aria-hidden="true" style={{ position: 'absolute', bottom: '-120px', right: '-120px', y: y2, pointerEvents: 'none' }}>
        <MandalaWatermark size={440} opacity={0.13} color="#b07865" />
      </motion.div>

      <div className="section-container">
        <div className="hero-grid">
          {/* Left Showcase: Official Canva Royal Invitation Card + Floating Save-the-Date Peek */}
          <motion.div
            initial={{ opacity: 0, x: -28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.85, ease: ROYAL_EASE }}
            style={{ display: 'flex', justifyContent: 'center', y: yCard }}
          >
            <div style={{ position: 'relative', maxWidth: '410px', width: '100%' }}>
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: '8%',
                  borderRadius: '50%',
                  background: 'radial-gradient(circle, rgba(227,181,165,0.44) 0%, transparent 72%)',
                  filter: 'blur(30px)',
                }}
              />
              <motion.div
                whileHover={{ y: -6 }}
                transition={{ duration: 0.35, ease: ROYAL_EASE }}
                className="royal-sheen"
                style={{
                  position: 'relative',
                  zIndex: 1,
                  padding: '10px',
                  borderRadius: '26px',
                  background: 'linear-gradient(155deg, #fbece7 0%, #a85f6c 46%, #c9927e 80%, #fbece7 100%)',
                  boxShadow: '0 32px 76px rgba(89,43,52,0.32), 0 0 0 1px rgba(255,248,224,0.4)',
                  overflow: 'hidden',
                }}
              >
                <img
                  src="./images/lotus-invitation.svg"
                  alt="Meera & Aarav Royal Gujarati Wedding Invitation crafted in Canva"
                  style={{
                    width: '100%',
                    display: 'block',
                    borderRadius: '18px',
                    border: '1px solid rgba(255,248,224,0.45)',
                  }}
                />
              </motion.div>

              {/* Floating date crown badge */}
              <motion.div
                animate={{ rotate: [0, 2.5, 0, -2.5, 0] }}
                transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  position: 'absolute',
                  top: '-14px',
                  left: '-14px',
                  zIndex: 3,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.52rem 1.05rem',
                  borderRadius: '999px',
                  background: 'linear-gradient(135deg, #67303c, #4a212a)',
                  border: '1.5px solid #f2d3c8',
                  color: '#fbece7',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  letterSpacing: '0.14em',
                  boxShadow: '0 12px 28px rgba(10,1,3,0.4)',
                }}
              >
                <Crown size={12} color="#f2d3c8" /> 12 · DEC · 2027
              </motion.div>

              {/* Floating Save-the-Date thumbnail */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
                whileHover={{ scale: 1.08, rotate: 0 }}
                style={{
                  position: 'absolute',
                  bottom: '-18px',
                  right: '-18px',
                  zIndex: 3,
                  width: '112px',
                  borderRadius: '18px',
                  padding: '4px',
                  background: 'linear-gradient(135deg, #fbece7, #b07865)',
                  boxShadow: '0 18px 40px rgba(10,1,3,0.38)',
                  transform: 'rotate(5deg)',
                }}
              >
                <img
                  src="./images/lotus-save-the-date.svg"
                  alt="Save the Date arch"
                  style={{ width: '100%', display: 'block', borderRadius: '14px' }}
                />
              </motion.div>
            </div>
          </motion.div>

          {/* Right Editorial Copy & CTAs */}
          <motion.div
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.85, delay: 0.1, ease: ROYAL_EASE }}
            style={{ textAlign: 'center' }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '0.74rem',
                fontWeight: 700,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: '#93505c',
                background: 'linear-gradient(135deg, rgba(147,80,92,0.08), rgba(196,134,123,0.18))',
                border: '1px solid rgba(196,134,123,0.5)',
                padding: '0.4rem 1.15rem',
                borderRadius: '999px',
                marginBottom: '0.9rem',
              }}
            >
              <Sparkles size={13} color="#b07865" /> {t.home.badge}
            </span>

            <p style={{ margin: '0 0 0.5rem', fontSize: '0.9rem', fontWeight: 700, color: '#b06472', letterSpacing: '0.16em' }}>
              {t.mantra}
            </p>

            <h1 style={{ margin: '0.2rem 0', fontSize: 'clamp(2.1rem, 4.2vw, 3.05rem)', color: '#4d232b', fontWeight: 700, lineHeight: 1.16 }}>
              {t.brideFull}
            </h1>
            <p style={{ margin: '0 0 0.65rem', fontSize: '0.92rem', color: '#6b4d47' }}>
              ({t.home.daughterOf}: {t.brideParents})
            </p>

            <motion.div
              whileHover={{ scale: 1.06 }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.48rem',
                padding: '0.32rem 1.2rem',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #8d4856, #4a212a)',
                border: '1px solid rgba(242,211,200,0.56)',
                color: '#fbece7',
                fontSize: '0.84rem',
                fontWeight: 600,
              }}
            >
              <Heart size={13} fill="#f2d3c8" color="#f2d3c8" /> {t.home.weds}
            </motion.div>

            <h2 style={{ margin: '0.55rem 0 0.2rem', fontSize: 'clamp(2.1rem, 4.2vw, 3.05rem)', color: '#4d232b', fontWeight: 700, lineHeight: 1.16 }}>
              {t.groomFull}
            </h2>
            <p style={{ margin: '0 0 1rem', fontSize: '0.92rem', color: '#6b4d47' }}>
              ({t.home.sonOf}: {t.groomParents})
            </p>

            <OrnamentalDivider />

            <div className="royal-card royal-card-frame royal-sheen" style={{ padding: '1.5rem 1.65rem', margin: '1.25rem auto 1.75rem' }}>
              <CornerOrnament position="top-left" size={22} />
              <CornerOrnament position="top-right" size={22} />
              <CornerOrnament position="bottom-left" size={22} />
              <CornerOrnament position="bottom-right" size={22} />
              <p className="font-editorial" style={{ margin: '0 0 0.4rem', fontSize: '1.28rem', color: '#4d232b', fontWeight: 600 }}>
                “{t.home.invitationQuote}”
              </p>
              <p style={{ margin: 0, fontSize: '0.9rem', color: '#6b4d47' }}>{t.home.blessingsNote}</p>
              <div
                style={{
                  marginTop: '1rem',
                  paddingTop: '0.85rem',
                  borderTop: '1px dashed rgba(196,134,123,0.46)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: '0.7rem 1.4rem',
                  fontSize: '0.89rem',
                  fontWeight: 600,
                  color: '#67303c',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Calendar size={15} color="#b07865" /> {t.weddingDateDisplay}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <MapPin size={15} color="#b07865" /> {t.weddingVenueShort}
                </span>
              </div>
            </div>

            <CountdownTimer lang={lang} />

            <div style={{ marginTop: '1.85rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.7rem' }}>
              <button type="button" onClick={() => scrollTo('events')} className="btn-blush-lotus">
                <Sparkles size={15} /> {t.home.ctaEvents}
              </button>
              <button type="button" onClick={() => scrollTo('rsvp')} className="btn-gold">
                <CalendarCheck size={15} /> {t.home.ctaRsvp}
              </button>
              <button type="button" onClick={onPrint} className="btn-outline-gold">
                <Printer size={15} /> {t.home.ctaDownload}
              </button>
              <button type="button" onClick={onOpenQr} className="btn-outline-gold">
                <QrCode size={15} /> {t.home.ctaQr}
              </button>
            </div>

            <div style={{ marginTop: '1rem', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.85rem', fontSize: '0.82rem' }}>
              <button
                type="button"
                onClick={onReplaySeal}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'none',
                  border: 'none',
                  color: '#93505c',
                  fontWeight: 600,
                  cursor: 'pointer',
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                <RotateCcw size={13} /> {t.home.replaySeal}
              </button>
              <a
                href={SITE_CONFIG.canvaLinks.invitation}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.32rem',
                  color: '#8f5b4f',
                  fontWeight: 600,
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px',
                }}
              >
                <ExternalLink size={13} /> {t.home.ctaCanva}
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
