"use client"

import React, { useState } from "react"
import { CheckCircle2, Play } from "lucide-react"
import { cn, getYouTubeId, formatTimeAgo } from "@/lib/utils"

export interface VideoCardItem {
    id: string | number
    title: string
    youtubeId: string
    duration?: string | null
    category?: string | null
    created_at?: string | null
    createdAt?: string | null
}

interface VideoCardProps {
    video: VideoCardItem
    isSelected?: boolean
    isWatched?: boolean
    accent?: "red" | "orange"
    onSelect: () => void
}

export function VideoCard({
    video,
    isSelected = false,
    isWatched = false,
    accent = "red",
    onSelect,
}: VideoCardProps) {
    const ytId = getYouTubeId(video.youtubeId)
    const maxResUrl = `https://img.youtube.com/vi/${ytId}/maxresdefault.jpg`
    const fallbackUrl = `https://img.youtube.com/vi/${ytId}/mqdefault.jpg`
    const [thumbSrc, setThumbSrc] = useState(maxResUrl)

    const publishedAt = formatTimeAgo(video.created_at || video.createdAt || "")

    const accentClasses =
        accent === "orange"
            ? {
                  selectedBorder:
                      "border-orange-500 ring-2 ring-orange-500/20 shadow-[0_8px_24px_rgba(234,88,12,0.12)] dark:shadow-[0_8px_24px_rgba(234,88,12,0.22)]",
                  hoverBorder:
                      "[@media(hover:hover)]:hover:border-orange-500/40",
                  hoverTitle:
                      "[@media(hover:hover)]:group-hover:text-orange-600 dark:[@media(hover:hover)]:group-hover:text-orange-400",
                  playingText: "text-orange-600 dark:text-orange-400",
                  playBar: "bg-orange-500",
                  focusRing: "focus-visible:ring-orange-500",
              }
            : {
                  selectedBorder:
                      "border-red-500 ring-2 ring-red-500/20 shadow-[0_8px_24px_rgba(220,38,38,0.12)] dark:shadow-[0_8px_24px_rgba(220,38,38,0.24)]",
                  hoverBorder:
                      "[@media(hover:hover)]:hover:border-red-500/40",
                  hoverTitle:
                      "[@media(hover:hover)]:group-hover:text-red-600 dark:[@media(hover:hover)]:group-hover:text-red-400",
                  playingText: "text-red-600 dark:text-red-400",
                  playBar: "bg-red-500",
                  focusRing: "focus-visible:ring-red-500",
              }

    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={isSelected}
            className={cn(
                "group relative flex flex-row sm:flex-col w-full h-full text-left bg-white dark:bg-slate-900 rounded-2xl border overflow-hidden cursor-pointer select-none",
                "transition-[transform,box-shadow,border-color] duration-200 ease-out",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950",
                "active:scale-[0.985]",
                accentClasses.focusRing,
                isSelected
                    ? accentClasses.selectedBorder
                    : cn(
                          "border-slate-200/90 dark:border-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.05)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.3)]",
                          "[@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:shadow-[0_12px_28px_rgba(15,23,42,0.10)] dark:[@media(hover:hover)]:hover:shadow-[0_12px_28px_rgba(0,0,0,0.45)]",
                          accentClasses.hoverBorder
                      )
            )}
        >
            {/* Full-Bleed 16:9 Thumbnail */}
            <div className="relative w-[144px] xs:w-[164px] sm:w-full aspect-video bg-slate-950 overflow-hidden shrink-0">
                <img
                    src={thumbSrc}
                    alt={video.title}
                    loading="lazy"
                    decoding="async"
                    onError={() => {
                        if (thumbSrc !== fallbackUrl) setThumbSrc(fallbackUrl)
                    }}
                    onLoad={(e) => {
                        if (
                            thumbSrc !== fallbackUrl &&
                            e.currentTarget.naturalWidth <= 120
                        ) {
                            setThumbSrc(fallbackUrl)
                        }
                    }}
                    className="w-full h-full object-cover transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:scale-[1.03]"
                />

                {/* Subtle Hover Play Affordance (pointer devices only) */}
                <div className="hidden sm:flex absolute inset-0 items-center justify-center bg-slate-950/0 [@media(hover:hover)]:group-hover:bg-slate-950/20 transition-colors duration-200 pointer-events-none">
                    <div className="w-11 h-11 rounded-full bg-slate-950/80 text-white border border-white/25 shadow-lg flex items-center justify-center opacity-0 scale-95 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-hover:scale-100 transition-[opacity,transform] duration-200 ease-out">
                        <Play className="h-4.5 w-4.5 translate-x-[1px] fill-current" />
                    </div>
                </div>

                {/* Crisp Monospace Duration Pill */}
                {video.duration && (
                    <span className="absolute bottom-2 right-2 z-10 bg-slate-950/85 text-white font-mono tabular-nums text-[11px] font-semibold leading-none px-1.5 py-1 rounded-md shadow-xs">
                        {video.duration}
                    </span>
                )}

                {/* Flush Bottom Progress Indicator (never obstructs thumbnail artwork) */}
                {(isSelected || isWatched) && (
                    <div
                        className={cn(
                            "absolute inset-x-0 bottom-0 h-[3px] z-20",
                            isSelected ? accentClasses.playBar : "bg-emerald-500"
                        )}
                    />
                )}
            </div>

            {/* Clean Full-Width Card Body */}
            <div className="flex flex-col flex-1 min-w-0 p-3 sm:p-4">
                <h3
                    className={cn(
                        "text-[13px] xs:text-sm sm:text-[15px] font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 text-pretty transition-colors duration-150",
                        accentClasses.hoverTitle
                    )}
                >
                    {video.title}
                </h3>

                {/* Quiet Metadata Footer */}
                <div className="mt-auto pt-2.5 sm:pt-3 flex items-center justify-between gap-2 text-xs">
                    {isSelected ? (
                        <span
                            className={cn(
                                "inline-flex items-center gap-1.5 font-semibold",
                                accentClasses.playingText
                            )}
                        >
                            <Play className="h-3 w-3 fill-current shrink-0" />
                            Now playing
                        </span>
                    ) : isWatched ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            Watched
                        </span>
                    ) : (
                        <span className="font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                            {publishedAt}
                        </span>
                    )}

                    {(isSelected || isWatched) && publishedAt && (
                        <span className="font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                            {publishedAt}
                        </span>
                    )}
                </div>
            </div>
        </button>
    )
}
