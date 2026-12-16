"use client";

import { useEffect, useRef, useState } from "react";
import axios from "@/lib/axios";
import { getPage, getMenu } from "@/lib/backend-api";
import Link from "next/link";
import {
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Mail,
  Phone,
  MapPin,
  ArrowRight,
  Heart,
} from "lucide-react";
import { FaPinterest, FaTumblr } from "react-icons/fa";
import { formatPhoneDisplay, mailtoHref, telHref } from '@/lib/contact-links';

/** Footer phone/email links: same text as before, with a hover colour and a visible keyboard focus ring. */
const CONTACT_LINK_CLASS = 'rounded-sm transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

const socialMap: any = {
  facebook: Facebook,
  twitter: Twitter,
  instagram: Instagram,
  linkedin: Linkedin,
  pinterest: FaPinterest,
  tumblr: FaTumblr,
};

/** Platform names for the icon-only social links' accessible names ("Visit Grehasoft on …"). */
const socialLabels: Record<string, string> = {
  facebook: "Facebook",
  twitter: "X",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
  tumblr: "Tumblr",
};

const DEFAULT_FOOTER = {
  description: "Grehasoft is a leading IT solutions provider specializing in cutting-edge software development, cloud services, and digital transformation.",
  phone: "+918921540183",
  email: "info@grehasoft.com",
  address: "Infopark Phase 1, Kakkanad, Kochi",
  facebook: "https://www.facebook.com/grehasoft/",
  twitter: "https://x.com/grehasoft",
  instagram: "https://www.instagram.com/grehasoft/",
  linkedin:   "https://www.linkedin.com/company/grehasoft/",
  pinterest:  "https://in.pinterest.com/grehasoft/",
};

interface FooterProps {
  initialData?: any;
  initialMenu?: any[];
}

/** Start tracking the copyright row this far before it scrolls into view. */
const TRACK_MARGIN = "0px 0px 240px 0px";
/** Length (ms) of the slide between the floating and docked positions; must match duration-300 on the buttons. */
const DOCK_ANIM_MS = 300;
/** Undock threshold margin (px) below the dock threshold. */
const DOCK_HYSTERESIS = 16;

export default function Footer({ initialData, initialMenu }: FooterProps) {
  const [footerState, setFooterState] = useState<any>(initialData || null);
  const [menu, setMenu] = useState<any[]>(initialMenu || []);
  const dividerRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);

  /*
   * Docks the floating WhatsApp and Back to Top buttons into the footer's bottom row. The copyright row scrolls up
   * through the corners where they float, so once it enters the viewport the buttons "dock": <html> gets
   * data-footer-docked, and they take their place in the dock row below the copyright row (centred in it, on the
   * footer content's left and right edges), moving with the footer from then on. Leaving undocks them back to their
   * floating spots. The hand-over slides over DOCK_ANIM_MS (data-footer-dock-anim); afterwards they follow the
   * scroll exactly. Positions are published as CSS variables (--footer-dock-bottom/left/right) straight to the
   * DOM, with rAF-throttled scroll/resize tracking switched on by an IntersectionObserver only near the footer.
   */
  useEffect(() => {
    const divider = dividerRef.current;
    const dock = dockRef.current;
    if (!divider || !dock) return;
    const root = document.documentElement;
    let frame = 0;
    let tracking = false;
    let docked = false;
    let animTimer = 0;

    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const r = dock.getBoundingClientRect();
      root.style.setProperty("--footer-dock-bottom", `${Math.round(vh - r.bottom)}px`);
      root.style.setProperty("--footer-dock-left", `${Math.round(r.left)}px`);
      root.style.setProperty("--footer-dock-right", `${Math.round(root.clientWidth - r.right)}px`);
      // Dock as the copyright row enters the viewport; undock only once it is DOCK_HYSTERESIS px back below it, so
      // scroll jitter at the threshold cannot toggle the state.
      const top = divider.getBoundingClientRect().top;
      const next = docked ? top < vh + DOCK_HYSTERESIS : top < vh;
      if (next === docked) return;
      docked = next;
      root.dataset.footerDockAnim = "";
      window.clearTimeout(animTimer);
      animTimer = window.setTimeout(() => {
        delete root.dataset.footerDockAnim;
      }, DOCK_ANIM_MS);
      if (docked) root.dataset.footerDocked = "";
      else delete root.dataset.footerDocked;
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const setTracking = (on: boolean) => {
      if (on === tracking) return;
      tracking = on;
      if (on) {
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);
      } else {
        window.removeEventListener("scroll", schedule);
        window.removeEventListener("resize", schedule);
      }
    };

    update();
    let observer: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver(
        ([entry]) => {
          setTracking(entry.isIntersecting);
          // One exact update on every change, so leaving the footer always undocks.
          schedule();
        },
        { rootMargin: TRACK_MARGIN },
      );
      observer.observe(divider);
    } else {
      setTracking(true);
    }

    return () => {
      observer?.disconnect();
      setTracking(false);
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(animTimer);
      delete root.dataset.footerDocked;
      delete root.dataset.footerDockAnim;
      root.style.removeProperty("--footer-dock-bottom");
      root.style.removeProperty("--footer-dock-left");
      root.style.removeProperty("--footer-dock-right");
    };
  }, []);

  const footer = footerState || DEFAULT_FOOTER;
  const socialLinks = Object.keys(socialMap)
    .map((key) => ({
      name: key,
      icon: socialMap[key],
      href: footer?.[key],
    }))
    .filter((item) => item.href);

  useEffect(() => {
    const fetchData = async () => {
      if (!initialData) {
        try {
          const footerPage = await getPage("footer");
          setFooterState(footerPage?.acf || null);
        } catch (err: any) {
          console.warn("Footer ACF Error:", err?.message || err);
        }
      } else {
        setFooterState(initialData);
      }

      if (!initialMenu || initialMenu.length === 0) {
        try {
          const footerMenuData = await getMenu("footer-menu");
          setMenu(footerMenuData || []);
        } catch (err: any) {
          console.warn("Footer Menu Error:", err?.message || err);
          setMenu([]);
        }
      } else {
        setMenu(initialMenu);
      }
    };

    fetchData();
  }, [initialData, initialMenu]);

  // ✅ Group menu into sections (Company / Services / Products)
 const groupedMenu: any = {};

