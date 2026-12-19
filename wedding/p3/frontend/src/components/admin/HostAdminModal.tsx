import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Eye, EyeOff, Lock, RefreshCw, Search, Trash2, Users, X } from 'lucide-react';
import {
  adminLogin,
  deleteAdminRsvp,
  downloadAdminCsv,
  fetchAdminRsvps,
  fetchAdminStats,
  toggleWishPublic,
} from '../../services/rsvpService';
import type { RsvpRecord, RsvpStats } from '../../types/rsvp';
import { CornerOrnament, ROYAL_EASE } from '../ui/RoyalPrimitives';

export function HostAdminModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [token, setToken] = useState<string>('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<RsvpStats | null>(null);
  const [rows, setRows] = useState<RsvpRecord[]>([]);
  const [search, setSearch] = useState('');

  const loadData = async (tok: string, q = '') => {
    setLoading(true);
    try {
      const [s, r] = await Promise.all([fetchAdminStats(tok), fetchAdminRsvps(tok, q)]);
      setStats(s);
      setRows(r);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach RSVP API server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && token) loadData(token, search);
  }, [open, token]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const tok = await adminLogin(pin.trim());
      setToken(tok);
      await loadData(tok);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Start backend on port 4000 (PIN: 2027).');
    }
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
            zIndex: 140,
            background: 'rgba(14,2,5,0.88)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            padding: '1rem',
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.3, ease: ROYAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="royal-card"
            style={{ width: '100%', maxWidth: token ? '960px' : '420px', maxHeight: '90vh', overflowY: 'auto', padding: '2rem' }}
          >
            <CornerOrnament position="top-left" size={18} />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Host Portal"
              style={{
                position: 'absolute',
                top: '1rem',
                right: '1rem',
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

            {!token ? (
              <form onSubmit={handleLogin} style={{ textAlign: 'center', display: 'grid', gap: '1rem' }}>
                <div style={{ width: '56px', height: '56px', margin: '0 auto', borderRadius: '50%', background: 'linear-gradient(135deg, #8d4856, #4a212a)', color: '#fbece7', display: 'grid', placeItems: 'center' }}>
                  <Lock size={22} />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.55rem', color: '#4d232b' }}>Host RSVP Portal</h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#583b35' }}>
                  Enter your family PIN to inspect ceremony headcounts, moderate wishes, and export CSV. (Demo PIN: <strong>2027</strong>)
                </p>
                <input
                  type="password"
                  className="royal-input"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="Enter host PIN (2027)"
                  style={{ textAlign: 'center', letterSpacing: '0.2em' }}
                  required
                />
                {error && <p style={{ margin: 0, color: '#b42318', fontSize: '0.84rem', fontWeight: 600 }}>{error}</p>}
                <button type="submit" className="btn-blush-lotus">Unlock Dashboard</button>
              </form>
            ) : (
              <div style={{ display: 'grid', gap: '1.25rem' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', paddingRight: '2rem' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.55rem', color: '#4d232b' }}>Live RSVP Registry — Meera &amp; Aarav</h3>
                    <p style={{ margin: 0, fontSize: '0.82rem', color: '#6b4d47' }}>Real-time stats &amp; CSV export powered by Express + Zod API</p>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="button" onClick={() => loadData(token, search)} className="btn-outline-gold" style={{ padding: '0.5rem 0.9rem', fontSize: '0.8rem' }}>
                      <RefreshCw size={14} /> Refresh
                    </button>
                    <button type="button" onClick={() => downloadAdminCsv(token)} className="btn-gold" style={{ padding: '0.5rem 1rem', fontSize: '0.8rem' }}>
                      <Download size={14} /> Export CSV
                    </button>
                  </div>
                </div>

                {stats && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '0.7rem' }}>
                    {[
                      { label: 'Total Guests', val: stats.totalGuests },
                      { label: 'Attending', val: stats.attendingResponses },
                      { label: 'Declined', val: stats.declinedResponses },
                      { label: 'Haldi', val: stats.byEvent.haldi },
                      { label: 'Garba', val: stats.byEvent.garba },
                      { label: 'Saatak', val: stats.byEvent.saatak },
                      { label: 'Wedding', val: stats.byEvent.wedding },
                    ].map((s) => (
                      <div key={s.label} style={{ padding: '0.85rem', borderRadius: '14px', background: 'linear-gradient(155deg, #6e3440, #4a212a)', color: '#fbece7', textAlign: 'center', border: '1px solid rgba(227,181,165,0.34)' }}>
                        <div className="font-display" style={{ fontSize: '1.55rem', fontWeight: 700, color: '#f2d3c8' }}>{s.val}</div>
                        <div style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.08em', opacity: 0.85 }}>{s.label}</div>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <Search size={15} color="#7a5c55" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                    <input
                      type="text"
                      className="royal-input"
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        loadData(token, e.target.value);
                      }}
                      placeholder="Search by guest name, phone, or code…"
                      style={{ paddingLeft: '2.2rem', fontSize: '0.86rem' }}
                    />
                  </div>
                </div>

                {error && <p style={{ margin: 0, color: '#b42318', fontSize: '0.84rem' }}>{error}</p>}

                <div style={{ overflowX: 'auto', border: '1px solid rgba(196,134,123,0.32)', borderRadius: '14px', background: '#fffefa' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f6ecda', color: '#4d232b' }}>
                        <th style={{ padding: '0.68rem' }}>Code</th>
                        <th style={{ padding: '0.68rem' }}>Guest</th>
                        <th style={{ padding: '0.68rem' }}>Mobile</th>
                        <th style={{ padding: '0.68rem' }}>Status</th>
                        <th style={{ padding: '0.68rem' }}>Count</th>
                        <th style={{ padding: '0.68rem' }}>Side</th>
                        <th style={{ padding: '0.68rem' }}>Events</th>
                        <th style={{ padding: '0.68rem' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id} style={{ borderTop: '1px solid rgba(196,134,123,0.2)' }}>
                          <td style={{ padding: '0.65rem', fontWeight: 700, color: '#93505c', whiteSpace: 'nowrap' }}>{r.confirmationCode}</td>
                          <td style={{ padding: '0.65rem', fontWeight: 600 }}>{r.name}</td>
                          <td style={{ padding: '0.65rem', whiteSpace: 'nowrap' }}>{r.phone}</td>
                          <td style={{ padding: '0.65rem' }}>
                            <span style={{ padding: '0.18rem 0.55rem', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, background: r.attending === 'yes' ? '#dcf5e7' : '#fee4e2', color: r.attending === 'yes' ? '#0e5a39' : '#9b1c1c' }}>
                              {r.attending.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ padding: '0.65rem', textAlign: 'center' }}><Users size={12} style={{ marginRight: '3px', verticalAlign: 'middle' }} />{r.guests}</td>
                          <td style={{ padding: '0.65rem', textTransform: 'capitalize' }}>{r.familySide}</td>
                          <td style={{ padding: '0.65rem', fontSize: '0.78rem', color: '#583b35' }}>{r.functions.join(', ') || '—'}</td>
                          <td style={{ padding: '0.65rem', whiteSpace: 'nowrap' }}>
                            <button
                              type="button"
                              title="Toggle wish visibility"
                              onClick={async () => {
                                await toggleWishPublic(token, r.id, !r.isPublicWish);
                                loadData(token, search);
                              }}
                              style={{ border: 'none', background: 'none', cursor: 'pointer', color: r.isPublicWish ? '#0e5a39' : '#7a5c55', marginRight: '0.35rem' }}
                            >
                              {r.isPublicWish ? <Eye size={16} /> : <EyeOff size={16} />}
                            </button>
                            <button
                              type="button"
                              title="Delete RSVP"
                              onClick={async () => {
                                await deleteAdminRsvp(token, r.id);
                                loadData(token, search);
                              }}
                              style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#b42318' }}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {!loading && rows.length === 0 && (
                        <tr>
                          <td colSpan={8} style={{ padding: '1.5rem', textAlign: 'center', color: '#7a5c55' }}>No guest RSVPs found.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
