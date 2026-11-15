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
      className="fixed bottom-24 right-4 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0F5C45] shadow-soft ring-1 ring-[#dce9e3] transition hover:-translate-y-0.5 hover:shadow-soft-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F28C28]/70 md:bottom-5 md:right-5 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
      aria-label="Scroll back to top"
    >
      <ChevronUp className="h-4 w-4" />
    </button>
  );
}
