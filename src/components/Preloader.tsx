import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

export function Preloader() {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => setVisible(false), 850);
    return () => window.clearTimeout(timer);
  }, [visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[80] bg-[#FFFFFF] flex flex-col items-center justify-center px-6"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="text-center"
          >
            <p className="font-serif text-4xl sm:text-5xl font-semibold tracking-[0.22em] text-[#111111]">
              MY WATCH
            </p>
            <div className="mt-4 w-40 h-[1.5px] bg-[#111111]/10 mx-auto overflow-hidden rounded-full">
              <motion.div
                initial={{ x: '-100%' }}
                animate={{ x: '100%' }}
                transition={{ duration: 0.75, ease: 'easeInOut' }}
                className="h-full w-full bg-[#C6A66B]"
              />
            </div>
            <p className="mt-3 text-xs tracking-[0.25em] uppercase text-[#8E703B]">
              Luxury in Your Hands
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
