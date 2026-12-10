"use client";

import { useEffect, useState } from "react";
import { FaWhatsapp } from "react-icons/fa";

/** Phones only (below Tailwind's md breakpoint): the floating button steps aside while the visitor reads. */
const MOBILE_QUERY = "(max-width: 767px)";
/** Always shown within this distance of the top of the page. */
const TOP_ZONE = 120;
/** Ignore scroll jitter smaller than this (px) before switching state. */
const THRESHOLD = 8;

export default function WhatsAppButton() {
  // Visible on first render (server and client agree), so there is no hydration mismatch.
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_QUERY);
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      if (!mq.matches || y < TOP_ZONE) {
        setHidden(false);
      } else if (y > lastY + THRESHOLD) {
        // Scrolling down (reading): move out of the way so it never sits over text or links.
        setHidden(true);
      } else if (y < lastY - THRESHOLD) {
        // Scrolling up: the visitor is looking around, bring it back.
        setHidden(false);
      } else {
        return; // within the jitter threshold: keep the reference position
      }
      lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const onMedia = () => {
      lastY = window.scrollY;
      update();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    mq.addEventListener("change", onMedia);
    return () => {
      window.removeEventListener("scroll", onScroll);
      mq.removeEventListener("change", onMedia);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <a
      href="https://wa.me/918921540183?text=Hi! I am interested in Grehasoft's IT solutions and services."
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      // Hidden on phones while scrolling down: out of view, not clickable and out of the tab order.
      tabIndex={hidden ? -1 : undefined}
      data-hidden={hidden ? "true" : undefined}
      className={`
        fixed
        bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4
        sm:bottom-[calc(1.25rem+env(safe-area-inset-bottom))] sm:left-5
        md:bottom-6 md:left-6
        z-[9999]

        w-12 h-12
        sm:w-14 sm:h-14

        rounded-full
        bg-[#25D366]
        shadow-2xl

        flex items-center justify-center

        transition-all duration-300
        motion-reduce:transition-none
        hover:scale-110
        hover:shadow-[0_0_25px_rgba(37,211,102,0.6)]

        active:scale-95

        ${hidden ? "max-md:pointer-events-none max-md:translate-y-[calc(100%+2rem)] max-md:opacity-0" : ""}
      `}
    >
      <FaWhatsapp
        className="
          text-white
          text-2xl
          sm:text-3xl
        "
      />
    </a>
  );
}
