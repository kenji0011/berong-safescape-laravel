/**
 * BFP Berong SafeScape - Interactive Fire Safety E-Learning Platform
 * Copyright (c) 2026 Bureau of Fire Protection - Sta. Cruz Fire Station, Laguna.
 * All Rights Reserved.
 *
 * Component: Navigation Bar & Assistive Technology Accessibility Engine
 */

"use client"

import { Link, usePage, router } from '@inertiajs/react';
import { useState, useEffect, useRef } from "react"
import { useAuth } from "@/lib/auth-context"
import { playSound } from '@/lib/audio'
import { useSettings } from "@/lib/settings-context"
import { Button } from "@/Components/ui/button"
import { LogOut, User, Menu, X, Home, Users, Briefcase, Baby, Shield, Info, Settings, ChevronDown, ArrowRight, Clock, Sliders, BookOpen, Eye, Focus, Type, Zap, Sun, Moon, ZoomIn, Volume2, Gamepad2, Music, BellRing, MessageCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { NotificationPopover } from "@/Components/ui/notification-popover"
import { SettingsPanel } from "@/Components/settings-panel"
import { Slider } from "@/Components/ui/slider"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/Components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/Components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/Components/ui/select"

function TimeDisplay({ mobile = false }: { mobile?: boolean }) {
  const [currentTime, setCurrentTime] = useState<string>("")

  useEffect(() => {
    const updateTime = () => {
        const date = new Date()
        const timeStr = date.toLocaleString('en-US', {
          timeZone: 'Asia/Manila',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        })
        const dateStr = date.toLocaleString('en-US', {
          timeZone: 'Asia/Manila',
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
        setCurrentTime(`${dateStr} • ${timeStr}`)
    }
    updateTime()
    const interval = setInterval(updateTime, 60000)
    return () => clearInterval(interval)
  }, [])

  if (mobile) {
    return (
      <p className="text-slate-600 dark:text-slate-300 text-[11px] leading-relaxed drop-shadow-sm font-medium transition-colors">
        {currentTime.split(' • ')[0] || 'Loading date...'} <br/> {currentTime.split(' • ')[1] || '...'}
      </p>
    )
  }

  return (
    <div className="flex items-center gap-1.5 opacity-90">
      <Clock className="h-3 w-3 text-yellow-400" strokeWidth={3} />
      <p className="text-white text-[10px] font-bold uppercase tracking-wider drop-shadow-sm whitespace-nowrap">
        {currentTime || "Loading..."}
      </p>
    </div>
  )
}

export function Navigation() {
  const { user, logout, isAuthenticated } = useAuth()
  const { url } = usePage();
  const isDashboard = url === '/';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileNotificationOpen, setMobileNotificationOpen] = useState(false)

  const handleToggleMobileMenu = () => {
    setMobileMenuOpen(prev => {
      const next = !prev;
      if (next) {
        setMobileNotificationOpen(false);
      }
      return next;
    });
  };

  const handleMobileNotificationChange = (open: boolean) => {
    setMobileNotificationOpen(open);
    if (open) {
      setMobileMenuOpen(false);
    }
  };
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [showAccessibilityModal, setShowAccessibilityModal] = useState(false)
  const [isNavigatingToProfile, setIsNavigatingToProfile] = useState(false)

  const handleProfileClick = (e: React.MouseEvent) => {
    playSound('/sounds/click.mp3', 'general')
    setMobileMenuOpen(false)

    if (!document.startViewTransition) {
      router.visit('/profile')
      return
    }

    e.preventDefault()
    setIsNavigatingToProfile(true)
    requestAnimationFrame(() => {
      document.startViewTransition(() => {
        return new Promise<void>((resolve) => {
          router.visit('/profile', {
            onFinish: () => {
              setIsNavigatingToProfile(false)
              resolve()
            },
          })
        })
      })
    })
  }

  const {
    reduceMotion,
    toggleReduceMotion,
    textSize,
    setTextSize,
    isDarkMode,
    toggleDarkMode,
    dyslexiaFont,
    toggleDyslexiaFont,
    focusMode,
    toggleFocusMode,
    colorBlindness,
    setColorBlindness,
    magnifyingMouse,
    toggleMagnifyingMouse,
    chatbotEnabled,
    toggleChatbotEnabled,
    generalVolume,
    setGeneralVolume,
    gamesVolume,
    setGamesVolume,
    musicVolume,
    setMusicVolume,
    notificationVolume,
    setNotificationVolume
  } = useSettings()

  // Local state for smooth slider dragging without triggering context re-renders constantly
  const [localGeneral, setLocalGeneral] = useState(generalVolume)
  const [localGames, setLocalGames] = useState(gamesVolume)
  const [localMusic, setLocalMusic] = useState(musicVolume)
  const [localNotification, setLocalNotification] = useState(notificationVolume)

  // Sync with context if it changes from outside
  useEffect(() => { setLocalGeneral(generalVolume) }, [generalVolume])
  useEffect(() => { setLocalGames(gamesVolume) }, [gamesVolume])
  useEffect(() => { setLocalMusic(musicVolume) }, [musicVolume])
  useEffect(() => { setLocalNotification(notificationVolume) }, [notificationVolume])

  const accessibleItems = [];
  if (user?.permissions?.accessProfessional) accessibleItems.push({ name: 'PROFESSIONAL', href: '/professional', active: url.startsWith('/professional') });
  if (user?.permissions?.accessAdult) accessibleItems.push({ name: 'ADULTS', href: '/adult', active: url.startsWith('/adult') });
  if (user?.permissions?.accessKids) accessibleItems.push({ name: 'KIDS', href: '/kids', active: url.startsWith('/kids') });
  if (user?.permissions?.isAdmin) accessibleItems.push({ name: 'ADMIN', href: '/admin', active: url.startsWith('/admin') });
  const [isMeetDevsInView, setIsMeetDevsInView] = useState(false);
  const [isAssessmentInView, setIsAssessmentInView] = useState(false);
  const [isScrollingDown, setIsScrollingDown] = useState(false);
  const lastScrollY = useRef(0);

  useEffect(() => {
    lastScrollY.current = window.scrollY;
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.innerHeight + window.scrollY;
      const bodyHeight = document.documentElement.scrollHeight;
      const currentScrollY = window.scrollY;
      
      // Show navbar if at the top
      if (currentScrollY <= 20) {
        setIsScrollingDown(false);
        lastScrollY.current = currentScrollY;
      } else if (currentScrollY > lastScrollY.current) {
        // Scrolling down - immediately hide
        setIsScrollingDown(true);
        lastScrollY.current = currentScrollY;
      } else if (currentScrollY < lastScrollY.current - 50) {
        // Scrolled up by at least 50px since the last reference point
        setIsScrollingDown(false);
        lastScrollY.current = currentScrollY;
      }

      // Hide if 'Meet the Developers' section is taking up the screen
      const meetDevsSection = document.getElementById('meet-the-developers');
      if (meetDevsSection) {
        const rect = meetDevsSection.getBoundingClientRect();
        // Trigger when section top enters upper viewport area and bottom is visible
        if (rect.top < 350 && rect.bottom > 100) {
          setIsMeetDevsInView(true);
        } else {
          setIsMeetDevsInView(false);
        }
      } else {
        setIsMeetDevsInView(false);
      }

      // Automatically show navbar when at Final Assessment
      const assessmentSection = document.getElementById('final-assessment');
      if (assessmentSection) {
        const rect = assessmentSection.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.8 && rect.bottom > 0) {
          setIsAssessmentInView(true);
        } else {
          setIsAssessmentInView(false);
        }
      } else {
        setIsAssessmentInView(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll(); // Initial check

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Sync nav-hidden & meet-devs-in-view classes for floating action elements to hide in developers section
  useEffect(() => {
    if (((isScrollingDown && !isAssessmentInView) || isMeetDevsInView)) {
      document.documentElement.classList.add('nav-hidden');
    } else {
      document.documentElement.classList.remove('nav-hidden');
    }
    
    if (isMeetDevsInView) {
      document.documentElement.classList.add('meet-devs-in-view');
    } else {
      document.documentElement.classList.remove('meet-devs-in-view');
    }

    // Cleanup on unmount
    return () => {
      document.documentElement.classList.remove('nav-hidden');
      document.documentElement.classList.remove('meet-devs-in-view');
    };
  }, [isScrollingDown, isAssessmentInView, isMeetDevsInView]);


  return (
    <>


      <nav className={cn(
        "fixed left-1/2 top-4 sm:top-6 z-[80] transition-all duration-300 ease-out h-16 sm:h-[4.5rem] flex items-center rounded-full bg-gradient-to-r from-red-600 to-orange-500 dark:from-red-800 dark:to-orange-700 border border-white/20 dark:border-red-600/20 shadow-xl shadow-red-900/30 w-[95vw] lg:w-[92vw] xl:w-full max-w-6xl",
        ((isScrollingDown && !isAssessmentInView) || isMeetDevsInView) ? "-translate-y-[150%] -translate-x-1/2 opacity-0 pointer-events-none" : "translate-y-0 -translate-x-1/2 opacity-100"
      )}>


      {/* Content Layer - Full opacity */}
      <div className="relative z-10 w-full px-4 sm:px-6 py-2.5 sm:py-3">
        <div className="flex items-center justify-between w-full relative">

          {/* LEFT SECTION: Logo + Branding */}
          <div className="flex items-center justify-start min-w-0 z-10">
              <Link href="/" className="flex items-center gap-1.5 sm:gap-3 md:hover:opacity-90 transition-opacity cursor-pointer">
                {/* Logos */}
                <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                  <img
                    src="/bfp-logo.webp"
                    alt="Bureau of Fire Protection Logo"
                    width={48}
                    height={48}
                    className="rounded-full bg-white p-0.5 object-contain shadow-md w-9 h-9 sm:w-10 sm:h-10 md:w-12 md:h-12"
                  />
                  <img
                    src="/berong-official-logo.webp"
                    alt="Berong E-Learning Logo"
                    width={48}
                    height={48}
                    className="rounded-full object-cover shadow-md w-9 h-9 sm:w-10 sm:h-10 md:w-12 md:h-12 border-2 border-yellow-400/50"
                  />
                </div>

                {/* Branding - Compact on mobile */}
                <div className="min-w-0 shrink flex flex-col justify-center">
                  <p className="text-white font-extrabold text-[13px] leading-tight sm:text-[15px] whitespace-nowrap">Berong E-Learning</p>
                  <p className="text-yellow-300 font-bold leading-tight text-[0.65rem] sm:text-xs hidden sm:block truncate">
                    Fire Safety Education Platform
                  </p>
                </div>
              </Link>
            </div>

            {/* CENTER SECTION: Navigation Links - Desktop (True Dead-Center) */}
            <div className="hidden lg:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 xl:gap-6 px-2 z-20 pointer-events-auto">
              <Link 
                href="/" 
                className={isDashboard 
                  ? "font-extrabold text-sm tracking-wide uppercase px-4 xl:px-5 py-1.5 rounded-full border-[3px] border-white dark:border-slate-200 bg-yellow-400 text-black shadow-[0_4px_0_#b45309] md:hover:-translate-y-0.5 md:hover:shadow-[0_6px_0_#b45309] active:translate-y-1 active:shadow-none transition-none"
                  : "font-extrabold text-sm tracking-wide uppercase text-white md:hover:text-yellow-200 transition-none drop-shadow-sm py-1.5 px-2 xl:px-3 whitespace-nowrap"
                }
              >
                DASHBOARD
              </Link>
              
              {isAuthenticated && accessibleItems.length === 1 ? (
                <Link
                  href={accessibleItems[0].href}
                  className={accessibleItems[0].active
                    ? "font-extrabold text-sm tracking-wide uppercase px-4 xl:px-5 py-1.5 rounded-full border-[3px] border-white dark:border-slate-200 bg-yellow-400 text-black shadow-[0_4px_0_#b45309] md:hover:-translate-y-0.5 md:hover:shadow-[0_6px_0_#b45309] active:translate-y-1 active:shadow-none transition-none flex items-center gap-1.5 whitespace-nowrap outline-none" 
                    : "font-extrabold text-sm tracking-wide uppercase text-white md:hover:text-yellow-200 transition-none drop-shadow-sm py-1.5 px-2 xl:px-3 flex items-center gap-1.5 whitespace-nowrap outline-none cursor-pointer"
                  }
                >
                  {accessibleItems[0].name}
                </Link>
              ) : isAuthenticated && accessibleItems.length > 1 && (
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger 
                    className={cn(
                      "font-extrabold text-sm tracking-wide uppercase flex items-center gap-1.5 outline-none cursor-pointer group transition-all duration-200 active:scale-95",
                      (!isDashboard && url !== '/login' && url !== '/register' && url !== '/about' && url !== '/profile')
                        ? "px-4 xl:px-5 py-1.5 rounded-full border-[3px] border-white dark:border-slate-200 bg-yellow-400 text-black shadow-[0_4px_0_#b45309] data-[state=closed]:md:hover:-translate-y-0.5 data-[state=closed]:md:hover:shadow-[0_6px_0_#b45309] active:translate-y-1 active:shadow-none data-[state=open]:translate-y-1 data-[state=open]:shadow-none" 
                        : "text-white md:hover:text-yellow-200 data-[state=open]:text-yellow-400 drop-shadow-sm py-1.5 px-2 xl:px-3 whitespace-nowrap"
                    )}
                  >
                    {url.startsWith('/professional') ? 'PROFESSIONAL' :
                     url.startsWith('/adult') ? 'ADULTS' :
                     url.startsWith('/kids') ? 'KIDS' :
                     url.startsWith('/admin') ? 'ADMIN' : 'MENU'}
                    <ChevronDown 
                      className={cn(
                        "h-4 w-4 font-bold transition-transform duration-300 ease-in-out group-data-[state=open]:rotate-180",
                        (!isDashboard && url !== '/login' && url !== '/register' && url !== '/about' && url !== '/profile')
                          ? "text-black"
                          : "text-white group-data-[state=open]:text-yellow-400"
                      )} 
                      strokeWidth={3} 
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-2 border-slate-200/80 dark:border-slate-800 shadow-[0_12px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.4)] rounded-[18px] p-1.5 z-[100] transition-colors animate-ios-popover-center" sideOffset={12} align="center">
                    {user?.permissions.accessProfessional && (
                      <Link href="/professional" className="block w-full">
                        <DropdownMenuItem className="cursor-pointer font-bold rounded-lg py-2.5 px-3 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-slate-100 dark:focus:bg-slate-800 transition-colors">
                          <span className={url.startsWith('/professional') ? "text-yellow-600" : "text-slate-700 dark:text-slate-300"}>PROFESSIONAL</span>
                          {url.startsWith('/professional') && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-sm" />}
                        </DropdownMenuItem>
                      </Link>
                    )}
                    {user?.permissions.accessAdult && (
                      <Link href="/adult" className="block w-full">
                        <DropdownMenuItem className="cursor-pointer font-bold rounded-lg py-2.5 px-3 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-slate-100 dark:focus:bg-slate-800 transition-colors">
                          <span className={url.startsWith('/adult') ? "text-yellow-600" : "text-slate-700 dark:text-slate-300"}>ADULTS</span>
                          {url.startsWith('/adult') && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-sm" />}
                        </DropdownMenuItem>
                      </Link>
                    )}
                    {user?.permissions.accessKids && (
                      <Link href="/kids" className="block w-full">
                        <DropdownMenuItem className="cursor-pointer font-bold rounded-lg py-2.5 px-3 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-slate-100 dark:focus:bg-slate-800 transition-colors">
                          <span className={url.startsWith('/kids') ? "text-yellow-600" : "text-slate-700 dark:text-slate-300"}>KIDS</span>
                          {url.startsWith('/kids') && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-sm" />}
                        </DropdownMenuItem>
                      </Link>
                    )}
                    {user?.permissions?.isAdmin && (
                      <Link href="/admin" className="block w-full">
                        <DropdownMenuItem className="cursor-pointer font-bold rounded-lg py-2.5 px-3 flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-slate-100 dark:focus:bg-slate-800 transition-colors">
                          <span className={url.startsWith('/admin') ? "text-yellow-600" : "text-slate-700 dark:text-slate-300"}>ADMIN PANEL</span>
                          {url.startsWith('/admin') && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-sm" />}
                        </DropdownMenuItem>
                      </Link>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>

            {/* RIGHT SECTION: Time + User Info + Icon Buttons */}
            <div className="flex items-center justify-end gap-2 sm:gap-3 z-10 ml-auto">
              {/* Time + User Info Column - Now Stacked Vertical */}
              <div className="hidden xl:flex flex-col items-end justify-center min-w-0">
                <TimeDisplay />
                {isAuthenticated && (
                  <div className="flex flex-col items-end whitespace-nowrap mt-0.5">
                    <p className="text-white font-extrabold text-sm leading-none drop-shadow-sm">{user?.name || 'User'}</p>
                  </div>
                )}
              </div>

              {/* Notification Bell - visible on sm+ (tablet and desktop) */}
              {isAuthenticated && (
                <div className="hidden sm:flex relative group items-center">
                  <NotificationPopover />
                  <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/90 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-[9999] pointer-events-none">
                    Notifications
                  </span>
                </div>
              )}

              {/* Profile & Settings - Only visible on desktop (lg+) */}
              {isAuthenticated ? (
                <div className="hidden lg:flex items-center gap-3">
                  <div className="relative group flex items-center">
                    <Link 
                      href="/profile" 
                      onClick={handleProfileClick}
                      onMouseEnter={() => { import('../Pages/Profile').catch(() => {}) }}
                      onTouchStart={() => { import('../Pages/Profile').catch(() => {}) }}
                      style={{
                        viewTransitionName: isNavigatingToProfile ? 'profile-avatar-morph' : 'none'
                      }}
                      className="flex items-center justify-center p-0 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-[#facc15] border-[3px] border-white text-slate-900 shadow-[0_4px_0_#ca8a04] hover:-translate-y-0.5 hover:shadow-[0_6px_0_#ca8a04] active:translate-y-1 active:scale-90 active:shadow-none transition-all duration-200 active:duration-75 outline-none cursor-pointer"
                    >
                      <User className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />
                    </Link>
                    <span className="absolute top-full mt-2 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/90 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-[9999] pointer-events-none">
                      Profile
                    </span>
                  </div>

                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger
                      className="flex items-center justify-center p-0 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-[#e11d48] border-[3px] border-white text-white shadow-[0_4px_0_#9f1239] data-[state=closed]:md:hover:-translate-y-0.5 data-[state=closed]:md:hover:shadow-[0_6px_0_#9f1239] active:translate-y-1 active:scale-90 active:shadow-none data-[state=open]:translate-y-1 data-[state=open]:shadow-none dark:data-[state=open]:shadow-none transition-all duration-200 active:duration-75 outline-none cursor-pointer group"
                    >
                      <Settings className="h-5 w-5 sm:h-6 sm:w-6 transition-transform duration-300 group-hover:rotate-45" strokeWidth={2.5} />
                    </DropdownMenuTrigger>
                    
                    <DropdownMenuContent className="w-56 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-2 border-slate-200/80 dark:border-slate-800 shadow-[0_12px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.4)] rounded-[18px] p-0 z-[100] transition-colors relative !overflow-visible animate-ios-popover" align="end" sideOffset={12} style={{ overflow: 'visible' }}>
                      {/* Caret pointing up */}
                      <div className="absolute -top-[10px] right-4 w-4 h-4 bg-white/95 dark:bg-slate-900/95 border-t-2 border-l-2 border-slate-200/80 dark:border-slate-800 rotate-45 rounded-tl-[2px] z-[1] pointer-events-none" />
                      
                      {/* Inner wrapper to match notification popover behavior */}
                      <div className="rounded-[calc(18px-2px)] overflow-hidden w-full h-full relative z-10 bg-transparent p-1.5">
                        <div className="px-2 py-1.5 mb-1 border-b border-slate-100 dark:border-slate-800 transition-colors">
                          <p className="text-sm font-semibold text-slate-800 dark:text-white transition-colors">Menu Options</p>
                        </div>

                        {/* Accessibility Settings Modal Trigger */}
                        <DropdownMenuItem 
                          onClick={(e) => { e.preventDefault(); setShowAccessibilityModal(true); }}
                          className="cursor-pointer font-bold rounded-lg py-2.5 px-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 focus:bg-slate-50 dark:focus:bg-slate-800 transition-colors group"
                        >
                          <span className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                            <Sliders className="h-4 w-4 text-emerald-500 group-hover:text-emerald-600 transition-colors" strokeWidth={2.5} />
                            Accessibility Center
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                        </DropdownMenuItem>
                        
                        <div className="h-[1px] bg-slate-100 dark:bg-slate-800 my-1 transition-colors" />

                        {/* About Link */}
                        <Link href="/about" className="block w-full outline-none">
                          <DropdownMenuItem className="cursor-pointer font-bold rounded-lg py-2.5 px-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 focus:bg-slate-50 dark:focus:bg-slate-800 transition-colors group">
                            <span className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                              <Info className="h-4 w-4 text-blue-500 group-hover:text-blue-600 transition-colors" />
                              About Platform
                            </span>
                          </DropdownMenuItem>
                        </Link>

                        <div className="h-[1px] bg-slate-100 dark:bg-slate-800 my-1 transition-colors" />

                        {/* Logout Button */}
                        <DropdownMenuItem 
                          onClick={(e) => { e.preventDefault(); setShowLogoutConfirm(true); }}
                          className="cursor-pointer font-bold rounded-lg py-2.5 px-3 flex items-center justify-between hover:bg-red-50 dark:hover:bg-red-950/30 focus:bg-red-50 dark:focus:bg-red-950/30 transition-colors group"
                        >
                          <span className="flex items-center gap-2 text-sm text-red-600 font-bold">
                            <LogOut className="h-4 w-4 transition-transform group-hover:-translate-x-1" strokeWidth={2.5} />
                            Log Out
                          </span>
                        </DropdownMenuItem>
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ) : (
                <div className="hidden lg:flex items-center gap-3">
                  <Link href="/login" className="bg-yellow-400 border-[3px] border-white text-red-600 font-extrabold px-6 py-1.5 rounded-full shadow-[0_4px_0_#b45309] md:hover:-translate-y-0.5 md:hover:shadow-[0_6px_0_#b45309] active:translate-y-1 active:shadow-none transition-all duration-200 active:duration-75 text-sm tracking-wide">
                    Sign In
                  </Link>
                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger
                      className="flex items-center justify-center p-0 h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-[#e11d48] border-[3px] border-white text-white shadow-[0_4px_0_#9f1239] data-[state=closed]:md:hover:-translate-y-0.5 data-[state=closed]:md:hover:shadow-[0_6px_0_#9f1239] active:translate-y-1 active:scale-90 active:shadow-none data-[state=open]:translate-y-1 data-[state=open]:shadow-none dark:data-[state=open]:shadow-none transition-all duration-200 active:duration-75 outline-none cursor-pointer group"
                    >
                      <Settings className="h-5 w-5 sm:h-6 sm:w-6 transition-transform duration-300 group-hover:rotate-45" strokeWidth={2.5} />
                    </DropdownMenuTrigger>
                    
                    <DropdownMenuContent className="w-56 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-2 border-slate-200/80 dark:border-slate-800 shadow-[0_12px_40px_rgba(0,0,0,0.15)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.4)] rounded-[18px] p-0 z-[100] transition-colors relative !overflow-visible animate-ios-popover" align="end" sideOffset={12} style={{ overflow: 'visible' }}>
                      {/* Caret pointing up */}
                      <div className="absolute -top-[10px] right-4 w-4 h-4 bg-white/95 dark:bg-slate-900/95 border-t-2 border-l-2 border-slate-200/80 dark:border-slate-800 rotate-45 rounded-tl-[2px] z-[1] pointer-events-none" />
                      
                      {/* Inner wrapper to match notification popover behavior */}
                      <div className="rounded-[calc(18px-2px)] overflow-hidden w-full h-full relative z-10 bg-transparent p-1.5">
                        <div className="px-2 py-1.5 mb-1 border-b border-slate-100 dark:border-slate-800">
                          <p className="text-sm font-semibold text-slate-800 dark:text-white transition-colors">Menu Options</p>
                        </div>

                        {/* Accessibility Settings Modal Trigger */}
                        <DropdownMenuItem 
                          onClick={(e) => { e.preventDefault(); setShowAccessibilityModal(true); }}
                          className="cursor-pointer font-bold rounded-lg py-2.5 px-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 focus:bg-slate-50 dark:focus:bg-slate-800 transition-colors group"
                        >
                          <span className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                            <Sliders className="h-4 w-4 text-emerald-500 group-hover:text-emerald-600 transition-colors" strokeWidth={2.5} />
                            Accessibility Center
                          </span>
                          <ArrowRight className="h-3.5 w-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                        </DropdownMenuItem>

                        <div className="h-[1px] bg-slate-100 dark:bg-slate-800 my-1 transition-colors" />

                        {/* About Link */}
                        <Link href="/about" className="block w-full outline-none">
                          <DropdownMenuItem className="cursor-pointer font-bold rounded-lg py-2.5 px-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800 focus:bg-slate-50 dark:focus:bg-slate-800 transition-colors group">
                            <span className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                              <Info className="h-4 w-4 text-blue-500 group-hover:text-blue-600 transition-colors" />
                              About Platform
                            </span>
                          </DropdownMenuItem>
                        </Link>
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}

              {/* Notification bell for small mobile only (below sm) */}
              {isAuthenticated && (
                <div className="sm:hidden relative flex items-center justify-center">
                  <NotificationPopover
                    isOpen={mobileNotificationOpen}
                    onOpenChange={handleMobileNotificationChange}
                  />
                </div>
              )}

              {/* Mobile & Tablet Sign In Button - visible below lg when not authenticated */}
              {!isAuthenticated && (
                <Link href="/login" className="lg:hidden bg-yellow-400 border-[3px] border-white text-red-700 font-extrabold px-4 sm:px-5 py-1.5 rounded-full shadow-[0_4px_0_#b45309] md:hover:-translate-y-0.5 md:hover:shadow-[0_6px_0_#b45309] active:translate-y-1 active:shadow-none transition-all duration-200 active:duration-75 text-xs sm:text-sm tracking-wide shrink-0 whitespace-nowrap">
                  Sign In
                </Link>
              )}

              {/* Mobile Menu Button - More prominent */}
              <button
                type="button"
                aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-menu"
                className={`lg:hidden flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-[14px] shrink-0 transition-all duration-200 active:scale-90 outline-none bg-yellow-400 border-[3px] border-white text-slate-900 ${
                  mobileMenuOpen 
                    ? "translate-y-1 shadow-[0_0px_0_#b45309]" 
                    : "shadow-[0_4px_0_#b45309] md:hover:-translate-y-0.5 md:hover:shadow-[0_6px_0_#b45309] active:translate-y-1 active:shadow-[0_0px_0_#b45309]"
                }`}
                onClick={handleToggleMobileMenu}
              >
                {mobileMenuOpen ? <X className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={3} /> : <Menu className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.5} />}
              </button>
            </div>
          </div>

        {/* Mobile Navigation Menu Overlay Card */}
        <div
          id="mobile-nav-menu"
          data-open={mobileMenuOpen}
          className="lg:hidden absolute top-[calc(100%+8px)] left-4 right-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[1.5rem] shadow-[0_16px_50px_rgba(0,0,0,0.18)] dark:shadow-[0_16px_50px_rgba(0,0,0,0.5)] z-[100] border-2 border-slate-200/80 dark:border-slate-800 mobile-nav-spring"
        >
          {/* Caret pointing up to the hamburger */}
          <div className="absolute -top-2.5 right-3 w-5 h-5 bg-white/95 dark:bg-slate-900/95 rotate-45 rounded-[3px] z-[-1] border-l-2 border-t-2 border-slate-200/80 dark:border-slate-800 pointer-events-none"></div>
          
          <div className="max-h-[calc(100dvh-112px)] overflow-y-auto py-3 flex flex-col scrollbar-thin scrollbar-thumb-slate-200 dark:scrollbar-thumb-slate-800 scrollbar-track-transparent">
            <Link
              href="/"
              className={`flex items-center gap-4 px-6 py-3.5 font-bold text-[0.9375rem] transition-colors ${url === '/' ? 'text-yellow-600 dark:text-yellow-400 bg-slate-100 dark:bg-slate-800' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Home className="h-5 w-5 shrink-0" strokeWidth={2.5} />
              <span className="flex-1">Dashboard</span>
              {url === '/' && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_8px_#facc15]" />}
            </Link>

            <Link
              href="/about"
              className={`flex items-center gap-4 px-6 py-3.5 font-bold text-[15px] transition-colors ${url === '/about' ? 'text-yellow-600 dark:text-yellow-400 bg-slate-100 dark:bg-slate-800' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Info className="h-5 w-5 shrink-0" strokeWidth={2.5} />
              <span className="flex-1">About</span>
              {url === '/about' && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_8px_#facc15]" />}
            </Link>

            {isAuthenticated && user?.permissions.accessProfessional && (
              <Link
                href="/professional"
                className={`flex items-center gap-4 px-6 py-3.5 font-bold text-[15px] transition-colors ${url.startsWith('/professional') ? 'text-yellow-600 dark:text-yellow-400 bg-slate-100 dark:bg-slate-800' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <Briefcase className="h-5 w-5 shrink-0" strokeWidth={2.5} />
                <span className="flex-1">Professional</span>
                {url.startsWith('/professional') && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_8px_#facc15]" />}
              </Link>
            )}

            {isAuthenticated && user?.permissions.accessAdult && (
              <Link
                href="/adult"
                className={`flex items-center gap-4 px-6 py-3.5 font-bold text-[15px] transition-colors ${url.startsWith('/adult') ? 'text-yellow-600 dark:text-yellow-400 bg-slate-100 dark:bg-slate-800' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <User className="h-5 w-5 shrink-0" strokeWidth={2.5} />
                <span className="flex-1">Adults</span>
                {url.startsWith('/adult') && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_8px_#facc15]" />}
              </Link>
            )}

            {isAuthenticated && user?.permissions.accessKids && (
              <Link
                href="/kids"
                className={`flex items-center gap-4 px-6 py-3.5 font-bold text-[15px] transition-colors ${url.startsWith('/kids') ? 'text-yellow-600 dark:text-yellow-400 bg-slate-100 dark:bg-slate-800' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <Baby className="h-5 w-5 shrink-0" strokeWidth={2.5} />
                <span className="flex-1">Kids</span>
                {url.startsWith('/kids') && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_8px_#facc15]" />}
              </Link>
            )}

            {isAuthenticated && user?.permissions?.isAdmin && (
              <Link
                href="/admin"
                className={`flex items-center gap-4 px-6 py-3.5 font-bold text-[0.9375rem] transition-colors ${url.startsWith('/admin') ? 'text-yellow-600 dark:text-yellow-400 bg-slate-100 dark:bg-slate-800' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <Shield className="h-5 w-5 shrink-0" strokeWidth={2.5} />
                <span className="flex-1">Admin</span>
                {url.startsWith('/admin') && <div className="h-2 w-2 rounded-full bg-yellow-400 shadow-[0_0_8px_#facc15]" />}
              </Link>
            )}

            {/* DateTime Divider */}
            <div className="h-[1px] bg-slate-200 dark:bg-slate-800 w-full my-2"></div>
            
            <div className="px-6 py-2">
              <TimeDisplay mobile />
            </div>

            {/* Accessibility Settings link for all mobile users */}
            <button
              onClick={() => {
                setMobileMenuOpen(false)
                setShowAccessibilityModal(true)
              }}
              className="flex items-center gap-4 px-6 py-3.5 font-bold text-[0.9375rem] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors w-full text-left outline-none"
            >
              <Sliders className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" strokeWidth={2.5} />
              <span className="flex-1">Accessibility Settings</span>
              <ArrowRight className="h-4 w-4 text-slate-400 shrink-0" />
            </button>

            {/* Mobile User Info or Guest Sign In */}
            {!isAuthenticated ? (
              <>
                <div className="h-[1px] bg-slate-200 dark:bg-slate-800 w-full my-2"></div>
                <div className="px-6 py-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 w-full py-3 rounded-xl bg-yellow-400 border-[2px] border-white text-red-700 font-extrabold text-sm shadow-[0_3px_0_#b45309] active:translate-y-0.5 active:shadow-none transition-all"
                  >
                    Sign In to SafeScape
                    <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                  </Link>
                </div>
              </>
            ) : (
              <>
                <div className="h-[1px] bg-slate-200 dark:bg-slate-800 w-full my-2"></div>
                
                <div className="flex items-center justify-between px-6 py-3 pb-2">
                  <div className="flex items-center gap-2.5">
                    <Link 
                      href="/profile" 
                      onClick={handleProfileClick}
                      onMouseEnter={() => { import('../Pages/Profile').catch(() => {}) }}
                      onTouchStart={() => { import('../Pages/Profile').catch(() => {}) }}
                      className="outline-none"
                    >
                      <div 
                        style={{
                          viewTransitionName: isNavigatingToProfile ? 'profile-avatar-morph' : 'none'
                        }}
                        className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-yellow-400 border-[3px] border-white flex items-center justify-center shadow-[0_3px_0_#b45309] md:hover:-translate-y-0.5 md:hover:shadow-[0_4px_0_#b45309] active:translate-y-0.5 active:shadow-[0_0px_0_#b45309] transition-all cursor-pointer shrink-0"
                      >
                        <User className="h-5 w-5 sm:h-6 sm:w-6 text-slate-900" strokeWidth={2.5} />
                      </div>
                    </Link>
                    
                    {/* Dark Badge for role */}
                    <div className="bg-slate-100 dark:bg-slate-800 rounded-lg px-3 py-1.5 flex flex-col justify-center border border-slate-200 dark:border-slate-700 shadow-inner">
                      <p className="text-slate-800 dark:text-white font-bold text-[0.6875rem] sm:text-xs leading-tight drop-shadow-sm truncate max-w-[130px] sm:max-w-[160px]">{user?.name || "User"}</p>
                      <p className="text-yellow-600 dark:text-yellow-400 font-semibold text-[0.625rem] sm:text-xs leading-tight capitalize drop-shadow-sm truncate">{user?.role || "Role"}</p>
                    </div>
                  </div>

                  {/* Red Logout Button */}
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false)
                      setShowLogoutConfirm(true)
                    }}
                    className="rounded-full bg-[#e11d48] border-[2px] border-white text-white md:hover:bg-rose-700 h-9 sm:h-10 px-3 sm:px-4 font-bold text-xs sm:text-sm shadow-[0_3px_0_#9f1239] md:hover:-translate-y-0.5 md:hover:shadow-[0_4px_0_#9f1239] active:translate-y-1 active:shadow-[0_0px_0_#9f1239] transition-all shrink-0 outline-none flex items-center justify-center"
                  >
                    <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" strokeWidth={2.5} />
                    Log out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      {/* Logout Confirmation Dialog */}
      <Dialog open={showLogoutConfirm} onOpenChange={setShowLogoutConfirm}>
        <DialogContent aria-describedby={undefined} className="max-w-[90vw] sm:max-w-md bg-white dark:bg-slate-900 border-none rounded-[2rem] p-0 overflow-hidden shadow-2xl transition-colors duration-500">
          <div className="bg-primary p-6 text-center border-b-[6px] border-white/20">
            <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl transform rotate-3 overflow-hidden p-1">
              <img src="/berong_logout.webp" alt="Logout" className="w-full h-full object-contain" />
            </div>
            <DialogTitle className="text-2xl font-black text-white uppercase tracking-tight italic drop-shadow-md">Logging out?</DialogTitle>
          </div>
          <div className="p-8 text-center">
            <DialogDescription className="text-slate-500 dark:text-slate-400 font-bold text-lg leading-relaxed mb-8 transition-colors">
              Are you sure you want to take a break, Hero? We'll miss you!
            </DialogDescription>
            <div className="flex flex-col sm:flex-row gap-3">
              <button 
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-black py-4 rounded-2xl transition-all uppercase tracking-widest text-sm"
              >
                Stay
              </button>
              <button 
                onClick={() => {
                  setShowLogoutConfirm(false)
                  logout()
                }}
                className="flex-1 bg-[#ff4b3e] hover:bg-red-600 text-white font-black py-4 rounded-2xl shadow-[0_4px_0_#b91c1c] hover:-translate-y-0.5 active:translate-y-1 active:shadow-none transition-all uppercase tracking-widest text-sm"
              >
                Sign Out
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Immersive Accessibility Settings Modal */}
      <Dialog open={showAccessibilityModal} onOpenChange={setShowAccessibilityModal}>
        <DialogContent
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement)?.focus();
          }}
          tabIndex={-1}
          aria-describedby={undefined}
          className="max-w-[95vw] sm:max-w-lg bg-white dark:bg-[#0f172a] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-[2rem] p-0 overflow-hidden shadow-2xl transition-colors duration-500 focus:outline-none"
        >
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-3.5 sm:p-4.5 text-left border-b-[6px] border-white/20 flex items-center gap-3 sm:gap-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/10 rounded-xl flex items-center justify-center shadow-inner shrink-0">
              <Sliders className="h-5 w-5 sm:h-6 sm:w-6 text-white" strokeWidth={2.5} />
            </div>
            <div className="flex flex-col min-w-0 pr-6 sm:pr-8">
              <DialogTitle className="text-sm sm:text-xl font-black text-white uppercase tracking-tight italic drop-shadow-md text-left leading-tight">Accessibility Center</DialogTitle>
              <p className="text-emerald-100 text-[10px] sm:text-xs font-semibold leading-tight mt-0.5 text-left">Customize your learning and dashboard environments</p>
            </div>
          </div>

          <div className="p-3 sm:p-5 pt-3 sm:pt-4 max-h-[55vh] sm:max-h-[65vh] overflow-y-auto space-y-2.5 sm:space-y-4 scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {/* Visual Assists */}
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800/80 space-y-3 sm:space-y-4 transition-colors">
              <h3 className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Visual Assists</h3>
              
              {/* Dark Mode */}
              <div
                onClick={() => toggleDarkMode()}
                className="flex items-center justify-between cursor-pointer py-1"
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    {isDarkMode ? <Sun className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-yellow-500 shrink-0" /> : <Moon className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" />}
                    Dark Mode
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">Switch between light and dark visual themes</span>
                </div>
                <div className={`relative w-10 h-6 shrink-0 rounded-full transition-colors duration-200 ${isDarkMode ? 'bg-yellow-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${isDarkMode ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </div>

              {/* Color Blindness Segmented Filter */}
              <div className="pt-1">
                <div className="flex flex-col mb-1.5">
                  <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <Eye className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-emerald-500 dark:text-emerald-450 shrink-0" />
                    Color Deficiency Filter
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">Enhance contrast and adjust color spaces for vision correction</span>
                </div>
                <div className="mt-2">
                  <Select
                    value={colorBlindness}
                    onValueChange={(val) => setColorBlindness(val as any)}
                  >
                    <SelectTrigger className="w-full h-10 sm:h-11 rounded-xl border-2 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 font-bold text-slate-700 dark:text-slate-300 focus:ring-emerald-400 focus:border-emerald-400 transition-all hover:border-slate-300 dark:hover:border-slate-700">
                      <SelectValue placeholder="Select color filter" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-2 border-slate-200 dark:border-slate-800 dark:bg-slate-900 shadow-xl p-1 z-[1000]">
                      <SelectItem value="none" className="rounded-lg font-bold text-slate-700 dark:text-slate-300 focus:bg-emerald-50 dark:focus:bg-slate-800 focus:text-emerald-600 dark:focus:text-emerald-400 transition-colors cursor-pointer py-2 sm:py-2.5">
                        None (Default)
                      </SelectItem>
                      <SelectItem value="protanopia" className="rounded-lg font-bold text-slate-700 dark:text-slate-300 focus:bg-emerald-50 dark:focus:bg-slate-800 focus:text-emerald-600 dark:focus:text-emerald-400 transition-colors cursor-pointer py-2 sm:py-2.5">
                        Protanopia (Red-blind)
                      </SelectItem>
                      <SelectItem value="deuteranopia" className="rounded-lg font-bold text-slate-700 dark:text-slate-300 focus:bg-emerald-50 dark:focus:bg-slate-800 focus:text-emerald-600 dark:focus:text-emerald-400 transition-colors cursor-pointer py-2 sm:py-2.5">
                        Deuteranopia (Green-blind)
                      </SelectItem>
                      <SelectItem value="tritanopia" className="rounded-lg font-bold text-slate-700 dark:text-slate-300 focus:bg-emerald-50 dark:focus:bg-slate-800 focus:text-emerald-600 dark:focus:text-emerald-400 transition-colors cursor-pointer py-2 sm:py-2.5">
                        Tritanopia (Blue-blind)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Cognitive Assists */}
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800/85 space-y-3 sm:space-y-4 transition-colors">
              <h3 className="text-xs sm:text-sm font-bold text-teal-600 dark:text-teal-400 uppercase tracking-widest">Cognitive & Reading Aids</h3>

              {/* Dyslexia Font */}
              <div
                onClick={() => toggleDyslexiaFont()}
                className="flex items-center justify-between cursor-pointer py-1"
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <BookOpen className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    Dyslexia Font
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">Use specialized lettering designed to facilitate reading</span>
                </div>
                <div className={`relative w-10 h-6 shrink-0 rounded-full transition-colors duration-200 ${dyslexiaFont ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${dyslexiaFont ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </div>

              {/* Hover Reader */}
              <div
                onClick={() => toggleMagnifyingMouse()}
                className="hidden md:flex items-center justify-between cursor-pointer py-1"
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <ZoomIn className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                    Hover Reader
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">Magnify text on hover for easier reading</span>
                </div>
                <div className={`relative w-10 h-6 shrink-0 rounded-full transition-colors duration-200 ${magnifyingMouse ? 'bg-cyan-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${magnifyingMouse ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </div>

              {/* ADHD Focus Mode */}
              <div
                onClick={() => toggleFocusMode()}
                className="flex items-center justify-between cursor-pointer py-1"
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <Focus className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-teal-600 dark:text-teal-400 shrink-0" />
                    Focus Mode
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">Dim peripheral areas to reduce visual distractions</span>
                </div>
                <div className={`relative w-10 h-6 shrink-0 rounded-full transition-colors duration-200 ${focusMode ? 'bg-teal-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${focusMode ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </div>

              {/* Berong AI Chatbot Toggle */}
              <div
                role="switch"
                aria-checked={chatbotEnabled}
                onClick={() => toggleChatbotEnabled()}
                className="flex items-center justify-between cursor-pointer py-1"
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <MessageCircle className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-orange-500 dark:text-orange-400 shrink-0" />
                    Berong Chatbot
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">Show the floating AI assistant across pages (turn off to disable completely)</span>
                </div>
                <div className={`relative w-10 h-6 shrink-0 rounded-full transition-colors duration-200 ${chatbotEnabled ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${chatbotEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </div>
            </div>

            {/* Audio & Volume */}
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800/80 space-y-3 sm:space-y-4 transition-colors">
              <h3 className="text-xs sm:text-sm font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">Audio & Volume</h3>
              
              <div className="space-y-4 pt-1">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <span className="flex items-center gap-1.5 sm:gap-2"><Volume2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" /> General</span>
                    <span className="text-slate-500 dark:text-slate-400">{localGeneral}%</span>
                  </div>
                  <Slider value={[localGeneral]} min={0} max={100} step={1} onValueChange={(vals) => setLocalGeneral(vals[0])} onValueCommit={(vals) => setGeneralVolume(vals[0])} className="w-full" />
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <span className="flex items-center gap-1.5 sm:gap-2"><Gamepad2 className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" /> Games</span>
                    <span className="text-slate-500 dark:text-slate-400">{localGames}%</span>
                  </div>
                  <Slider value={[localGames]} min={0} max={100} step={1} onValueChange={(vals) => setLocalGames(vals[0])} onValueCommit={(vals) => setGamesVolume(vals[0])} className="w-full" />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <span className="flex items-center gap-1.5 sm:gap-2"><Music className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" /> Music</span>
                    <span className="text-slate-500 dark:text-slate-400">{localMusic}%</span>
                  </div>
                  <Slider value={[localMusic]} min={0} max={100} step={1} onValueChange={(vals) => setLocalMusic(vals[0])} onValueCommit={(vals) => setMusicVolume(vals[0])} className="w-full" />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <span className="flex items-center gap-1.5 sm:gap-2"><BellRing className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-indigo-500 dark:text-indigo-400 shrink-0" /> Notifications</span>
                    <span className="text-slate-500 dark:text-slate-400">{localNotification}%</span>
                  </div>
                  <Slider value={[localNotification]} min={0} max={100} step={1} onValueChange={(vals) => setLocalNotification(vals[0])} onValueCommit={(vals) => setNotificationVolume(vals[0])} className="w-full" />
                </div>
              </div>
            </div>

            {/* Typography & Motion */}
            <div className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-3 sm:p-4 border border-slate-200 dark:border-slate-800/80 space-y-3 sm:space-y-4 transition-colors">
              <h3 className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 uppercase tracking-widest">Sizing & Performance</h3>

              {/* Text Size Control */}
              <div className="pt-1">
                <div className="flex flex-col mb-1.5">
                  <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <Type className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-blue-600 dark:text-blue-455 shrink-0" />
                    Text Scaling
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">Adjust the scale of interface fonts for optimal reading comfort</span>
                </div>
                <div className="flex bg-slate-200/50 dark:bg-slate-950 rounded-lg p-1 border border-slate-300/40 dark:border-slate-800/60 transition-colors">
                  {(['normal', 'large', 'xlarge'] as const).map((size) => (
                    <button
                      key={size}
                      onClick={() => setTextSize(size)}
                      className={`flex-1 py-2 sm:py-2.5 rounded-md text-xs sm:text-sm font-bold transition-all capitalize ${textSize === size ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-slate-900'}`}
                    >
                      {size === 'xlarge' ? 'Extra Large' : size}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reduce Motion */}
              <div
                onClick={() => toggleReduceMotion()}
                className="flex items-center justify-between cursor-pointer py-1"
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="flex items-center gap-1.5 sm:gap-2 text-sm sm:text-base font-bold text-slate-800 dark:text-white">
                    <Zap className="h-4 w-4 sm:h-4.5 sm:w-4.5 text-blue-600 dark:text-blue-455 shrink-0" />
                    Performance Mode
                  </span>
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium leading-normal mt-1">Reduce decorative motion and animations to speed up performance</span>
                </div>
                <div className={`relative w-10 h-6 shrink-0 rounded-full transition-colors duration-200 ${reduceMotion ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-600'}`}>
                  <div className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${reduceMotion ? 'translate-x-4' : 'translate-x-0'}`} />
                </div>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </nav>
    </>
  )
}
