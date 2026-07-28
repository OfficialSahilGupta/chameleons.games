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
  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);
  
  const smoothX = useSpring(mouseX, { stiffness: 150, damping: 20 });
  const smoothY = useSpring(mouseY, { stiffness: 150, damping: 20 });
  
  const rotateX = useTransform(smoothY, [0, 1], ["12deg", "-12deg"]);
  const rotateY = useTransform(smoothX, [0, 1], ["-12deg", "12deg"]);
  
  const glareX = useTransform(smoothX, [0, 1], ["-20%", "120%"]);
  const glareY = useTransform(smoothY, [0, 1], ["-20%", "120%"]);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!containerRef.current) return;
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
      {/* Abstract Ambient Orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div 
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3], rotate: [0, 90, 0] }} 
          transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
          className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-green-500/20 rounded-full blur-[120px]" 
        />
        <motion.div 
          animate={{ scale: [1, 1.5, 1], opacity: [0.2, 0.4, 0.2], rotate: [0, -90, 0] }} 
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute bottom-[-20%] right-[-10%] w-[70%] h-[70%] bg-emerald-600/20 rounded-full blur-[130px]" 
        />
        
        {/* Animated grid floor */}
        <div className="absolute bottom-0 left-0 right-0 h-[50vh] opacity-30 pointer-events-none"
             style={{ backgroundImage: 'linear-gradient(rgba(34,197,94,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(34,197,94,0.1) 1px, transparent 1px)', backgroundSize: '60px 60px', transform: 'perspective(1000px) rotateX(75deg)', transformOrigin: 'top center' }}/>
      </div>

      <button onClick={() => navigate('/')} className="absolute top-8 left-8 text-slate-400 hover:text-white flex items-center gap-2 transition-colors z-50 group">
        <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        <span className="font-bold text-sm tracking-wider uppercase">Back</span>
      </button>

      <div className="w-full max-w-[1400px] mx-auto flex flex-col lg:flex-row items-center justify-between p-6 lg:p-12 relative z-10 gap-12 lg:gap-20 min-h-screen">
        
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
                className="flex-1 rounded-3xl border border-slate-700/50 p-6 flex flex-col justify-between shadow-2xl backdrop-blur-md relative overflow-hidden group hover:border-slate-500/50 transition-colors"
                style={{ background: 'linear-gradient(145deg, rgba(30,41,59,0.7) 0%, rgba(15,23,42,0.9) 100%)' }}
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-slate-500/10 rounded-full blur-[50px] pointer-events-none" />
                <div className="w-14 h-14 rounded-2xl bg-slate-800/80 border border-slate-600/50 flex items-center justify-center text-white shadow-inner mb-14 relative z-10">
                  <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
                <div className="relative z-10">
                  <div className="text-white font-black text-2xl tracking-wide mb-1">The Agent</div>
                  <div className="text-slate-400 text-sm font-medium">Track down the imposter before they escape.</div>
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

        {/* CENTER DIVIDER (Hidden on smaller screens, fills the vacant middle area) */}
        <div className="hidden xl:flex flex-col items-center justify-center relative w-16 shrink-0 h-[60vh] opacity-60">
          <div className="absolute top-0 bottom-0 w-[1px] bg-gradient-to-b from-transparent via-white/20 to-transparent" />
          <motion.div 
            animate={{ top: ['0%', '100%', '0%'], opacity: [0, 1, 0] }} 
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="w-[3px] h-32 bg-green-500 rounded-full shadow-[0_0_20px_#22c55e] z-10 absolute" 
          />
          
          <div className="flex flex-col gap-12 my-auto z-20">
            <div className="w-3 h-3 rounded-full border border-green-500/50 bg-green-500/30 shadow-[0_0_15px_#22c55e]" />
            <div className="w-3 h-3 rounded-full border border-white/20 bg-slate-900" />
            <div className="w-3 h-3 rounded-full border border-white/20 bg-slate-900" />
            <div className="w-3 h-3 rounded-full border border-white/20 bg-slate-900" />
            <div className="w-3 h-3 rounded-full border border-green-500/50 bg-green-500/30 shadow-[0_0_15px_#22c55e]" />
          </div>
        </div>

        {/* RIGHT LOGIN COLUMN */}
        <div className="flex-1 flex justify-center lg:justify-end w-full">
          {/* 3D PARALLAX CONTAINER */}
      <motion.div 
        ref={containerRef}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        initial={{ opacity: 0, scale: 0.8, y: 50, rotateX: 30 }}
        animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 1, type: "spring", bounce: 0.4 }}
        className="w-full max-w-[420px] relative z-10"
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
        <div className="p-8 sm:p-10" style={{ transformStyle: "preserve-3d" }}>
          
          {/* Floating Logo */}
          <div className="flex flex-col items-center mb-10 pointer-events-none" style={{ transform: "translateZ(60px)" }}>
            <div className="w-20 h-20 bg-gradient-to-br from-green-400 to-emerald-600 rounded-3xl flex items-center justify-center mb-6 shadow-[0_20px_40px_rgba(34,197,94,0.4)] relative">
              <div className="absolute inset-0 border-[3px] border-white/20 rounded-3xl mix-blend-overlay" />
              <svg viewBox="0 0 100 100" className="w-12 h-12 text-white" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75"/>
                <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" stroke="none"/>
              </svg>
            </div>
            <h1 className="font-display text-4xl text-white tracking-widest drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">CHAMELEONS</h1>
            <p className="text-green-400 font-bold text-xs tracking-[0.2em] uppercase mt-2 drop-shadow-md">Enter the shadows</p>
          </div>

          {/* Form Layer */}
          <div style={{ transform: "translateZ(30px)" }} className="relative z-20">
            {/* Mode Selector */}
            <div className="flex p-1.5 bg-slate-950/80 rounded-2xl mb-8 relative border border-white/5 shadow-inner backdrop-blur-md">
              {['login', 'register', 'guest'].map((m) => (
                <button
                  key={m}
                  onClick={() => switchMode(m as any)}
                  className={`flex-1 py-3 text-xs sm:text-sm font-black uppercase tracking-wider rounded-xl transition-all duration-300 z-10 ${mode === m ? 'text-white' : 'text-slate-500 hover:text-white'}`}
                >
                  {m}
                </button>
              ))}
              <motion.div 
                layoutId="loginTab"
                className="absolute top-1.5 bottom-1.5 w-[calc(33.33%-4px)] bg-slate-800/80 rounded-xl shadow-lg border border-white/10"
                initial={false}
                animate={{ x: mode === 'login' ? '4px' : mode === 'register' ? 'calc(100% + 6px)' : 'calc(200% + 8px)' }}
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            </div>

            <form onSubmit={handleAuth} className="space-y-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={mode}
                  initial={{ opacity: 0, rotateX: -20, y: 10 }}
                  animate={{ opacity: 1, rotateX: 0, y: 0 }}
                  exit={{ opacity: 0, rotateX: 20, y: -10 }}
                  transition={{ duration: 0.3 }}
                  style={{ transformStyle: "preserve-3d" }}
                  className="space-y-5"
                >
                  <div style={{ transform: "translateZ(10px)" }}>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                      maxLength={15}
                      placeholder="Alias / Username"
                      className="w-full bg-slate-950/50 border border-slate-700/50 text-white font-bold rounded-2xl px-5 py-4 focus:outline-none focus:border-green-500 focus:bg-slate-900 focus:ring-4 focus:ring-green-500/20 transition-all placeholder:text-slate-600 shadow-inner"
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
                        className="w-full bg-slate-950/50 border border-slate-700/50 text-white font-bold rounded-2xl px-5 py-4 focus:outline-none focus:border-green-500 focus:bg-slate-900 focus:ring-4 focus:ring-green-500/20 transition-all placeholder:text-slate-600 shadow-inner"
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
                className="w-full py-4 mt-6 bg-green-500 hover:bg-green-400 text-white font-black text-lg uppercase tracking-widest rounded-2xl transition-all duration-300 shadow-[0_10px_30px_rgba(34,197,94,0.4)] hover:shadow-[0_10px_40px_rgba(34,197,94,0.6)] disabled:opacity-50 disabled:grayscale flex items-center justify-center gap-3 group relative overflow-hidden"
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
      
      <p className="absolute bottom-8 w-full text-center text-slate-600 text-xs font-bold tracking-widest z-0 pointer-events-none">
        BY PLAYING, YOU ACCEPT THE <span className="text-slate-400">RULES OF DECEPTION</span>.
      </p>
    </div>
  );
}
