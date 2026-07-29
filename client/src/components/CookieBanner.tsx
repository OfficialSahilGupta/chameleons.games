import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface CookieConsent {
  necessary: boolean;
  analytics: boolean;
  timestamp: string;
}

export default function CookieBanner() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('chameleons_cookie_consent');
    if (!consent) {
      // Small delay so it slides in after the page loads
      const timer = setTimeout(() => setIsVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleConsent = (acceptAnalytics: boolean) => {
    const consent: CookieConsent = {
      necessary: true, // Always required to play
      analytics: acceptAnalytics,
      timestamp: new Date().toISOString()
    };
    
    localStorage.setItem('chameleons_cookie_consent', JSON.stringify(consent));
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed bottom-[72px] lg:bottom-0 left-0 right-0 z-[110] p-4 sm:p-6 flex justify-center pointer-events-none"
        >
          <div className="w-full max-w-4xl bg-slate-900/90 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-5 sm:p-6 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pointer-events-auto overflow-hidden relative">
            
            {/* Ambient background glow */}
            <div className="absolute top-0 right-1/4 w-32 h-32 bg-green-500/10 rounded-full blur-[40px] pointer-events-none" />
            <div className="absolute bottom-0 left-1/4 w-32 h-32 bg-blue-500/10 rounded-full blur-[40px] pointer-events-none" />

            <div className="flex-1 relative z-10">
              <div className="flex items-center gap-3 mb-2">
                <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
                <h3 className="text-white font-black text-lg">Your Privacy</h3>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed max-w-2xl">
                We use cookies to enable critical gameplay features and analyze performance to improve the experience. We do not sell your data. You can accept all or choose to proceed with necessary cookies only.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto relative z-10 shrink-0">
              <button
                onClick={() => handleConsent(false)}
                className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm rounded-xl transition-colors border border-slate-600/50"
              >
                Reject Non-Essential
              </button>
              <button
                onClick={() => handleConsent(true)}
                className="px-6 py-3 bg-green-500 hover:bg-green-400 text-white font-bold text-sm rounded-xl transition-colors shadow-[0_5px_15px_rgba(34,197,94,0.3)]"
              >
                Accept All
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
