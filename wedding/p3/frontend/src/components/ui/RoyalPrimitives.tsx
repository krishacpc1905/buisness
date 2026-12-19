import { motion, useScroll, useSpring } from 'framer-motion';
import type { CSSProperties, ReactNode } from 'react';

export const ROYAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const VIEWPORT_ONCE = { once: true, amount: 0.14 } as const;

export function OrnamentalDivider({ light = false }: { light?: boolean }) {
  const color = light ? '#f2d3c8' : '#b07865';
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0.8rem',
        margin: '0.35rem auto',
      }}
      aria-hidden="true"
    >
      <motion.span
        initial={{ scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.72, ease: ROYAL_EASE }}
        style={{
          height: '1px',
          width: '86px',
          transformOrigin: 'right center',
          background: `linear-gradient(to right, transparent, ${color})`,
        }}
      />
      <motion.svg
        width="44"
        height="22"
        viewBox="0 0 44 22"
        fill="none"
        initial={{ scale: 0.65, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.55, delay: 0.1, ease: ROYAL_EASE }}
      >
        <path
          d="M22 2 C25 7 30 9.5 38 11 C30 12.5 25 15 22 20 C19 15 14 12.5 6 11 C14 9.5 19 7 22 2 Z"
          stroke={color}
          strokeWidth="1.3"
          fill={light ? 'rgba(242,211,200,0.2)' : 'rgba(196,134,123,0.16)'}
        />
        <circle cx="22" cy="11" r="2.6" fill={color} />
        <circle cx="3" cy="11" r="1.4" fill={color} />
        <circle cx="41" cy="11" r="1.4" fill={color} />
      </motion.svg>
      <motion.span
        initial={{ scaleX: 0, opacity: 0 }}
        whileInView={{ scaleX: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.72, ease: ROYAL_EASE }}
        style={{
          height: '1px',
          width: '86px',
          transformOrigin: 'left center',
          background: `linear-gradient(to left, transparent, ${color})`,
        }}
      />
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  light = false,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  light?: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ duration: 0.7, ease: ROYAL_EASE }}
      style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 3.25rem' }}
    >
      {eyebrow && (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.73rem',
            fontWeight: 700,
            letterSpacing: '0.24em',
            textTransform: 'uppercase',
            color: light ? '#fbece7' : '#93505c',
            background: light
              ? 'linear-gradient(135deg, rgba(242,211,200,0.16), rgba(196,134,123,0.06))'
              : 'linear-gradient(135deg, rgba(147,80,92,0.07), rgba(196,134,123,0.15))',
            border: light ? '1px solid rgba(242,211,200,0.42)' : '1px solid rgba(196,134,123,0.46)',
            padding: '0.4rem 1.2rem',
            borderRadius: '999px',
            marginBottom: '0.95rem',
          }}
        >
          <span
            style={{
              width: '5px',
              height: '5px',
              borderRadius: '50%',
              background: light ? '#f2d3c8' : '#c9927e',
            }}
          />
          {eyebrow}
          <span
            style={{
              width: '5px',
              height: '5px',
              borderRadius: '50%',
              background: light ? '#f2d3c8' : '#c9927e',
            }}
          />
        </span>
      )}
      <h2
        className={light ? 'gold-gradient-text' : ''}
        style={{
          fontSize: 'clamp(2.05rem, 4.2vw, 3.1rem)',
          margin: '0 0 0.7rem',
          color: light ? undefined : '#4d232b',
          fontWeight: 700,
          lineHeight: 1.14,
        }}
      >
        {title}
      </h2>
      <OrnamentalDivider light={light} />
      {subtitle && (
        <p
          className="font-editorial"
          style={{
            margin: '0.95rem auto 0',
            fontSize: '1.22rem',
            color: light ? 'rgba(255,248,235,0.88)' : '#5a3d37',
            maxWidth: '640px',
            lineHeight: 1.58,
            fontWeight: 500,
          }}
        >
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}

export function MandalaWatermark({
  size = 420,
  opacity = 0.08,
  color = '#c9927e',
}: {
  size?: number;
  opacity?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      fill="none"
      className="animate-slow-spin"
      style={{ opacity, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <circle cx="100" cy="100" r="93" stroke={color} strokeWidth="0.9" strokeDasharray="3 4" />
      <circle cx="100" cy="100" r="78" stroke={color} strokeWidth="1" />
      <circle cx="100" cy="100" r="56" stroke={color} strokeWidth="0.8" />
      <circle cx="100" cy="100" r="30" stroke={color} strokeWidth="1" />
      {Array.from({ length: 12 }).map((_, i) => (
        <g key={i} transform={`rotate(${i * 30} 100 100)`}>
          <path d="M100 10 C109 32 109 46 100 66 C91 46 91 32 100 10Z" stroke={color} strokeWidth="0.9" />
          <circle cx="100" cy="22" r="2.2" fill={color} />
        </g>
      ))}
    </svg>
  );
}

export function CornerOrnament({
  position = 'top-left',
  color = '#c9927e',
  size = 28,
}: {
  position?: 'top-left' | 'top-right' | 'bottom-right' | 'bottom-left';
  color?: string;
  size?: number;
}) {
  const rotateMap = {
    'top-left': '0deg',
    'top-right': '90deg',
    'bottom-right': '180deg',
    'bottom-left': '270deg',
  };
  const posMap: Record<typeof position, CSSProperties> = {
    'top-left': { top: '12px', left: '12px' },
    'top-right': { top: '12px', right: '12px' },
    'bottom-right': { bottom: '12px', right: '12px' },
    'bottom-left': { bottom: '12px', left: '12px' },
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      style={{
        position: 'absolute',
        ...posMap[position],
        transform: `rotate(${rotateMap[position]})`,
        pointerEvents: 'none',
        opacity: 0.78,
        zIndex: 2,
      }}
    >
      <path d="M2 26V7C2 4.24 4.24 2 7 2H26" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <path d="M6 19V9C6 7.34 7.34 6 9 6H19" stroke={color} strokeWidth="1" strokeLinecap="round" />
      <path d="M6 6L12 12" stroke={color} strokeWidth="0.9" strokeLinecap="round" />
      <circle cx="6" cy="6" r="2" fill={color} />
    </svg>
  );
}

export function Reveal({
  children,
  variant = 'fadeUp',
  delay = 0,
  className = '',
  style,
}: {
  children: ReactNode;
  variant?: 'fadeUp' | 'fadeLeft' | 'fadeRight' | 'scaleIn';
  delay?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const variants = {
    fadeUp: { hidden: { opacity: 0, y: 28 }, visible: { opacity: 1, y: 0 } },
    fadeLeft: { hidden: { opacity: 0, x: -32 }, visible: { opacity: 1, x: 0 } },
    fadeRight: { hidden: { opacity: 0, x: 32 }, visible: { opacity: 1, x: 0 } },
    scaleIn: { hidden: { opacity: 0, scale: 0.94 }, visible: { opacity: 1, scale: 1 } },
  };
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={VIEWPORT_ONCE}
      variants={variants[variant]}
      transition={{ duration: 0.7, delay, ease: ROYAL_EASE }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });
  return (
    <motion.div
      className="no-print"
      aria-hidden="true"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        height: '3px',
        zIndex: 95,
        transformOrigin: '0% 50%',
        scaleX,
        background: 'linear-gradient(90deg, #c9972c 0%, #fff4cc 50%, #e3b5a5 100%)',
        boxShadow: '0 0 12px rgba(227, 181, 165, 0.7)',
      }}
    />
  );
}

const DUST = [
  { left: '8%', top: '16%', size: 5, dur: 4.6, delay: 0.2 },
  { left: '20%', top: '74%', size: 4, dur: 5.4, delay: 1.0 },
  { left: '34%', top: '26%', size: 6, dur: 4.9, delay: 0.6 },
  { left: '50%', top: '84%', size: 4, dur: 5.8, delay: 1.5 },
  { left: '66%', top: '20%', size: 5, dur: 4.3, delay: 0.3 },
  { left: '80%', top: '64%', size: 6, dur: 5.2, delay: 1.2 },
  { left: '91%', top: '32%', size: 4, dur: 4.8, delay: 0.8 },
  { left: '13%', top: '48%', size: 3, dur: 5.7, delay: 1.8 },
  { left: '85%', top: '82%', size: 5, dur: 5.0, delay: 1.6 },
];

export function GoldenParticles() {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      {DUST.map((d, i) => (
        <motion.span
          key={i}
          style={{
            position: 'absolute',
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            borderRadius: '50%',
            background: 'radial-gradient(circle, #fff8dc 0%, #e3b5a5 65%, transparent 100%)',
            boxShadow: '0 0 10px rgba(242,211,200,0.85)',
          }}
          animate={{ y: [0, -18, 0], opacity: [0.18, 0.88, 0.18], scale: [0.85, 1.32, 0.85] }}
          transition={{ duration: d.dur, delay: d.delay, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}
