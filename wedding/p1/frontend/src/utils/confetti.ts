import confetti from 'canvas-confetti';

const ROYAL_COLORS = ['#d4a63d', '#fbf0cf', '#761124', '#e7c46a', '#a82038'];

export function fireSealBreakBurst() {
  confetti({
    particleCount: 55,
    spread: 72,
    startVelocity: 28,
    origin: { x: 0.5, y: 0.5 },
    colors: ['#f3dc99', '#d4a63d', '#fff8e2', '#991c33'],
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
