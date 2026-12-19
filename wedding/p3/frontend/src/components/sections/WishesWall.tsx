import { motion } from 'framer-motion';
import { Heart, Quote, Sparkles } from 'lucide-react';
import { TRANSLATIONS } from '../../data/i18n';
import type { WishItem } from '../../types/rsvp';
import type { Lang } from '../../types/wedding';
import { CornerOrnament, Reveal, ROYAL_EASE, SectionHeading } from '../ui/RoyalPrimitives';

export function WishesWall({ lang, wishes }: { lang: Lang; wishes: WishItem[] }) {
  const t = TRANSLATIONS[lang].wishes;

  return (
    <section id="wishes" className="bg-champagne-silk section-wrap">
      <div className="section-container">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />

        {wishes.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#6b4d47', fontSize: '0.96rem' }}>
            <p>{t.empty}</p>
            <button
              type="button"
              className="btn-blush-lotus"
              onClick={() => document.getElementById('rsvp')?.scrollIntoView({ behavior: 'smooth' })}
            >
              <Sparkles size={15} /> {t.cta}
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.45rem' }}>
            {wishes.map((w, idx) => (
              <Reveal key={w.id} delay={idx * 0.06}>
                <motion.article
                  whileHover={{ y: -5 }}
                  transition={{ duration: 0.25, ease: ROYAL_EASE }}
                  className="royal-card royal-card-frame"
                  style={{ padding: '1.8rem 1.55rem', height: '100%', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
                >
                  <CornerOrnament position="top-left" size={16} />
                  <Quote size={20} color="#c9927e" />
                  <p className="font-editorial" style={{ margin: 0, fontSize: '1.16rem', color: '#4d232b', lineHeight: 1.56, flex: 1 }}>
                    “{w.message}”
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.75rem', borderTop: '1px dashed rgba(196,134,123,0.42)' }}>
                    <span style={{ fontWeight: 700, color: '#6e3440', fontSize: '0.9rem' }}>{w.name}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.28rem', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: '#8f5b4f', fontWeight: 700 }}>
                      <Heart size={11} fill="#c9927e" color="#c9927e" /> {w.familySide}
                    </span>
                  </div>
                </motion.article>
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
