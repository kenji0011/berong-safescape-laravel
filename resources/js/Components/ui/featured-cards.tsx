'use client';

import React, { useRef, useEffect, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { Link } from '@inertiajs/react';
import { Briefcase, Users, Baby, Lock } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { FeaturedCardsSkeleton } from '@/Components/dashboard-skeletons';

// Define the type for a featured card item
type FeaturedCardItem = {
  id: number;
  title: string;
  description: string;
  imageUrl: string;
  hoverImageUrl?: string;
  link: string;
  requiredPermission: 'accessKids' | 'accessAdult' | 'accessProfessional' | 'isAdmin';
  icon: React.ReactNode;
  color: string;
  btn: string;
  gradient: string;
  btnShadow: string;
  btnShadowHover: string;
  accentBorder: string;
};

// Mock data for featured cards - this will be replaced by dynamic data or defined constants
const mockFeaturedCards: FeaturedCardItem[] = [
  {
    id: 1,
    title: 'Professional Learning',
    btn: 'For Professionals',
    description: 'Access comprehensive fire safety codes, standards, and professional training materials.',
    imageUrl: '/prof_learning.webp',
    hoverImageUrl: '/prof_preview.webp',
    link: '/professional',
    requiredPermission: 'accessProfessional',
    icon: <Briefcase className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />,
    color: 'bg-red-600',
    gradient: 'from-red-600 to-rose-700',
    btnShadow: 'shadow-[0_4px_0_#991b1b]',
    btnShadowHover: 'group-hover:shadow-[0_6px_0_#7f1d1d]',
    accentBorder: 'hover:border-red-400/50',
  },
  {
    id: 2,
    title: 'Adult Learning',
    btn: 'For Adults',
    description: 'Learn essential fire safety practices for your home, family, and workplace.',
    imageUrl: '/adult_card.webp',
    hoverImageUrl: '/adults_preview.webp',
    link: '/adult',
    requiredPermission: 'accessAdult',
    icon: <Users className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />,
    color: 'bg-orange-600',
    gradient: 'from-orange-500 to-amber-600',
    btnShadow: 'shadow-[0_4px_0_#c2410c]',
    btnShadowHover: 'group-hover:shadow-[0_6px_0_#9a3412]',
    accentBorder: 'hover:border-orange-400/50',
  },
  {
    id: 3,
    title: 'Kids Learning',
    btn: 'For Kids',
    description: 'Fun and interactive modules to teach children about fire safety.',
    imageUrl: '/kids_card.webp',
    hoverImageUrl: '/kids_preview.webp',
    link: '/kids',
    requiredPermission: 'accessKids',
    icon: <Baby className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2.5} />,
    color: 'bg-emerald-600',
    gradient: 'from-emerald-500 to-teal-600',
    btnShadow: 'shadow-[0_4px_0_#047857]',
    btnShadowHover: 'group-hover:shadow-[0_6px_0_#065f46]',
    accentBorder: 'hover:border-emerald-400/50',
  },
];

interface ServerUser {
  id: number;
  name: string;
  age?: number;
  role: string;
}

