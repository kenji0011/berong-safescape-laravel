"use client";

import { Navigation } from "@/Components/navigation";
import { Footer } from "@/Components/footer";
import { Head, Link } from '@inertiajs/react';
import { useRef, useState, useEffect } from "react";
import { motion, useInView, AnimatePresence } from "motion/react";
import { useSettings } from "@/lib/settings-context";
import {
    Flame,
    GraduationCap,
    Shield,
    ChevronLeft,
    ChevronRight,
    Maximize2,
    X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/Components/ui/button";
import { FireExtinguishedText, BinaryScrambleText, SplashCursor } from "@/Components/Effects";
import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/Components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import {
    teamMembers,
    platformFeatures,
    firefighterSlides,
    type TeamMember,
    type PlatformFeature,
} from "@/lib/about-data";

// Animated Feature Card Component (shared tokens with LandingAboutSection)
function FeatureCard({
    feature,
    index,
    reduceMotion,
}: {
    feature: PlatformFeature;
    index: number;
    reduceMotion: boolean;
}) {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: "-80px" });

    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 20 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{
                opacity: { duration: 0.45, delay: index * 0.08 },
                y: { duration: 0.45, delay: index * 0.08 },
            }}
            whileHover={reduceMotion ? {} : {
                scale: 1.03,
                y: -8,
                transition: { type: "spring", stiffness: 400, damping: 25 },
            }}
            className="group bg-white dark:bg-slate-800 rounded-[1.75rem] sm:rounded-[2rem] p-6 sm:p-7 md:p-8 shadow-[0_6px_0_#991b1b] sm:shadow-[0_8px_0_#991b1b] dark:shadow-[0_6px_0_#0f172a] sm:dark:shadow-[0_8px_0_#0f172a] hover:shadow-[0_10px_0_#7f1d1d] sm:hover:shadow-[0_12px_0_#7f1d1d] dark:hover:shadow-[0_10px_0_#000] border-[3px] border-white dark:border-slate-700 relative overflow-hidden h-full flex flex-col justify-between gap-4"
        >
            <div className={`absolute -top-10 -right-10 w-24 h-24 ${feature.color.split(' ')[0]} opacity-10 rounded-full group-hover:scale-150 transition-transform duration-700`} />

            <div className={`${feature.color} w-14 h-14 sm:w-16 sm:h-16 rounded-xl flex items-center justify-center mb-2 group-hover:rotate-6 transition-transform duration-300 shadow-inner border-2 border-white/50 shrink-0`}>
                <feature.icon className="w-7 h-7 sm:w-8 sm:h-8 text-white drop-shadow-sm" strokeWidth={2.5} />
            </div>

            <div className="flex-1 flex flex-col justify-between gap-2">
                <h3 className="text-lg sm:text-2xl font-black text-slate-800 dark:text-white tracking-tight transition-colors">{feature.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-bold leading-relaxed transition-colors">{feature.description}</p>
            </div>
        </motion.div>
    );
}

