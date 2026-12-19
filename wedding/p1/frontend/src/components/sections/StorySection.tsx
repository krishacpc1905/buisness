import { motion } from 'framer-motion';
import { Compass, Crown, Heart, MapPin, Sparkles } from 'lucide-react';
import { STORY_MILESTONES } from '../../data/story';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';
import { CornerOrnament, Reveal, ROYAL_EASE, SectionHeading } from '../ui/RoyalPrimitives';

const ICONS = {
  sparkles: Sparkles,
  compass: Compass,
  heart: Heart,
  crown: Crown,
};

export function StorySection({ lang }: { lang: Lang }) {
  const t = TRANSLATIONS[lang].story;

  return (
    <section id="story" className="bg-champagne-silk section-wrap">
      <div className="section-container">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />

        <div className="story-grid">
          {STORY_MILESTONES.map((m, idx) => {
            const Icon = ICONS[m.icon];
            return (
              <Reveal key={m.id} delay={idx * 0.08}>
                <motion.article
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.28, ease: ROYAL_EASE }}
                  className="royal-card royal-card-frame royal-sheen"
                  style={{ padding: '1.8rem 1.45rem', height: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
                >
                  <CornerOrnament position="top-left" size={18} />
                  <CornerOrnament position="bottom-right" size={18} />
                  <span
                    className="font-display"
                    style={{
                      display: 'inline-block',
                      margin: '0 auto',
                      padding: '0.26rem 0.9rem',
                      borderRadius: '999px',
                      background: 'linear-gradient(135deg, #6e0f20, #24040a)',
                      color: '#fbf0cf',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      letterSpacing: '0.12em',
                    }}
                  >
                    {m.year}
                  </span>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      margin: '0.2rem auto',
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #fbf0cf, #d4a63d)',
                      color: '#3a0711',
                      display: 'grid',
                      placeItems: 'center',
                      boxShadow: '0 8px 20px rgba(182,135,34,0.28)',
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.28rem', color: '#3a0711', lineHeight: 1.25 }}>
                    {m.title[lang]}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#8d6511', fontWeight: 600, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem' }}>
                    <MapPin size={12} /> {m.location[lang]}
                  </p>
                  <p className="font-editorial" style={{ margin: '0.25rem 0 0', fontSize: '1.08rem', color: '#583b35', lineHeight: 1.55 }}>
                    {m.summary[lang]}
                  </p>
                </motion.article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
