"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform, useInView, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/Components/ui/button";
import { BinaryScrambleText } from "@/Components/Effects";
import { useSettings } from "@/lib/settings-context";
import { teamMembers, type TeamMember } from "@/lib/about-data";

function StaticTeamCard({ member }: { member: TeamMember }) {
    return (
        <div className="h-full w-full">
            <div className="group relative bg-white dark:bg-slate-800 rounded-[1.5rem] sm:rounded-[1.75rem] overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-2 border-2 border-slate-200 dark:border-slate-700 h-full flex flex-col transition-all duration-300">
                {/* Gradient Header */}
                <div className={`h-28 sm:h-32 bg-gradient-to-r ${member.color} relative overflow-hidden`}>
                    <div className="absolute inset-0 bg-black/20" />
                    <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/10 rounded-full" />
                    <div className="absolute top-4 left-4 w-12 h-12 bg-white/10 rounded-full" />
                </div>

                {/* Profile Image */}
                <div className="relative -mt-14 sm:-mt-16 flex justify-center">
                    <div className="relative p-1.5 bg-white dark:bg-slate-800 rounded-full shadow-xl">
                        <div className="absolute inset-0 bg-slate-400 rounded-full opacity-50 group-hover:opacity-75 transition-opacity" />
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
            </div>
        </div>
    );
}

// Mobile Touch Carousel + Tablet/Laptop Responsive Grid
function DeveloperTeamCarousel() {
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [activeIndex, setActiveIndex] = useState(0);

    const handleScroll = () => {
        if (!scrollContainerRef.current) return;
        const container = scrollContainerRef.current;
        const scrollPosition = container.scrollLeft;
        const cardWidth = container.offsetWidth * 0.82;
        const index = Math.round(scrollPosition / cardWidth);
        setActiveIndex(Math.min(Math.max(index, 0), teamMembers.length - 1));
    };

    const scrollToIndex = (index: number) => {
        if (!scrollContainerRef.current) return;
        const container = scrollContainerRef.current;
        const cardElements = container.children;
        if (cardElements[index]) {
            (cardElements[index] as HTMLElement).scrollIntoView({
                behavior: "smooth",
                block: "nearest",
                inline: "center",
            });
        }
        setActiveIndex(index);
    };

    return (
        <div className="w-full">
            <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8 overflow-x-auto sm:overflow-visible snap-x snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden pb-6 pt-1 -mx-4 sm:mx-0 px-4 sm:px-0"
            >
                {teamMembers.map((member, index) => (
                    <div
                        key={index}
                        className="w-[85vw] max-w-[320px] shrink-0 snap-center sm:w-auto sm:max-w-none sm:shrink sm:snap-align-none"
                    >
                        <StaticTeamCard member={member} />
                    </div>
                ))}
            </div>

            {/* Mobile Navigation Dots & Arrow Controls */}
            <div className="flex sm:hidden items-center justify-center gap-2 mt-2">
                <button
                    type="button"
                    onClick={() => scrollToIndex(Math.max(0, activeIndex - 1))}
                    disabled={activeIndex === 0}
                    className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-200 dark:border-slate-700 active:scale-95 transition-all shrink-0"
                    aria-label="Previous developer"
                >
                    <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1.5 flex-wrap justify-center max-w-[230px]">
                    {teamMembers.map((_, i) => (
                        <button
                            key={i}
                            type="button"
                            onClick={() => scrollToIndex(i)}
                            className={`h-2 rounded-full transition-all duration-300 ${
                                activeIndex === i
                                    ? "w-6 bg-[#d60000] dark:bg-red-500 shadow-sm"
                                    : "w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400"
                            }`}
                            aria-label={`Go to developer ${i + 1}`}
                        />
                    ))}
                </div>

                <button
                    type="button"
                    onClick={() => scrollToIndex(Math.min(teamMembers.length - 1, activeIndex + 1))}
                    disabled={activeIndex === teamMembers.length - 1}
                    className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:cursor-not-allowed border border-slate-200 dark:border-slate-700 active:scale-95 transition-all shrink-0"
                    aria-label="Next developer"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}

// 3D Curved Scroll Wheel Card (Wide Desktops > 1540px)
function CurvedWheelTeamCard({
    member,
    index,
    reduceMotion,
    progress,
    totalCards = teamMembers.length,
}: {
    member: TeamMember;
    index: number;
    reduceMotion: boolean;
    progress: any;
    totalCards?: number;
}) {
    const ref = useRef(null);
    const isInView = useInView(ref, { once: true, margin: "-50px" });
    const centerProgress = totalCards > 1 ? index / (totalCards - 1) : 0;
    const distance = useTransform(progress, (p: number) => (p - centerProgress) * (totalCards - 1));

    const inputRange = [-8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8];

    const cardY = useTransform(distance, inputRange, [
        2200, 1500, 1000, 650, 380, 190, 80, 20, 0,
        20, 80, 190, 380, 650, 1000, 1500, 2200,
    ]);

    const cardRotateZ = useTransform(distance, inputRange, [
        65, 55, 45, 36, 27, 19, 12, 6, 0,
        -6, -12, -19, -27, -36, -45, -55, -65,
    ]);

    const cardScale = useTransform(distance, inputRange, [
        0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 1.1,
        0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.6, 0.5,
    ]);

    const cardOpacity = useTransform(distance, inputRange, [
        0, 0, 0.1, 0.3, 0.6, 0.85, 0.95, 1, 1,
        1, 0.95, 0.85, 0.6, 0.3, 0.1, 0, 0,
    ]);

    return (
        <motion.div
            style={
                reduceMotion
                    ? {}
                    : {
                          y: cardY,
                          rotate: cardRotateZ,
                          scale: cardScale,
                          opacity: cardOpacity,
                          transformOrigin: "bottom center",
                      }
            }
            className="h-full w-full transform-gpu will-change-transform"
        >
            <motion.div
                ref={ref}
                initial={reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0 }}
                animate={reduceMotion ? { opacity: 1, y: 0 } : isInView ? { opacity: 1 } : {}}
                transition={{
                    duration: 0.5,
                    ease: "easeOut",
                    delay: reduceMotion ? index * 0.05 : 0,
                }}
                className="group relative bg-white dark:bg-slate-800 rounded-[1.5rem] sm:rounded-[1.75rem] overflow-hidden shadow-lg hover:shadow-2xl hover:-translate-y-2 border-2 border-slate-200 dark:border-slate-700 h-full flex flex-col transition-all duration-300"
            >
                <div className={`h-28 sm:h-32 bg-gradient-to-r ${member.color} relative overflow-hidden`}>
                    <div className="absolute inset-0 bg-black/20" />
                    <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/10 rounded-full" />
                    <div className="absolute top-4 left-4 w-12 h-12 bg-white/10 rounded-full" />
                </div>

                <div className="relative -mt-14 sm:-mt-16 flex justify-center">
                    <div className="relative p-1.5 bg-white dark:bg-slate-800 rounded-full shadow-xl">
                        <div className="absolute inset-0 bg-slate-400 rounded-full opacity-50 group-hover:opacity-75 transition-opacity" />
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

                <div className="p-5 sm:p-6 pt-3 sm:pt-4 text-center flex flex-col flex-1 gap-3">
                    <h3 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-white transition-colors">{member.name}</h3>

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
        </motion.div>
    );
}