// Animated Team Card Component
function TeamCard({ member, index }: { member: TeamMember; index: number }) {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: "-50px" });

    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 16 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{
                duration: 0.4,
                ease: "easeOut",
                delay: (index % 3) * 0.08,
            }}
            className="group relative bg-white dark:bg-slate-800 rounded-[1.5rem] sm:rounded-[1.75rem] overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300 border-2 border-slate-200 dark:border-slate-700 h-full flex flex-col"
        >
            {/* Gradient Header */}
            <div className={`h-28 sm:h-32 bg-gradient-to-r ${member.color} relative overflow-hidden`}>
                <div className="absolute inset-0 bg-black/20" />
                <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/10 rounded-full" />
                <div className="absolute top-4 left-4 w-12 h-12 bg-white/10 rounded-full" />
            </div>

            {/* Profile Image */}
            <div className="relative -mt-14 sm:-mt-16 flex justify-center">
                <div className="relative p-1.5 bg-white dark:bg-slate-800 rounded-full shadow-xl">
                    <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full border-4 border-white dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900 shadow-xl">
                        <img
                            src={member.image}
                            alt={member.name}
                            loading="lazy"
                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-110"
                        />
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="p-5 sm:p-6 pt-3 sm:pt-4 text-center flex flex-col flex-1 gap-3">
                <h3 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-white transition-colors">{member.name}</h3>

                {/* Roles */}
                <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 mb-2 flex-grow content-start min-h-[60px]">
                    {member.roles.map((role, roleIndex) => (
                        <span
                            key={roleIndex}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-700/80 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 h-fit transition-colors"
                        >
                            {member.roleIcons[roleIndex] && (
                                <span className="w-3 h-3">
                                    {(() => {
                                        const Icon = member.roleIcons[roleIndex];
                                        return <Icon className="w-3 h-3" />;
                                    })()}
                                </span>
                            )}
                            {role}
                        </span>
                    ))}
                </div>

                {/* Social Links — only rendered when member has real profile URLs */}
                {member.socials.length > 0 && (
                    <div className="flex justify-center gap-3 pt-3 border-t border-slate-100 dark:border-slate-700/60 mt-auto transition-colors">
                        {member.socials.map((social, socialIndex) => (
                            <a
                                key={socialIndex}
                                href={social.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${member.name} ${social.label}`}
                                className="group/social"
                            >
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl dark:bg-slate-700 dark:border-slate-600 hover:bg-red-600 hover:text-white hover:border-red-600 transition-all duration-300 group-hover/social:scale-110"
                                >
                                    <social.icon className="w-4 h-4 sm:w-5 sm:h-5" />
                                </Button>
                            </a>
                        ))}
                    </div>
                )}
            </div>
        </motion.div>
    );
}

// Partnership Card Component (matches LandingAboutSection light/dark surface)
function PartnershipCard({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: "-80px" });

    return (
        <motion.div
            ref={ref}
            initial={{ opacity: 0, y: 16 }}
            animate={isInView ? { opacity: 1, y: 0 } : {}}
            transition={{
                duration: 0.45,
                ease: "easeOut",
                delay: delay * 0.1,
            }}
            className="bg-white dark:bg-slate-900 rounded-[1.75rem] sm:rounded-[2rem] p-6 sm:p-7 md:p-8 border-2 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300 h-full flex flex-col justify-between gap-4 relative overflow-hidden group/partner text-slate-800 dark:text-white shadow-md"
        >
            <div className="absolute -inset-[1px] bg-gradient-to-r from-yellow-500/0 via-yellow-500/20 to-yellow-500/0 opacity-0 group-hover/partner:opacity-100 transition-opacity duration-500 rounded-[1.75rem] sm:rounded-[2rem] pointer-events-none" />
            <div className="relative z-10 flex flex-col justify-between flex-1 h-full gap-4">{children}</div>
        </motion.div>
    );
}

export default function AboutPage() {
    const { reduceMotion } = useSettings();
    const [carouselApi, setCarouselApi] = useState<CarouselApi>();
    const [currentSlide, setCurrentSlide] = useState(0);
    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const [isBerongFlipped, setIsBerongFlipped] = useState(false);
    const [heroesReplay, setHeroesReplay] = useState(0);
    const [devsReplay, setDevsReplay] = useState(0);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const check = () => setIsMobile(window.innerWidth < 640);
        check();
        window.addEventListener("resize", check);
        return () => window.removeEventListener("resize", check);
    }, []);

    useEffect(() => {
        if (isLightboxOpen) {
            document.documentElement.classList.add('lightbox-open');
        } else {
            document.documentElement.classList.remove('lightbox-open');
        }
        return () => {
            document.documentElement.classList.remove('lightbox-open');
        };
    }, [isLightboxOpen]);

    useEffect(() => {
        if (!carouselApi) return;
        setCurrentSlide(carouselApi.selectedScrollSnap());
        carouselApi.on("select", () => {
            setCurrentSlide(carouselApi.selectedScrollSnap());
        });
    }, [carouselApi]);

    const nextSlide = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (carouselApi) {
            carouselApi.scrollNext();
        } else {
            setCurrentSlide((prev) => (prev + 1) % firefighterSlides.length);
        }
    };

    const prevSlide = (e?: React.MouseEvent) => {
        e?.stopPropagation();
        if (carouselApi) {
            carouselApi.scrollPrev();
        } else {
            setCurrentSlide((prev) => (prev - 1 + firefighterSlides.length) % firefighterSlides.length);
        }
    };

    return (
        <>
            <Head title="About SafeScape" />
            <div className="min-h-screen flex flex-col">
                <Navigation />
                {!reduceMotion && !isMobile && <SplashCursor />}

                <main className="flex-grow overflow-x-clip">
                    {/* Hero Section */}
                    <section className="relative bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-[#0B1120] pt-[108px] pb-12 sm:pt-[140px] sm:pb-20 overflow-hidden transition-colors duration-500">
                        {/* Subtle Radial Wash */}
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(239,68,68,0.08),transparent_50%),radial-gradient(ellipse_at_bottom_right,rgba(249,115,22,0.08),transparent_50%)] dark:bg-[radial-gradient(ellipse_at_top_left,rgba(239,68,68,0.16),transparent_50%),radial-gradient(ellipse_at_bottom_right,rgba(249,115,22,0.12),transparent_50%)] pointer-events-none" />

                        {/* Dot Pattern */}
                        <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.04] pointer-events-none">
                            <div className="absolute inset-0" style={{
                                backgroundImage: `radial-gradient(circle at 2px 2px, currentColor 1px, transparent 0)`,
                                backgroundSize: "32px 32px",
                            }} />
                        </div>

                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                            <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-16 max-w-6xl mx-auto">
                                {/* Berong Mascot - Interactive Coin Flip */}
                                <div className="flex-shrink-0">
                                    <div
                                        className="relative w-48 h-48 sm:w-72 sm:h-72 lg:w-[340px] lg:h-[340px] cursor-pointer select-none touch-manipulation"
                                        style={{ perspective: 1200 }}
                                        onMouseEnter={(e) => {
                                            if ((e.nativeEvent as any)?.pointerType === 'touch') return;
                                            if (typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                                                setIsBerongFlipped(true);
                                            }
                                        }}
                                        onMouseLeave={(e) => {
                                            if ((e.nativeEvent as any)?.pointerType === 'touch') return;
                                            if (typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                                                setIsBerongFlipped(false);
                                            }
                                        }}
                                        onClick={() => setIsBerongFlipped(prev => !prev)}
                                        role="button"
                                        tabIndex={0}
                                        aria-label="Flip Berong Logo"
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                setIsBerongFlipped(prev => !prev);
                                            }
                                        }}
                                    >
                                        <motion.div
                                            className="relative w-full h-full pointer-events-none"
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={reduceMotion || isMobile ? { opacity: 1, scale: 1, y: 0 } : {
                                                opacity: 1,
                                                scale: 1,
                                                y: [-8, 8, -8],
                                            }}
                                            transition={reduceMotion || isMobile ? { duration: 0.5 } : {
                                                opacity: { duration: 0.5 },
                                                scale: { duration: 0.5 },
                                                y: { duration: 4, repeat: Infinity, ease: "easeInOut" },
                                            }}
                                        >
                                            <div
                                                className={`relative w-full h-full transition-transform duration-700 ease-out ${
                                                    isBerongFlipped ? '[transform:rotateY(180deg)]' : '[transform:rotateY(0deg)]'
                                                }`}
                                                style={{ transformStyle: "preserve-3d" }}
                                            >
                                                <div
                                                    className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none"
                                                    style={{
                                                        backfaceVisibility: "hidden",
                                                        WebkitBackfaceVisibility: "hidden",
                                                    }}
                                                >
                                                    <img
                                                        src="/berong-official-logo.webp"
                                                        alt="Berong's E-Learning - Official Logo"
                                                        className="w-full h-full object-contain drop-shadow-[0_20px_25px_rgba(0,0,0,0.28)] rounded-full select-none"
                                                    />
                                                </div>

                                                <div
                                                    className="absolute inset-0 w-full h-full flex items-center justify-center pointer-events-none"
                                                    style={{
                                                        backfaceVisibility: "hidden",
                                                        WebkitBackfaceVisibility: "hidden",
                                                        transform: "rotateY(180deg)",
                                                    }}
                                                >
                                                    <img
                                                        src="/berong_mascot.webp"
                                                        alt="Berong Mascot Waving"
                                                        className="w-full h-full object-contain drop-shadow-[0_20px_25px_rgba(0,0,0,0.28)] select-none"
                                                    />
                                                </div>
                                            </div>
                                        </motion.div>
                                    </div>
                                </div>

                                {/* Hero Content */}
                                <div className="text-center lg:text-left flex-grow max-w-2xl">
                                    <motion.div
                                        initial={{ opacity: 0, y: 16 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.4 }}
                                        className="mb-4 flex justify-center lg:justify-start"
                                    >
                                        <span className="bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 font-black text-[10px] sm:text-xs uppercase tracking-[0.2em] px-5 py-1.5 sm:py-2 rounded-full inline-flex items-center border-2 border-red-200 dark:border-red-900/50 shadow-[0_3px_0_#fca5a5] dark:shadow-[0_3px_0_#7f1d1d] sm:shadow-[0_4px_0_#fca5a5] sm:dark:shadow-[0_4px_0_#7f1d1d] select-none">
                                            About SafeScape
                                        </span>
                                    </motion.div>

                                    <motion.h1
                                        className="text-4xl sm:text-5xl xl:text-6xl font-black mb-2 sm:mb-3 leading-tight text-slate-900 dark:text-white tracking-tight transition-colors"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.4, delay: 0.05 }}
                                    >
                                        Meet <span className="text-red-500 drop-shadow-sm">Berong</span>
                                    </motion.h1>

                                    <motion.p
                                        className="text-lg sm:text-2xl xl:text-3xl font-extrabold mb-4 sm:mb-5 text-orange-500 tracking-tight"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.4, delay: 0.1 }}
                                    >
                                        Your Fire Safety Companion
                                    </motion.p>

                                    <motion.p
                                        className="text-sm sm:text-lg text-slate-600 dark:text-slate-300 font-medium leading-relaxed px-2 sm:px-0 transition-colors"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.4, delay: 0.15 }}
                                    >
                                        <strong className="text-slate-900 dark:text-white font-bold">SafeScape</strong>, locally known as <strong className="text-slate-900 dark:text-white font-bold">&quot;Berong E-Learning&quot;</strong>, is named after the official mascot of the Bureau of Fire Protection.
                                        Berong represents our commitment to making fire safety education accessible, engaging, and effective for every Filipino.
                                    </motion.p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Platform Overview Section */}
                    <section className="py-12 sm:py-16 bg-red-600 dark:bg-[#0B1120] text-white relative overflow-hidden border-y border-transparent dark:border-slate-800/80 transition-colors duration-500">
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(239,68,68,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(249,115,22,0.12),transparent_55%)] pointer-events-none hidden dark:block" />

                        <div className="absolute inset-0 opacity-10 dark:opacity-5 pointer-events-none">
                            <div className="absolute inset-0" style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                            }} />
                        </div>

                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                            <motion.div
                                className="text-center mb-10 sm:mb-14"
                                initial={{ opacity: 0, y: 24 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.55 }}
                            >
                                <h2 className="text-3xl sm:text-5xl xl:text-6xl font-black text-white mb-4 sm:mb-5 drop-shadow-lg uppercase tracking-tight italic">
                                    What is <span className="text-yellow-400 drop-shadow-[0_4px_0_#b45309]">SafeScape 2.0</span>?
                                </h2>
                                <p className="text-white font-bold max-w-2xl mx-auto text-sm sm:text-xl px-4 leading-relaxed opacity-95">
                                    A comprehensive fire safety education platform designed to empower communities with knowledge and skills.
                                </p>
                            </motion.div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                                {platformFeatures.map((feature, index) => (
                                    <FeatureCard key={index} feature={feature} index={index} reduceMotion={reduceMotion} />
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Partnership Section (unified tokens with LandingAboutSection) */}
                    <section className="py-12 sm:py-16 lg:py-20 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white relative overflow-hidden transition-colors duration-500">
                        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(239,68,68,0.07),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgba(234,179,8,0.07),transparent_50%)] pointer-events-none" />

                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                            <motion.div
                                className="text-center mb-8 sm:mb-12"
                                initial={{ opacity: 0, y: 24 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.55 }}
                            >
                                <div className="mb-4 flex justify-center">
                                    <span className="bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-400 font-black text-[10px] sm:text-xs uppercase tracking-[0.2em] px-5 py-1.5 sm:py-2 rounded-full inline-flex items-center border-2 border-amber-200 dark:border-amber-900/50 shadow-[0_3px_0_#fcd34d] dark:shadow-[0_3px_0_#78350f] sm:shadow-[0_4px_0_#fcd34d] sm:dark:shadow-[0_4px_0_#78350f] select-none">
                                        Collaborative Initiative
                                    </span>
                                </div>
                                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black mb-3 sm:mb-4">
                                    LSPU &amp; BFP Sta. Cruz Partnership
                                </h2>
                                <p className="text-slate-600 dark:text-slate-300 font-medium max-w-4xl mx-auto text-sm sm:text-base lg:text-lg leading-relaxed px-2 sm:px-0">
                                    SafeScape is a collaborative research initiative between the <strong className="text-slate-900 dark:text-white">College of Computer Studies (CCS)</strong> at
                                    <strong className="text-slate-900 dark:text-white"> Laguna State Polytechnic University (LSPU) — Santa Cruz Campus</strong> and the
                                    <strong className="text-slate-900 dark:text-white"> Bureau of Fire Protection (BFP) Santa Cruz</strong>. This partnership was formalized through a
                                    Memorandum of Agreement to address local fire safety challenges by leveraging advanced digital technologies.
                                </p>
                            </motion.div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
                                {/* LSPU Card */}
                                <PartnershipCard delay={0}>
                                    <div className="flex items-center gap-3 sm:gap-4 mb-2">
                                        <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0">
                                            <img
                                                src="/lspu-logo.webp"
                                                alt="LSPU Logo"
                                                loading="lazy"
                                                className="absolute inset-0 w-full h-full object-contain"
                                            />
                                        </div>
                                        <div>
                                            <h3 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-white">LSPU - Santa Cruz Campus</h3>
                                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">College of Computer Studies</p>
                                        </div>
                                    </div>
                                    <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed mb-4">
                                        The university provided technological expertise in AI, machine learning, and software development.
                                        Computer Science researchers majoring in Intelligent Systems designed and developed the platform under academic supervision.
                                    </p>
                                    <div className="bg-slate-100 dark:bg-white/5 rounded-xl p-4 border border-slate-200 dark:border-white/10 mt-auto">
                                        <div className="flex items-center gap-3">
                                            <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-600 dark:text-yellow-400 shrink-0" />
                                            <div>
                                                <p className="text-yellow-600 dark:text-yellow-400 font-semibold text-xs">Project Initiation &amp; Thesis Adviser</p>
                                                <p className="text-slate-800 dark:text-white font-semibold text-sm sm:text-base">Dr. Mia V. Villarica, DIT</p>
                                                <p className="text-slate-500 dark:text-slate-400 text-xs">CCS Dean, LSPU Santa Cruz</p>
                                            </div>
                                        </div>
                                    </div>
                                </PartnershipCard>

                                {/* BFP Card */}
                                <PartnershipCard delay={1}>
                                    <div className="flex items-center gap-3 sm:gap-4 mb-2">
                                        <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex-shrink-0">
                                            <img
                                                src="/bfp-logo.webp"
                                                alt="BFP Logo"
                                                loading="lazy"
                                                className="absolute inset-0 w-full h-full object-contain"
                                            />
                                        </div>
                                        <div>
                                            <h3 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-white">BFP Santa Cruz Fire Station</h3>
                                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Bureau of Fire Protection</p>
                                        </div>
                                    </div>
                                    <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed mb-4">
                                        BFP Santa Cruz reached out to LSPU-CCS to find innovative ways to enhance community fire preparedness.
                                        They provided the official knowledge base, including manuals and protocols, used to train the Berong AI chatbot and develop educational modules.
                                    </p>
                                    <div className="bg-slate-100 dark:bg-white/5 rounded-xl p-4 border border-slate-200 dark:border-white/10 mt-auto">
                                        <div className="flex items-center gap-3">
                                            <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-600 dark:text-yellow-400 shrink-0" />
                                            <div>
                                                <p className="text-yellow-600 dark:text-yellow-400 font-semibold text-xs">Project Initiator &amp; Guide</p>
                                                <p className="text-slate-800 dark:text-white font-semibold text-sm sm:text-base">FSINSP Cesar A. Morfe Jr.</p>
                                                <p className="text-slate-500 dark:text-slate-400 text-xs leading-tight">Initiated the partnership and provided constant guidance</p>
                                            </div>
                                        </div>
                                    </div>
                                </PartnershipCard>
                            </div>
                        </div>
                    </section>

                    {/* Meet Your Firefighters Section */}
                    <section className="py-12 sm:py-16 bg-gradient-to-br from-orange-600 to-red-700 dark:from-orange-900 dark:to-red-950 text-white relative overflow-hidden transition-colors duration-500">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-col items-center">
                            <motion.div
                                className="text-center mb-8 sm:mb-10"
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.5 }}
                            >
                                <div className="mb-4 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={() => setHeroesReplay((prev) => prev + 1)}
                                        title="Click to reignite & extinguish flames!"
                                        className="bg-yellow-400 text-yellow-950 font-black text-[10px] sm:text-xs uppercase tracking-[0.2em] px-5 py-1.5 sm:py-2 rounded-full inline-flex items-center border-2 border-white/90 shadow-[0_3px_0_#b45309] sm:shadow-[0_4px_0_#b45309] select-none hover:-translate-y-0.5 hover:shadow-[0_5px_0_#b45309] hover:bg-yellow-300 active:translate-y-1 active:shadow-none transition-all duration-150 cursor-pointer"
                                    >
                                        Our Heroes
                                    </button>
                                </div>
                                <FireExtinguishedText
                                    text="Meet Your Firefighters"
                                    className="text-3xl sm:text-4xl lg:text-5xl font-black mb-3 drop-shadow-md"
                                    replayTrigger={heroesReplay}
                                />
                                <p className="text-orange-100 font-medium max-w-2xl mx-auto text-sm sm:text-base leading-relaxed opacity-90">
                                    The brave men and women of BFP Santa Cruz dedicated to keeping our community safe.
                                </p>
                            </motion.div>

                            <motion.div
                                className="w-full max-w-5xl relative group/slide"
                                initial={{ opacity: 0, y: 24 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.55 }}
                            >
                                <Carousel
                                    setApi={setCarouselApi}
                                    opts={{ loop: true }}
                                    plugins={[
                                        Autoplay({
                                            delay: 5000,
                                            stopOnInteraction: false,
                                        }),
                                    ]}
                                    className="w-full"
                                >
                                    <CarouselContent>
                                        {firefighterSlides.map((slide, index) => (
                                            <CarouselItem key={index}>
                                                <div
                                                    className="w-full aspect-[4/3] xs:aspect-[16/10] sm:aspect-video bg-slate-900 rounded-[1.5rem] sm:rounded-[2.25rem] border border-white/20 dark:border-slate-800 overflow-hidden relative shadow-2xl cursor-pointer select-none"
                                                    onClick={() => {
                                                        setCurrentSlide(index);
                                                        setIsLightboxOpen(true);
                                                    }}
                                                >
                                                    <div className="absolute inset-0 w-full h-full overflow-hidden bg-slate-950 rounded-[1.5rem] sm:rounded-[2.25rem]">
                                                        <img
                                                            src={slide.image}
                                                            alt={slide.title}
                                                            loading="lazy"
                                                            decoding="async"
                                                            className="w-full h-full object-cover select-none rounded-[1.5rem] sm:rounded-[2.25rem] transition-transform duration-700 ease-out group-hover/slide:scale-105"
                                                        />
                                                    </div>

                                                    <div className="absolute inset-0 bg-gradient-to-t from-gray-950/90 via-gray-950/40 to-transparent flex flex-col justify-end items-start p-5 pb-7 sm:p-10 sm:pb-12 md:p-12 md:pb-14 pointer-events-none rounded-[1.5rem] sm:rounded-[2.25rem]">
                                                        <div className="relative z-10 text-white w-full max-w-3xl pointer-events-auto">
                                                            <h3 className="text-xl sm:text-3xl md:text-4xl font-black mb-1.5 sm:mb-2 drop-shadow-2xl tracking-tight leading-tight">
                                                                {slide.title}
                                                            </h3>
                                                            <p className="text-xs sm:text-base md:text-lg font-medium text-gray-200 drop-shadow-md leading-relaxed hidden sm:block">
                                                                {slide.description}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
                                                        <div className="opacity-0 group-hover/slide:opacity-100 translate-y-4 group-hover/slide:translate-y-0 transition-all duration-300 bg-slate-900/90 backdrop-blur-md text-white font-bold px-4 py-2 sm:px-6 sm:py-3 rounded-xl flex items-center gap-2 shadow-2xl border border-slate-700/50 text-xs sm:text-sm">
                                                            <Maximize2 className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} />
                                                            Click to expand
                                                        </div>
                                                    </div>
                                                </div>
                                            </CarouselItem>
                                        ))}
                                    </CarouselContent>

                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            carouselApi?.scrollPrev();
                                        }}
                                        className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-11 sm:h-11 flex items-center justify-center rounded-full bg-white text-slate-900 shadow-xl hover:bg-slate-100 hover:scale-110 active:scale-95 transition-all z-20 cursor-pointer"
                                        aria-label="Previous slide"
                                    >
                                        <ChevronLeft className="w-4 h-4 sm:w-6 sm:h-6" strokeWidth={2.5} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            carouselApi?.scrollNext();
                                        }}
                                        className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-11 sm:h-11 flex items-center justify-center rounded-full bg-white text-slate-900 shadow-xl hover:bg-slate-100 hover:scale-110 active:scale-95 transition-all z-20 cursor-pointer"
                                        aria-label="Next slide"
                                    >
                                        <ChevronRight className="w-4 h-4 sm:w-6 sm:h-6" strokeWidth={2.5} />
                                    </button>

                                    <div className="absolute bottom-3.5 right-5 sm:bottom-6 sm:right-8 flex items-center gap-1.5 sm:gap-2 z-20 pointer-events-auto">
                                        {firefighterSlides.map((_, index) => (
                                            <button
                                                key={index}
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    carouselApi?.scrollTo(index);
                                                }}
                                                className={cn(
                                                    "h-1.5 sm:h-2 rounded-full transition-all duration-300 cursor-pointer",
                                                    currentSlide === index
                                                        ? "w-6 sm:w-8 bg-yellow-400"
                                                        : "w-1.5 sm:w-2.5 bg-white/50 hover:bg-white/80"
                                                )}
                                                aria-label={`Go to slide ${index + 1}`}
                                            />
                                        ))}
                                    </div>
                                </Carousel>
                            </motion.div>
                        </div>

                        {/* Lightbox / Click-to-Expand Modal */}
                        <AnimatePresence>
                            {isLightboxOpen && (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-md flex items-center justify-center p-3 sm:p-10 select-none"
                                    onClick={() => setIsLightboxOpen(false)}
                                >
                                    <button
                                        type="button"
                                        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-[210] w-10 h-10 sm:w-12 sm:h-12 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full flex items-center justify-center text-white transition-all active:scale-95 hover:scale-105"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setIsLightboxOpen(false);
                                        }}
                                        aria-label="Close fullscreen view"
                                    >
                                        <X className="w-5 h-5 sm:w-6 sm:h-6" />
                                    </button>

                                    <div className="relative max-w-7xl max-h-[85dvh] w-full h-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                                        <motion.img
                                            key={currentSlide}
                                            src={firefighterSlides[currentSlide].image}
                                            alt={firefighterSlides[currentSlide].title}
                                            className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl border border-white/10"
                                            initial={{ scale: 0.95, opacity: 0 }}
                                            animate={{ scale: 1, opacity: 1 }}
                                            exit={{ scale: 0.95, opacity: 0 }}
                                            transition={{ duration: 0.3 }}
                                        />

                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                prevSlide(e);
                                            }}
                                            className="absolute left-2 sm:left-4 w-10 h-10 sm:w-14 sm:h-14 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-all active:scale-90 hover:scale-105 z-20"
                                            aria-label="Previous image"
                                        >
                                            <ChevronLeft className="w-5 h-5 sm:w-8 sm:h-8" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                nextSlide(e);
                                            }}
                                            className="absolute right-2 sm:right-4 w-10 h-10 sm:w-14 sm:h-14 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-all active:scale-90 hover:scale-105 z-20"
                                            aria-label="Next image"
                                        >
                                            <ChevronRight className="w-5 h-5 sm:w-8 sm:h-8" />
                                        </button>

                                        <div className="absolute -bottom-8 sm:-bottom-10 inset-x-0 text-center text-slate-300 font-semibold text-xs sm:text-sm px-4 truncate pointer-events-none">
                                            {currentSlide + 1} / {firefighterSlides.length} — {firefighterSlides[currentSlide].title}
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </section>

                    {/* Research Team Section */}
                    <section className="py-16 sm:py-20 bg-white dark:bg-slate-950 transition-colors duration-500 relative">
                        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]" />

                        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                            <motion.div
                                className="text-center mb-12"
                                initial={{ opacity: 0, y: 24 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.55 }}
                            >
                                <div className="mb-5 flex justify-center">
                                    <button
                                        type="button"
                                        onClick={() => setDevsReplay((prev) => prev + 1)}
                                        title="Click to re-scramble developer binary!"
                                        className="bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 font-black text-[10px] sm:text-xs uppercase tracking-[0.2em] px-5 py-1.5 sm:py-2 rounded-full inline-flex items-center border-2 border-red-200 dark:border-red-900/50 shadow-[0_3px_0_#fca5a5] dark:shadow-[0_3px_0_#7f1d1d] sm:shadow-[0_4px_0_#fca5a5] sm:dark:shadow-[0_4px_0_#7f1d1d] select-none hover:-translate-y-0.5 hover:shadow-[0_5px_0_#fca5a5] dark:hover:shadow-[0_5px_0_#7f1d1d] hover:bg-red-50 dark:hover:bg-slate-800 active:translate-y-1 active:shadow-none transition-all duration-150 cursor-pointer"
                                    >
                                        The Research Team
                                    </button>
                                </div>
                                <h2 className="text-3xl sm:text-5xl font-black text-slate-800 dark:text-white mb-4 transition-colors">
                                    <BinaryScrambleText
                                        text="Meet the Developers"
                                        replayTrigger={devsReplay}
                                        hoverToScramble={true}
                                    />
                                </h2>
                                <p className="text-slate-600 dark:text-slate-400 font-medium max-w-2xl mx-auto text-base sm:text-lg transition-colors">
                                    Computer Science researchers majoring in Intelligent Systems who designed and developed SafeScape and SafeScape 2.0.
                                </p>
                            </motion.div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                                {teamMembers.map((member, index) => (
                                    <TeamCard key={index} member={member} index={index} />
                                ))}
                            </div>
                        </div>
                    </section>

                    {/* Call to Action */}
                    <section className="py-14 sm:py-20 bg-gradient-to-br from-red-600 to-orange-600 dark:from-red-950 dark:to-slate-900 text-white transition-colors duration-500">
                        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center mx-auto mb-6 shadow-lg">
                                <Flame className="w-9 h-9 text-yellow-300" />
                            </div>
                            <motion.h2
                                className="text-3xl sm:text-4xl font-black mb-4 tracking-tight"
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.45 }}
                            >
                                Ready to Learn Fire Safety?
                            </motion.h2>
                            <motion.p
                                className="text-base sm:text-xl text-white/90 mb-8 max-w-2xl mx-auto font-medium leading-relaxed"
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.45, delay: 0.1 }}
                            >
                                Build practical fire prevention and emergency response skills for your home, school, and community with Berong.
                            </motion.p>
                            <motion.div
                                className="flex flex-col sm:flex-row gap-4 sm:gap-6 justify-center items-center"
                                initial={{ opacity: 0, y: 16 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.45, delay: 0.15 }}
                            >
                                <Link href="/">
                                    <Button size="lg" className="bg-yellow-400 hover:bg-yellow-300 text-red-700 font-black px-8 sm:px-10 py-6 text-base sm:text-lg rounded-full border-[3px] border-white shadow-[0_5px_0_#b45309] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none transition-all uppercase tracking-wider">
                                        Explore Platform
                                    </Button>
                                </Link>
                                <Link href="/login">
                                    <Button size="lg" className="bg-orange-600 hover:bg-orange-500 text-white font-black px-8 sm:px-10 py-6 text-base sm:text-lg rounded-full border-[3px] border-white shadow-[0_5px_0_#9a3412] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none transition-all uppercase tracking-wider">
                                        Create Account
                                    </Button>
                                </Link>
                            </motion.div>
                        </div>
                    </section>
                </main>

                <Footer />
            </div>
        </>
    );
}