// Animated Card Component
function AnimatedFeaturedCard({
  card,
  index,
  reduceMotion,
  isBento = false,
  isRestricted = false,
}: {
  card: FeaturedCardItem;
  index: number;
  reduceMotion: boolean;
  isBento?: boolean;
  isRestricted?: boolean;
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-80px" });
  const [hasHovered, setHasHovered] = useState(false);

  const cardContent = (
    <div
      onMouseEnter={() => { if (!hasHovered) setHasHovered(true); }}
      className={`w-full flex flex-col bg-white dark:bg-[#0B1120] rounded-[1.75rem] sm:rounded-[2rem] overflow-hidden relative transition-all duration-500 border-2 border-slate-200 dark:border-slate-800 shadow-xl ${isRestricted ? 'grayscale opacity-50' : 'group-hover/card:-translate-y-3 group-hover/card:shadow-[0_30px_60px_rgba(0,0,0,0.12)] dark:group-hover/card:shadow-[0_30px_60px_rgba(0,0,0,0.6)] group-hover/card:dark:border-slate-700/80'}`}
    >

      {/* Full Card Hover Overlay (image mounts only on first hover so initial load skips 3 hidden images) */}
      {card.hoverImageUrl && (
        <div className={`absolute inset-0 z-20 pointer-events-none transition-all duration-700 ease-out opacity-0 ${isRestricted ? '' : 'group-hover/card:opacity-100'}`}>
          {hasHovered && (
            <img
              src={card.hoverImageUrl}
              alt={`${card.title} hover preview`}
              loading="lazy"
              decoding="async"
              className={`absolute inset-0 w-full h-full object-cover transition-transform duration-1000 ease-out scale-110 ${isRestricted ? '' : 'group-hover/card:scale-100'}`}
            />
          )}
          {/* Dark gradient for text readability */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent opacity-95 transition-opacity duration-700" />
        </div>
      )}

      {/* Image Area */}
      <div className="h-[180px] sm:h-[220px] shrink-0 w-full overflow-hidden relative bg-slate-900">
        <img
          src={card.imageUrl}
          alt={card.title}
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover transition-transform duration-1000 ease-out ${isRestricted ? '' : 'group-hover/card:scale-110'}`}
        />
        {/* Sleek Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent mix-blend-multiply" />
      </div>

      {/* Content Area */}
      <div className="p-6 sm:p-7 md:p-8 flex-1 flex flex-col justify-between relative z-30 transition-all duration-500 bg-transparent">

        {/* Floating Icon */}
        <div className={`absolute -top-8 sm:-top-10 right-6 sm:right-8 h-14 w-14 sm:h-16 sm:w-16 bg-gradient-to-br ${card.gradient} rounded-xl shadow-xl flex items-center justify-center text-white ${isRestricted ? '' : 'group-hover/card:-translate-y-2 group-hover/card:scale-110 group-hover/card:rotate-6'} transition-all duration-500 z-10 border-4 border-white dark:border-[#0B1120]`}>
          {card.icon}
        </div>

        <div className="transition-all duration-500 relative z-10">
          <h3 className={`text-xl sm:text-2xl font-black text-slate-800 dark:text-white tracking-tight mb-2 sm:mb-3 transition-colors duration-300 ${isRestricted ? '' : 'group-hover/card:text-white'}`}>
            {card.title}
          </h3>
          <div className="transition-all duration-500">
            <p className={`text-sm font-semibold text-slate-500 dark:text-slate-400 leading-relaxed transition-colors duration-300 ${isRestricted ? '' : 'group-hover/card:text-slate-300'}`}>
              {card.description}
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-auto pt-6 transition-all duration-500">
          {isRestricted ? (
            <div className="w-full bg-slate-100 dark:bg-slate-800/50 text-slate-400 dark:text-slate-500 font-extrabold text-xs sm:text-sm py-3.5 sm:py-4 rounded-xl flex items-center justify-center gap-2 tracking-[0.15em] uppercase cursor-not-allowed">
              <Lock className="h-4 w-4" strokeWidth={2.5} />
              Locked
            </div>
          ) : (
            <div className={`w-full bg-gradient-to-r ${card.gradient} text-white font-black text-xs sm:text-sm py-3.5 sm:py-4 rounded-xl ${card.btnShadow} transition-all flex items-center justify-center tracking-[0.15em] uppercase ${isRestricted ? '' : `${card.btnShadowHover} group-hover/card:-translate-y-1`}`}>
              {card.btn}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={isInView ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{
        duration: 0.5,
        delay: index * 0.15,
        ease: [0.25, 0.46, 0.45, 0.94],
      }}
      style={{ willChange: "transform, opacity" }}
      className="h-full"
    >
      {isRestricted ? (
        <div className="flex w-full h-full cursor-not-allowed group/card">
          {cardContent}
        </div>
      ) : (
        <Link href={card.link} prefetch={false} className="outline-none flex w-full h-full group/card">
          {cardContent}
        </Link>
      )}
    </motion.div>
  );
}

// Mobile Card Component  
function MobileAnimatedCard({
  card,
  index,
  reduceMotion,
  isRestricted = false,
}: {
  card: FeaturedCardItem;
  index: number;
  reduceMotion: boolean;
  isRestricted?: boolean;
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });

  const cardContent = (
    <div className={`w-full bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl rounded-[1.5rem] p-5 sm:p-6 transition-all duration-300 overflow-hidden relative border-2 border-white/60 dark:border-slate-700/60 shadow-[0_4px_15px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_15px_rgba(0,0,0,0.3)] ${isRestricted ? 'grayscale opacity-50' : 'group-hover:-translate-y-1 group-active:translate-y-[2px] group-active:shadow-none'}`}>
      <div className="flex items-center gap-4">
        {/* Icon Section */}
        <div className={`bg-gradient-to-br ${card.gradient} h-14 w-14 rounded-xl flex items-center justify-center text-white shadow-lg shrink-0 ${isRestricted ? '' : 'group-hover:scale-105 group-hover:rotate-3'} transition-all duration-300 border border-white/20`}>
          {card.icon}
        </div>
        {/* Content */}
        <div className="min-w-0 flex-1">
          <h3 className={`font-black text-base text-slate-800 dark:text-white leading-tight transition-colors ${isRestricted ? '' : 'group-hover:text-red-600 dark:group-hover:text-orange-400'}`}>{card.title}</h3>
          <p className="text-[12px] font-semibold text-slate-500 dark:text-slate-400 leading-snug mt-1 transition-colors">{card.description}</p>
        </div>
      </div>
      {/* Full Width Mobile Button */}
      {isRestricted ? (
        <div className="mt-4 w-full bg-slate-300 dark:bg-slate-600 text-slate-500 dark:text-slate-400 font-extrabold text-xs py-3 rounded-xl flex items-center justify-center gap-2 tracking-wide uppercase cursor-not-allowed">
          <Lock className="h-3.5 w-3.5" strokeWidth={2.5} />
          Locked
        </div>
      ) : (
        <div className={`mt-4 w-full bg-gradient-to-r ${card.gradient} text-white font-black text-xs py-3 rounded-xl ${card.btnShadow} transition-all group-hover:-translate-y-0.5 ${card.btnShadowHover} group-active:translate-y-[3px] group-active:shadow-none flex items-center justify-center tracking-wide uppercase`}>
          {card.btn}
        </div>
      )}
    </div>
  );

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: -20 }}
      animate={isInView ? { opacity: 1, x: 0 } : {}}
      transition={{
        duration: 0.4,
        delay: index * 0.1,
        ease: "easeOut",
      }}
      style={{ willChange: "transform, opacity" }}
    >
      {isRestricted ? (
        <div className="block w-full cursor-not-allowed">
          {cardContent}
        </div>
      ) : (
        <Link href={card.link} prefetch={false} className="outline-none block w-full group">
          {cardContent}
        </Link>
      )}
    </motion.div>
  );
}

export function FeaturedCards({ serverUser }: { serverUser?: ServerUser | null } = {}) {
  const { user: clientUser, isLoading } = useAuth();
  const prefersReducedMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );
  const sectionRef = useRef(null);
  const isInView = useInView(sectionRef, { once: true, margin: "-60px" });

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const reduceMotion = Boolean(prefersReducedMotion || isMobile);

  if (isLoading) {
    return <FeaturedCardsSkeleton />;
  }

  // Helper to determine permissions from comma-separated role string
  const getPermissionsFromRoleString = (roleStr: string) => {
    const roles = (roleStr ?? "guest").split(",");
    const isAdmin = roles.includes("admin");
    const isProfessional = roles.includes("professional") || isAdmin;
    const isAdult = roles.includes("adult") || isProfessional;
    const isKid = roles.includes("kid") || isAdult;
    return {
      accessKids: isKid,
      accessAdult: isAdult,
      accessProfessional: isProfessional,
      isAdmin: isAdmin,
    };
  };

  // Use client user if available, otherwise reconstruct from serverUser
  const user = clientUser || (serverUser ? {
    ...serverUser,
    permissions: getPermissionsFromRoleString(serverUser.role)
  } as any : null);

  // Determine if a card is restricted (greyed out) for the current user
  const isCardRestricted = (card: FeaturedCardItem): boolean => {
    // Not logged in or admin — all cards accessible
    if (!user || user.permissions?.isAdmin) return false;

    return !user.permissions?.[card.requiredPermission];
  };

  // Always show all 3 cards
  const visibleCards = mockFeaturedCards;

  return (
    <div ref={sectionRef} className="max-w-7xl mx-auto px-4">
      {/* Section Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5 }}
        style={{ willChange: "transform, opacity" }}
        className="text-center mb-10 sm:mb-14"
      >
        <div className="inline-flex items-center gap-2 px-5 py-1.5 sm:py-2 rounded-full bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 font-black text-[10px] sm:text-xs uppercase tracking-[0.2em] border-2 border-red-200 dark:border-red-900/50 shadow-[0_3px_0_#fca5a5] dark:shadow-[0_3px_0_#7f1d1d] sm:shadow-[0_4px_0_#fca5a5] sm:dark:shadow-[0_4px_0_#7f1d1d] mb-6 select-none">
          <span>Choose Your Path</span>
        </div>
        <h2 className="text-3xl sm:text-5xl font-black text-slate-800 dark:text-white tracking-tight">
          Start Your <span className="text-red-500 drop-shadow-sm">Fire Safety</span> Journey
        </h2>
      </motion.div>

      {/* Render only active viewport layout so mobile never mounts hidden desktop card images */}
      {isMobile ? (
        <div className="space-y-3">
          {visibleCards.map((card, index) => (
            <MobileAnimatedCard
              key={card.id}
              card={card}
              index={index}
              reduceMotion={reduceMotion}
              isRestricted={isCardRestricted(card)}
            />
          ))}
        </div>
      ) : (
        <div
          className={`grid gap-6 w-full ${
            visibleCards.length === 1
              ? 'grid-cols-1 max-w-md mx-auto'
              : visibleCards.length === 2
                ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto'
          }`}
        >
          {visibleCards.map((card, index) => (
            <div
              key={card.id}
              className={
                visibleCards.length === 3 && index === 2
                  ? 'md:col-span-2 md:max-w-md md:mx-auto md:w-full lg:col-span-1 lg:max-w-none'
                  : 'w-full'
              }
            >
              <AnimatedFeaturedCard
                card={card}
                index={index}
                reduceMotion={reduceMotion}
                isBento={visibleCards.length >= 3}
                isRestricted={isCardRestricted(card)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
