"use client";

import { useCallback, useEffect, useId, useRef, useState, type RefObject } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { CircleCheck, Loader2, X } from "lucide-react";
import { submitContactForm } from "@/lib/backend-api";
import {
  CONTACT_FIELD_LIMITS,
  validateProposalForm,
  type ProposalFieldName,
  type ProposalFormValues,
} from "@/lib/contact-form";

/**
 * "Build your idea with us." Request Proposal form, shown as a centred modal on the case study detail pages.
 *
 * Trigger: it opens once per page visit, when the user scrolls down to the element in `triggerRef` (an
 * end-of-content marker placed after all the case study details, before Related Works). It never opens on page load alone, and never reopens after it has been dismissed;
 * the parent remounts it per case study (`key={data.id}`), so each case study page is a new visit.
 *
 * Submission reuses the existing contact endpoint (POST /api/v1/contact via submitContactForm). That endpoint only
 * accepts name, email, phone, subject and message (extra properties are rejected), so the case study, page URL and
 * NDA preference are written into the message as readable lines.
 */

type Props = {
  /** Element that opens the popup when the user scrolls to it. If it is missing, the popup simply never opens. */
  triggerRef: RefObject<HTMLElement | null>;
  /** Case study title as WordPress renders it (may contain HTML entities). */
  projectTitle?: string;
};

type Values = ProposalFormValues;
type FieldName = ProposalFieldName;
type Status = "idle" | "submitting" | "success" | "error";

const EMPTY: Values = { name: "", email: "", phone: "", requirements: "", nda: false, website: "" };

