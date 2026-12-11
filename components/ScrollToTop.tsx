'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUp } from 'lucide-react';

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  // Toggle visibility based on scroll position (only near the bottom/footer area)
  useEffect(() => {
    const toggleVisibility = () => {
      const scrollHeight = document.documentElement.scrollHeight;
      const clientHeight = document.documentElement.clientHeight;
      const scrollPos = window.scrollY;
      
      // Calculate distance to the bottom of the document
      const distanceToBottom = scrollHeight - clientHeight - scrollPos;
      
      // Show when user has scrolled down and is within 650px of the bottom (close to or inside footer)
      if (scrollPos > 300 && distanceToBottom < 650) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility);
    // Trigger once on mount in case already at the bottom
    toggleVisibility();
    
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  // Smooth scroll back to top
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.button
          id="back-to-top-btn"
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 20 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={scrollToTop}
          // Floats bottom-right; once the footer is reached (data-footer-docked on <html>, set by Footer) it docks into
          // the footer's bottom row, centred in its 72px height. bottom/right animate only during that hand-over.
          className="fixed bottom-8 right-8 [[data-footer-docked]_&]:bottom-[calc(var(--footer-dock-bottom,0px)+12px)] [[data-footer-docked]_&]:right-[var(--footer-dock-right,2rem)] z-50 flex h-12 w-12 items-center justify-center rounded-full border border-gray-150 bg-white text-dark shadow-xl cursor-pointer hover:bg-gray-50 focus:outline-none transition-colors duration-150 [[data-footer-dock-anim]_&]:transition-[color,background-color,border-color,bottom,right] [[data-footer-dock-anim]_&]:duration-300 motion-reduce:[[data-footer-dock-anim]_&]:transition-none"
          aria-label="Back to top"
        >
          <ArrowUp className="w-5 h-5 stroke-[2.5]" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
