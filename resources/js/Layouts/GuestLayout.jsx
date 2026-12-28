import { Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';

export default function GuestLayout({ children }) {
    return (
        <div className="min-h-dvh bg-white dark:bg-slate-950 bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] flex flex-col items-center justify-center p-4 sm:p-6 transition-colors duration-500">
            <div className="w-full max-w-md flex flex-col items-center">
                {/* Brand Header matching AuthPage */}
                <Link href="/" className="flex flex-col items-center gap-3 mb-6 group">
                    <div className="flex items-center gap-3">
                        <div className="h-14 w-14 bg-white dark:bg-slate-900 rounded-full shadow-md border border-slate-100 dark:border-slate-800 flex items-center justify-center p-1.5">
                            <img
                                src="/bfp-logo-red.webp"
                                alt="BFP Logo"
                                width={48}
                                height={48}
                                className="object-contain w-full h-full"
                            />
                        </div>
                        <div className="h-14 w-14 bg-white dark:bg-slate-900 rounded-full shadow-md border border-slate-100 dark:border-slate-800 flex items-center justify-center p-1">
                            <img
                                src="/berong-official-logo.webp"
                                alt="Berong E-Learning Logo"
                                width={48}
                                height={48}
                                className="object-contain w-full h-full rounded-full"
                            />
                        </div>
                    </div>
                    <div className="text-center">
                        <span className="block text-2xl sm:text-3xl font-black text-[#d60000] dark:text-red-500 tracking-tight group-hover:opacity-90 transition-opacity">
                            Berong E-Learning
                        </span>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                            BFP Sta. Cruz Fire Safety Education
                        </span>
                    </div>
                </Link>

                {/* SafeScape Card Container */}
                <div className="w-full overflow-hidden bg-white dark:bg-slate-900 px-6 py-7 sm:px-8 sm:py-8 shadow-2xl border-[2px] sm:border-[3px] border-[#fb923c] dark:border-orange-500/60 rounded-3xl transition-colors duration-500">
                    {children}
                </div>

                {/* Back to Home Link */}
                <Link
                    href="/"
                    className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back to Home
                </Link>
            </div>
        </div>
    );
}
