import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';

export default function Login() {
  const [mode, setMode] = useState<'login' | 'register' | 'guest'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  // --- 3D Parallax Tilt Logic ---
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    setIsMobile(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  
  const smoothX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 150, damping: 20 });
  
  const rotateX = useTransform(smoothY, [0, 1], ["12deg", "-12deg"]);
  const rotateY = useTransform(smoothX, [0, 1], ["-12deg", "12deg"]);
  
  const glareX = useTransform(smoothX, [0, 1], ["-20%", "120%"]);
  const glareY = useTransform(smoothY, [0, 1], ["-20%", "120%"]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isMobile || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width;
    const yPct = (e.clientY - rect.top) / rect.height;
    mouseX.set(xPct);
    mouseY.set(yPct);
  };
  
  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };
  // -----------------------------

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || (mode !== 'guest' && !password)) return;
    
    setLoading(true);
    setError(null);
    
    const endpoint = mode === 'guest' ? '/api/auth/guest' : `/api/auth/${mode}`;
    const payload = mode === 'guest' ? { username } : { username, password };

    try {
      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      
      const data = await res.json();
      if (res.ok) {
        setAuth(data.token, data.user);
        navigate('/lobby');
      } else {
        setError(data.message || `${mode === 'login' ? 'Login' : 'Registration'} failed`);
      }
    } catch {
      setError('Network error. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (m: 'login' | 'register' | 'guest') => {
    setMode(m);
    setUsername('');
    setPassword('');
    setError(null);
  };

  return (
    <div 
      className="min-h-[100dvh] bg-slate-950 flex relative overflow-hidden font-sans perspective-[2000px]"
      onMouseMove={handleMouseMove} 
      onMouseLeave={handleMouseLeave}
    >
      {/* Abstract Ambient Orbs & Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black">
        {/* Dynamic Star Particles */}
        <div className="absolute inset-0 opacity-[0.15] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjQiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjQiIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSIvPjwvc3ZnPg==')] pointer-events-none" />
        
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.3, 0.15], rotate: [0, 90, 0] }} 
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-blue-600/20 rounded-full blur-[120px]" 
        />
        <motion.div 
          animate={{ scale: [1, 1.5, 1], opacity: [0.15, 0.3, 0.15], rotate: [0, -90, 0] }} 
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-emerald-600/20 rounded-full blur-[130px]" 
        />
        
        {/* Animated grid floor */}
        <div className="absolute bottom-0 left-0 right-0 h-[50vh] opacity-30 pointer-events-none"
             style={{ backgroundImage: 'linear-gradient(rgba(34,197,94,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(34,197,94,0.1) 1px, transparent 1px)', backgroundSize: '60px 60px', transform: 'perspective(1000px) rotateX(75deg)', transformOrigin: 'top center' }}/>
      </div>

      {/* Back button — hidden on mobile (shown inside mobile strip instead) */}
      <button onClick={() => navigate('/')} className="hidden lg:flex absolute top-8 left-8 text-slate-400 hover:text-white items-center gap-2 transition-colors z-50 group">
        <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        <span className="font-bold text-sm tracking-wider uppercase">Back</span>
      </button>

      <div className="w-full max-w-[1400px] mx-auto flex flex-col lg:flex-row items-center justify-between p-4 sm:p-6 lg:p-12 relative z-10 gap-6 lg:gap-20 lg:min-h-[100dvh]" style={{ paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))' }}>
        
        {/* MOBILE HERO BRANDING STRIP — hidden on desktop (left column handles it) */}
        <div className="lg:hidden w-full text-left shrink-0">
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, type: 'spring' }}>
            {/* Mobile back button inline */}
            <button onClick={() => navigate('/')} className="flex items-center gap-1.5 text-slate-400 hover:text-white transition-colors mb-4 group">
              <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              <span className="font-bold text-xs tracking-wider uppercase">Back</span>
            </button>
            <h2 className="font-display text-4xl sm:text-5xl text-white font-black leading-[0.9]">
              TRUST<br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-300">NO ONE.</span>
            </h2>
            <p className="text-slate-400 text-xs sm:text-sm mt-1.5 font-medium">The ultimate game of deception &amp; social deduction</p>
          </motion.div>
        </div>

        {/* LEFT BRANDING COLUMN (Hidden on small screens) */}
        <div className="hidden lg:flex flex-col justify-center flex-1 h-full">
          <motion.div initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, type: "spring", bounce: 0.4 }}>
            <h2 className="font-display text-7xl xl:text-[6rem] text-white font-black leading-[0.9] mb-8 drop-shadow-2xl">
              TRUST<br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-500 to-emerald-300">NO ONE.</span>
            </h2>
            <p className="text-slate-400 text-lg xl:text-xl max-w-md mb-16 leading-relaxed">
              Step into the ultimate game of social deduction. Blend in, deceive your friends, or hunt down the chameleon before it's too late.
            </p>
            
            {/* Floating Assets Visual */}
            <div className="flex flex-row gap-6 w-full max-w-xl perspective-[1000px] mt-8">
              {/* Agent Card */}
              <motion.div 
                animate={{ y: [-5, 5, -5], rotateY: [0, 5, 0] }} 
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="flex-1 rounded-3xl border border-blue-500/40 p-6 flex flex-col justify-between shadow-[0_20px_50px_rgba(59,130,246,0.15)] backdrop-blur-md relative overflow-hidden group hover:border-blue-400/60 transition-colors"
                style={{ background: 'linear-gradient(145deg, rgba(30,58,138,0.5) 0%, rgba(15,23,42,0.8) 100%)' }}
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full blur-[50px] pointer-events-none" />
                <div className="w-14 h-14 rounded-2xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shadow-inner mb-14 relative z-10">
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
                <div className="relative z-10">
                  <div className="text-white font-black text-2xl tracking-wide mb-1 drop-shadow-md">The Agent</div>
                  <div className="text-blue-400 text-sm font-bold">Track down the imposter before they escape.</div>
                </div>
              </motion.div>

              {/* Chameleon Card */}
              <motion.div 
                animate={{ y: [5, -5, 5], rotateY: [0, -5, 0] }} 
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="flex-1 rounded-3xl border border-green-500/40 p-6 flex flex-col justify-between shadow-[0_20px_50px_rgba(34,197,94,0.15)] backdrop-blur-xl relative overflow-hidden group hover:border-green-400/60 transition-colors"
                style={{ background: 'linear-gradient(145deg, rgba(20,83,45,0.4) 0%, rgba(2,44,34,0.7) 100%)' }}
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/20 rounded-full blur-[50px] pointer-events-none" />
                <div className="w-14 h-14 rounded-2xl bg-green-500/20 border border-green-500/40 flex items-center justify-center shadow-inner mb-14 relative z-10">
                  <svg viewBox="0 0 100 100" className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75"/>
                    <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" stroke="none"/>
                  </svg>
                </div>
                <div className="relative z-10">
                  <div className="text-white font-black text-2xl tracking-wide mb-1 drop-shadow-md">Chameleon</div>
                  <div className="text-green-400 text-sm font-bold">Blend in. Survive. Win.</div>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* CENTER DIVIDER - EPIC 'VS' GRAPHIC */}
        <div className="hidden xl:flex flex-col items-center justify-center relative w-24 shrink-0 h-[60vh]">
          <div className="absolute top-0 bottom-0 w-[1px] bg-gradient-to-b from-transparent via-white/10 to-transparent" />
          <motion.div 
            animate={{ rotateY: 360 }}
            transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
            className="w-20 h-20 rounded-full bg-slate-900 border border-slate-700/50 flex items-center justify-center shadow-[0_0_30px_rgba(255,255,255,0.05)] backdrop-blur-md relative z-20"
            style={{ transformStyle: "preserve-3d" }}
          >
            <div className="absolute inset-0 rounded-full border border-white/5" style={{ transform: "translateZ(10px)" }} />
            <span className="font-display font-black text-2xl text-transparent bg-clip-text bg-gradient-to-br from-slate-200 to-slate-500" style={{ transform: "translateZ(20px)" }}>VS</span>
          </motion.div>
          
          {/* Subtle connecting pulse */}
          <motion.div 
            animate={{ opacity: [0, 1, 0], scale: [0.8, 1.2, 0.8] }}
            transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-white/5 rounded-full blur-xl z-10"
          />
        </div>

        {/* RIGHT LOGIN COLUMN */}
        <div className="w-full lg:flex-1 flex items-center justify-center lg:justify-end">
          {/* 3D PARALLAX CONTAINER */}
      <motion.div 
        ref={containerRef}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        initial={{ opacity: 0, scale: 0.8, y: 50, rotateX: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 1, type: "spring", bounce: 0.4 }}
        className="w-full max-w-[320px] sm:max-w-[380px] lg:max-w-[420px] relative z-10"
      >
        {/* Deep Background Glass Layer */}
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] shadow-[0_50px_100px_rgba(0,0,0,0.8),0_0_40px_rgba(34,197,94,0.15)] overflow-hidden pointer-events-none" style={{ transform: "translateZ(-20px)" }}>
          {/* Tracking Glare */}
          <motion.div 
            className="absolute inset-0 w-[200%] h-[200%] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.12)_0%,transparent_50%)] mix-blend-overlay"
            style={{ left: glareX, top: glareY, transform: 'translate(-50%, -50%)' }}
          />
        </div>

        {/* Foreground Content Layer */}
        <div className="p-5 sm:p-8 lg:p-10" style={{ transformStyle: "preserve-3d" }}>
          
          {/* Floating Logo */}
          <div className="flex flex-col items-center mb-4 sm:mb-10 pointer-events-none" style={{ transform: "translateZ(60px)" }}>
            <div className="w-12 h-12 sm:w-20 sm:h-20 bg-gradient-to-br from-green-400 to-emerald-600 rounded-2xl sm:rounded-3xl flex items-center justify-center mb-2 sm:mb-6 shadow-[0_20px_40px_rgba(34,197,94,0.4)] relative">
              <div className="absolute inset-0 border-[3px] border-white/20 rounded-3xl mix-blend-overlay" />
              <svg viewBox="0 0 100 100" className="w-12 h-12 text-white" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75"/>
                <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" stroke="none"/>
              </svg>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl text-white tracking-widest drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">CHAMELEONS</h1>
            <p className="text-green-400 font-bold text-[10px] sm:text-xs tracking-[0.2em] uppercase mt-1 sm:mt-2 drop-shadow-md">Enter the shadows</p>
          </div>

          {/* Form Layer */}
          <div style={{ transform: "translateZ(30px)" }} className="relative z-20">
            {/* Mode Switcher */}
            <div className="flex bg-slate-900/50 p-1 rounded-2xl mb-4 sm:mb-5 relative border border-slate-700/50 shadow-inner" style={{ transform: "translateZ(10px)" }}>
              {['login', 'register', 'guest'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchMode(m as any)}
                  className={`flex-1 py-2 sm:py-3 text-xs sm:text-sm font-bold rounded-xl transition-colors relative z-10 ${mode === m ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
                >
                  {mode === m && (
                    <motion.div
                      layoutId="loginTab"
                      className="absolute inset-0 bg-green-500/20 border border-green-500/40 rounded-xl -z-10"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  {m === 'login' ? 'Sign In' : m === 'register' ? 'Register' : 'Guest'}
                </button>
              ))}
            </div>

            <form onSubmit={handleAuth} className="space-y-3 sm:space-y-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, rotateX: -20, y: 10 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  exit={{ opacity: 0, rotateX: 20, y: -10 }}
                  transition={{ duration: 0.3 }}
                  style={{ transformStyle: "preserve-3d" }}
                  className="space-y-3 sm:space-y-5"
                >
                  <div style={{ transform: "translateZ(10px)" }}>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      maxLength={15}
                      placeholder="Alias / Username"
                      className="w-full bg-slate-950/50 border border-slate-700/50 text-white font-bold rounded-2xl px-4 py-3 sm:py-4 focus:outline-none focus:border-green-500 focus:bg-slate-900 focus:ring-4 focus:ring-green-500/20 transition-all placeholder:text-slate-600 shadow-inner text-sm sm:text-base"
                    />
                  </div>
                  
                  {mode !== 'guest' && (
                    <div style={{ transform: "translateZ(20px)" }}>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        placeholder="••••••••"
                        className="w-full bg-slate-950/50 border border-slate-700/50 text-white font-bold rounded-2xl px-4 py-3 focus:outline-none focus:border-green-500 focus:bg-slate-900 focus:ring-4 focus:ring-green-500/20 transition-all placeholder:text-slate-600 shadow-inner text-sm sm:text-base"
                      />
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              <AnimatePresence>
                {error && (
                  <motion.div initial={{ opacity: 0, scale: 0.9, y: 5 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 5 }} className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-sm font-bold text-center flex items-center justify-center gap-2 backdrop-blur-md" style={{ transform: "translateZ(30px)" }}>
                    <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="submit"
                disabled={loading || !username || (mode !== 'guest' && !password)}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.95 }}
                style={{ transform: "translateZ(40px)" }}
                className="w-full py-3 sm:py-4 mt-4 sm:mt-6 bg-green-500 hover:bg-green-400 text-white font-black text-base sm:text-lg uppercase tracking-widest rounded-2xl transition-all duration-300 shadow-[0_10px_30px_rgba(34,197,94,0.4)] hover:shadow-[0_10px_40px_rgba(34,197,94,0.6)] disabled:opacity-50 disabled:grayscale flex items-center justify-center gap-3 group relative overflow-hidden"
              >
                {/* Button Glare */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -skew-x-12 -translate-x-[150%] group-hover:translate-x-[150%] transition-transform duration-700 ease-in-out" />
                
                {loading ? (
                  <svg className="w-6 h-6 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" strokeDasharray="31" strokeDashoffset="10"/>
                  </svg>
                ) : (
                  <>
                    {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Join Now' : 'Play as Guest'}
                    <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
                  </>
                )}
              </motion.button>
            </form>
          </div>
        </div>
      </motion.div>
        </div>
      </div>
      
      <p className="absolute bottom-4 w-full text-center text-slate-700/60 dark:text-slate-600 text-[10px] sm:text-xs font-bold tracking-widest z-0 pointer-events-none hidden sm:block">
        BY PLAYING, YOU ACCEPT THE <span className="text-slate-400">RULES OF DECEPTION</span>.
      </p>
    </div>
  );
}
