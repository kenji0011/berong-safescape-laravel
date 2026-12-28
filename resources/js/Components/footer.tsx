"use client";

import { router } from '@inertiajs/react';
import React, { Suspense, useRef, useState, useEffect } from 'react';
import { motion, useInView } from 'motion/react';
import { useAuth, User } from '@/lib/auth-context';

const FooterDialogContent = React.lazy(() =>
  import('@/Components/ui/footer-dialog').then((m) => ({ default: m.FooterDialogContent }))
);

// Define types for footer links
type FooterLink = {
  name: string;
  url: string;
  dialogType?: 'contact' | 'about' | 'faq' | 'report' | 'privacy' | 'terms';
};

type FooterColumn = {
  title: string;
  links: FooterLink[];
};

const footerColumns: FooterColumn[] = [
  {
    title: 'Customer Support',
    links: [
      { name: 'Contact Us', url: '#', dialogType: 'contact' },
      { name: 'FAQs', url: '#', dialogType: 'faq' },
      { name: 'Report an Issue', url: '#', dialogType: 'report' },
    ],
  },
  {
    title: 'Learning Portals',
    links: [
      { name: 'For Professionals', url: '/professional' },
      { name: 'For Adults', url: '/adult' },
      { name: 'For Kids', url: '/kids' },
    ],
  },
  {
    title: 'Quick Links',
    links: [
      { name: 'Home', url: '/' },
      { name: 'About Us', url: '/about' },
      { name: 'Privacy Policy', url: '#', dialogType: 'privacy' },
      { name: 'Terms of Service', url: '#', dialogType: 'terms' },
    ],
  },
];

const socialMediaLinks = [
  { name: 'Facebook', url: 'https://www.facebook.com/bfpsantacruzfslaguna' },
];

const isLinkRestricted = (linkName: string, user: User | null): boolean => {
  if (!user) return false;
  if (user.role && user.role.split(',').includes('admin')) return false; // Admin has full access

  if (linkName === 'For Professionals') {
    return !user.permissions?.accessProfessional;
  }
  if (linkName === 'For Adults') {
    return !user.permissions?.accessAdult;
  }
  if (linkName === 'For Kids') {
    return !user.permissions?.accessKids;
  }

  return false;
};

// Animated Footer Link with arrow on hover
function FooterLinkItem({ link, isRestricted, onClick, isMobile = false }: {
  link: FooterLink;
  isRestricted: boolean;
  onClick: () => void;
  isMobile?: boolean;
}) {
  return (
    <li>
      <button
        onClick={onClick}
        disabled={isRestricted}
        className={`group/link flex items-center gap-1.5 text-[13px] sm:text-[14px] font-medium text-left justify-start w-full whitespace-nowrap transition-all duration-200 ${
          isRestricted
            ? 'text-slate-700 cursor-not-allowed opacity-40'
            : 'text-slate-400 hover:text-white'
        }`}
      >

        {link.name}
      </button>
    </li>
  );
}

