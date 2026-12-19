import { FAMILY_CONTACTS } from '../../data/contacts';
import { EVENTS } from '../../data/events';
import { VENUES } from '../../data/venues';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';

export function PrintableCard({ lang }: { lang: Lang }) {
  const t = TRANSLATIONS[lang];
  return (
    <div className="print-only-card">
      <div className="print-card-frame">
        <p style={{ margin: '0 0 0.45rem', fontWeight: 700, color: '#147254', letterSpacing: '0.14em' }}>{t.mantra}</p>
        <h1 className="font-display" style={{ fontSize: '2.6rem', margin: '0.2rem 0', color: '#04271c' }}>{t.coupleShort}</h1>
        <p style={{ margin: '0 0 1rem', fontSize: '1.05rem', fontWeight: 600 }}>{t.weddingDateDisplay}</p>
        <p className="font-editorial" style={{ margin: '0 auto 1.35rem', maxWidth: '560px', fontSize: '1.15rem' }}>
          “{t.home.invitationQuote}”
        </p>

        <div className="print-card-parents">
          <div>
            <strong>{t.brideFull}</strong>
            <div style={{ fontSize: '0.88rem' }}>{t.home.daughterOf}: {t.brideParents}</div>
          </div>
          <div>
            <strong>{t.groomFull}</strong>
            <div style={{ fontSize: '0.88rem' }}>{t.home.sonOf}: {t.groomParents}</div>
          </div>
        </div>

        <h3 style={{ margin: '0 0 0.7rem', color: '#073829' }}>{t.events.title}</h3>
        <div style={{ marginBottom: '1.5rem' }}>
          {EVENTS.map((ev) => (
            <div key={ev.id} className="print-card-event-row">
              <div><strong>{ev.title[lang]}</strong> — {ev.venue[lang]}</div>
              <div>{ev.date[lang]} · {ev.time[lang]}</div>
            </div>
          ))}
        </div>

        <p style={{ margin: '0 0 0.25rem', fontWeight: 700 }}>{VENUES[0].name[lang]}</p>
        <p style={{ margin: '0 0 0.9rem', fontSize: '0.88rem' }}>{VENUES[0].address[lang]}</p>
        <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600 }}>
          {FAMILY_CONTACTS.map((c) => c.displayPhone).join('  |  ')}
        </p>
      </div>
    </div>
  );
}
