import { useEffect, useState } from 'react';

export interface CountdownState {
  finished: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function compute(targetIso: string): CountdownState {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) {
    return { finished: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  return {
    finished: false,
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff / 3_600_000) % 24),
    minutes: Math.floor((diff / 60_000) % 60),
    seconds: Math.floor((diff / 1_000) % 60),
  };
}

export function useCountdown(targetIso: string): CountdownState {
  const [state, setState] = useState<CountdownState>(() => compute(targetIso));
  useEffect(() => {
    const id = window.setInterval(() => setState(compute(targetIso)), 1000);
    return () => window.clearInterval(id);
  }, [targetIso]);
  return state;
}
