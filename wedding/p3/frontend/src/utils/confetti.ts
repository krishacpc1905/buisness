import confetti from 'canvas-confetti';

const ROYAL_COLORS = ['#c9927e', '#fbece7', '#93505c', '#e3b5a5', '#c97e8c'];

export function fireSealBreakBurst() {
  confetti({
    particleCount: 55,
    spread: 72,
    startVelocity: 28,
    origin: { x: 0.5, y: 0.5 },
    colors: ['#f2d3c8', '#c9927e', '#fff8e2', '#b06472'],
    scalar: 0.85,
  });
}

export function fireRoyalCelebration() {
  confetti({
    particleCount: 95,
    spread: 85,
    origin: { y: 0.56 },
    colors: ROYAL_COLORS,
  });
}

export function fireRsvpConfetti() {
  confetti({
    particleCount: 80,
    spread: 70,
    origin: { y: 0.66 },
    colors: ROYAL_COLORS,
  });
}
