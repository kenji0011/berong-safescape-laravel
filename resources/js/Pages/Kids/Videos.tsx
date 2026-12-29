import React, { useState, useRef, useEffect, useMemo } from "react"
import { Head, Link } from "@inertiajs/react"
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Check,
  Trophy,
  Film,
  Gamepad2,
  Clock,
} from "lucide-react"
import DashboardLayout from "@/Layouts/DashboardLayout"
import axios from "axios"
import { cn } from "@/lib/utils"
import confetti from "canvas-confetti"
import { playSound } from "@/lib/audio"

interface Video {
  id: string | number
  title: string
  description: string
  youtubeId: string
  category: string
  duration?: string
}

interface MappedVideo {
  id: string
  title: string
  description: string
  src: string
  thumbnail: string
  fallbackThumbnail: string
  category: string
  duration: string
  cleanId: string
}

interface VideosPageProps {
  initialVideos: Video[]
  watchedVideoIds: string[]
}

const extractYouTubeId = (rawId: string): string => {
  let id = rawId || ""
  if (!id) return ""
  if (id.includes("youtube.com") || id.includes("youtu.be")) {
    const regex =
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([^&?\n]+)/
    const match = id.match(regex)
    if (match && match[1]) {
      id = match[1]
    } else {
      try {
        const url = new URL(id)
        if (url.hostname.includes("youtube.com")) {
          id = url.searchParams.get("v") || id.split("/").pop() || id
        } else if (url.hostname.includes("youtu.be")) {
          id = url.pathname.slice(1)
        }
      } catch {
        // Fallback to raw ID
      }
    }
  }
  if (id.includes("?")) id = id.split("?")[0]
  if (id.includes("&")) id = id.split("&")[0]
  return id
}

const VideoThumbnail = ({
  src,
  fallback,
  alt,
}: {
  src: string
  fallback: string
  alt: string
}) => {
  const [imgSrc, setImgSrc] = useState(src)

  useEffect(() => {
    setImgSrc(src)
  }, [src])

  return (
    <img
      src={imgSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => {
        if (imgSrc !== fallback) setImgSrc(fallback)
      }}
      onLoad={(e) => {
        if (imgSrc !== fallback && e.currentTarget.naturalWidth <= 120) {
          setImgSrc(fallback)
        }
      }}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
    />
  )
}

