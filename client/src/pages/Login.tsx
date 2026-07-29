import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion';

export default function Login() {
  const [mode, setMode] = useState<'login' | 'register' | 'guest'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  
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
    if (!username || (mode !== 'guest' && !password) || (mode === 'register' && !email)) return;
    
    setLoading(true);
    setError(null);
    
    const endpoint = mode === 'guest' ? '/api/auth/guest' : `/api/auth/${mode}`;
    const payload: any = mode === 'guest' ? { username } : { username, password };
    if (mode === 'register') payload.email = email;
    
    const storedConsent = localStorage.getItem('chameleons_cookie_consent');
    if (storedConsent) {
      try {
        payload.cookieConsent = JSON.parse(storedConsent);
      } catch (e) {}
    }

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
    setEmail('');
    setError(null);
  };

  return (
    <div className="min-h-[100dvh] w-full bg-slate-950 flex flex-col lg:flex-row font-sans relative overflow-hidden">
      
      {/* LEFT COLUMN - Background graphics and Branding */}
      <div className="relative flex-1 flex flex-col justify-center p-6 lg:p-16 xl:p-24 z-10 min-h-[100dvh]">
        {/* Background Ambient Effects (Anchored to left side) */}
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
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

        {/* Back Button */}
        <button onClick={() => navigate('/')} className="absolute top-8 left-6 lg:left-12 text-slate-400 hover:text-white flex items-center gap-2 transition-colors z-50 group">
          <svg className="w-5 h-5 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          <span className="font-bold text-sm tracking-wider uppercase">Back</span>
        </button>

        {/* Branding Content */}
        <div className="relative z-10 w-full max-w-[600px] mt-16 lg:mt-0 mx-auto lg:mx-0">
          <motion.div initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 1, type: "spring", bounce: 0.4 }}>
            <h2 className="font-display text-5xl sm:text-6xl xl:text-7xl text-white font-black leading-[0.9] mb-4 drop-shadow-2xl tracking-tight">
              TRUST<br/>
              <span className="text-green-400 whitespace-nowrap">NO ONE.</span>
            </h2>
            <p className="text-slate-400 text-sm sm:text-base xl:text-lg max-w-[400px] mb-8 leading-relaxed">
              Step into the ultimate game of social deduction. Blend in, deceive your friends, or hunt down the chameleon before it's too late.
            </p>
            
            {/* Floating Assets Visual */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4 w-full max-w-[480px] perspective-[1000px] mb-8">
              {/* Agent Card */}
              <motion.div 
                animate={{ y: [-3, 3, -3] }} 
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                className="rounded-2xl border border-blue-500/20 p-3 sm:p-4 flex flex-col justify-center shadow-[0_10px_30px_rgba(59,130,246,0.1)] bg-slate-900/50 backdrop-blur-sm relative overflow-hidden group hover:border-blue-500/40 transition-colors min-h-[120px] sm:min-h-[140px]"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/10 rounded-full blur-[30px] pointer-events-none" />
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shadow-inner mb-3 sm:mb-4 relative z-10">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                </div>
                <div className="relative z-10">
                  <div className="text-white font-black text-lg sm:text-xl tracking-wide mb-1 drop-shadow-md">The Agent</div>
                  <div className="text-blue-400 text-[10px] sm:text-xs font-bold leading-snug">Track down the imposter before they escape.</div>
                </div>
              </motion.div>

              {/* Chameleon Card */}
              <motion.div 
                animate={{ y: [3, -3, 3] }} 
                transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="rounded-2xl border border-green-500/20 p-3 sm:p-4 flex flex-col justify-center shadow-[0_10px_30px_rgba(34,197,94,0.1)] bg-slate-900/50 backdrop-blur-sm relative overflow-hidden group hover:border-green-500/40 transition-colors min-h-[120px] sm:min-h-[140px]"
              >
                <div className="absolute top-0 right-0 w-24 h-24 bg-green-500/10 rounded-full blur-[30px] pointer-events-none" />
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-green-500/20 border border-green-500/40 flex items-center justify-center shadow-inner mb-3 sm:mb-4 relative z-10">
                  <svg viewBox="0 0 100 100" className="w-5 h-5 sm:w-6 sm:h-6 text-green-400" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75"/>
                    <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" stroke="none"/>
                  </svg>
                </div>
                <div className="relative z-10">
                  <div className="text-white font-black text-lg sm:text-xl tracking-wide mb-1 drop-shadow-md">Chameleon</div>
                  <div className="text-green-400 text-[10px] sm:text-xs font-bold leading-snug">Blend in. Survive. Win.</div>
                </div>
              </motion.div>
            </div>

            {/* Registered User Features */}
            <motion.div 
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}
              className="w-full max-w-[480px] pt-6 border-t border-slate-700/50"
            >
              <h3 className="text-slate-400 text-xs font-bold tracking-widest uppercase mb-5 flex items-center gap-3">
                <span className="w-8 h-px bg-slate-700"></span>
                Unlock with Free Account
              </h3>
              <div className="grid grid-cols-2 gap-y-5 gap-x-6">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                  </div>
                  <div><div className="text-white font-bold text-sm">Friends List</div><div className="text-slate-500 text-xs mt-0.5">Party up easily</div></div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-400 shrink-0">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"/></svg>
                  </div>
                  <div><div className="text-white font-bold text-sm">Stat Tracking</div><div className="text-slate-500 text-xs mt-0.5">See your win rate</div></div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                  </div>
                  <div><div className="text-white font-bold text-sm">Custom Avatar</div><div className="text-slate-500 text-xs mt-0.5">Express yourself</div></div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center text-yellow-400 shrink-0">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"/></svg>
                  </div>
                  <div><div className="text-white font-bold text-sm whitespace-nowrap">Quests &amp; XP</div><div className="text-slate-500 text-xs mt-0.5">Earn rewards</div></div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* CENTER DECORATIVE VS BADGE (Visible only on lg+ screens) */}
      <div className="hidden lg:flex absolute top-1/2 right-[480px] xl:right-[540px] translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute w-28 h-28 border border-slate-700/50 border-dashed rounded-full"
        />
        <motion.div 
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="w-20 h-20 bg-slate-900 border-[3px] border-green-500/50 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(34,197,94,0.3)] backdrop-blur-md relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 to-blue-500/20" />
          <span className="font-display font-black text-2xl text-white drop-shadow-md relative z-10 italic">VS</span>
        </motion.div>
      </div>

      {/* RIGHT COLUMN - Login Panel */}
      <div className="w-full lg:w-[480px] xl:w-[540px] shrink-0 bg-slate-900 border-t lg:border-t-0 lg:border-l border-slate-700/50 shadow-[-20px_0_40px_rgba(0,0,0,0.5)] relative z-20 flex flex-col items-center justify-center p-6 sm:p-12 min-h-[100dvh]">
        
        {/* Form Container */}
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, type: "spring", bounce: 0.4 }}
          className="w-full max-w-[380px] relative z-10"
        >
          {/* Logo */}
          <div className="flex flex-col items-center mb-10">
            <div className="w-20 h-20 bg-green-500 rounded-[24px] flex items-center justify-center mb-6 shadow-[0_15px_30px_rgba(34,197,94,0.3)] relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-white/30 to-transparent mix-blend-overlay" />
              <svg viewBox="0 0 100 100" className="w-12 h-12 text-white relative z-10" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75"/>
                <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" stroke="none"/>
              </svg>
            </div>
            <h1 className="font-display text-4xl text-white tracking-widest drop-shadow-md">CHAMELEONS</h1>
            <p className="text-green-400 font-bold text-xs tracking-[0.2em] uppercase mt-2">Enter the shadows</p>
          </div>

          {/* Mode Switcher */}
          <div className="flex bg-slate-950/50 p-1.5 rounded-2xl mb-6 relative border border-slate-800 shadow-inner">
            {['login', 'register', 'guest'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => switchMode(m as any)}
                className={`flex-1 py-3 text-sm font-bold rounded-xl transition-colors relative z-10 ${mode === m ? 'text-white' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {mode === m && (
                  <motion.div
                    layoutId="loginTab"
                    className="absolute inset-0 bg-slate-800 border border-slate-700/50 rounded-xl -z-10 shadow-sm"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                {m === 'login' ? 'Sign In' : m === 'register' ? 'Register' : 'Guest'}
              </button>
            ))}
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    maxLength={15}
                    placeholder={mode === 'guest' ? "Pick your nickname" : "Alias / Username"}
                    className="w-full bg-slate-950/50 border border-slate-800 text-white font-bold rounded-2xl px-5 py-4 focus:outline-none focus:border-green-500 focus:bg-slate-900 focus:ring-4 focus:ring-green-500/20 transition-all placeholder:text-slate-600 shadow-inner"
                  />
                  {mode === 'register' && (
                    <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="text-[10px] text-slate-500 font-bold mt-2 px-1">
                      * Must be unique, 3-15 chars, alphanumeric.
                    </motion.p>
                  )}
                </div>
                  {mode === 'register' && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="pt-2">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        placeholder="Email Address"
                        className="w-full bg-slate-950/50 border border-slate-800 text-white font-bold rounded-2xl px-5 py-4 focus:outline-none focus:border-green-500 focus:bg-slate-900 focus:ring-4 focus:ring-green-500/20 transition-all placeholder:text-slate-600 shadow-inner"
                      />
                    </motion.div>
                  )}
                  
                  {mode !== 'guest' && (
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="••••••••"
                      className="w-full bg-slate-950/50 border border-slate-800 text-white font-bold rounded-2xl px-5 py-4 pr-12 focus:outline-none focus:border-green-500 focus:bg-slate-900 focus:ring-4 focus:ring-green-500/20 transition-all placeholder:text-slate-600 shadow-inner"
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                    >
                      {showPassword ? (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" /></svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                      )}
                    </button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            <AnimatePresence>
              {error && (
                <motion.div initial={{ opacity: 0, scale: 0.9, y: 5 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 5 }} className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-sm font-bold text-center flex items-center justify-center gap-2 backdrop-blur-md mt-4">
                  <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="submit"
              disabled={loading || !username || (mode !== 'guest' && !password)}
              className="w-full py-4 mt-8 bg-green-500 hover:bg-green-400 text-white font-black text-lg uppercase tracking-widest rounded-2xl transition-all duration-300 shadow-[0_10px_30px_rgba(34,197,94,0.3)] hover:shadow-[0_10px_40px_rgba(34,197,94,0.5)] disabled:opacity-50 disabled:grayscale flex items-center justify-center gap-3 group relative overflow-hidden active:scale-95"
            >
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
            </button>
          </form>

          <div className="mt-12 w-full flex justify-center">
            <p className="text-slate-600 text-[10px] font-bold tracking-widest uppercase text-center max-w-[300px] leading-relaxed">
              BY PLAYING, YOU ACCEPT THE <br/>
              <button type="button" onClick={() => setShowRulesModal(true)} className="text-slate-400 hover:text-white transition-colors underline decoration-slate-600 underline-offset-4 mt-1 mr-1.5">RULES OF DECEPTION</button>
              AND 
              <button type="button" onClick={() => setShowPrivacyModal(true)} className="text-slate-400 hover:text-white transition-colors underline decoration-slate-600 underline-offset-4 mt-1 ml-1.5">PRIVACY POLICY</button>.
            </p>
          </div>

          {/* Mobile Only: Community Section */}
          <div className="lg:hidden mt-16 w-full flex flex-col items-center border-t border-slate-800 pt-8 pb-4">
            <p className="text-slate-500 text-[10px] font-bold tracking-widest uppercase mb-4">Trusted by 10,000+ Agents</p>
            <div className="flex -space-x-3 mb-6">
              {[1, 2, 3, 4, 5].map((i) => (
                <img key={i} src={`https://api.dicebear.com/7.x/avataaars/svg?seed=agent${i}&backgroundColor=1e293b`} alt="player" className="w-10 h-10 rounded-full border-2 border-slate-900 bg-slate-800" />
              ))}
            </div>
            
            <div className="flex gap-4">
              {/* Discord */}
              <a href="#" className="flex items-center gap-2 bg-[#5865F2]/10 text-[#5865F2] hover:bg-[#5865F2]/20 transition-colors px-4 py-2 rounded-xl text-xs font-bold border border-[#5865F2]/20">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0a12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057a19.9 19.9 0 0 0 5.993 3.03a.078.078 0 0 0 .084-.028a14.09 14.09 0 0 0 1.226-1.994a.076.076 0 0 0-.041-.106a13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128a10.2 10.2 0 0 0 .372-.292a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.118.098.246.198.373.292a.077.077 0 0 1-.006.127a12.299 12.299 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028a19.839 19.839 0 0 0 6.002-3.03a.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.956-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419c0-1.333.955-2.419 2.157-2.419c1.21 0 2.176 1.096 2.157 2.42c0 1.333-.946 2.418-2.157 2.418z"/></svg>
              Discord
              </a>
              {/* Reddit */}
              <a href="#" className="flex items-center gap-2 bg-[#FF4500]/10 text-[#FF4500] hover:bg-[#FF4500]/20 transition-colors px-4 py-2 rounded-xl text-xs font-bold border border-[#FF4500]/20">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M24 11.779c0-1.459-1.192-2.645-2.657-2.645-.715 0-1.363.275-1.84.731-2.01-1.383-4.736-2.261-7.807-2.368l1.657-7.859 5.485 1.168c.02.004.039.009.059.009.914 0 1.668-.767 1.668-1.706 0-.939-.754-1.705-1.668-1.705-1.282 0-2.434.903-2.618 2.158l-5.965-1.266c-.198-.041-.403.064-.479.252l-1.887 8.922c-3.136.088-5.918.969-7.973 2.366-.477-.456-1.125-.731-1.84-.731C1.192 9.134 0 10.32 0 11.779c0 1.074.646 1.996 1.571 2.422-.054.271-.082.551-.082.836 0 4.148 4.707 7.514 10.51 7.514 5.804 0 10.511-3.366 10.511-7.514 0-.285-.028-.565-.082-.836.925-.426 1.572-1.348 1.572-2.422zM12 20.932c-4.887 0-8.857-2.651-8.857-5.908 0-3.256 3.97-5.907 8.857-5.907 4.887 0 8.857 2.651 8.857 5.907 0 3.257-3.97 5.908-8.857 5.908z"/><path d="M12 18.232c-1.956 0-3.791-.564-4.81-1.464-.179-.158-.196-.431-.038-.61.158-.179.431-.196.61-.038 1.054.931 2.825 1.517 4.238 1.517 1.413 0 3.184-.586 4.238-1.517.179-.158.452-.141.61.038.158.179.141.452-.038.61-1.019.9-2.854 1.464-4.81 1.464z"/><circle cx="7.712" cy="14.338" r="1.677"/><circle cx="16.288" cy="14.338" r="1.677"/></svg>
              Reddit
              </a>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Rules of Deception Modal */}
      <AnimatePresence>
        {showRulesModal && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} 
              animate={{ scale: 1, y: 0 }} 
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-green-500/10 rounded-full blur-[50px] pointer-events-none" />
              
              <button 
                onClick={() => setShowRulesModal(false)}
                className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>

              <h3 className="font-display text-2xl sm:text-3xl text-white font-black mb-2">RULES OF DECEPTION</h3>
              <p className="text-green-400 font-bold text-[10px] tracking-widest uppercase mb-6">Read carefully, agent.</p>

              <div className="space-y-6 text-slate-300 text-sm leading-relaxed max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center font-black text-white shrink-0">1</div>
                  <div>
                    <h4 className="text-white font-bold mb-1">Blend In</h4>
                    <p>If you are the Chameleon, your objective is to stay hidden. Pay attention to context clues and pretend you know the secret word.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center font-black text-white shrink-0">2</div>
                  <div>
                    <h4 className="text-white font-bold mb-1">Hunt Down</h4>
                    <p>If you are an Agent, your goal is to find the Chameleon. Ask probing questions, but don't be too obvious or the Chameleon will guess the secret word!</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center font-black text-white shrink-0">3</div>
                  <div>
                    <h4 className="text-white font-bold mb-1">Trust No One</h4>
                    <p>Everyone is a suspect. Even your closest friends will lie to your face to secure a victory.</p>
                  </div>
                </div>
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center font-black text-white shrink-0">4</div>
                  <div>
                    <h4 className="text-white font-bold mb-1">Fair Play</h4>
                    <p>No outside communication, no screen peeking, and respect the voting timer. Keep the game fun for everyone.</p>
                  </div>
                </div>
              </div>
              
              <button 
                onClick={() => setShowRulesModal(false)}
                className="w-full mt-8 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-colors"
              >
                I UNDERSTAND
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Privacy Policy Modal */}
      <AnimatePresence>
        {showPrivacyModal && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }} 
              animate={{ scale: 1, y: 0 }} 
              exit={{ scale: 0.95, y: 20 }}
              className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-40 h-40 bg-blue-500/10 rounded-full blur-[50px] pointer-events-none" />
              
              <button 
                onClick={() => setShowPrivacyModal(false)}
                className="absolute top-6 right-6 text-slate-500 hover:text-white transition-colors"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>

              <h3 className="font-display text-2xl sm:text-3xl text-white font-black mb-2">PRIVACY POLICY</h3>
              <p className="text-blue-400 font-bold text-[10px] tracking-widest uppercase mb-6">Your data is safe with us.</p>

              <div className="space-y-6 text-slate-300 text-sm leading-relaxed max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                <div>
                  <h4 className="text-white font-bold mb-1">1. Data Collection</h4>
                  <p>We only collect the username you provide and minimal game statistics necessary for gameplay and leaderboards.</p>
                </div>
                <div>
                  <h4 className="text-white font-bold mb-1">2. No Third-Party Selling</h4>
                  <p>Your data remains within the Chameleons servers. We do not sell or share your data with advertisers or third-party trackers.</p>
                </div>
                <div>
                  <h4 className="text-white font-bold mb-1">3. Guest Accounts</h4>
                  <p>Guest account data is temporary and will be cleared eventually. If you wish to keep your stats, register for a full account.</p>
                </div>
              </div>
              
              <button 
                onClick={() => setShowPrivacyModal(false)}
                className="w-full mt-8 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-colors"
              >
                GOT IT
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