const menuArray = Array.isArray(menu) ? menu : [];

menuArray.forEach((item) => {
  if (item.parent === "0") {
    groupedMenu[item.title] = [];
  } else {
    const parent = menuArray.find((m) => m.id == item.parent);
    if (parent) {
      if (!groupedMenu[parent.title]) {
        groupedMenu[parent.title] = [];
      }
      groupedMenu[parent.title].push({
        name: item.title,
        href: item.url,
      });
    }
  }
});

  const footerLinks = Object.keys(groupedMenu).map((key) => ({
    title: key,
    links: groupedMenu[key],
  }));

  return (
    // Bottom padding is only the device safe area: the dock row below the copyright row holds the floating buttons.
    <footer className="bg-dark text-white pt-12 md:pt-14 pb-[env(safe-area-inset-bottom)] overflow-hidden">
      <div className="container-custom">
        {/* Phones: two columns, the brand block spanning both and the menus side by side (an odd last menu spans both,
            its links in two content-sized columns). From md the existing 2-column / 5-column layouts apply. */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-x-6 gap-y-8 md:gap-x-8 lg:gap-12 mb-10 md:mb-12">
          
          {/* Company Info */}
          <div className="col-span-2 md:col-span-1 lg:col-span-2">
            <Link href="/" className="flex items-center gap-2 group">
              <img
                src="/images/logo.png"
                alt="Grehasoft"
                className="h-8 w-auto transition-all duration-300 mb-5"
              />
            </Link>

            <p className="text-white/60 mb-6 max-w-sm leading-relaxed">
              {footer?.description || "Loading..."}
            </p>

            <div className="flex items-center gap-4">
              {socialLinks.map((social, index) => (
  <Link
    key={index}
    href={social.href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`Visit Grehasoft on ${socialLabels[social.name] ?? social.name} (opens in a new tab)`}
    className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-primary transition-all duration-300"
  >
    <social.icon className="w-5 h-5" aria-hidden="true" focusable="false" />
  </Link>
))}
            </div>
          </div>

          {/* Dynamic Menu */}
          {footerLinks.map((section, index) => {
            // On phones an odd last menu spans both columns, with its links in two columns, so no column is left empty.
            const spanOnPhone = footerLinks.length % 2 === 1 && index === footerLinks.length - 1;
            return (
            <div key={index} className={spanOnPhone ? 'col-span-2 md:col-span-1' : undefined}>
              <h3 className="text-lg font-bold mb-4 text-white">
                {section.title}
              </h3>

              <ul className={spanOnPhone ? 'grid grid-cols-[auto_auto] justify-start gap-x-8 gap-y-3 md:block md:space-y-3' : 'space-y-3'}>
                {section.links.map((link: any, linkIndex: number) => (
                  <li key={linkIndex}>
                    <Link
                      href={link.href || "#"}
                      className="text-white/60 hover:text-accent transition-colors flex items-center group"
                    >
                      {/* Hover arrow: hidden on phones (no hover there), so its reserved 20px does not make the narrow columns wrap. */}
                      <ArrowRight aria-hidden="true" className="hidden md:block w-3 h-3 mr-2 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            );
          })}
        </div>

        {/* Contact Info Strip: compact icon + detail rows without labels; stacked on mobile, 2+1 on tablet, 3 inline columns on desktop */}
        <div
          data-footer-contact-strip
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[auto_auto_minmax(0,1fr)] items-stretch p-4 sm:px-5 sm:py-4 lg:px-6 lg:py-4 xl:px-7 bg-[#0B1158]/90 rounded-box-lg border border-primary/30 mb-10 md:mb-12"
        >
          <div className="flex items-center gap-3 pb-3.5 lg:pb-0 lg:pr-6 xl:pr-8">
            <div className="w-10 h-10 shrink-0 rounded-full bg-primary/20 border border-primary/25 flex items-center justify-center text-primary">
              <Phone className="w-4.5 h-4.5" />
            </div>
            <p className="min-w-0 text-[15px] xl:text-base font-bold text-white whitespace-nowrap">
              {telHref(footer?.phone) ? (
                <a href={telHref(footer?.phone)!} className={CONTACT_LINK_CLASS}>
                  {formatPhoneDisplay(footer?.phone)}
                </a>
              ) : (
                footer?.phone
              )}
            </p>
          </div>

          <div className="flex items-center gap-3 border-t border-white/10 py-3.5 md:border-t-0 md:border-l md:py-0 md:pb-3.5 md:pl-5 lg:pb-0 lg:px-6 xl:px-8">
            <div className="w-10 h-10 shrink-0 rounded-full bg-accent/20 border border-accent/25 flex items-center justify-center text-accent">
              <Mail className="w-4.5 h-4.5" />
            </div>
            <p className="min-w-0 text-[15px] xl:text-base font-bold text-white whitespace-nowrap">
              {mailtoHref(footer?.email) ? (
                <a href={mailtoHref(footer?.email)!} className={CONTACT_LINK_CLASS}>
                  {footer?.email}
                </a>
              ) : (
                footer?.email
              )}
            </p>
          </div>

          <div className="flex items-center gap-3 border-t border-white/10 pt-3.5 md:col-span-2 lg:col-span-1 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6 xl:pl-8">
            <div className="w-10 h-10 shrink-0 rounded-full bg-purple-500/20 border border-purple-400/25 flex items-center justify-center text-purple-400">
              <MapPin className="w-4.5 h-4.5" />
            </div>
            <p
              data-footer-address
              className="min-w-0 text-sm font-semibold text-white/95 leading-snug sm:leading-relaxed whitespace-pre-line break-words"
            >
              {footer?.address}
            </p>
          </div>
        </div>

        {/* Bottom */}
        <div
          ref={dividerRef}
          data-footer-divider
          className="flex flex-col md:flex-row items-center justify-between pt-6 border-t border-white/10 gap-3 md:gap-6"
        >
          <p className="text-white/40 text-sm">
            © {new Date().getFullYear()} Grehasoft. All Rights Reserved.
          </p>

          <div className="flex items-center gap-8 text-sm text-white/40">
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/sitemap">Sitemap</Link>
          </div>

          <p className="text-white/40 text-sm">
            Designed &amp; Developed by{' '}
            <Heart
              aria-hidden="true"
              className="inline-block w-4 h-4 mx-1 -mt-0.5 text-red-500 fill-current"
            />{' '}
            Grehasoft Team
          </p>
        </div>

        {/* Dock row: WhatsApp (left) and Back to Top (right) settle here, centred, once the footer is reached. */}
        <div ref={dockRef} data-footer-dock aria-hidden="true" className="mt-4 h-[72px]" />
      </div>
    </footer>
  );
}