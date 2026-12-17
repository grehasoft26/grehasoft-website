"use client";

import { useEffect, useRef, useState } from "react";
import { getContact, submitContactForm } from "@/lib/backend-api";
import {
  CONTACT_FIELD_LIMITS,
  resolveContactEnquiryType,
  validateContactForm,
} from "@/lib/contact-form";
import { motion } from "framer-motion";
import {
  Mail,
  Phone,
  MapPin,
  Send,
  MessageSquare,
  Clock,
  } from "lucide-react";
import EyebrowMark from '@/components/ui/EyebrowMark';
import { HOME_BUTTON_GRADIENT } from '@/components/home/buttonStyles';
import h2GradientStyles from '@/components/KochiIntroSection.module.css';

const DEFAULT_CONTACT = {
  subtitle: "GET IN TOUCH",
  title: "Let's Start a",
  highlight: "Project Together",
  description: "We are ready to build your next big product. Get in touch with our experts to discuss your requirements.",
  email: "info@grehasoft.com",
  phone: "+91 9876543210",
  address: "Grehasoft Technologies, Bangalore, India",
  working_hours: "Mon - Fri: 9:00 AM - 6:00 PM",
  support_title: "Quick Support?",
  support_description: "Chat with our customer service team now for immediate assistance.",
  form_title: "Send Us a Message",
  button_text: "Send Message",
};

