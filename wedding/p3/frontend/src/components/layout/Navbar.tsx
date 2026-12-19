import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Globe, Menu, Printer, QrCode, X } from 'lucide-react';
import { LANGUAGES, NAV_SECTIONS, SITE_CONFIG } from '../../config/site';
import { TRANSLATIONS } from '../../data/i18n';
import { useScrollSpy } from '../../hooks/useScrollSpy';
import type { Lang } from '../../types/wedding';
import { ROYAL_EASE, ScrollProgressBar } from '../ui/RoyalPrimitives';

export function Navbar({
  lang,
  setLang,
  onOpenQr,
  onPrint,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  onOpenQr: () => void;
  onPrint: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useScrollSpy(NAV_SECTIONS, 'home');
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems = NAV_SECTIONS.map((id) => ({ id, label: t.nav[id] }));

  const jumpTo = (id: string) => {
    setMenuOpen(false);
    setActive(id);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <ScrollProgressBar />
      <motion.header
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.55, ease: ROYAL_EASE }}
        className="no-print"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 60,
          background: scrolled
            ? 'rgba(65, 28, 36, 0.94)'
            : 'linear-gradient(180deg, rgba(79, 35, 44, 0.96) 0%, rgba(93, 44, 54, 0.92) 100%)',
          backdropFilter: 'blur(14px)',
          borderBottom: '1px solid rgba(227, 181, 165, 0.28)',
          boxShadow: scrolled ? '0 14px 36px rgba(10, 1, 3, 0.36)' : 'none',
          transition: 'background 0.28s ease, box-shadow 0.28s ease',
        }}
      >
        <div
          style={{
            maxWidth: '1240px',
            margin: '0 auto',
            padding: '0.7rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
          }}
        >
          {/* Brand Monogram */}
          <button
            type="button"
            onClick={() => jumpTo('home')}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.65rem',
              textAlign: 'left',
            }}
          >
            <span
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #f2d3c8, #b07865)',
                color: '#4a212a',
                display: 'grid',
                placeItems: 'center',
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '0.9rem',
                border: '1px solid rgba(255,248,224,0.65)',
                flexShrink: 0,
              }}
            >
              {SITE_CONFIG.coupleMonogram}
            </span>
            <div>
              <div className="gold-gradient-text font-display" style={{ fontSize: '1.08rem', fontWeight: 700, lineHeight: 1.1 }}>
                {t.coupleShort}
              </div>
              <div style={{ fontSize: '0.68rem', color: 'rgba(251,240,207,0.74)', letterSpacing: '0.08em' }}>
                12 · 12 · 2027
              </div>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="desktop-nav"
            style={{
              alignItems: 'center',
              gap: '0.14rem',
              padding: '0.24rem',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(227,181,165,0.18)',
            }}
          >
            {navItems.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => jumpTo(item.id)}
                  style={{
                    position: 'relative',
                    background: 'transparent',
                    border: 'none',
                    color: isActive ? '#4a212a' : '#fdf3dc',
                    fontSize: '0.82rem',
                    fontWeight: isActive ? 700 : 500,
                    padding: '0.4rem 0.72rem',
                    borderRadius: '999px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    zIndex: 1,
                  }}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeNavPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        borderRadius: '999px',
                        background: 'linear-gradient(135deg, #f2d3c8, #c9927e)',
                        zIndex: -1,
                      }}
                    />
                  )}
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <div
              role="group"
              aria-label="Language switcher"
              style={{
                display: 'flex',
                alignItems: 'center',
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(227,181,165,0.34)',
                borderRadius: '999px',
                padding: '2px',
              }}
            >
              <Globe size={13} color="#f2d3c8" style={{ marginLeft: '7px', marginRight: '2px' }} />
              {LANGUAGES.map((l) => {
                const isActive = lang === l.code;
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLang(l.code)}
                    style={{
                      position: 'relative',
                      border: 'none',
                      borderRadius: '999px',
                      padding: '0.24rem 0.52rem',
                      fontSize: '0.72rem',
                      fontWeight: isActive ? 700 : 500,
                      cursor: 'pointer',
                      background: 'transparent',
                      color: isActive ? '#4a212a' : '#fbece7',
                      zIndex: 1,
                    }}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="navLangPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        style={{
                          position: 'absolute',
                          inset: 0,
                          borderRadius: '999px',
                          background: 'linear-gradient(135deg, #f2d3c8, #c9927e)',
                          zIndex: -1,
                        }}
                      />
                    )}
                    {l.short}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="desktop-icon-btn"
              onClick={onOpenQr}
              aria-label={t.home.ctaQr}
              title={t.home.ctaQr}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(227,181,165,0.34)',
                color: '#fbece7',
                cursor: 'pointer',
              }}
            >
              <QrCode size={15} />
            </button>

            <button
              type="button"
              className="desktop-icon-btn"
              onClick={onPrint}
              aria-label={t.home.ctaDownload}
              title={t.home.ctaDownload}
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255,255,255,0.08)',
                border: '1px solid rgba(227,181,165,0.34)',
                color: '#fbece7',
                cursor: 'pointer',
              }}
            >
              <Printer size={15} />
            </button>

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle Menu"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                placeItems: 'center',
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(227,181,165,0.36)',
                color: '#fbece7',
                cursor: 'pointer',
              }}
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: ROYAL_EASE }}
              style={{ overflow: 'hidden', borderTop: '1px solid rgba(227,181,165,0.22)', background: '#3c1a21' }}
            >
              <div style={{ padding: '0.9rem 1.2rem 1.25rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => jumpTo(item.id)}
                      style={{
                        background: active === item.id ? 'rgba(227,181,165,0.2)' : 'rgba(255,255,255,0.05)',
                        border: active === item.id ? '1px solid rgba(227,181,165,0.65)' : '1px solid rgba(227,181,165,0.2)',
                        borderRadius: '11px',
                        padding: '0.6rem 0.78rem',
                        color: active === item.id ? '#fbece7' : '#fff3da',
                        fontSize: '0.88rem',
                        fontWeight: active === item.id ? 700 : 500,
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenQr();
                    }}
                    className="btn-outline-gold"
                    style={{ flex: 1, padding: '0.55rem 0.9rem', fontSize: '0.84rem', background: 'rgba(227,181,165,0.14)', color: '#fbece7' }}
                  >
                    <QrCode size={15} /> {t.home.ctaQr}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onPrint();
                    }}
                    className="btn-outline-gold"
                    style={{ flex: 1, padding: '0.55rem 0.9rem', fontSize: '0.84rem', background: 'rgba(227,181,165,0.14)', color: '#fbece7' }}
                  >
                    <Printer size={15} /> PDF
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>
    </>
  );
}
