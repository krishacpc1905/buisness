import { useState } from 'react';
import { Check, Copy, Lock, MessageCircle, Phone, Printer, QrCode, Share2 } from 'lucide-react';
import { FAMILY_CONTACTS } from '../../data/contacts';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';
import { buildShareInviteUrl } from '../../utils/whatsapp';
import { CornerOrnament, Reveal, SectionHeading } from '../ui/RoyalPrimitives';

export function ContactSection({
  lang,
  onOpenQr,
  onPrint,
  onOpenAdmin,
}: {
  lang: Lang;
  onOpenQr: () => void;
  onPrint: () => void;
  onOpenAdmin: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const t = TRANSLATIONS[lang];
  const c = t.contact;
  const pageUrl = typeof window !== 'undefined' ? window.location.href : '';

  const shareInvite = () => {
    const text = [
      t.mantra,
      `*${t.coupleShort} — Royal Wedding Invitation*`,
      t.home.invitationQuote,
      `Date: ${t.weddingDateDisplay}`,
      `Venue: ${t.weddingVenueShort}`,
      pageUrl,
    ].join('\n');
    window.open(buildShareInviteUrl(text), '_blank', 'noopener,noreferrer');
  };

  const copyLink = () => {
    navigator.clipboard?.writeText(pageUrl).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    });
  };

  return (
    <section id="contact" className="bg-ivory-atelier section-wrap">
      <div className="section-container">
        <SectionHeading eyebrow={c.eyebrow} title={c.title} subtitle={c.subtitle} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.5rem', marginBottom: '2.15rem' }}>
          {FAMILY_CONTACTS.map((person, i) => (
            <Reveal key={person.id} delay={i * 0.08}>
              <div className="royal-card royal-card-frame royal-sheen" style={{ padding: '2rem 1.65rem', textAlign: 'center', height: '100%' }}>
                <CornerOrnament position="top-left" size={20} />
                <CornerOrnament position="top-right" size={20} />
                <span
                  style={{
                    display: 'inline-block',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    color: '#93505c',
                    background: 'rgba(147,80,92,0.08)',
                    border: '1px solid rgba(196,134,123,0.34)',
                    padding: '0.28rem 0.85rem',
                    borderRadius: '999px',
                    marginBottom: '0.75rem',
                  }}
                >
                  {person.side[lang]}
                </span>
                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.4rem', color: '#4d232b' }}>{person.names[lang]}</h3>
                <p style={{ margin: '0 0 1.25rem', fontSize: '1.14rem', fontWeight: 700, color: '#b06472', letterSpacing: '0.03em' }}>
                  {person.displayPhone}
                </p>
                <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center' }}>
                  <a href={`tel:+91${person.phone}`} className="btn-blush-lotus" style={{ flex: 1, borderRadius: '12px', padding: '0.68rem 1rem', fontSize: '0.88rem' }}>
                    <Phone size={15} /> {c.callNow}
                  </a>
                  <a href={`https://wa.me/${person.whatsapp}`} target="_blank" rel="noopener noreferrer" className="btn-gold" style={{ flex: 1, borderRadius: '12px', padding: '0.68rem 1rem', fontSize: '0.88rem' }}>
                    <MessageCircle size={15} /> {c.whatsappBtn}
                  </a>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal variant="scaleIn">
          <div className="royal-card royal-card-frame" style={{ maxWidth: '880px', margin: '0 auto', padding: '2.1rem 1.7rem', textAlign: 'center', background: 'linear-gradient(135deg, #fffefa 0%, #f8ebd3 100%)' }}>
            <CornerOrnament position="bottom-left" size={20} />
            <CornerOrnament position="bottom-right" size={20} />
            <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.52rem', color: '#4d232b' }}>{c.shareTitle}</h3>
            <p style={{ margin: '0 auto 1.4rem', maxWidth: '540px', color: '#583b35', fontSize: '0.93rem' }}>{c.shareDesc}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.7rem' }}>
              <button type="button" onClick={shareInvite} className="btn-gold">
                <Share2 size={15} /> {c.shareWhatsapp}
              </button>
              <button type="button" onClick={copyLink} className="btn-blush-lotus">
                {copied ? <Check size={15} /> : <Copy size={15} />}
                {copied ? c.copied : c.copyLink}
              </button>
              <button type="button" onClick={onOpenQr} className="btn-outline-gold">
                <QrCode size={15} /> {c.showQr}
              </button>
              <button type="button" onClick={onPrint} className="btn-outline-gold">
                <Printer size={15} /> {c.downloadPdf}
              </button>
              <button type="button" onClick={onOpenAdmin} className="btn-outline-gold">
                <Lock size={14} /> {c.hostPortal}
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