export function Footer() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<'contact' | 'about' | 'faq' | 'report' | 'privacy' | 'terms' | null>(null);

  const { user } = useAuth();

  // Scroll-into-view detection for desktop footer
  const desktopFooterRef = useRef(null);
  const isDesktopInView = useInView(desktopFooterRef, { once: false, margin: "-80px" });
  const isDesktopInViewOnce = useInView(desktopFooterRef, { once: true, margin: "-80px" });

  // Scroll-into-view detection for mobile footer
  const mobileFooterRef = useRef(null);
  const isMobileInView = useInView(mobileFooterRef, { once: false, margin: "-40px" });
  const isMobileInViewOnce = useInView(mobileFooterRef, { once: true, margin: "-40px" });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (isDesktopInView || isMobileInView) {
      document.body.classList.add('footer-in-view');
    } else {
      document.body.classList.remove('footer-in-view');
    }
    return () => {
      document.body.classList.remove('footer-in-view');
    };
  }, [isDesktopInView, isMobileInView]);

  const handleLinkClick = (link: FooterLink) => {
    // Extra safety check in JS handler
    if (isLinkRestricted(link.name, user)) return;

    if (link.dialogType) {
      setDialogType(link.dialogType);
      setDialogOpen(true);
    } else if (link.url && link.url.startsWith('/')) {
      router.visit(link.url);
    } else if (link.url && link.url.startsWith('http')) {
      window.open(link.url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. MOBILE ONLY FOOTER                                                     */}
      {/* ========================================================================= */}
      <footer ref={mobileFooterRef} className="block sm:hidden relative text-white pt-10 pb-6 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a0f1c] via-[#0f1729] to-[#0a0f1c]" />

        {/* Subtle dot pattern */}
        <div className="absolute inset-0 opacity-[0.04]" style={{
          backgroundImage: "radial-gradient(circle at 1.5px 1.5px, rgba(255,255,255,0.4) 1px, transparent 0)",
          backgroundSize: "20px 20px",
        }} />

        {/* Subtle Bottom Edge Horizon Glow */}
        <div className="absolute bottom-0 left-0 right-0 h-44 bg-gradient-to-t from-red-600/12 via-orange-500/5 to-transparent pointer-events-none" />

        <div className="max-w-7xl mx-auto px-5 relative z-10">
          {/* Brand Section */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={isMobileInViewOnce ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.45 }}
            className="mb-7"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0">
                <img src="/berong_profile.webp" alt="Berong Mascot" loading="lazy" decoding="async" className="w-12 h-12 object-contain drop-shadow-md" />
              </div>
              <div>
                <h3 className="text-base font-black text-white tracking-wide">Berong SafeScape</h3>
                <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-widest">Fire Safety Education</p>
              </div>
            </div>
            <p className="text-[13px] text-slate-400 font-medium leading-relaxed max-w-[320px]">
              Empowering communities with knowledge and skills for fire safety.
            </p>
          </motion.div>

          {/* Links Grid — Balanced 2-col top row + full-width 2-col Quick Links row */}
          <div className="grid grid-cols-2 gap-x-5 gap-y-6 mb-7">
            {footerColumns.map((column, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                animate={isMobileInViewOnce ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.4, delay: 0.1 + index * 0.08 }}
                className={index === 2 ? "col-span-2 pt-3 border-t border-slate-800/70" : "col-span-1"}
              >
                <h4 className="text-[11px] font-black text-white mb-2.5 uppercase tracking-widest">{column.title}</h4>
                <ul className={index === 2 ? "grid grid-cols-2 gap-x-5 gap-y-2" : "space-y-2"}>
                  {column.links.map((link, linkIndex) => (
                    <FooterLinkItem
                      key={linkIndex}
                      link={link}
                      isRestricted={isLinkRestricted(link.name, user)}
                      onClick={() => handleLinkClick(link)}
                      isMobile
                    />
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>

          {/* Social + Copyright */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={isMobileInViewOnce ? { opacity: 1 } : {}}
            transition={{ duration: 0.4, delay: 0.35 }}
          >
            <div className="flex items-center gap-3 mb-5">
              {socialMediaLinks.map((social, index) => (
                <a
                  key={index}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-slate-800 hover:border-slate-600 rounded-full transition-all duration-200 group"
                >
                  <div className="flex items-center justify-center w-5 h-5 bg-[#1877f2] rounded-full shrink-0 group-hover:scale-110 transition-transform">
                    <svg className="w-2.5 h-2.5 text-white fill-current" viewBox="0 0 24 24">
                      <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/>
                    </svg>
                  </div>
                  <span className="text-[12px] font-semibold text-slate-300 group-hover:text-white transition-colors">{social.name}</span>
                </a>
              ))}
            </div>
            <div className="pt-4 border-t border-slate-800/60 text-center">
              <p className="text-[10px] text-slate-400 font-semibold tracking-widest uppercase">
                &copy; {new Date().getFullYear()} BFP Sta. Cruz, Laguna. All rights reserved.
              </p>
            </div>
          </motion.div>
        </div>
      </footer>

      {/* ========================================================================= */}
      {/* 2. TABLET & DESKTOP FOOTER                                                */}
      {/* ========================================================================= */}
      <footer ref={desktopFooterRef} className="hidden sm:block relative text-white pt-12 md:pt-14 pb-8 px-6 sm:px-10 lg:px-16 overflow-hidden w-full">
        <div className="absolute inset-0 bg-gradient-to-br from-[#0a0f1c] via-[#0f1729] to-[#0a0f1c]" />

        {/* Dot pattern overlay */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: "radial-gradient(circle at 1.5px 1.5px, rgba(255,255,255,0.5) 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }} />

        {/* Subtle Bottom Edge Horizon Glow */}
        <div className="absolute bottom-0 left-0 right-0 h-72 bg-gradient-to-t from-red-600/12 via-orange-500/5 to-transparent pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10 w-full flex flex-col items-center">
          
          {/* 1. Tagline (Centered) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={isDesktopInViewOnce ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.45, delay: 0.05 }}
            className="w-full text-center mb-7 px-4"
          >
            <p className="text-[14px] sm:text-[16px] text-slate-400 font-medium tracking-wide max-w-3xl mx-auto leading-relaxed">
              Empowering communities with essential knowledge and interactive skills for fire safety.
            </p>
          </motion.div>

          {/* 2. Sub-Category Links */}
          <div className="grid grid-cols-3 gap-8 sm:gap-12 md:gap-16 lg:gap-24 mb-8 w-full max-w-4xl justify-items-center">
            {footerColumns.map((column, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 16 }}
                animate={isDesktopInViewOnce ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.45, delay: 0.12 + index * 0.08 }}
                className="flex flex-col gap-4 items-start"
              >
                <div className="relative">
                  <h4 className="text-[12px] sm:text-[13px] font-black text-white tracking-[0.18em] uppercase text-left">
                    {column.title}
                  </h4>
                </div>
                <ul className="flex flex-col gap-2.5 items-start w-full">
                  {column.links.map((link, linkIndex) => (
                    <FooterLinkItem
                      key={linkIndex}
                      link={link}
                      isRestricted={isLinkRestricted(link.name, user)}
                      onClick={() => handleLinkClick(link)}
                    />
                  ))}
                </ul>
                {column.title === 'Learning Portals' && (
                  <motion.div
                    className="mt-2"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={isDesktopInViewOnce ? { opacity: 1, scale: 1 } : {}}
                    transition={{ duration: 0.35, delay: 0.35 }}
                  >
                    <a
                      href="https://www.facebook.com/bfpsantacruzfslaguna"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-5 py-2 bg-white/5 hover:bg-[#1877f2]/15 border border-slate-700/50 hover:border-[#1877f2]/40 rounded-full transition-all duration-300 group hover:scale-105 active:scale-95 shadow-lg shadow-black/20"
                    >
                      <div className="flex items-center justify-center w-5 h-5 bg-[#1877f2] rounded-full shrink-0 group-hover:shadow-[0_0_12px_rgba(24,119,242,0.5)] transition-shadow duration-300">
                        <svg className="w-2.5 h-2.5 text-white fill-current" viewBox="0 0 24 24">
                          <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z"/>
                        </svg>
                      </div>
                      <span className="text-[13px] font-semibold text-slate-300 group-hover:text-white tracking-wide select-none transition-colors">
                        Facebook
                      </span>
                    </a>
                  </motion.div>
                )}
              </motion.div>
            ))}
          </div>

          {/* 3. Animated Gradient Divider */}
          <motion.div
            initial={{ scaleX: 0 }}
            animate={isDesktopInViewOnce ? { scaleX: 1 } : {}}
            transition={{ duration: 0.65, delay: 0.25 }}
            className="w-full h-px mb-7 bg-gradient-to-r from-transparent via-slate-700/60 to-transparent"
          />

          {/* 4. Fluid Mascot + Berong Wordmark — Mascot peeks flush from behind the "B" at every viewport */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={isDesktopInViewOnce ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="w-full flex justify-center items-center mb-4 px-2"
          >
            <div className="inline-flex items-baseline justify-center max-w-full font-sans text-[clamp(4.5rem,16vw,14.5rem)] leading-none select-none">
              <motion.img
                src="/rd-logo.webp"
                alt="Berong Mascot"
                loading="lazy"
                decoding="async"
                draggable={false}
                initial={{ opacity: 0, x: 24 }}
                animate={isDesktopInViewOnce ? { opacity: 1, x: 0 } : {}}
                transition={{ duration: 0.55, delay: 0.35, ease: "easeOut" }}
                className="relative z-0 h-[0.82em] w-auto shrink-0 -mr-[0.08em] object-contain drop-shadow-2xl pointer-events-none select-none"
              />
              
              <span
                aria-hidden="true"
                className="relative z-10 font-black tracking-[-0.04em] text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-200 to-slate-500 leading-[0.88] pb-[0.14em] select-none whitespace-nowrap"
              >
                Berong
              </span>
            </div>
          </motion.div>

          {/* 5. Copyright */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={isDesktopInViewOnce ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: 0.45 }}
            className="w-full text-center relative pt-6 mt-2"
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 max-w-4xl h-px bg-gradient-to-r from-transparent via-orange-500/20 to-transparent" />
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 max-w-xl h-px bg-gradient-to-r from-transparent via-red-500/40 to-transparent blur-[2px]" />
            
            <p className="text-[11px] sm:text-[12px] text-slate-400 font-semibold tracking-[0.2em] uppercase relative z-10 drop-shadow-sm">
              &copy; {new Date().getFullYear()} BFP Sta. Cruz, Laguna. All rights reserved.
            </p>
          </motion.div>

        </div>
      </footer>

      {/* Lazy-loaded Dialog Rendering */}
      {dialogOpen && (
        <Suspense fallback={null}>
          <FooterDialogContent
            isOpen={dialogOpen}
            onClose={() => setDialogOpen(false)}
            contentType={dialogType}
          />
        </Suspense>
      )}
    </>
  );
}
