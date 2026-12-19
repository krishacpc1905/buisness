import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Car, MapPin, Navigation, TramFront } from 'lucide-react';
import { VENUES } from '../../data/venues';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';
import { CornerOrnament, Reveal, ROYAL_EASE, SectionHeading } from '../ui/RoyalPrimitives';

export function VenueSection({ lang }: { lang: Lang }) {
  const [selectedId, setSelectedId] = useState(VENUES[0].id);
  const t = TRANSLATIONS[lang].venue;
  const active = VENUES.find((v) => v.id === selectedId) || VENUES[0];

  return (
    <section id="venue" className="bg-champagne-silk section-wrap">
      <div className="section-container">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />

        <div style={{ display: 'grid', gap: '1.85rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.35rem' }}>
            {VENUES.map((v, i) => {
              const isSelected = v.id === active.id;
              return (
                <Reveal key={v.id} delay={i * 0.08}>
                  <motion.div
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(v.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelectedId(v.id)}
                    whileHover={{ y: -4 }}
                    className="royal-card royal-card-frame royal-sheen"
                    style={{
                      padding: '1.9rem',
                      cursor: 'pointer',
                      height: '100%',
                      overflow: 'hidden',
                      border: isSelected ? '2px solid #8f1b2c' : '1.5px solid rgba(212,166,61,0.38)',
                      background: isSelected
                        ? 'linear-gradient(180deg, #fffefa 0%, #f9ebd0 100%)'
                        : 'rgba(255,254,250,0.94)',
                    }}
                  >
                    <CornerOrnament position="top-right" size={20} />
                    <span
                      style={{
                        display: 'inline-block',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.1em',
                        padding: '0.26rem 0.78rem',
                        borderRadius: '999px',
                        background: v.isMain ? 'linear-gradient(135deg, #6e0f20, #24040a)' : 'rgba(212,166,61,0.22)',
                        color: v.isMain ? '#fbf0cf' : '#560b19',
                        marginBottom: '0.75rem',
                      }}
                    >
                      {v.isMain ? t.mainBadge : t.preBadge}
                    </span>
                    <h3 style={{ margin: '0 0 0.3rem', fontSize: '1.46rem', color: '#3a0711' }}>{v.name[lang]}</h3>
                    <p style={{ margin: '0 0 0.9rem', fontSize: '0.88rem', fontWeight: 600, color: '#991c33' }}>{v.eventsTag[lang]}</p>

                    <div style={{ display: 'flex', gap: '0.55rem', marginBottom: '0.75rem', fontSize: '0.9rem', color: '#4f3530' }}>
                      <MapPin size={16} color="#991c33" style={{ marginTop: '3px', flexShrink: 0 }} />
                      <div><strong>{t.addressLabel}:</strong> {v.address[lang]}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.55rem', marginBottom: '1.25rem', fontSize: '0.87rem', color: '#6b4d47' }}>
                      <Car size={16} color="#991c33" style={{ marginTop: '3px', flexShrink: 0 }} />
                      <div><strong>{t.parkingLabel}:</strong> {v.parking[lang]}</div>
                    </div>

                    <a
                      href={v.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="btn-oxblood"
                      style={{ borderRadius: '12px', padding: '0.66rem 1.2rem', fontSize: '0.86rem' }}
                    >
                      <Navigation size={14} /> {t.getDirections}
                    </a>
                  </motion.div>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={0.1}>
            <div className="royal-card" style={{ overflow: 'hidden', padding: '0.9rem' }}>
              <div style={{ borderRadius: '18px', overflow: 'hidden', border: '1px solid rgba(212,166,61,0.4)', height: '360px', background: '#f2e4c9' }}>
                <AnimatePresence mode="wait">
                  <motion.iframe
                    key={active.id}
                    title={active.name[lang]}
                    src={active.embedUrl}
                    initial={{ opacity: 0.4 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0.4 }}
                    transition={{ duration: 0.28, ease: ROYAL_EASE }}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                </AnimatePresence>
              </div>
              <div
                style={{
                  marginTop: '0.95rem',
                  padding: '1.05rem 1.25rem',
                  borderRadius: '14px',
                  background: 'rgba(242,228,201,0.58)',
                  border: '1px solid rgba(212,166,61,0.28)',
                  display: 'grid',
                  gap: '0.45rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: '#3a0711', fontSize: '0.95rem' }}>
                  <TramFront size={16} color="#991c33" /> {t.travelTitle}
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.25rem', color: '#583b35', fontSize: '0.88rem', display: 'grid', gap: '0.25rem' }}>
                  <li>{t.travelTip1}</li>
                  <li>{t.travelTip2}</li>
                  <li>{t.travelTip3}</li>
                </ul>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