/** Decodes WordPress HTML entities (e.g. &#8211;) into plain text. Browser only (used at submit time). */
function decodeHtml(text: string): string {
  const el = document.createElement("textarea");
  el.innerHTML = text;
  return el.value;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const inputClass = (invalid: boolean) =>
  `w-full pb-3 border-b ${invalid ? "border-red-500" : "border-gray-300"} focus:border-primary focus:outline-none bg-transparent placeholder-gray-400 text-dark transition-colors`;

export default function ConsultationPopup({ triggerRef, projectTitle = "" }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [status, setStatus] = useState<Status>("idle");

  const reduceMotion = useReducedMotion();
  const uid = useId();
  const titleId = `${uid}-title`;
  const fieldId = (name: string) => `${uid}-${name}`;

  const dialogRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const hasTriggeredRef = useRef(false);
  const submittingRef = useRef(false);

  const close = useCallback(() => setIsOpen(false), []);

  // --- Scroll trigger -------------------------------------------------------------------------------------------
  // Opens once the end-of-content marker has come into view (or has already been scrolled past, so a fast scroll
  // or a jump past it still counts). It only opens after the user has actually scrolled: on a very short case
  // study whose end is already on screen at load, it waits for the first scroll.
  useEffect(() => {
    const target = triggerRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    let reached = false;
    let userScrolled = window.scrollY > 0;

    const open = () => {
      if (hasTriggeredRef.current) return;
      hasTriggeredRef.current = true;
      restoreFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setIsOpen(true);
      cleanup();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        reached = entry.isIntersecting || entry.boundingClientRect.top < 0;
        if (reached && userScrolled) open();
      },
      // Fires when the marker is 10% above the bottom edge, i.e. the last case study content is fully in view.
      { rootMargin: "0px 0px -10% 0px", threshold: 0 },
    );

    const onScroll = () => {
      if (window.scrollY <= 0) return;
      userScrolled = true;
      if (reached) open();
    };

    function cleanup() {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    }

    observer.observe(target);
    window.addEventListener("scroll", onScroll, { passive: true });
    return cleanup;
  }, [triggerRef]);

  // --- Modal behaviour: scroll lock, Escape, focus trap, focus restore --------------------------------------------
  useEffect(() => {
    if (!isOpen) return;

    const { body, documentElement } = document;
    const prevOverflow = body.style.overflow;
    const prevPadding = body.style.paddingRight;
    const scrollbar = window.innerWidth - documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;

    const focusTimer = window.setTimeout(() => firstFieldRef.current?.focus(), 0);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
      const back = restoreFocusRef.current;
      if (back && document.contains(back)) back.focus({ preventScroll: true });
    };
  }, [isOpen, close]);

  // Move focus to the confirmation once the API has accepted the enquiry.
  useEffect(() => {
    if (status === "success") successRef.current?.focus();
  }, [status]);

  // --- Form -----------------------------------------------------------------------------------------------------
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const next = type === "checkbox" ? (e.target as HTMLInputElement).checked : value;
    setValues((v) => ({ ...v, [name]: next }));
    if (name in errors) setErrors((prev) => ({ ...prev, [name]: undefined }));
    if (status === "error") setStatus("idle");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submittingRef.current) return;

    const found = validateProposalForm(values);
    setErrors(found);
    const firstInvalid = (Object.keys(found) as FieldName[])[0];
    if (firstInvalid) {
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }

    const title = decodeHtml(projectTitle).trim() || "Case Study";
    // The page's own address without query string or hash, e.g. https://grehasoft.com/portfolio/<slug>.
    const caseStudyUrl = `${window.location.origin}${window.location.pathname}`;
    const message = [
      `Project: ${title}`,
      `Case Study URL: ${caseStudyUrl}`,
      `Requirements: ${values.requirements.trim()}`,
      `NDA Required: ${values.nda ? "Yes" : "No"}`,
    ].join("\n");

    submittingRef.current = true;
    setStatus("submitting");
    try {
      // fetchBackend throws on any non-2xx response or unsuccessful envelope, so reaching the next line means the
      // backend accepted the enquiry (same convention as the Lead Generation enquiry form).
      await submitContactForm({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        subject: `Request Proposal – ${title}`.slice(0, 200),
        message,
        enquiryType: "proposal",
        sourceUrl: caseStudyUrl,
        ...(values.website.trim() ? { website: values.website.trim() } : {}),
      });
      setValues(EMPTY);
      setErrors({});
      setStatus("success");
    } catch {
      setStatus("error");
    } finally {
      submittingRef.current = false;
    }
  };

  const isSubmitting = status === "submitting";
  const errorFor = (name: FieldName) =>
    errors[name] ? (
      <p id={`${fieldId(name)}-error`} className="text-red-500 text-xs mt-1">
        {errors[name]}
      </p>
    ) : null;
  const a11y = (name: FieldName) => ({
    id: fieldId(name),
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${fieldId(name)}-error` : undefined,
  });

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="consultation-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className="fixed inset-0 z-[10000] flex items-center justify-center p-4 sm:p-6"
        >
          {/* Backdrop (fades with the wrapper) */}
          <div aria-hidden="true" onClick={close} className="absolute inset-0 bg-black/60" />

          {/* Dialog */}
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
            className="relative w-full max-w-[900px] max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-3rem)] overflow-y-auto overscroll-contain rounded-box-lg bg-white shadow-2xl"
          >
            <div className="relative p-6 sm:p-8 md:px-10 md:py-9">
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="absolute top-4 right-4 sm:top-5 sm:right-5 inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus-visible:outline-2 focus-visible:outline-primary"
              >
                <X className="w-6 h-6" aria-hidden="true" />
              </button>

              <h2 id={titleId} className="text-2xl md:text-[1.75rem] font-bold text-dark mb-6 md:mb-7 pr-10">
                Build your idea with us.
              </h2>

              {status === "success" ? (
                <div ref={successRef} role="status" tabIndex={-1} className="flex flex-col items-start gap-4 py-4 focus:outline-none">
                  <CircleCheck aria-hidden="true" className="h-10 w-10 text-[#1AB728]" />
                  <p className="text-lg font-medium leading-relaxed text-dark">
                    Thank you! Your proposal request has been sent. Our team will get back to you shortly.
                  </p>
                  <button
                    type="button"
                    onClick={close}
                    className="mt-2 w-full py-4 rounded-box-sm border-2 border-dark text-dark font-bold hover:bg-dark hover:text-white transition-all duration-300"
                  >
                    Close
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                  {/* Honeypot field: hidden from human visitors */}
                  <div className="hidden" aria-hidden="true">
                    <label htmlFor={fieldId("website")}>Website</label>
                    <input
                      id={fieldId("website")}
                      type="text"
                      name="website"
                      value={values.website}
                      onChange={handleChange}
                      tabIndex={-1}
                      autoComplete="off"
                    />
                  </div>

                  {/* Full Name */}
                  <div className="relative">
                    <label htmlFor={fieldId("name")} className="sr-only">Full Name</label>
                    <input
                      ref={firstFieldRef}
                      type="text"
                      name="name"
                      maxLength={CONTACT_FIELD_LIMITS.name}
                      autoComplete="name"
                      value={values.name}
                      onChange={handleChange}
                      placeholder="Full Name *"
                      required
                      className={inputClass(!!errors.name)}
                      {...a11y("name")}
                    />
                    {errorFor("name")}
                  </div>

                  {/* Email Address */}
                  <div className="relative">
                    <label htmlFor={fieldId("email")} className="sr-only">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      maxLength={CONTACT_FIELD_LIMITS.email}
                      autoComplete="email"
                      value={values.email}
                      onChange={handleChange}
                      placeholder="Email Address *"
                      required
                      className={inputClass(!!errors.email)}
                      {...a11y("email")}
                    />
                    {errorFor("email")}
                  </div>

                  {/* Contact Number */}
                  <div className="relative">
                    <label htmlFor={fieldId("phone")} className="sr-only">Contact Number</label>
                    <input
                      type="tel"
                      name="phone"
                      maxLength={CONTACT_FIELD_LIMITS.phone}
                      autoComplete="tel"
                      value={values.phone}
                      onChange={handleChange}
                      placeholder="Contact Number *"
                      required
                      className={inputClass(!!errors.phone)}
                      {...a11y("phone")}
                    />
                    {errorFor("phone")}
                  </div>

                  {/* Requirements */}
                  <div className="relative md:col-span-2">
                    <label htmlFor={fieldId("requirements")} className="sr-only">Requirements</label>
                    <textarea
                      name="requirements"
                      maxLength={CONTACT_FIELD_LIMITS.proposalRequirements}
                      value={values.requirements}
                      onChange={handleChange}
                      placeholder="Please specify your requirements, such as website enhancement, software development, product strategy, or other IT solutions*"
                      required
                      rows={4}
                      className={`${inputClass(!!errors.requirements)} resize-none text-sm leading-relaxed md:h-20`}
                      {...a11y("requirements")}
                    />
                    {errorFor("requirements")}
                  </div>

                  {status === "error" && (
                    <p role="alert" className="md:col-span-2 rounded-box-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      Sorry, we couldn&apos;t send your request. Please check your connection and try again.
                    </p>
                  )}

                  {/* NDA + Submit: one row from 768px */}
                  <div className="md:col-span-2 flex flex-col md:flex-row md:items-center md:justify-between gap-5 pt-1">
                  {/* NDA Checkbox */}
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      name="nda"
                      id={fieldId("nda")}
                      checked={values.nda}
                      onChange={handleChange}
                      className="w-4 h-4 text-primary border-gray-300 rounded-box-xs focus:ring-primary"
                    />
                    <label htmlFor={fieldId("nda")} className="text-sm text-gray-600 cursor-pointer">
                      Include Copy of a Non-Disclosure Agreement
                    </label>
                  </div>

                  {/* Submit Button */}
                  <div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      aria-busy={isSubmitting || undefined}
                      className="w-full md:w-auto md:min-w-[240px] md:px-10 py-4 rounded-box-sm border-2 border-dark text-dark font-bold hover:bg-dark hover:text-white transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-transparent disabled:hover:text-dark inline-flex items-center justify-center gap-2"
                    >
                      {isSubmitting && <Loader2 className="w-5 h-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                      {isSubmitting ? "Sending…" : "Request Proposal"}
                    </button>
                  </div>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
