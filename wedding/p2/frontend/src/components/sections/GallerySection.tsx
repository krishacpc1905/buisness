import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, ChevronLeft, ChevronRight, ExternalLink, Maximize2, Sparkles, X } from 'lucide-react';
import { SITE_CONFIG } from '../../config/site';
import { GALLERY_PHOTOS } from '../../data/gallery';
import { TRANSLATIONS } from '../../data/i18n';
import type { GalleryCategory, Lang } from '../../types/wedding';
import { CornerOrnament, ROYAL_EASE, SectionHeading, VIEWPORT_ONCE } from '../ui/RoyalPrimitives';

export function GallerySection({ lang }: { lang: Lang }) {
  const [filter, setFilter] = useState<GalleryCategory>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const t = TRANSLATIONS[lang].gallery;

  const visible = filter === 'all' ? GALLERY_PHOTOS : GALLERY_PHOTOS.filter((p) => p.category === filter);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i === null ? 0 : (i + 1) % visible.length));
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i === null ? 0 : (i - 1 + visible.length) % visible.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, visible.length]);

  const categories: GalleryCategory[] = ['all', 'portraits', 'candid', 'prewedding', 'stationery'];
  const isBento = filter === 'all' && visible.length === 5;

  return (
    <section id="gallery" className="bg-champagne-silk section-wrap">
      <div className="section-container">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />

        {/* Filter Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem', marginBottom: '2.35rem' }}>
          {categories.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setFilter(cat);
                  setLightboxIdx(null);
                }}
                style={{
                  position: 'relative',
                  padding: '0.54rem 1.2rem',
                  borderRadius: '999px',
                  border: active ? '1px solid rgba(243,220,153,0.75)' : '1px solid rgba(212,166,61,0.42)',
                  background: active ? 'transparent' : 'rgba(255,254,250,0.94)',
                  color: active ? '#fbf0cf' : '#073829',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  zIndex: 1,
                }}
              >
                {active && (
                  <motion.span
                    layoutId="galleryFilterPill"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '999px',
                      background: 'linear-gradient(135deg, #0a4a36, #031c14)',
                      zIndex: -1,
                    }}
                  />
                )}
                {t.filters[cat]}
              </button>
            );
          })}
        </div>

        {/* Adaptive Bento Grid */}
        <motion.div
          layout
          className={isBento ? 'gallery-bento' : undefined}
          style={
            isBento
              ? undefined
              : {
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 340px))',
                  justifyContent: 'center',
                  gap: '1.4rem',
                }
          }
        >
          <AnimatePresence mode="popLayout">
            {visible.map((photo, idx) => {
              const featured = isBento && idx === 0;
              return (
                <motion.button
                  key={photo.id}
                  layout
                  type="button"
                  initial={{ opacity: 0, scale: 0.94, y: 18 }}
                  whileInView={{ opacity: 1, scale: 1, y: 0 }}
                  viewport={VIEWPORT_ONCE}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ duration: 0.52, delay: idx * 0.05, ease: ROYAL_EASE }}
                  whileHover={{ y: -5 }}
                  onClick={() => setLightboxIdx(idx)}
                  className={`gallery-card royal-sheen ${featured ? 'gallery-bento-featured' : ''}`}
                  style={{
                    position: 'relative',
                    padding: 0,
                    border: '2px solid rgba(212,166,61,0.52)',
                    borderRadius: '24px',
                    overflow: 'hidden',
                    background: '#021610',
                    cursor: 'pointer',
                    aspectRatio: featured ? undefined : '4 / 5',
                    boxShadow: '0 20px 46px rgba(3,28,20,0.18)',
                    textAlign: 'left',
                  }}
                >
                  <img
                    src={photo.src}
                    alt={photo.caption[lang]}
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                  <CornerOrnament position="top-left" color="#fbf0cf" size={18} />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(2,22,16,0.08) 0%, transparent 48%, rgba(2,22,16,0.92) 100%)',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      padding: '1.1rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem' }}>
                      {featured && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.28rem',
                            padding: '0.24rem 0.7rem',
                            borderRadius: '999px',
                            background: 'rgba(2,22,16,0.68)',
                            border: '1px solid rgba(243,220,153,0.58)',
                            color: '#fbf0cf',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            letterSpacing: '0.08em',
                            textTransform: 'uppercase',
                          }}
                        >
                          <Sparkles size={11} /> {t.featured}
                        </span>
                      )}
                      <span
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: 'rgba(2,22,16,0.64)',
                          border: '1px solid rgba(243,220,153,0.55)',
                          color: '#fbf0cf',
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        <Maximize2 size={14} />
                      </span>
                    </div>
                    <div>
                      {photo.sublabel && (
                        <span style={{ display: 'block', fontSize: '0.7rem', letterSpacing: '0.14em', textTransform: 'uppercase', color: '#f3dc99', marginBottom: '0.25rem' }}>
                          {photo.sublabel[lang]}
                        </span>
                      )}
                      <p className="font-editorial" style={{ margin: 0, color: '#fff8eb', fontSize: featured ? '1.36rem' : '1.06rem', fontWeight: 600 }}>
                        {photo.caption[lang]}
                      </p>
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </motion.div>

        <div style={{ marginTop: '1.75rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '1.25rem', fontSize: '0.84rem', color: '#6b4d47' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <Camera size={14} /> {t.tapHint}
          </span>
          <a
            href={SITE_CONFIG.canvaLinks.editInvitation}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline-gold"
            style={{ padding: '0.52rem 1.15rem', fontSize: '0.82rem' }}
          >
            <ExternalLink size={13} /> {t.openInCanva}
          </a>
        </div>

        {/* Lightbox Modal */}
        <AnimatePresence>
          {lightboxIdx !== null && visible[lightboxIdx] && (
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLightboxIdx(null)}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 120,
                background: 'rgba(2, 16, 12, 0.95)',
                backdropFilter: 'blur(10px)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1.25rem',
              }}
            >
              <button
                type="button"
                aria-label="Close"
                onClick={() => setLightboxIdx(null)}
                style={{
                  position: 'absolute',
                  top: '1.2rem',
                  right: '1.2rem',
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.12)',
                  border: '1px solid rgba(243,220,153,0.45)',
                  color: '#fff8eb',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={20} />
              </button>
              {visible.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((i) => (i === null ? 0 : (i - 1 + visible.length) % visible.length));
                  }}
                  style={{
                    position: 'absolute',
                    left: '1rem',
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.12)',
                    border: '1px solid rgba(243,220,153,0.45)',
                    color: '#fff8eb',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <ChevronLeft size={22} />
                </button>
              )}
              <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: '820px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem' }}>
                <motion.img
                  key={visible[lightboxIdx].id}
                  src={visible[lightboxIdx].src}
                  alt={visible[lightboxIdx].caption[lang]}
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.28, ease: ROYAL_EASE }}
                  style={{ maxHeight: '72vh', maxWidth: '88vw', objectFit: 'contain', borderRadius: '18px', border: '2px solid rgba(243,220,153,0.62)' }}
                />
                <p className="font-editorial" style={{ margin: 0, color: '#fbf0cf', fontSize: '1.18rem', textAlign: 'center' }}>
                  {visible[lightboxIdx].caption[lang]} ({lightboxIdx + 1} / {visible.length})
                </p>
              </div>
              {visible.length > 1 && (
                <button
                  type="button"
                  aria-label="Next"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((i) => (i === null ? 0 : (i + 1) % visible.length));
                  }}
                  style={{
                    position: 'absolute',
                    right: '1rem',
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    background: 'rgba(255,255,255,0.12)',
                    border: '1px solid rgba(243,220,153,0.45)',
                    color: '#fff8eb',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <ChevronRight size={22} />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