export default function Contact({
  initialData,
  headingSize = 'default',
}: {
  initialData?: any;
  /** 'home': the homepage section heading scale (28 / 36 / 40px). /contact-us keeps the default. */
  headingSize?: 'default' | 'home';
}) {
  const [fetchedData, setFetchedData] = useState<any>(initialData || null);
  const [error, setError] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });

  const [errors, setErrors] = useState<any>({});
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [website, setWebsite] = useState("");
  const submittingRef = useRef(false);

  // HANDLE CHANGE
  const handleChange = (e: any) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev: any) => ({ ...prev, [name]: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  // AUTO HIDE SUCCESS (with cleanup)
  useEffect(() => {
    if (!success) return;
    const timer = setTimeout(() => {
      setSuccess(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [success]);

  // FETCH DATA
  useEffect(() => {
    if (initialData) {
      setFetchedData(initialData);
      setError(false);
      return;
    }

    let isMounted = true;
    const fetchData = async () => {
      try {
        const res = await getContact();
        if (!isMounted) return;
        setFetchedData(res?.[0]?.acf || null);
        setError(false);
      } catch (err) {
        console.error("Error loading contact data:", err);
        if (!isMounted) return;
        setFetchedData(null);
        setError(true);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [initialData]);

  if (!fetchedData && !error) return null;

  const data = fetchedData || DEFAULT_CONTACT;

  const contactInfo = [
    {
      title: "EMAIL US",
      value: data.email,
      href: data.email ? `mailto:${String(data.email).trim()}` : undefined,
      icon: Mail,
      color: "bg-primary/10 text-primary border border-primary/15",
    },
    {
      title: "CALL US",
      value: data.phone,
      href: data.phone
        ? `tel:${String(data.phone).replace(/[^\d+]/g, "")}`
        : undefined,
      icon: Phone,
      color: "bg-accent/10 text-accent border border-accent/15",
    },
    {
      title: "VISIT US",
      value: data.address,
      icon: MapPin,
      color: "bg-primary/10 text-primary border border-primary/15",
      fullWidth: true,
    },
    {
      title: "WORKING HOURS",
      value: data.working_hours,
      icon: Clock,
      color: "bg-accent/10 text-accent border border-accent/15",
      fullWidth: true,
    },
  ];

  // VALIDATION
  const validate = () => {
    const newErrors = validateContactForm(form);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // SUBMIT
  const handleSubmit = async (e: any) => {
    e.preventDefault();

    if (submittingRef.current || isSubmitting) return;
    if (!validate()) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setSuccess(false);
    setSubmitError(null);

    try {
      const enquiryType =
        typeof window !== "undefined"
          ? resolveContactEnquiryType(window.location.search)
          : "general";
      const sourceUrl =
        typeof window !== "undefined" ? window.location.href : undefined;

      const res = await submitContactForm({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
        enquiryType,
        sourceUrl,
        ...(website.trim() ? { website: website.trim() } : {}),
      });

      if (res && typeof res === "object" && "success" in res && res.success === false) {
        throw new Error(res.message || "Failed to send message");
      }

      setSuccess(true);
      setForm({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
      setWebsite("");
      setErrors({});
    } catch (err) {
      console.error("Error sending message:", err);
      setSubmitError(
        "Unable to send your message right now. Please try again later or email info@grehasoft.com.",
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const fullHeading = [data.title, data.highlight].filter(Boolean).join(" ");

  return (
    <section
      id="contact"
      className="section-padding !py-12 md:!py-16 bg-gray-50 relative overflow-hidden"
    >
      <div className="container-custom relative z-10">
        {/* SECTION HEADER */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45 }}
          className="text-left md:text-center flex flex-col items-start md:items-center mb-8 lg:mb-10"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-primary/10 border border-primary/20 rounded-full mb-3.5">
            <EyebrowMark />
            <span className="text-xs font-bold text-accent uppercase tracking-widest">
              {data.subtitle}
            </span>
          </div>

          <h2
            className={`w-fit max-w-full md:mx-auto text-left md:text-center ${headingSize === 'home' ? 'text-[1.75rem] md:text-4xl lg:text-[2.5rem]' : 'text-3xl sm:text-4xl lg:text-[42px]'} font-extrabold leading-[1.15] pb-1 tracking-tight text-balance ${h2GradientStyles.h2GradientText}`}
          >
            {fullHeading}
          </h2>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-7 lg:gap-8 xl:gap-12 items-stretch">
          {/* LEFT COLUMN */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="flex flex-col h-full"
          >
            <div>
              <p className="text-gray-600 text-base leading-relaxed mb-5">
                {data.description}
              </p>

              {/* CONTACT CARDS: Email & Call side by side, then full-width Visit Us and Working Hours */}
              <div className="grid sm:grid-cols-2 gap-3.5">
                {contactInfo.map((item, i) => (
                  <div
                    key={i}
                    className={`flex items-start gap-3 lg:gap-2.5 xl:gap-3.5 p-3.5 lg:p-3 xl:p-4 bg-white rounded-box-lg border border-gray-100 shadow-xs hover:shadow-md hover:border-primary/20 transition-all ${
                      item.fullWidth ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div
                      className={`w-9 h-9 xl:w-10 xl:h-10 flex items-center justify-center rounded-box-sm flex-shrink-0 ${item.color}`}
                    >
                      <item.icon className="w-4.5 h-4.5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                        {item.title}
                      </p>

                      {item.href ? (
                        <a
                          href={item.href}
                          className="text-dark hover:text-primary text-sm font-semibold leading-snug break-words block transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xs"
                        >
                          {item.value}
                        </a>
                      ) : (
                        <p className={`text-dark text-sm font-semibold break-words whitespace-pre-line ${
                          item.fullWidth ? "leading-relaxed" : "leading-snug"
                        }`}>
                          {item.value}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* QUICK SUPPORT NAVY/BLUE GRADIENT CARD */}
            <div className="mt-4 lg:mt-auto lg:pt-4">
              <div
                className="text-white p-4 sm:p-5 rounded-box-lg flex items-start sm:items-center gap-4 shadow-lg border border-white/10 relative overflow-hidden"
                style={{
                  backgroundImage:
                    "linear-gradient(135deg, #05044A 0%, #05044A 55%, #0753F6 100%)",
                }}
              >
                <div className="pointer-events-none absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-accent/20 blur-2xl" />

                <div className="w-11 h-11 rounded-full bg-white/10 border border-white/15 flex items-center justify-center flex-shrink-0 text-accent relative z-10">
                  <MessageSquare className="w-5 h-5" />
                </div>

                <div className="min-w-0 relative z-10">
                  <p className="font-bold text-base text-white leading-snug">
                    {data.support_title}
                  </p>
                  <p className="text-white/80 text-sm leading-relaxed mt-0.5">
                    {data.support_description}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* RIGHT FORM CARD */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
            className="bg-white p-5 sm:p-6 lg:p-7 rounded-box-lg shadow-[0_15px_45px_-25px_rgba(5,4,74,0.14)] border border-gray-100 flex flex-col h-full"
          >
            <h3 className="text-xl sm:text-2xl font-extrabold text-dark mb-3.5 tracking-tight">
              {data?.form_title || "Send Us a Message"}
            </h3>

            {/* SUCCESS */}
            {success && (
              <p
                role="status"
                aria-live="polite"
                className="mb-3.5 px-4 py-2.5 rounded-box-sm bg-accent/10 border border-accent/20 text-accent text-sm font-semibold"
              >
                Message sent successfully!
              </p>
            )}

            {/* ERROR */}
            {submitError && (
              <p
                role="alert"
                className="mb-3.5 px-4 py-2.5 rounded-box-sm bg-red-50 border border-red-200 text-red-700 text-sm font-medium"
              >
                {submitError}
              </p>
            )}

            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col flex-1 gap-3.5 sm:gap-4"
            >
              {/* Honeypot field: hidden from human visitors */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-website">Website</label>
                <input
                  id="contact-website"
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                {/* NAME */}
                <div>
                  <label
                    htmlFor="contact-name"
                    className="text-xs font-semibold text-gray-600 mb-1 block"
                  >
                    Full Name
                  </label>

                  <input
                    id="contact-name"
                    type="text"
                    name="name"
                    maxLength={CONTACT_FIELD_LIMITS.name}
                    value={form.name}
                    onChange={handleChange}
                    placeholder="John Doe"
                    className={`w-full px-3.5 py-2.5 rounded-box-sm border text-sm text-dark placeholder:text-gray-400 ${
                      errors.name ? "border-red-500" : "border-gray-200"
                    } bg-gray-50/80 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all`}
                  />

                  {errors.name && (
                    <p className="text-red-500 text-xs mt-1">{errors.name}</p>
                  )}
                </div>

                {/* EMAIL */}
                <div>
                  <label
                    htmlFor="contact-email"
                    className="text-xs font-semibold text-gray-600 mb-1 block"
                  >
                    Email
                  </label>

                  <input
                    id="contact-email"
                    type="email"
                    name="email"
                    maxLength={CONTACT_FIELD_LIMITS.email}
                    value={form.email}
                    onChange={handleChange}
                    placeholder="john@example.com"
                    className={`w-full px-3.5 py-2.5 rounded-box-sm border text-sm text-dark placeholder:text-gray-400 ${
                      errors.email ? "border-red-500" : "border-gray-200"
                    } bg-gray-50/80 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all`}
                  />

                  {errors.email && (
                    <p className="text-red-500 text-xs mt-1">{errors.email}</p>
                  )}
                </div>

                {/* PHONE */}
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="text-xs font-semibold text-gray-600 mb-1 block"
                  >
                    Phone
                  </label>

                  <input
                    id="contact-phone"
                    type="tel"
                    name="phone"
                    maxLength={CONTACT_FIELD_LIMITS.phone}
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="+91 9876543210"
                    className={`w-full px-3.5 py-2.5 rounded-box-sm border text-sm text-dark placeholder:text-gray-400 ${
                      errors.phone ? "border-red-500" : "border-gray-200"
                    } bg-gray-50/80 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all`}
                  />

                  {errors.phone && (
                    <p className="text-red-500 text-xs mt-1">{errors.phone}</p>
                  )}
                </div>

                {/* SUBJECT */}
                <div>
                  <label
                    htmlFor="contact-subject"
                    className="text-xs font-semibold text-gray-600 mb-1 block"
                  >
                    Subject
                  </label>

                  <input
                    id="contact-subject"
                    type="text"
                    name="subject"
                    maxLength={CONTACT_FIELD_LIMITS.subject}
                    value={form.subject}
                    onChange={handleChange}
                    placeholder="Project Inquiry"
                    className={`w-full px-3.5 py-2.5 rounded-box-sm border text-sm text-dark placeholder:text-gray-400 ${
                      errors.subject ? "border-red-500" : "border-gray-200"
                    } bg-gray-50/80 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all`}
                  />

                  {errors.subject && (
                    <p className="text-red-500 text-xs mt-1">{errors.subject}</p>
                  )}
                </div>
              </div>

              {/* MESSAGE */}
              <div className="flex flex-col flex-1">
                <label
                  htmlFor="contact-message"
                  className="text-xs font-semibold text-gray-600 mb-1 block"
                >
                  Your Message
                </label>

                <textarea
                  id="contact-message"
                  name="message"
                  maxLength={CONTACT_FIELD_LIMITS.message}
                  value={form.message}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Tell us about your project..."
                  className={`w-full flex-1 min-h-[96px] px-3.5 py-2.5 rounded-box-sm border text-sm text-dark placeholder:text-gray-400 ${
                    errors.message ? "border-red-500" : "border-gray-200"
                  } bg-gray-50/80 focus:bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all resize-none`}
                />

                {errors.message && (
                  <p className="text-red-500 text-xs mt-1">{errors.message}</p>
                )}
              </div>

              {/* SUBMIT BUTTON */}
              <div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full py-3 rounded-full text-sm sm:text-base font-semibold flex justify-center items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 ${HOME_BUTTON_GRADIENT}`}
                >
                  {isSubmitting
                    ? "Sending..."
                    : data?.button_text || "Send Message"}
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
