import React, { useEffect, useState } from 'react';
import { ChevronUp } from 'lucide-react';

export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 240);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="morph-control icon-control fixed bottom-24 right-4 z-40 shadow-[var(--shadow)] md:bottom-5 md:right-5"
      aria-label="Scroll back to top"
    >
      <ChevronUp className="h-4 w-4" />
    </button>
  );
}
