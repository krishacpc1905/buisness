import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Share2, X } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { SITE_CONFIG } from '../../config/site';
import { VENUES } from '../../data/venues';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';
import { buildShareInviteUrl } from '../../utils/whatsapp';
import { CornerOrnament, ROYAL_EASE } from '../ui/RoyalPrimitives';

type QrTab = 'website' | 'venue' | 'details';

export function QrCodeModal({
  open,
  onClose,
  lang,
}: {
  open: boolean;
  onClose: () => void;
  lang: Lang;
}) {
  const [tab, setTab] = useState<QrTab>('website');
  const [customUrl, setCustomUrl] = useState(SITE_CONFIG.siteUrl);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[lang];
  const q = t.qrModal;

  const qrValue =
    tab === 'venue'
      ? VENUES[0].mapUrl
      : tab === 'details'
        ? `${t.coupleShort}\n${t.weddingDateDisplay}\n${t.weddingVenueShort}\n${VENUES[0].address[lang]}`
        : customUrl || SITE_CONFIG.siteUrl;

  const downloadPng = () => {
    const canvas = canvasWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `meera-aarav-qr-${tab}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="no-print"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 130,
            background: 'rgba(18, 2, 5, 0.88)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            padding: '1rem',
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ duration: 0.32, ease: ROYAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="royal-card royal-card-frame"
            style={{ maxWidth: '430px', width: '100%', padding: '2.1rem 1.75rem', textAlign: 'center' }}
          >
            <CornerOrnament position="top-left" size={20} />
            <CornerOrnament position="bottom-right" size={20} />
            <button
              type="button"
              onClick={onClose}
              aria-label={q.close}
              style={{
                position: 'absolute',
                top: '0.9rem',
                right: '0.9rem',
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                background: 'rgba(147,80,92,0.08)',
                border: '1px solid rgba(196,134,123,0.34)',
                color: '#6e3440',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={17} />
            </button>

            <p style={{ margin: '0 0 0.25rem', fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.16em', color: '#b06472', textTransform: 'uppercase' }}>
              {t.coupleShort}
            </p>
            <h3 style={{ margin: '0 0 0.35rem', color: '#4d232b', fontSize: '1.5rem' }}>{q.title}</h3>
            <p style={{ margin: '0 0 1rem', fontSize: '0.86rem', color: '#583b35' }}>{q.subtitle}</p>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '0.35rem', background: 'rgba(196,134,123,0.14)', padding: '0.28rem', borderRadius: '999px', marginBottom: '1.15rem' }}>
              {(
                [
                  { id: 'website', label: q.tabWebsite },
                  { id: 'venue', label: q.tabVenue },
                  { id: 'details', label: q.tabDetails },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  style={{
                    flex: 1,
                    border: 'none',
                    borderRadius: '999px',
                    padding: '0.42rem 0.5rem',
                    fontSize: '0.76rem',
                    fontWeight: tab === item.id ? 700 : 500,
                    background: tab === item.id ? 'linear-gradient(135deg, #8d4856, #4a212a)' : 'transparent',
                    color: tab === item.id ? '#fbece7' : '#6e3440',
                    cursor: 'pointer',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div
              ref={canvasWrapRef}
              style={{
                display: 'inline-block',
                padding: '1rem',
                background: '#ffffff',
                borderRadius: '18px',
                border: '2px solid rgba(196,134,123,0.55)',
                boxShadow: '0 12px 28px rgba(89,43,52,0.12)',
              }}
            >
              <QRCodeCanvas value={qrValue} size={184} fgColor="#4d232b" bgColor="#ffffff" level="M" />
            </div>

            {tab === 'website' && (
              <input
                type="url"
                className="royal-input"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder={q.urlPlaceholder}
                style={{ marginTop: '0.9rem', fontSize: '0.8rem', padding: '0.58rem 0.85rem', textAlign: 'center' }}
              />
            )}

            <p style={{ margin: '0.7rem 0 1.15rem', fontSize: '0.76rem', color: '#7a5c55', wordBreak: 'break-word' }}>
              {tab === 'details' ? `${t.weddingDateDisplay} · ${t.weddingVenueShort}` : qrValue}
            </p>

            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button type="button" onClick={downloadPng} className="btn-outline-gold" style={{ flex: 1, padding: '0.7rem 0.9rem', fontSize: '0.84rem' }}>
                <Download size={14} /> {q.downloadPng}
              </button>
              <button
                type="button"
                onClick={() => window.open(buildShareInviteUrl(`${t.coupleShort}\n${qrValue}`), '_blank', 'noopener,noreferrer')}
                className="btn-blush-lotus"
                style={{ flex: 1, padding: '0.7rem 0.9rem', fontSize: '0.84rem' }}
              >
                <Share2 size={14} /> {q.shareWhatsapp}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
