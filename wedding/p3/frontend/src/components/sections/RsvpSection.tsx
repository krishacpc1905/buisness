import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Cloud, CloudOff, MessageCircle, PenLine, Send } from 'lucide-react';
import { EVENTS } from '../../data/events';
import { TRANSLATIONS } from '../../data/i18n';
import { loadSavedRsvp, submitRsvp } from '../../services/rsvpService';
import type { AttendingStatus, FamilySide, RsvpRecord } from '../../types/rsvp';
import type { EventId, Lang } from '../../types/wedding';
import { fireRsvpConfetti } from '../../utils/confetti';
import { buildRsvpWhatsappUrl } from '../../utils/whatsapp';
import { CornerOrnament, Reveal, ROYAL_EASE, SectionHeading } from '../ui/RoyalPrimitives';

export function RsvpSection({
  lang,
  onWishSubmitted,
}: {
  lang: Lang;
  onWishSubmitted?: () => void;
}) {
  const t = TRANSLATIONS[lang].rsvp;

  const [saved, setSaved] = useState<RsvpRecord | null>(() => loadSavedRsvp());
  const [savedOnline, setSavedOnline] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState(saved?.name || '');
  const [phone, setPhone] = useState(saved?.phone || '');
  const [attending, setAttending] = useState<AttendingStatus>(saved?.attending || 'yes');
  const [guests, setGuests] = useState<number>(saved?.guests || 2);
  const [familySide, setFamilySide] = useState<FamilySide>(saved?.familySide || 'bride');
  const [functions, setFunctions] = useState<EventId[]>(
    saved?.functions?.length ? saved.functions : ['haldi', 'garba', 'saatak', 'wedding'],
  );
  const [dietaryNotes, setDietaryNotes] = useState(saved?.dietaryNotes || '');
  const [message, setMessage] = useState(saved?.message || '');
  const [isPublicWish, setIsPublicWish] = useState(saved?.isPublicWish ?? true);
  const [honeypot, setHoneypot] = useState('');

  const toggleEvent = (id: EventId) => {
    setFunctions((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (name.trim().length < 2 || digits.length < 10) {
      setError(t.validationError);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const result = await submitRsvp({
        name: name.trim(),
        phone: phone.trim(),
        attending,
        guests: attending === 'no' ? 0 : guests,
        functions: attending === 'no' ? [] : functions,
        familySide,
        language: lang,
        dietaryNotes: dietaryNotes.trim(),
        message: message.trim(),
        isPublicWish,
        honeypot,
      });
      setSaved(result.record);
      setSavedOnline(result.online);
      fireRsvpConfetti();
      if (isPublicWish && message.trim() && onWishSubmitted) onWishSubmitted();
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = () => {
    if (saved) {
      setName(saved.name);
      setPhone(saved.phone);
      setAttending(saved.attending);
      setGuests(saved.guests || 2);
      setFamilySide(saved.familySide || 'bride');
      setFunctions(saved.functions?.length ? saved.functions : ['haldi', 'garba', 'saatak', 'wedding']);
      setDietaryNotes(saved.dietaryNotes || '');
      setMessage(saved.message || '');
      setIsPublicWish(saved.isPublicWish ?? true);
    }
    setSaved(null);
  };

  return (
    <section id="rsvp" className="bg-ivory-atelier section-wrap paper-grain">
      <div className="section-container">
        <SectionHeading eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />

        <Reveal variant="scaleIn">
          <div className="royal-card royal-card-frame royal-sheen" style={{ maxWidth: '790px', margin: '0 auto', padding: '2.5rem 2rem', overflow: 'hidden' }}>
            <CornerOrnament position="top-left" size={24} />
            <CornerOrnament position="top-right" size={24} />
            <CornerOrnament position="bottom-left" size={24} />
            <CornerOrnament position="bottom-right" size={24} />

            <AnimatePresence mode="wait">
              {saved ? (
                <motion.div
                  key="confirmation"
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.4, ease: ROYAL_EASE }}
                  style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}
                >
                  <motion.div
                    initial={{ scale: 0, rotate: -18 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                    style={{
                      width: '68px',
                      height: '68px',
                      margin: '0 auto 1rem',
                      borderRadius: '50%',
                      background: 'rgba(18,115,73,0.14)',
                      border: '1px solid rgba(18,115,73,0.35)',
                      color: '#127349',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <CheckCircle2 size={34} />
                  </motion.div>

                  <h3 style={{ margin: '0 0 0.45rem', fontSize: '1.7rem', color: '#4d232b' }}>{t.submittedTitle}</h3>
                  <p style={{ margin: '0 auto 1rem', maxWidth: '520px', color: '#583b35', fontSize: '0.94rem' }}>{t.submittedSubtitle}</p>

                  {/* Confirmation Code & Storage Badge */}
                  <div style={{ display: 'inline-flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.5rem', marginBottom: '1.35rem' }}>
                    <span
                      style={{
                        padding: '0.35rem 1rem',
                        borderRadius: '999px',
                        background: 'linear-gradient(135deg, #8d4856, #4a212a)',
                        color: '#fbece7',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                      }}
                    >
                      {t.confirmationLabel}: {saved.confirmationCode}
                    </span>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        padding: '0.35rem 0.9rem',
                        borderRadius: '999px',
                        background: savedOnline ? 'rgba(18,115,73,0.12)' : 'rgba(184,113,8,0.14)',
                        color: savedOnline ? '#0e5a39' : '#7c4800',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                      }}
                    >
                      {savedOnline ? <Cloud size={14} /> : <CloudOff size={14} />}
                      {savedOnline ? t.savedOnline : t.savedOffline}
                    </span>
                  </div>

                  <div
                    style={{
                      textAlign: 'left',
                      padding: '1.2rem 1.4rem',
                      borderRadius: '16px',
                      background: 'rgba(242,228,201,0.58)',
                      border: '1px solid rgba(196,134,123,0.38)',
                      marginBottom: '1.6rem',
                      display: 'grid',
                      gap: '0.45rem',
                      fontSize: '0.92rem',
                    }}
                  >
                    <div><strong>{t.nameLabel.replace(' *', '')}:</strong> {saved.name}</div>
                    <div><strong>{t.phoneLabel.replace(' *', '')}:</strong> {saved.phone}</div>
                    <div><strong>{t.attendingLabel}:</strong> {saved.attending === 'yes' ? t.attendingYes : t.attendingNo}</div>
                    {saved.attending === 'yes' && (
                      <>
                        <div><strong>{t.guestsLabel}:</strong> {saved.guests}</div>
                        <div>
                          <strong>{t.functionsLabel}:</strong>{' '}
                          {EVENTS.filter((ev) => saved.functions.includes(ev.id)).map((ev) => ev.title[lang]).join(' · ') || '—'}
                        </div>
                      </>
                    )}
                    {saved.dietaryNotes && <div><strong>{t.dietaryLabel}:</strong> {saved.dietaryNotes}</div>}
                    {saved.message && <div><strong>{t.messageLabel}:</strong> {saved.message}</div>}
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.75rem' }}>
                    <a
                      href={buildRsvpWhatsappUrl(saved, lang, saved.familySide === 'groom' ? 'groom' : 'bride')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold"
                    >
                      <MessageCircle size={16} /> {t.sendWhatsapp}
                    </a>
                    <button type="button" onClick={startEdit} className="btn-outline-gold">
                      <PenLine size={15} /> {t.editRsvp}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onSubmit={handleSubmit}
                  style={{ display: 'grid', gap: '1.2rem', position: 'relative', zIndex: 2 }}
                >
                  {/* Honeypot field against bots */}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(e) => setHoneypot(e.target.value)}
                    style={{ position: 'absolute', left: '-9999px', opacity: 0 }}
                    aria-hidden="true"
                  />

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
                    <div>
                      <label htmlFor="rsvp-name" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem', color: '#4d232b', fontSize: '0.9rem' }}>
                        {t.nameLabel}
                      </label>
                      <input id="rsvp-name" type="text" className="royal-input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t.namePlaceholder} required />
                    </div>
                    <div>
                      <label htmlFor="rsvp-phone" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem', color: '#4d232b', fontSize: '0.9rem' }}>
                        {t.phoneLabel}
                      </label>
                      <input id="rsvp-phone" type="tel" className="royal-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t.phonePlaceholder} required />
                    </div>
                  </div>

                  {/* Family Side */}
                  <div>
                    <span style={{ display: 'block', fontWeight: 600, marginBottom: '0.45rem', color: '#4d232b', fontSize: '0.9rem' }}>
                      {t.sideLabel}
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.6rem' }}>
                      {(
                        [
                          { id: 'bride', label: t.sideBride },
                          { id: 'groom', label: t.sideGroom },
                          { id: 'both', label: t.sideBoth },
                        ] as const
                      ).map((opt) => {
                        const active = familySide === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setFamilySide(opt.id)}
                            style={{
                              padding: '0.64rem 0.6rem',
                              borderRadius: '12px',
                              border: active ? '2px solid #93505c' : '1px solid rgba(196,134,123,0.44)',
                              background: active ? 'rgba(147,80,92,0.09)' : 'var(--ivory-50)',
                              color: '#4d232b',
                              fontWeight: active ? 700 : 500,
                              fontSize: '0.84rem',
                              cursor: 'pointer',
                            }}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Attending toggle */}
                  <div>
                    <span style={{ display: 'block', fontWeight: 600, marginBottom: '0.45rem', color: '#4d232b', fontSize: '0.9rem' }}>
                      {t.attendingLabel}
                    </span>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.7rem' }}>
                      {(
                        [
                          { id: 'yes', label: t.attendingYes },
                          { id: 'no', label: t.attendingNo },
                        ] as const
                      ).map((opt) => {
                        const active = attending === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setAttending(opt.id)}
                            style={{
                              padding: '0.78rem 1rem',
                              borderRadius: '14px',
                              border: active ? '2px solid #93505c' : '1px solid rgba(196,134,123,0.44)',
                              background: active ? 'rgba(147,80,92,0.09)' : 'var(--ivory-50)',
                              color: '#4d232b',
                              fontWeight: active ? 700 : 500,
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            {active ? '● ' : '○ '}
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {attending === 'yes' && (
                      <motion.div
                        key="yes-details"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.32, ease: ROYAL_EASE }}
                        style={{ overflow: 'hidden', display: 'grid', gap: '1.15rem' }}
                      >
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
                          <div>
                            <label htmlFor="rsvp-guests" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem', color: '#4d232b', fontSize: '0.9rem' }}>
                              {t.guestsLabel}
                            </label>
                            <select
                              id="rsvp-guests"
                              className="royal-input"
                              value={guests}
                              onChange={(e) => setGuests(Number(e.target.value))}
                            >
                              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                                <option key={n} value={n}>{n}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label htmlFor="rsvp-diet" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem', color: '#4d232b', fontSize: '0.9rem' }}>
                              {t.dietaryLabel}
                            </label>
                            <input
                              id="rsvp-diet"
                              type="text"
                              className="royal-input"
                              value={dietaryNotes}
                              onChange={(e) => setDietaryNotes(e.target.value)}
                              placeholder={t.dietaryPlaceholder}
                            />
                          </div>
                        </div>

                        <div>
                          <span style={{ display: 'block', fontWeight: 600, marginBottom: '0.45rem', color: '#4d232b', fontSize: '0.9rem' }}>
                            {t.functionsLabel}
                          </span>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.6rem' }}>
                            {EVENTS.map((ev) => {
                              const checked = functions.includes(ev.id);
                              return (
                                <label
                                  key={ev.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.55rem',
                                    padding: '0.68rem 0.9rem',
                                    borderRadius: '12px',
                                    border: checked ? '1.5px solid #a85f6c' : '1px solid rgba(196,134,123,0.38)',
                                    background: checked ? 'rgba(242,228,201,0.72)' : 'var(--ivory-50)',
                                    cursor: 'pointer',
                                    fontSize: '0.88rem',
                                    fontWeight: checked ? 600 : 500,
                                    color: '#4d232b',
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleEvent(ev.id)}
                                    style={{ accentColor: '#93505c', width: '16px', height: '16px' }}
                                  />
                                  <span>{ev.title[lang]}</span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <label htmlFor="rsvp-msg" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem', color: '#4d232b', fontSize: '0.9rem' }}>
                      {t.messageLabel}
                    </label>
                    <textarea
                      id="rsvp-msg"
                      rows={3}
                      className="royal-input"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t.messagePlaceholder}
                      style={{ resize: 'vertical' }}
                    />
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.55rem', fontSize: '0.82rem', color: '#583b35', cursor: 'pointer' }}>
                      <input type="checkbox" checked={isPublicWish} onChange={(e) => setIsPublicWish(e.target.checked)} style={{ accentColor: '#93505c' }} />
                      {t.publicWishToggle}
                    </label>
                  </div>

                  {error && <p style={{ margin: 0, color: '#b42318', fontSize: '0.88rem', fontWeight: 600 }}>{error}</p>}

                  <button type="submit" disabled={submitting} className="btn-blush-lotus" style={{ width: '100%', padding: '0.95rem 1.5rem', borderRadius: '14px', fontSize: '0.98rem', opacity: submitting ? 0.72 : 1 }}>
                    <Send size={16} /> {submitting ? t.savingBtn : t.submitBtn}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
