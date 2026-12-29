import React, { useEffect, useState, useRef } from "react"
import { Head, router } from '@inertiajs/react'
import { ChevronLeft, Maximize, Cloud, Trophy } from "lucide-react"
import { OrientationPrompt } from "@/Components/ui/orientation-prompt"
import axios from "axios"
import { useAuth } from "@/lib/auth-context"
import { playSound } from '@/lib/audio'

interface CloudProgress {
  high_score: number;
  total_calls_handled: number;
  successful_calls: number;
  accuracy_rate: number;
  current_rank: string;
  badge_unlocked: boolean;
}

export default function RightCall() {
  const { user } = useAuth();
  const isProfessional = user?.role === 'professional';
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isPortrait, setIsPortrait] = useState(false);
  const [dismissWarning, setDismissWarning] = useState(false);
  const [showWinNotification, setShowWinNotification] = useState(false);
  const [cloudProgress, setCloudProgress] = useState<CloudProgress | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Load cloud progress on mount
  useEffect(() => {
    if (!user?.id) return;

    axios.get(`/api/games/right-call/load?user_id=${user.id}`)
      .then(res => {
        if (res.data) {
          setCloudProgress(res.data);
        }
      })
      .catch(err => {
        console.warn("Could not pre-fetch cloud progress:", err?.message);
      });
  }, [user?.id]);

  useEffect(() => {
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    
    window.addEventListener('resize', checkOrientation);
    checkOrientation();

    // Listen for events from the Godot iframe
    const handleMessage = async (event: MessageEvent) => {
      // 1. Direct Cloud Save event from Godot
      if (event.data?.type === "RIGHT_CALL_SAVE") {
        if (!user?.id) return;
        setIsSyncing(true);
        try {
          const payload = {
            ...event.data.payload,
            user_id: user.id,
          };
          const res = await axios.post('/api/games/right-call/save', payload);
          if (res.data?.progress) {
            setCloudProgress(prev => ({
              ...(prev || {}),
              ...res.data.progress,
            }));
          }
          if (res.data?.is_new_badge) {
            playSound('/sounds/win.mp3', 'games');
            setShowWinNotification(true);
          }
        } catch (e) {
          console.error("Failed to save Right Call progress to cloud:", e);
        } finally {
          setIsSyncing(false);
        }
      }

      // 2. Request load from Godot via postMessage
      if (event.data === "RIGHT_CALL_REQUEST_LOAD" || event.data?.type === "RIGHT_CALL_REQUEST_LOAD") {
        if (!user?.id) return;
        try {
          const res = await axios.get(`/api/games/right-call/load?user_id=${user.id}`);
          if (iframeRef.current?.contentWindow) {
            iframeRef.current.contentWindow.postMessage({
              type: "RIGHT_CALL_PROGRESS_LOADED",
              data: res.data
            }, "*");
          }
        } catch (e) {
          console.error("Failed to respond to Right Call load request:", e);
        }
      }

      // 3. Victory / Completion event from Godot
      if (event.data === "RIGHT_CALL_WON" || event.data?.type === "RIGHT_CALL_WON") {
        playSound('/sounds/win.mp3', 'games');
        setShowWinNotification(true);
        if (user?.id) {
          try {
            await axios.post('/api/games/right-call/save', {
              user_id: user.id,
              is_won: true,
            });
          } catch (e) {
            console.error("Failed to record win in cloud:", e);
          }
        }
      }
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('message', handleMessage);
    };
  }, [user?.id]);

  const iframeSrc = `/games/right-call/index.html?v=7&user_id=${user?.id || 'guest'}&player_name=${encodeURIComponent(user?.name || '')}`;

  return (
    <>
      <Head title="The Right Call" />
      
      <div 
        className="fixed inset-0 bg-black z-[9999] flex items-center justify-center overflow-hidden touch-none"
      >
        {/* Top Controls Bar */}
        <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] z-[10000] flex items-center gap-2 sm:gap-3">
          <button 
            onClick={() => {
              if (window.history.length > 1) {
                window.history.back();
              } else {
                router.visit(isProfessional ? "/professional" : "/kids");
              }
            }}
            className="bg-slate-900/75 hover:bg-slate-900/95 backdrop-blur-md text-white px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-2xl transition-all border border-white/20 shadow-lg flex items-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="font-bold text-sm hidden sm:inline">Exit Game</span>
          </button>

          <button 
            onClick={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(err => {
                  console.error(`Error attempting to enable fullscreen: ${err.message}`);
                });
              } else {
                document.exitFullscreen();
              }
            }}
            className="bg-slate-900/75 hover:bg-slate-900/95 backdrop-blur-md text-white px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-2xl transition-all border border-white/20 shadow-lg flex items-center gap-1.5 active:scale-95 cursor-pointer"
          >
            <Maximize className="h-5 w-5" />
            <span className="font-bold text-sm hidden sm:inline">Fullscreen</span>
          </button>
        </div>

        {/* Top Right Cloud Progress Chip */}
        {user && (
          <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-[10000] flex items-center gap-2 bg-slate-900/75 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/15 text-white shadow-lg text-xs sm:text-sm font-semibold select-none pointer-events-none">
            <Cloud className={`h-4 w-4 ${isSyncing ? "text-yellow-400 animate-pulse" : "text-emerald-400"}`} />
            <span className="hidden sm:inline text-slate-300">
              {cloudProgress ? cloudProgress.current_rank : "Cloud Synced"}
            </span>
            {cloudProgress && cloudProgress.high_score > 0 && (
              <span className="bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full font-bold text-xs border border-emerald-500/30">
                Best: {cloudProgress.high_score.toLocaleString()}
              </span>
            )}
          </div>
        )}

        {/* The Game Iframe */}
        <iframe 
          ref={iframeRef}
          src={iframeSrc} 
          className="w-full h-full border-none pointer-events-auto"
          allowFullScreen
          scrolling="no"
        />

        {/* Unified Landscape Orientation Prompt */}
        {isPortrait && !dismissWarning && (
          <OrientationPrompt
            target="landscape"
            onBack={() => {
              if (window.history.length > 1) {
                window.history.back();
              } else {
                router.visit(isProfessional ? "/professional" : "/kids");
              }
            }}
            backLabel="Exit Game"
            onDismiss={() => setDismissWarning(true)}
          />
        )}

        {/* Win Notification Overlay */}
        {showWinNotification && (
          <div className="absolute inset-0 z-[10002] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-4">
            <div className="bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-700 rounded-[2rem] p-7 sm:p-10 max-w-md w-full text-center shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="w-20 h-20 mx-auto bg-amber-100 dark:bg-amber-500/20 rounded-2xl flex items-center justify-center border-2 border-amber-300 dark:border-amber-600/50 mb-5 text-amber-600 dark:text-amber-400">
                <Trophy className="h-10 w-10" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase mb-2">
                {isProfessional ? "Simulation Complete!" : "Badge Earned!"}
              </h2>
              <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm sm:text-base mb-7 leading-relaxed">
                {isProfessional 
                  ? "Congratulations! You completed The Right Call and successfully handled the emergency calls!"
                  : "Congratulations! You completed The Right Call and earned the Dispatch Hero Badge!"}
              </p>
              <a 
                href={isProfessional ? "/professional" : "/kids/badges?highlight=dispatch%20hero"} 
                className="w-full inline-flex items-center justify-center py-4 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-widest transition-all shadow-[0_5px_0_#1d4ed8] active:translate-y-[3px] active:shadow-none text-sm"
              >
                {isProfessional ? "Return to Dashboard" : "View in Badge Hall"}
              </a>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