const VideosPage = ({ initialVideos, watchedVideoIds }: VideosPageProps) => {
  const moreVideos: MappedVideo[] = useMemo(() => {
    return (initialVideos || []).map((v) => {
      const cleanId = extractYouTubeId(v.youtubeId)
      return {
        id: v.id.toString(),
        title: v.title,
        description:
          v.description || "Learn important fire safety rules in a fun way!",
        src: `https://www.youtube.com/embed/${cleanId}`,
        thumbnail: `https://img.youtube.com/vi/${cleanId}/maxresdefault.jpg`,
        fallbackThumbnail: `https://img.youtube.com/vi/${cleanId}/hqdefault.jpg`,
        category: v.category || "",
        duration: v.duration || "3:00",
        cleanId,
      }
    })
  }, [initialVideos])

  const hasVideos = moreVideos.length > 0
  const [activeVideo, setActiveVideo] = useState<MappedVideo | null>(
    moreVideos[0] || null
  )

  useEffect(() => {
    if (moreVideos.length > 0 && !activeVideo) {
      setActiveVideo(moreVideos[0])
    }
  }, [moreVideos, activeVideo])

  const playerRef = useRef<HTMLDivElement>(null)
  const ytPlayerRef = useRef<any>(null)
  const [isApiLoaded, setIsApiLoaded] = useState(false)

  // Load YouTube IFrame API only when there are videos
  useEffect(() => {
    if (!hasVideos) return

    if ((window as any).YT && (window as any).YT.Player) {
      setIsApiLoaded(true)
      return
    }

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    )
    if (!existingScript) {
      const tag = document.createElement("script")
      tag.src = "https://www.youtube.com/iframe_api"
      const firstScriptTag = document.getElementsByTagName("script")[0]
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag)
    }

    const prevReady = (window as any).onYouTubeIframeAPIReady
    ;(window as any).onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") prevReady()
      setIsApiLoaded(true)
    }
  }, [hasVideos])

  const activeVideoRef = useRef(activeVideo)
  useEffect(() => {
    activeVideoRef.current = activeVideo
  }, [activeVideo])

  const [watchedVideos, setWatchedVideos] = useState<Set<string>>(new Set())
  const watchedVideosRef = useRef(watchedVideos)
  watchedVideosRef.current = watchedVideos

  const alreadyEarnedRef = useRef(false)
  const [badgeAwarded, setBadgeAwarded] = useState(false)

  useEffect(() => {
    const validIds = new Set(moreVideos.map((v) => v.id))
    const filteredWatched = (watchedVideoIds || []).filter((id) =>
      validIds.has(String(id))
    )
    const watchedSet = new Set(filteredWatched.map(String))
    setWatchedVideos(watchedSet)

    if (moreVideos.length > 0 && watchedSet.size === moreVideos.length) {
      alreadyEarnedRef.current = true
    }
  }, [watchedVideoIds, moreVideos])

  const logVideoWatched = async (videoId: string) => {
    try {
      await axios.post("/api/engagement/log", {
        activityType: "VIDEO_WATCHED",
        metadata: { videoId, category: "kids" },
      })
    } catch (err) {
      console.error("Failed to log video progress:", err)
    }
  }

  const awardBadge = () => {
    setBadgeAwarded(true)
    playSound("/sounds/win.mp3", "notification")

    const duration = 2600
    const end = Date.now() + duration
    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors: ["#f59e0b", "#ef4444", "#3b82f6", "#10b981", "#8b5cf6"],
      })
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors: ["#f59e0b", "#ef4444", "#3b82f6", "#10b981", "#8b5cf6"],
      })
      if (Date.now() < end) requestAnimationFrame(frame)
    }
    frame()

    axios
      .post("/api/badges/award", {
        badge_id: "intel_analyst",
        badge_name: "Intel Analyst",
        badge_icon: "/badges/intel_hall.webp?v=2",
      })
      .catch((err) => {
        setBadgeAwarded(false)
        console.error(
          "Failed to award badge:",
          err.response?.data || err.message
        )
      })
  }

  const onPlayerStateChange = (event: any) => {
    if (event.data === 0 && activeVideoRef.current) {
      const currentVideoId = activeVideoRef.current.id

      if (!watchedVideosRef.current.has(currentVideoId)) {
        logVideoWatched(currentVideoId)
      }

      setWatchedVideos((prev) => {
        const newWatched = new Set(prev)
        newWatched.add(currentVideoId)

        if (
          !badgeAwarded &&
          !alreadyEarnedRef.current &&
          moreVideos.length > 0 &&
          newWatched.size === moreVideos.length
        ) {
          awardBadge()
        }
        return newWatched
      })
    }
  }

  // Initialize or update YouTube player cleanly
  useEffect(() => {
    if (!hasVideos || !isApiLoaded || !activeVideo?.cleanId) return

    if (!ytPlayerRef.current) {
      const container = document.getElementById("youtube-player")
      if (!container || !(window as any).YT?.Player) return

      ytPlayerRef.current = new (window as any).YT.Player("youtube-player", {
        height: "100%",
        width: "100%",
        videoId: activeVideo.cleanId,
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onStateChange: onPlayerStateChange,
        },
      })
    } else if (typeof ytPlayerRef.current.loadVideoById === "function") {
      ytPlayerRef.current.loadVideoById(activeVideo.cleanId)
    }
  }, [isApiLoaded, activeVideo, hasVideos])

  useEffect(() => {
    return () => {
      if (ytPlayerRef.current?.destroy) {
        try {
          ytPlayerRef.current.destroy()
        } catch {
          // Ignore destroy errors on quick navigation
        }
        ytPlayerRef.current = null
      }
    }
  }, [])

  const activeIndex = activeVideo
    ? moreVideos.findIndex((v) => v.id === activeVideo.id)
    : -1

  const handleVideoSelect = (video: MappedVideo) => {
    playSound("/sounds/tap.mp3", "general")
    setActiveVideo(video)
    if (window.innerWidth < 1024) {
      playerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  const progressPercent =
    moreVideos.length > 0
      ? Math.round((watchedVideos.size / moreVideos.length) * 100)
      : 0
  const allWatched =
    moreVideos.length > 0 && watchedVideos.size >= moreVideos.length

  return (
    <>
      <Head title="Fire Safety Videos | SafeScape" />
      <div className="-mt-[104px] sm:-mt-[120px] pt-[96px] sm:pt-[120px] min-h-[calc(100vh+104px)] sm:min-h-[calc(100vh+120px)] relative overflow-x-hidden bg-[#f7f5f0] dark:bg-slate-950 bg-[radial-gradient(#e0d9cc_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:18px_18px] transition-colors duration-300 font-sans flex flex-col">
        <div className="relative z-10 w-full flex-1">
          <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2 pb-24 sm:py-8">
            {/* Compact Warm Paper 3D Header */}
            <div className="relative mb-5 sm:mb-8 bg-[#fffdf9] dark:bg-slate-900 rounded-[1.35rem] sm:rounded-[2rem] p-3.5 sm:p-6 border-[3px] border-[#e6e1d6] dark:border-slate-800 shadow-[0_5px_0_#d6cfc2] sm:shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_5px_0_#020617] transition-colors">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <Link
                    href="/kids"
                    aria-label="Back to Kids Dashboard"
                    className="h-10 w-10 sm:h-12 sm:w-12 rounded-xl sm:rounded-2xl bg-[#f7f5f0] dark:bg-slate-800 border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#f0ece3] dark:hover:bg-slate-700 active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center shrink-0 text-slate-700 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6 stroke-[2.75]" />
                  </Link>

                  <div className="min-w-0">
                    <h1 className="text-xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight uppercase leading-none">
                      Fire Safety{" "}
                      <span className="text-red-600 dark:text-red-400">
                        Videos
                      </span>
                    </h1>
                    <p className="hidden sm:block text-slate-600 dark:text-slate-400 font-semibold text-sm md:text-base mt-1.5 leading-snug">
                      Watch all fire safety videos to the end to earn your{" "}
                      <span className="font-black text-red-600 dark:text-red-400">
                        Intel Analyst Badge
                      </span>
                      .
                    </p>
                  </div>
                </div>

                {/* Inline Intel Analyst Progress Pill */}
                <div
                  className={cn(
                    "flex items-center gap-2 sm:gap-3 px-2.5 py-1.5 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl border-2 shrink-0",
                    allWatched
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700"
                      : "bg-[#f7f5f0] dark:bg-slate-800/90 border-[#e6e1d6] dark:border-slate-700"
                  )}
                >
                  <img
                    src="/badges/intel_hall.webp?v=2"
                    className={cn(
                      "h-6 w-6 sm:h-8 sm:w-8 object-contain shrink-0",
                      !allWatched && "opacity-80"
                    )}
                    alt="Intel Analyst"
                  />
                  <div className="leading-tight">
                    <div className="hidden sm:block text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {allWatched ? "Badge Earned" : "Intel Analyst"}
                    </div>
                    <div className="text-xs sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
                      {watchedVideos.size}/{moreVideos.length}
                    </div>
                  </div>
                </div>
              </div>

              <p className="sm:hidden text-slate-600 dark:text-slate-400 font-semibold text-xs mt-2.5 leading-snug">
                Watch every video to the end to earn your Intel Analyst badge!
              </p>

              {/* Progress Bar (properly 0% when empty) */}
              {hasVideos && (
                <div className="mt-3.5 sm:mt-5">
                  <div className="flex items-center justify-between text-[10px] sm:text-xs font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    <span>Watch Progress</span>
                    <span className="tabular-nums text-slate-700 dark:text-slate-300">
                      {progressPercent}% Complete
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-[#efeae0] dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-700 ease-out",
                        allWatched
                          ? "bg-emerald-500"
                          : "bg-gradient-to-r from-amber-400 to-orange-500"
                      )}
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Empty State OR Theater + Library Layout */}
            {!hasVideos ? (
              <div className="bg-[#fffdf9] dark:bg-slate-900 rounded-[1.75rem] sm:rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-800 shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_6px_0_#020617] p-8 sm:p-14 text-center max-w-2xl mx-auto">
                <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-red-100 dark:bg-red-950/50 border-2 border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto mb-5">
                  <Film className="h-8 w-8 sm:h-10 sm:w-10" />
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mb-2">
                  No Fire Safety Videos Yet
                </h2>
                <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm sm:text-base max-w-md mx-auto mb-7 leading-relaxed">
                  New fire safety videos are being prepared for you. Check back soon, or jump into the mini games while you wait!
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Link
                    href="/kids/challenges"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-sm uppercase tracking-wider shadow-[0_4px_0_#ca8a04] active:translate-y-[2px] active:shadow-none transition-all"
                  >
                    <Gamepad2 className="h-4 w-4" />
                    Play Mini Games
                  </Link>
                  <Link
                    href="/kids"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#f7f5f0] dark:bg-slate-800 hover:bg-[#ebe6dc] dark:hover:bg-slate-700 text-slate-800 dark:text-white font-black text-sm uppercase tracking-wider border-2 border-[#e6e1d6] dark:border-slate-700 shadow-[0_4px_0_#d6cfc2] dark:shadow-[0_4px_0_#020617] active:translate-y-[2px] active:shadow-none transition-all"
                  >
                    Back to Dashboard
                  </Link>
                </div>
              </div>
            ) : (
              <>
                {/* Main Cinema + Playlist Split (Desktop 8/4, Mobile stacked cleanly) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start mb-8 sm:mb-10">
                  {/* Active Video Player */}
                  <div
                    ref={playerRef}
                    className="lg:col-span-8 scroll-mt-28 bg-[#fffdf9] dark:bg-slate-900 rounded-[1.5rem] sm:rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-800 shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_6px_0_#020617] overflow-hidden"
                  >
                    {/* 16:9 Video Viewport */}
                    <div className="w-full aspect-video relative bg-slate-950">
                      <div
                        id="youtube-player"
                        className="w-full h-full absolute inset-0"
                      />
                    </div>

                    {/* Video Details & Controls */}
                    {activeVideo && (
                      <div className="p-4 sm:p-6">
                        <div className="flex flex-wrap items-center gap-2 mb-2.5">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-red-600 text-white font-black text-[10px] sm:text-xs uppercase tracking-wider">
                            <Play className="h-3 w-3 fill-current" />
                            Now Playing
                          </span>

                          {activeVideo.duration && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#f7f5f0] dark:bg-slate-800 border border-[#e6e1d6] dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-[11px] tabular-nums">
                              <Clock className="h-3 w-3" />
                              {activeVideo.duration}
                            </span>
                          )}

                          {watchedVideos.has(activeVideo.id) && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-black text-[10px] sm:text-xs uppercase tracking-wider">
                              <Check className="h-3 w-3 stroke-[3.5]" />
                              Watched
                            </span>
                          )}
                        </div>

                        <h2 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-snug mb-2">
                          {activeVideo.title}
                        </h2>
                        <p className="text-slate-600 dark:text-slate-400 font-semibold text-xs sm:text-sm md:text-base leading-relaxed">
                          {activeVideo.description}
                        </p>

                        {/* Previous / Next Episode Navigation */}
                        {moreVideos.length > 1 && (
                          <div className="mt-4 pt-4 border-t-2 border-[#ebe6dc] dark:border-slate-800 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              disabled={activeIndex <= 0}
                              onClick={() =>
                                activeIndex > 0 &&
                                handleVideoSelect(moreVideos[activeIndex - 1])
                              }
                              className={cn(
                                "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-black text-xs uppercase tracking-wider border-2 transition-all",
                                activeIndex > 0
                                  ? "bg-[#f7f5f0] dark:bg-slate-800 border-[#e6e1d6] dark:border-slate-700 text-slate-800 dark:text-white shadow-[0_3px_0_#d6cfc2] dark:shadow-[0_3px_0_#020617] hover:bg-[#efeae0] dark:hover:bg-slate-700 active:translate-y-[2px] active:shadow-none cursor-pointer"
                                  : "bg-[#f7f5f0]/50 dark:bg-slate-900 border-[#ebe6dc] dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                              )}
                            >
                              <ChevronLeft className="h-4 w-4 stroke-[2.75]" />
                              <span>Previous</span>
                            </button>

                            <span className="text-xs font-black text-slate-400 dark:text-slate-500 tabular-nums">
                              Video {activeIndex + 1} of {moreVideos.length}
                            </span>

                            <button
                              type="button"
                              disabled={
                                activeIndex === -1 ||
                                activeIndex >= moreVideos.length - 1
                              }
                              onClick={() =>
                                activeIndex < moreVideos.length - 1 &&
                                handleVideoSelect(moreVideos[activeIndex + 1])
                              }
                              className={cn(
                                "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-black text-xs uppercase tracking-wider border-2 transition-all",
                                activeIndex < moreVideos.length - 1
                                  ? "bg-red-600 hover:bg-red-500 border-red-700 text-white shadow-[0_3px_0_#991b1b] active:translate-y-[2px] active:shadow-none cursor-pointer"
                                  : "bg-[#f7f5f0]/50 dark:bg-slate-900 border-[#ebe6dc] dark:border-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                              )}
                            >
                              <span>Next</span>
                              <ChevronRight className="h-4 w-4 stroke-[2.75]" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Safety Video Library Playlist */}
                  <div className="lg:col-span-4 bg-[#fffdf9] dark:bg-slate-900 rounded-[1.5rem] sm:rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-800 shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_6px_0_#020617] p-4 sm:p-5 flex flex-col">
                    <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b-2 border-[#ebe6dc] dark:border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
                          <Play className="h-4 w-4 fill-current" />
                        </div>
                        <div>
                          <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-tight">
                            Video Library
                          </h3>
                          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                            {moreVideos.length}{" "}
                            {moreVideos.length === 1 ? "video" : "videos"}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-xl border border-emerald-200 dark:border-emerald-800/60 tabular-nums">
                        {watchedVideos.size} Watched
                      </span>
                    </div>

                    <div className="flex flex-col gap-2.5 lg:max-h-[540px] lg:overflow-y-auto pr-0.5">
                      {moreVideos.map((video) => {
                        const isActive = activeVideo?.id === video.id
                        const isWatched = watchedVideos.has(video.id)

                        return (
                          <button
                            key={video.id}
                            type="button"
                            onClick={() => handleVideoSelect(video)}
                            className={cn(
                              "group w-full flex items-center gap-3 p-2 rounded-2xl border-2 text-left transition-all cursor-pointer active:translate-y-[1px]",
                              isActive
                                ? "bg-red-50/90 dark:bg-red-950/30 border-red-400 dark:border-red-600 shadow-sm"
                                : "bg-[#f7f5f0] dark:bg-slate-800/60 border-[#e6e1d6] dark:border-slate-700/80 hover:border-[#cfc7b8] dark:hover:border-slate-600"
                            )}
                          >
                            {/* 16:9 Mini Thumbnail */}
                            <div className="relative w-28 sm:w-32 aspect-video rounded-xl overflow-hidden bg-slate-950 shrink-0">
                              <VideoThumbnail
                                src={video.thumbnail}
                                fallback={video.fallbackThumbnail}
                                alt={video.title}
                              />
                              <span className="absolute bottom-1 right-1 bg-slate-950/85 text-white font-mono tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded">
                                {video.duration}
                              </span>
                              {(isActive || isWatched) && (
                                <div
                                  className={cn(
                                    "absolute inset-x-0 bottom-0 h-[3px]",
                                    isActive ? "bg-red-500" : "bg-emerald-500"
                                  )}
                                />
                              )}
                            </div>

                            {/* Text */}
                            <div className="flex-1 min-w-0">
                              <h4
                                className={cn(
                                  "font-black text-xs sm:text-sm leading-snug line-clamp-2 mb-1 transition-colors",
                                  isActive
                                    ? "text-red-600 dark:text-red-400"
                                    : "text-slate-900 dark:text-white group-hover:text-red-600 dark:group-hover:text-red-400"
                                )}
                              >
                                {video.title}
                              </h4>

                              <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
                                {isActive ? (
                                  <span className="text-red-600 dark:text-red-400 inline-flex items-center gap-1">
                                    <Play className="h-2.5 w-2.5 fill-current" />
                                    Playing
                                  </span>
                                ) : isWatched ? (
                                  <span className="text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                                    <span className="h-3.5 w-3.5 rounded-full bg-emerald-500 text-white inline-flex items-center justify-center">
                                      <Check className="h-2.5 w-2.5 stroke-[3.5]" />
                                    </span>
                                    Watched
                                  </span>
                                ) : (
                                  <span className="text-slate-500 dark:text-slate-400">
                                    Tap to watch
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                </div>

                {/* Compact Next-Step CTA Bar */}
                <div className="bg-[#fffdf9] dark:bg-slate-900 rounded-[1.5rem] sm:rounded-[2rem] border-[3px] border-[#e6e1d6] dark:border-slate-800 shadow-[0_6px_0_#d6cfc2] dark:shadow-[0_6px_0_#020617] p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 text-center sm:text-left">
                    <div className="hidden sm:flex h-12 w-12 rounded-2xl bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 items-center justify-center shrink-0">
                      <Gamepad2 className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight">
                        Ready to test what you learned?
                      </h3>
                      <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-400">
                        Jump into the Mini Games and put your fire safety skills into action!
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/kids/challenges"
                    className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_4px_0_#ca8a04] active:translate-y-[2px] active:shadow-none transition-all"
                  >
                    <span>Go to Mini Games</span>
                    <ChevronRight className="h-4 w-4 stroke-[2.75]" />
                  </Link>
                </div>
              </>
            )}
          </main>
        </div>

        {/* Badge Earned Celebration Modal */}
        {badgeAwarded && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
            <div
              className="absolute inset-0"
              onClick={() => setBadgeAwarded(false)}
            />
            <div className="relative bg-[#fffdf9] dark:bg-slate-900 rounded-[2rem] p-7 sm:p-9 max-w-sm w-full shadow-2xl border-[3px] border-amber-400 flex flex-col items-center text-center animate-in zoom-in-95 duration-300">
              <div className="w-24 h-24 sm:w-28 sm:h-28 mb-4">
                <img
                  src="/badges/intel_hall.webp?v=2"
                  className="h-full w-full object-contain drop-shadow-xl"
                  alt="Intel Analyst Badge"
                />
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 rounded-full text-xs font-black uppercase tracking-wider mb-2">
                <Trophy className="h-3.5 w-3.5" />
                Badge Unlocked
              </div>

              <h3 className="text-2xl sm:text-3xl font-black uppercase mb-2 text-slate-900 dark:text-white tracking-tight">
                Intel Analyst
              </h3>

              <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm leading-relaxed mb-6">
                You watched every fire safety video to the end! Your safety knowledge is sharp.
              </p>

              <Link
                href="/kids/badges?highlight=Intel%20Analyst"
                className="w-full bg-amber-400 hover:bg-amber-300 text-amber-950 font-black py-3.5 rounded-2xl flex items-center justify-center gap-2 uppercase tracking-wider transition-all shadow-[0_4px_0_#ca8a04] active:translate-y-[2px] active:shadow-none text-sm"
              >
                <Trophy className="h-4 w-4" />
                View in Badge Hall
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

VideosPage.layout = (page: React.ReactNode) => (
  <DashboardLayout>{page}</DashboardLayout>
)

export default VideosPage
