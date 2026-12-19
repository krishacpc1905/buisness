import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Disc3, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { TRANSLATIONS } from '../../data/i18n';
import type { Lang } from '../../types/wedding';
import { ambientAudio, type AmbientMode } from '../../utils/ambientAudio';
import { ROYAL_EASE } from '../ui/RoyalPrimitives';

export function MusicPlayer({
  lang,
  isPlaying,
  setIsPlaying,
}: {
  lang: Lang;
  isPlaying: boolean;
  setIsPlaying: (v: boolean | ((p: boolean) => boolean)) => void;
}) {
  const [mode, setMode] = useState<AmbientMode>('tanpura');
  const t = TRANSLATIONS[lang].music;

  useEffect(() => {
    if (isPlaying) ambientAudio.start(mode);
    else ambientAudio.stop();
  }, [isPlaying, mode]);

  const cycleMode = () => {
    const next: AmbientMode = mode === 'tanpura' ? 'chimes' : 'tanpura';
    setMode(next);
    if (!isPlaying) setIsPlaying(true);
    else ambientAudio.switchMode(next);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay: 0.35, ease: ROYAL_EASE }}
      className="no-print"
      style={{
        position: 'fixed',
        bottom: '1.2rem',
        right: '1.2rem',
        zIndex: 70,
        display: 'flex',
        alignItems: 'center',
        gap: '0.35rem',
        padding: '0.38rem 0.55rem 0.38rem 0.42rem',
        borderRadius: '999px',
        background: isPlaying
          ? 'linear-gradient(135deg, #6e0f20 0%, #2c040c 100%)'
          : 'linear-gradient(135deg, #fbf0cf 0%, #d4a63d 100%)',
        color: isPlaying ? '#fbf0cf' : '#24040a',
        border: '1.5px solid rgba(243,220,153,0.72)',
        boxShadow: '0 16px 38px rgba(10,1,3,0.42)',
        backdropFilter: 'blur(10px)',
      }}
    >
      <button
        type="button"
        onClick={() => setIsPlaying((p) => !p)}
        aria-label={isPlaying ? t.playing : t.paused}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          background: 'transparent',
          border: 'none',
          padding: '0.22rem 0.42rem',
          color: 'inherit',
          cursor: 'pointer',
          fontWeight: 700,
          fontSize: '0.8rem',
        }}
      >
        <span
          style={{
            display: 'grid',
            placeItems: 'center',
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: isPlaying ? 'rgba(243,220,153,0.18)' : 'rgba(36,4,10,0.12)',
          }}
        >
          {isPlaying ? <Volume2 size={15} /> : <VolumeX size={15} />}
        </span>
        <span>{isPlaying ? (mode === 'tanpura' ? t.tanpura : t.chimes) : t.paused}</span>
        {isPlaying ? (
          <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'flex-end', gap: '2px', height: '14px' }}>
            <span className="eq-bar" style={{ animationDelay: '0s' }} />
            <span className="eq-bar" style={{ animationDelay: '0.22s' }} />
            <span className="eq-bar" style={{ animationDelay: '0.44s' }} />
          </span>
        ) : (
          <Disc3 size={15} style={{ opacity: 0.78 }} />
        )}
      </button>

      <button
        type="button"
        onClick={cycleMode}
        title={t.nextTrack}
        aria-label={t.nextTrack}
        style={{
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          background: isPlaying ? 'rgba(243,220,153,0.18)' : 'rgba(36,4,10,0.12)',
          border: isPlaying ? '1px solid rgba(243,220,153,0.38)' : '1px solid rgba(36,4,10,0.2)',
          color: 'inherit',
          cursor: 'pointer',
        }}
      >
        <SkipForward size={13} />
      </button>
    </motion.div>
  );
}
