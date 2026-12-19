import { useEffect, useState } from 'react';

export function useScrollSpy(sectionIds: readonly string[], fallback: string) {
  const [active, setActive] = useState(fallback);

  useEffect(() => {
    const observers: IntersectionObserver[] = [];
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActive(id);
          });
        },
        { rootMargin: '-36% 0px -54% 0px', threshold: 0.01 },
      );
      observer.observe(el);
      observers.push(observer);
    });
    return () => observers.forEach((o) => o.disconnect());
  }, [sectionIds]);

  return [active, setActive] as const;
}