export function MeetTheDevelopersSection() {
    const prefersReducedMotion = useReducedMotion();
    const { reduceMotion: settingsReduceMotion } = useSettings();
    const [isLaptopOrSmaller, setIsLaptopOrSmaller] = useState(false);
    const [devsReplay, setDevsReplay] = useState(0);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const laptopQuery = window.matchMedia("(max-width: 1540px)");
        const updateViewport = () => setIsLaptopOrSmaller(laptopQuery.matches);
        updateViewport();

        if (laptopQuery.addEventListener) {
            laptopQuery.addEventListener("change", updateViewport);
            return () => laptopQuery.removeEventListener("change", updateViewport);
        }
        laptopQuery.addListener(updateViewport);
        return () => laptopQuery.removeListener(updateViewport);
    }, []);

    const reduceMotion = Boolean(prefersReducedMotion || settingsReduceMotion);

    const teamRef = useRef<HTMLDivElement>(null);
    const carouselRef = useRef<HTMLDivElement>(null);
    const [carouselWidth, setCarouselWidth] = useState(0);

    useEffect(() => {
        const updateWidth = () => {
            if (carouselRef.current) {
                setCarouselWidth(Math.max(0, carouselRef.current.scrollWidth - document.documentElement.clientWidth));
            }
        };
        updateWidth();

        let observer: ResizeObserver | null = null;
        if (typeof ResizeObserver !== "undefined" && carouselRef.current) {
            observer = new ResizeObserver(updateWidth);
            observer.observe(carouselRef.current);
        }

        window.addEventListener("resize", updateWidth);
        return () => {
            window.removeEventListener("resize", updateWidth);
            observer?.disconnect();
        };
    }, [isLaptopOrSmaller, reduceMotion]);

    const { scrollYProgress: teamEnterProgress } = useScroll({
        target: teamRef,
        offset: ["start end", "start center"],
    });
    const patternOpacity = useTransform(teamEnterProgress, [0, 1], [0, 1]);

    const { scrollYProgress: horizontalScrollProgress } = useScroll({
        target: teamRef,
        offset: ["start 72px", "end end"],
    });
    const carouselProgress = useTransform(horizontalScrollProgress, [0.05, 0.85], [0, 1]);
    const teamX = useTransform(carouselProgress, [0, 1], [0, -carouselWidth]);

    if (reduceMotion || isLaptopOrSmaller) {
        return (
            <div id="meet-the-developers" className="w-full scroll-mt-20">
                <section className="py-10 sm:py-12 lg:py-14 bg-white dark:bg-slate-950 text-slate-900 dark:text-white relative overflow-hidden transition-colors duration-500">
                    <div className="absolute inset-0 pointer-events-none z-[0] bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]" />

                    <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="text-center mb-8 sm:mb-10 shrink-0 w-full">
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
                        </div>

                        <DeveloperTeamCarousel />
                    </div>
                </section>
            </div>
        );
    }

    return (
        <div ref={teamRef} id="meet-the-developers" className="w-full overflow-x-clip scroll-mt-16">
            <section className="bg-transparent relative h-[400vh]">
                <div className="w-full relative z-10 sticky top-0 h-screen flex flex-col justify-start pt-[60px] sm:pt-[80px] overflow-hidden">
                    <motion.div
                        className="absolute inset-0 pointer-events-none z-[-1] bg-white dark:bg-slate-950 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px]"
                        style={{ opacity: patternOpacity }}
                    />
                    <motion.div
                        className="text-center mb-10 sm:mb-16 shrink-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full"
                        initial={{ opacity: 0, y: 40 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.7 }}
                    >
                        <div className="mb-6 flex justify-center">
                            <button
                                type="button"
                                onClick={() => setDevsReplay((prev) => prev + 1)}
                                title="Click to re-scramble developer binary!"
                                className="bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 font-black text-[10px] sm:text-xs uppercase tracking-[0.2em] px-5 py-1.5 sm:py-2 rounded-full inline-flex items-center border-2 border-red-200 dark:border-red-900/50 shadow-[0_3px_0_#fca5a5] dark:shadow-[0_3px_0_#7f1d1d] sm:shadow-[0_4px_0_#fca5a5] sm:dark:shadow-[0_4px_0_#7f1d1d] select-none hover:-translate-y-0.5 hover:shadow-[0_5px_0_#fca5a5] dark:hover:shadow-[0_5px_0_#7f1d1d] hover:bg-red-50 dark:hover:bg-slate-800 active:translate-y-1 active:shadow-none transition-all duration-150 cursor-pointer"
                            >
                                The Research Team
                            </button>
                        </div>
                        <h2 className="text-4xl sm:text-5xl font-black text-slate-800 dark:text-white mb-4 transition-colors">
                            <BinaryScrambleText
                                text="Meet the Developers"
                                replayTrigger={devsReplay}
                                hoverToScramble={true}
                            />
                        </h2>
                        <p className="text-slate-600 dark:text-slate-400 font-medium max-w-2xl mx-auto text-lg transition-colors">
                            Computer Science researchers majoring in Intelligent Systems who designed and developed SafeScape and SafeScape 2.0.
                        </p>
                    </motion.div>

                    <div className="flex w-full items-center relative py-10 -my-10">
                        <motion.div
                            ref={carouselRef}
                            style={{ x: teamX }}
                            className="flex gap-6 sm:gap-8 px-[calc(50vw_-_150px)] sm:px-[calc(50vw_-_190px)] py-10 w-max perspective-[1000px]"
                        >
                            {teamMembers.map((member, index) => (
                                <div key={index} className="w-[300px] sm:w-[380px] shrink-0 h-[420px]">
                                    <CurvedWheelTeamCard
                                        member={member}
                                        index={index}
                                        reduceMotion={reduceMotion}
                                        progress={carouselProgress}
                                        totalCards={teamMembers.length}
                                    />
                                </div>
                            ))}
                        </motion.div>
                    </div>
                </div>
            </section>
        </div>
    );
}
