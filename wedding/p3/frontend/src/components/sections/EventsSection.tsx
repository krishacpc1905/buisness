import { Fragment, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, CalendarPlus, Clock, Crown, Heart, MapPin, Music, Navigation, Shirt, Sparkles, Sun } from 'lucide-react';
import { EVENT_THEMES, EVENTS } from '../../data/events';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';
import { downloadIcsFile } from '../../utils/calendar';
import { CornerOrnament, MandalaWatermark, Reveal, ROYAL_EASE, SectionHeading, VIEWPORT_ONCE } from '../ui/RoyalPrimitives';

const ICON_MAP = {
  sun: Sun,
  music: Music,
  sparkles: Sparkles,
  heart: Heart,
};

export function EventsSection({ lang }: { lang: Lang }) {
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const t = TRANSLATIONS[lang].events;

  const jumpToCard = (id: string) => {
    setHighlighted(id);
    const el = document.getElementById(`event-card-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => setHighlighted((prev) => (prev === id ? null : prev)), 2200);
  };

  return (
    <section id="events" className="bg-ivory-atelier section-wrap">
      <div className="section-container">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />

        {/* Interactive Quick-Jump Timeline Bar */}
        <Reveal delay={0.08}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.6rem',
              marginBottom: '2.85rem',
              padding: '0.9rem 1.2rem',
              borderRadius: '22px',
              background: 'rgba(255,254,250,0.82)',
              border: '1px solid rgba(196,134,123,0.36)',
              backdropFilter: 'blur(8px)',
              boxShadow: '0 12px 30px rgba(89,43,52,0.06)',
            }}
          >
            {EVENTS.map((ev, idx) => {
              const isGrand = ev.id === 'wedding';
              const isHi = highlighted === ev.id;
              return (
                <Fragment key={ev.id}>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04, y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => jumpToCard(ev.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.52rem 1.05rem',
                      borderRadius: '999px',
                      background: isGrand
                        ? 'linear-gradient(135deg, #8d4856, #4a212a)'
                        : isHi
                          ? 'linear-gradient(135deg, #f7e19c, #c9927e)'
                          : 'var(--ivory-50)',
                      color: isGrand ? '#fbece7' : '#4d232b',
                      border: isGrand ? '1px solid rgba(242,211,200,0.65)' : '1px solid rgba(196,134,123,0.48)',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {isGrand && <Sparkles size={12} color="#f2d3c8" />}
                    <span>{ev.title[lang]}</span>
                    <span style={{ opacity: 0.72 }}>· {ev.date[lang]}</span>
                  </motion.button>
                  {idx < EVENTS.length - 1 && <ArrowRight size={14} color="#b07865" aria-hidden="true" />}
                </Fragment>
              );
            })}
          </div>
        </Reveal>

        <div className="events-grid">
          {EVENTS.map((ev, idx) => {
            const theme = EVENT_THEMES[ev.accent];
            const Icon = ICON_MAP[ev.icon];
            const isGrand = theme.isGrand;
            const isHi = highlighted === ev.id;

            return (
              <motion.article
                key={ev.id}
                id={`event-card-${ev.id}`}
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.65, delay: idx * 0.08, ease: ROYAL_EASE }}
                whileHover={{ y: -7 }}
                className={`royal-sheen ${isGrand ? 'bg-velvet-blush-lotus' : 'royal-card'}`}
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  borderRadius: '28px',
                  border: isHi ? '2px solid #b06472' : `1.5px solid ${theme.border}`,
                  boxShadow: isHi ? '0 0 0 4px rgba(227,181,165,0.45), 0 28px 64px rgba(147,80,92,0.28)' : undefined,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: '10px',
                    borderRadius: '20px',
                    border: isGrand ? '1px solid rgba(242,211,200,0.24)' : '1px solid rgba(196,134,123,0.24)',
                    pointerEvents: 'none',
                    zIndex: 2,
                  }}
                />
                <CornerOrnament position="bottom-left" color={isGrand ? '#f2d3c8' : '#c9927e'} size={22} />
                <CornerOrnament position="bottom-right" color={isGrand ? '#f2d3c8' : '#c9927e'} size={22} />

                {/* Card Header Banner */}
                <div
                  style={{
                    position: 'relative',
                    background: theme.headerBg,
                    padding: '1.65rem 1.75rem 2.3rem',
                    color: '#fffdf9',
                    overflow: 'hidden',
                  }}
                >
                  <div aria-hidden="true" style={{ position: 'absolute', right: '-55px', top: '-55px', pointerEvents: 'none' }}>
                    <MandalaWatermark size={210} opacity={0.18} color="#fbece7" />
                  </div>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 400 28"
                    preserveAspectRatio="none"
                    style={{ position: 'absolute', bottom: '-1px', left: 0, width: '100%', height: '24px', display: 'block' }}
                  >
                    <path d="M0 28 Q200 -6 400 28 Z" fill={isGrand ? '#4a212a' : '#fffefa'} />
                  </svg>

                  <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem', marginBottom: '0.9rem' }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        letterSpacing: '0.14em',
                        textTransform: 'uppercase',
                        padding: '0.28rem 0.85rem',
                        borderRadius: '999px',
                        background: theme.badgeBg,
                        border: `1px solid ${theme.badgeBorder}`,
                        color: theme.badgeText,
                      }}
                    >
                      0{idx + 1} · {ev.day[lang]}
                    </span>
                    {isGrand && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.32rem',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          letterSpacing: '0.12em',
                          textTransform: 'uppercase',
                          padding: '0.26rem 0.78rem',
                          borderRadius: '999px',
                          background: 'linear-gradient(135deg, #fbece7, #c9927e)',
                          color: '#4a212a',
                        }}
                      >
                        <Crown size={11} /> {t.mainBadge}
                      </span>
                    )}
                  </div>

                  <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '50%',
                        background: theme.iconBg,
                        color: theme.iconColor,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                        border: '2px solid rgba(255,248,224,0.72)',
                      }}
                    >
                      <Icon size={23} />
                    </div>
                    <div>
                      <h3
                        className={isGrand ? 'gold-gradient-text font-display' : 'font-display'}
                        style={{ margin: 0, fontSize: 'clamp(1.36rem, 2.1vw, 1.65rem)', color: isGrand ? undefined : '#fffdf9', fontWeight: 700, lineHeight: 1.18 }}
                      >
                        {ev.title[lang]}
                      </h3>
                      <div style={{ marginTop: '0.22rem', fontSize: '0.84rem', color: 'rgba(255,248,232,0.9)' }}>
                        {ev.date[lang]} · {ev.time[lang]}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div style={{ padding: '1.15rem 1.75rem 1.85rem', display: 'flex', flexDirection: 'column', gap: '1.15rem', flex: 1, position: 'relative', zIndex: 1 }}>
                  <p className="font-editorial" style={{ margin: 0, fontSize: '1.12rem', color: isGrand ? 'rgba(255,248,235,0.9)' : '#4f3530', lineHeight: 1.54 }}>
                    “{ev.description[lang]}”
                  </p>

                  {/* Ceremony Highlights Pills */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                    {ev.highlights.map((h, i) => (
                      <span
                        key={i}
                        style={{
                          fontSize: '0.73rem',
                          fontWeight: 600,
                          padding: '0.24rem 0.7rem',
                          borderRadius: '999px',
                          background: isGrand ? 'rgba(242,211,200,0.12)' : 'rgba(147,80,92,0.06)',
                          border: isGrand ? '1px solid rgba(242,211,200,0.28)' : '1px solid rgba(196,134,123,0.34)',
                          color: isGrand ? '#fbece7' : '#6e3440',
                        }}
                      >
                        {h[lang]}
                      </span>
                    ))}
                  </div>

                  {/* Metadata Box */}
                  <div
                    style={{
                      display: 'grid',
                      gap: '0.7rem',
                      padding: '1.05rem 1.15rem',
                      borderRadius: '16px',
                      background: theme.detailBg,
                      border: isGrand ? '1px solid rgba(242,211,200,0.24)' : '1px solid rgba(196,134,123,0.28)',
                      fontSize: '0.89rem',
                      color: isGrand ? '#fff8eb' : '#361c18',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.62rem' }}>
                      <Calendar size={15} color={isGrand ? '#f2d3c8' : '#b06472'} style={{ marginTop: '3px', flexShrink: 0 }} />
                      <div><strong>{t.dateLabel}:</strong> {ev.date[lang]} ({ev.day[lang]})</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.62rem' }}>
                      <Clock size={15} color={isGrand ? '#f2d3c8' : '#b06472'} style={{ marginTop: '3px', flexShrink: 0 }} />
                      <div><strong>{t.timeLabel}:</strong> {ev.time[lang]}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.62rem' }}>
                      <MapPin size={15} color={isGrand ? '#f2d3c8' : '#b06472'} style={{ marginTop: '3px', flexShrink: 0 }} />
                      <div>
                        <strong>{ev.venue[lang]}</strong>
                        <div style={{ fontSize: '0.8rem', color: isGrand ? 'rgba(251,240,207,0.78)' : '#6b4d47' }}>{ev.address[lang]}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.62rem', alignItems: 'flex-start' }}>
                      <Shirt size={15} color={isGrand ? '#f2d3c8' : '#b06472'} style={{ marginTop: '3px', flexShrink: 0 }} />
                      <div>
                        <strong>{t.dressLabel}:</strong> {ev.dressCode[lang]}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.4rem', flexWrap: 'wrap' }}>
                          {ev.swatches.map((s) => (
                            <span key={s.name} title={s.name} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem', fontSize: '0.72rem', opacity: 0.9 }}>
                              <span
                                style={{
                                  width: '14px',
                                  height: '14px',
                                  borderRadius: '50%',
                                  background: s.hex,
                                  border: '1px solid rgba(255,255,255,0.6)',
                                  boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
                                }}
                              />
                              {s.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.65rem', marginTop: 'auto' }}>
                    <a
                      href={ev.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={isGrand ? 'btn-gold' : 'btn-blush-lotus'}
                      style={{ flex: 1, minWidth: '140px', borderRadius: '14px', padding: '0.72rem 1rem', fontSize: '0.86rem' }}
                    >
                      <Navigation size={14} /> {t.directions}
                    </a>
                    <button
                      type="button"
                      onClick={() => downloadIcsFile(ev, lang)}
                      className="btn-outline-gold"
                      style={{
                        flex: 1,
                        minWidth: '140px',
                        borderRadius: '14px',
                        padding: '0.72rem 1rem',
                        fontSize: '0.86rem',
                        background: isGrand ? 'rgba(255,255,255,0.08)' : undefined,
                        color: isGrand ? '#fbece7' : undefined,
                        borderColor: isGrand ? 'rgba(242,211,200,0.48)' : undefined,
                      }}
                    >
                      <CalendarPlus size={14} /> {t.addCal}
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
