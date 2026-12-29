import React, { useState, useEffect } from 'react';
import { Head, Link } from '@inertiajs/react';
import { ChevronLeft, AlertTriangle, X } from 'lucide-react';
import RootLayout from '@/Layouts/RootLayout';
import { Navigation } from '@/Components/navigation';
import { Footer } from '@/Components/footer';
import GameContainer from '@/Components/Game/GameContainer';

export default function GameDemo() {
  const [showWarning, setShowWarning] = useState(false);

  useEffect(() => {
    const cores = navigator.hardwareConcurrency || 4;
    const memory = (navigator as any).deviceMemory || 4;
    if (cores < 4 || memory < 4) {
      setShowWarning(true);
    }
  }, []);

  return (
    <>
      <Head title="3D Hazard Hunt | SafeScape" />
      <div className="min-h-screen flex flex-col relative bg-slate-950 text-white">
        <Navigation />

        <main className="flex-grow pt-[96px] sm:pt-[116px] pb-12 w-full relative z-10">
          <section className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 w-full">
            {/* Compact In-Flow Header */}
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5">
                <Link
                  href="/kids/challenges"
                  className="inline-flex items-center gap-1.5 text-slate-200 font-bold hover:text-orange-400 transition-all text-xs sm:text-sm bg-slate-900 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-2xl border-2 border-slate-700/80 shadow-[0_3px_0_#020617] active:translate-y-[2px] active:shadow-none shrink-0"
                >
                  <ChevronLeft className="h-4 w-4 stroke-[2.75]" />
                  <span>Activities</span>
                </Link>
                <div>
                  <h1 className="text-xl sm:text-3xl font-black text-white tracking-tight leading-none">
                    3D <span className="text-orange-400">Hazard Hunt</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-400 font-medium mt-1">
                    Rotate the room, spot hidden fire hazards, and clear them before time runs out.
                  </p>
                </div>
              </div>
            </div>

            {showWarning && (
              <div className="mb-5 bg-amber-500/10 border-2 border-amber-500/30 rounded-2xl p-4 flex items-start gap-3.5 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="bg-amber-500/20 p-2 rounded-xl shrink-0">
                  <AlertTriangle className="h-5 w-5 text-amber-400" />
                </div>
                <div className="flex-grow min-w-0">
                  <h3 className="text-amber-400 font-black text-sm sm:text-base mb-0.5">
                    Performance Notice
                  </h3>
                  <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                    Your device may run this 3D simulation at lower framerates. Closing background tabs or apps can help it run smoother.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowWarning(false)}
                  className="shrink-0 p-1.5 hover:bg-amber-500/20 rounded-xl transition-colors text-amber-400 cursor-pointer"
                  aria-label="Dismiss warning"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* The 3D Game Container */}
            <GameContainer />
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}

GameDemo.layout = (page: React.ReactNode) => <RootLayout>{page}</RootLayout>;
