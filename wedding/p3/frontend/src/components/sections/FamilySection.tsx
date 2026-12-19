import { motion } from 'framer-motion';
import { Heart, Users } from 'lucide-react';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';
import { CornerOrnament, GoldenParticles, OrnamentalDivider, Reveal, ROYAL_EASE, SectionHeading } from '../ui/RoyalPrimitives';

export function FamilySection({ lang }: { lang: Lang }) {
  const t = TRANSLATIONS[lang];
  const f = t.family;

  const sides = [
    {
      sideTag: f.brideSideTag,
      familyName: f.brideSideTitle,
      personName: t.brideFull,
      relation: t.home.daughterOf,
      father: t.brideFather,
      mother: t.brideMother,
      photo: './images/lotus-save-the-date.svg',
      variant: 'fadeLeft' as const,
    },
    {
      sideTag: f.groomSideTag,
      familyName: f.groomSideTitle,
      personName: t.groomFull,
      relation: t.home.sonOf,
      father: t.groomFather,
      mother: t.groomMother,
      photo: './images/lotus-keepsake.svg',
      variant: 'fadeRight' as const,
    },
  ];

  return (
    <section id="family" className="bg-velvet-blush-lotus section-wrap paper-grain" style={{ overflow: 'hidden' }}>
      <GoldenParticles />
      <div className="section-container">
        <SectionHeading eyebrow={f.eyebrow} title={f.title} subtitle={f.subtitle} light />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.75rem', marginBottom: '2.35rem' }}>
          {sides.map((s) => (
            <Reveal key={s.familyName} variant={s.variant}>
              <motion.div
                whileHover={{ y: -6, borderColor: 'rgba(242,211,200,0.68)' }}
                transition={{ duration: 0.28, ease: ROYAL_EASE }}
                className="glass-velvet-card royal-sheen"
                style={{ position: 'relative', overflow: 'hidden', padding: '2.2rem 1.7rem', textAlign: 'center', height: '100%' }}
              >
                <CornerOrnament position="top-left" color="#f2d3c8" size={22} />
                <CornerOrnament position="top-right" color="#f2d3c8" size={22} />
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: '#4a212a',
                    background: 'linear-gradient(135deg, #f2d3c8, #c9927e)',
                    padding: '0.3rem 0.95rem',
                    borderRadius: '999px',
                    marginBottom: '1.1rem',
                  }}
                >
                  {s.sideTag}
                </span>

                <div
                  style={{
                    width: '112px',
                    height: '112px',
                    margin: '0 auto 1.05rem',
                    borderRadius: '50%',
                    padding: '4px',
                    background: 'linear-gradient(135deg, #fbece7, #b07865)',
                    boxShadow: '0 14px 32px rgba(0,0,0,0.45)',
                  }}
                >
                  <img
                    src={s.photo}
                    alt={s.personName}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', display: 'block' }}
                  />
                </div>

                <h3 className="gold-gradient-text font-display" style={{ margin: '0 0 0.25rem', fontSize: '1.75rem', fontWeight: 700 }}>
                  {s.familyName}
                </h3>
                <p style={{ margin: '0 0 1rem', fontSize: '1.08rem', color: '#fff8eb', fontWeight: 600 }}>{s.personName}</p>
                <OrnamentalDivider light />

                <div
                  style={{
                    marginTop: '1.1rem',
                    padding: '1rem 1.15rem',
                    borderRadius: '16px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(242,211,200,0.22)',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.72rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.12em',
                      color: '#f2d3c8',
                      marginBottom: '0.45rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                  >
                    <Users size={13} /> {f.parentsLabel} ({s.relation})
                  </div>
                  <div style={{ fontSize: '1.02rem', fontWeight: 600, color: '#fff8eb' }}>{s.father}</div>
                  <div style={{ fontSize: '1.02rem', fontWeight: 600, color: '#fff8eb' }}>{s.mother}</div>
                </div>
              </motion.div>
            </Reveal>
          ))}
        </div>

        <Reveal variant="scaleIn" delay={0.08}>
          <div className="glass-velvet-card" style={{ maxWidth: '840px', margin: '0 auto', padding: '1.9rem 1.7rem', textAlign: 'center', borderColor: 'rgba(242,211,200,0.45)' }}>
            <CornerOrnament position="bottom-left" color="#f2d3c8" size={20} />
            <CornerOrnament position="bottom-right" color="#f2d3c8" size={20} />
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', color: '#f2d3c8', fontWeight: 700, fontSize: '1.16rem', marginBottom: '0.55rem' }}>
              <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }} style={{ display: 'inline-flex' }}>
                <Heart size={18} fill="#f2d3c8" color="#f2d3c8" />
              </motion.span>
              {f.blessingTitle}
            </div>
            <p className="font-editorial" style={{ margin: 0, color: 'rgba(255,248,235,0.92)', fontSize: '1.18rem', lineHeight: 1.65 }}>
              {f.blessingBody}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
