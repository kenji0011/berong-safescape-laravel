import React, { useEffect, useState } from "react"
import { Head, Link } from '@inertiajs/react'
import { ChevronLeft, Maximize } from "lucide-react"
import { OrientationPrompt } from "@/Components/ui/orientation-prompt"
import axios from "axios"
import { useAuth } from "@/lib/auth-context"
import { playSound } from '@/lib/audio'

export default function TaskMaster() {
  const { user } = useAuth();
  const [isPortrait, setIsPortrait] = useState(false);
  const [showWinNotification, setShowWinNotification] = useState(false);
  const [dismissWarning, setDismissWarning] = useState(false);

  useEffect(() => {
    // Check orientation for mobile devices
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    
    window.addEventListener('resize', checkOrientation);
    checkOrientation();

    // Listen for messages from the Godot iframe
    const handleMessage = async (event: MessageEvent) => {
      // The Godot game should send something like: window.parent.postMessage("TASK_MASTER_WON", "*");
      if (event.data === "TASK_MASTER_WON" || event.data?.type === "TASK_MASTER_WON") {
        try {
          const res = await axios.post('/api/badges/award', { badge_id: 'task_master', badge_name: 'Task Master', badge_icon: '/badges/task_master_badge.webp?v=2' });
          if (res.data.is_new) {
            playSound('/sounds/win.mp3', 'games');
            setShowWinNotification(true);
          }
        } catch (e) {
          console.error("Failed to award badge", e);
        }
      }
    };

    window.addEventListener('message', handleMessage);

    // Prevent default pinch-zoom gestures to allow multitouch inside the WebGL canvas
    const preventGesture = (e: Event) => {
      e.preventDefault();
    };
    document.addEventListener('gesturestart', preventGesture, { passive: false });

    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('message', handleMessage);
      document.removeEventListener('gesturestart', preventGesture);
    };
  }, []);

  return (
    <>
      <Head title="Task Master Game" />
      
      <div 
        className="fixed inset-0 bg-black z-[9999] flex items-center justify-center overflow-hidden touch-none select-none"
      >
        
        <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] z-[10000] flex items-center gap-2 sm:gap-3">
          <Link 
            href="/kids" 
            onClick={() => {
              if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
              }
            }}
            className="bg-slate-900/75 hover:bg-slate-900/95 backdrop-blur-md text-white px-3 py-2.5 sm:px-4 sm:py-2.5 rounded-2xl transition-all border border-white/20 shadow-lg flex items-center gap-1.5 active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="font-bold text-sm hidden sm:inline">Exit Game</span>
          </Link>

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

        {/* The Game Iframe */}
        <iframe 
          src={`/games/task_master/index.html?user_id=${user?.id || 'guest'}&player_name=${encodeURIComponent(user?.name || '')}`} 
          className="w-full h-full border-none pointer-events-auto touch-none select-none"
          allowFullScreen
          scrolling="no"
        />

        {/* Unified Landscape Orientation Prompt */}
        {isPortrait && !dismissWarning && (
          <OrientationPrompt
            target="landscape"
            backHref="/kids"
            backLabel="Exit Game"
            onDismiss={() => setDismissWarning(true)}
          />
        )}

        {/* Win Notification Overlay */}
        {showWinNotification && (
          <div className="absolute inset-0 z-[10002] bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-4">
            <div className="bg-[#fffdf9] dark:bg-slate-900 border-[3px] border-[#e6e1d6] dark:border-slate-700 rounded-[2rem] p-7 sm:p-10 max-w-md w-full text-center shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="w-28 h-28 mx-auto flex items-center justify-center mb-5">
                <img src="/badges/task_master_badge.webp?v=2" alt="Task Master Badge" className="w-full h-full object-contain drop-shadow-xl" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase mb-2">Badge Earned!</h2>
              <p className="text-slate-600 dark:text-slate-400 font-semibold text-sm sm:text-base mb-7">
                Congratulations! You completed the Task Master game and earned the Inspector Badge!
              </p>
              <div className="flex flex-col gap-3">
                <a 
                  href="/kids/badges?highlight=task%20master" 
                  className="w-full inline-flex items-center justify-center py-3.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-black uppercase tracking-widest transition-all shadow-[0_5px_0_#1d4ed8] active:translate-y-[3px] active:shadow-none text-sm"
                >
                  View in Badge Hall
                </a>
                <button 
                  onClick={() => setShowWinNotification(false)}
                  className="w-full inline-flex items-center justify-center py-3.5 bg-[#f7f5f0] hover:bg-[#ebe6dc] dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl font-black uppercase tracking-widest border-2 border-[#e6e1d6] dark:border-slate-700 transition-all text-sm cursor-pointer"
                >
                  Continue Playing
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
