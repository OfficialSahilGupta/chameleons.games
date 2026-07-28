import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useInView, useMotionValue, animate, type Transition } from 'framer-motion';
import { useAuthStore } from '../store/authStore';

const easeOut: Transition = { type: 'spring', stiffness: 60, damping: 18 };
const stagger = (i: number): Transition => ({ delay: i * 0.1, type: 'spring', stiffness: 60, damping: 18 });
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* ── Particles ── */
function Particles() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {Array.from({ length: 18 }).map((_, i) => (
        <div key={i} className="absolute rounded-full bg-green-500"
          style={{ width: `${2 + Math.random() * 2}px`, height: `${2 + Math.random() * 2}px`, left: `${Math.random() * 100}%`, top: `${20 + Math.random() * 80}%`, opacity: 0.1 + Math.random() * 0.2, animation: `particle-rise ${6 + Math.random() * 8}s ${Math.random() * 8}s ease-in-out infinite` }}/>
      ))}
    </div>
  );
}

/* ── Animated Counter ── */
function Counter({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const count = useMotionValue(0);
  useEffect(() => {
    if (!inView) return;
    const controls = animate(count, to, { duration: 2, ease: 'easeOut' });
    count.on('change', v => { if (ref.current) ref.current.textContent = Math.round(v).toLocaleString() + suffix; });
    return controls.stop;
  }, [inView, to, suffix, count]);
  return <span ref={ref}>0{suffix}</span>;
}

/* ── Gameplay Mockup ── */
const PLAYERS = [
  { name: 'Aria', color: '#22c55e', seed: 'aria' },
  { name: 'Blaze', color: '#8b5cf6', seed: 'blaze' },
  { name: 'Nova', color: '#f59e0b', seed: 'nova' },
  { name: 'Zara', color: '#ec4899', seed: 'zara' },
  { name: 'Remy', color: '#60a5fa', seed: 'remy' },
];

const SCENARIOS = [
  { 
    word: "Butterfly", 
    icon: <svg viewBox="0 0 24 24" className="w-8 h-8 md:w-12 md:h-12 text-pink-500" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M8 5a4 4 0 0 0-4 4 4 4 0 0 0 4 4 4 4 0 0 0 4-4M16 5a4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4M8 13a4 4 0 0 0-4 4 4 4 0 0 0 4 4 4 4 0 0 0 4-4M16 13a4 4 0 0 1 4 4 4 4 0 0 1-4 4 4 4 0 0 1-4-4" /></svg>,
    clues: ['Wings', 'Flutter', 'Garden', 'Beautiful?', 'Cocoon'], 
    chameleon: 3,
    votes: [3, 3, 3, 0, 3] 
  },
  { 
    word: "Pizza", 
    icon: <svg viewBox="0 0 24 24" className="w-8 h-8 md:w-12 md:h-12 text-orange-500" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z"/><path d="M12 21V12"/><path d="M3 12L12 3"/><path d="M21 12L12 3"/><circle cx="10" cy="15" r="1" fill="currentColor"/><circle cx="14" cy="17" r="1" fill="currentColor"/><circle cx="13" cy="13" r="1" fill="currentColor"/></svg>,
    clues: ['Cheese', 'Crust', 'Delivery', 'Tasty?', 'Slice'], 
    chameleon: 3,
    votes: [3, 3, 3, 0, 3] 
  },
];

function GameplayMockup() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scenario = SCENARIOS[scenarioIdx];
  
  const [phase, setPhase] = useState<'joining' | 'word' | 'clues' | 'voting' | 'reveal'>('joining');
  const [visiblePlayers, setVisiblePlayers] = useState(0);
  const [visibleClues, setVisibleClues] = useState(0);
  const [votes, setVotes] = useState<number[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [key, setKey] = useState(0); 

  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: false, margin: '-50px' });

  useEffect(() => {
    if (!inView) return;
    let t: ReturnType<typeof setTimeout>;
    let active = true;
    const reset = () => {
      setPhase('joining'); setVisiblePlayers(0); setVisibleClues(0); setVotes([]); setRevealed(false);
      PLAYERS.forEach((_, i) => { t = setTimeout(() => active && setVisiblePlayers(i + 1), 400 + i * 350); });
      t = setTimeout(() => active && setPhase('word'), 400 + PLAYERS.length * 350 + 400);
      t = setTimeout(() => active && setPhase('clues'), 400 + PLAYERS.length * 350 + 1800);
      scenario.clues.forEach((_, i) => { t = setTimeout(() => active && setVisibleClues(i + 1), 400 + PLAYERS.length * 350 + 2200 + i * 900); });
      t = setTimeout(() => active && setPhase('voting'), 400 + PLAYERS.length * 350 + 2200 + scenario.clues.length * 900 + 500);
      scenario.votes.forEach((v, i) => { t = setTimeout(() => active && setVotes(prev => [...prev, v]), 400 + PLAYERS.length * 350 + 2200 + scenario.clues.length * 900 + 1000 + i * 400); });
      t = setTimeout(() => { if(active) { setPhase('reveal'); setRevealed(true); } }, 400 + PLAYERS.length * 350 + 2200 + scenario.clues.length * 900 + 4000);
      t = setTimeout(() => { if(active) { setScenarioIdx((prev) => (prev + 1) % SCENARIOS.length); setKey(k => k + 1); } }, 400 + PLAYERS.length * 350 + 2200 + scenario.clues.length * 900 + 8000);
    };
    reset();
    return () => { active = false; clearTimeout(t); };
  }, [inView, scenario, key]);

  return (
    <div ref={ref} className="w-full relative rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 shadow-2xl glass-card flex flex-col md:flex-row h-auto md:h-[480px] xl:h-[520px]">
       {/* Left Panel: Players & Room Info */}
       <div className="w-full md:w-[35%] lg:w-[30%] border-b md:border-b-0 md:border-r border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/80 p-6 flex flex-col">
          <div className="flex justify-between items-center mb-6">
             <span className="text-xs font-bold tracking-widest text-green-600 dark:text-green-400 uppercase">Room X7K2</span>
             <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${phase === 'clues' ? 'bg-green-500/10 text-green-600 dark:text-green-400' : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}`}>
                {phase.toUpperCase()}
             </span>
          </div>
          <div className="space-y-3 flex-1">
            {PLAYERS.slice(0, visiblePlayers).map((p, i) => (
              <motion.div key={p.name} initial={{ scale: 0.9, opacity: 0, x: -20 }} animate={{ scale: 1, opacity: 1, x: 0 }} 
                className={`flex items-center gap-3 p-2 rounded-xl border ${revealed && i === scenario.chameleon ? 'border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-500/10' : 'border-slate-200 dark:border-white/5 bg-white/50 dark:bg-white/5'}`}>
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${p.seed}&size=32`} alt={p.name} className="w-8 h-8 rounded-full bg-slate-100" />
                <div className="flex-1">
                   <div className="text-sm font-bold" style={{ color: revealed && i === scenario.chameleon ? '#ef4444' : p.color }}>{p.name}</div>
                   {votes.filter(v => v === i).length > 0 && <div className="text-[10px] font-bold text-yellow-600 dark:text-yellow-400">{votes.filter(v => v === i).length} Votes</div>}
                </div>
                {revealed && i === scenario.chameleon && (
                   <svg viewBox="0 0 24 24" className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
                )}
              </motion.div>
            ))}
          </div>
       </div>

       {/* Right Panel: Game Board */}
       <div className="w-full md:w-[65%] lg:w-[70%] p-6 flex flex-col bg-white/40 dark:bg-slate-950/40 relative">
          {/* Scenarios Controls */}
          <div className="absolute top-4 right-4 z-10">
             <button onClick={() => { setScenarioIdx((prev) => (prev + 1) % SCENARIOS.length); setKey(k => k + 1); }} 
                className="px-4 py-2 bg-green-500 hover:bg-green-400 text-white text-xs font-bold rounded-lg shadow-lg flex items-center gap-2 transition-transform hover:-translate-y-0.5">
                Next Scenario
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 5l7 7-7 7M5 5l7 7-7 7"/></svg>
             </button>
          </div>

          <div className="flex-1 flex flex-col items-center justify-center pt-8 md:pt-0">
             {phase === 'joining' && <div className="text-slate-400 dark:text-slate-500 animate-pulse text-sm md:text-base font-semibold">Waiting for players to join...</div>}
             {phase !== 'joining' && (
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-4 text-center flex flex-col items-center gap-2">
                   <p className="text-xs text-green-600 dark:text-green-400 font-bold uppercase tracking-widest">Secret Word</p>
                   <div className="flex items-center gap-3">
                     {scenario.icon}
                     <h3 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white">{scenario.word}</h3>
                   </div>
                </motion.div>
             )}
             
             {phase !== 'joining' && phase !== 'word' && (
                <div className="w-full max-w-lg space-y-2">
                   {scenario.clues.slice(0, visibleClues).map((clue, i) => (
                      <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} 
                         className={`flex items-center gap-4 p-3 rounded-xl border ${i === scenario.chameleon ? 'border-red-200 dark:border-red-500/20 bg-red-50 dark:bg-red-500/5' : 'border-slate-200 dark:border-white/5 bg-white dark:bg-slate-800'}`}>
                         <span className="font-bold text-sm w-16 truncate" style={{ color: i === scenario.chameleon ? '#ef4444' : PLAYERS[i].color }}>{PLAYERS[i].name}</span>
                         <div className="flex-1 h-px bg-slate-100 dark:bg-slate-700"></div>
                         <span className={`text-base md:text-lg font-bold text-slate-900 dark:text-white ${i === scenario.chameleon ? 'italic' : ''}`}>{clue}</span>
                      </motion.div>
                   ))}
                </div>
             )}

             {revealed && (
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4 text-center p-3 rounded-xl bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/20 w-full max-w-lg">
                   <p className="text-lg font-black text-slate-900 dark:text-white">{PLAYERS[scenario.chameleon].name} was the Chameleon!</p>
                   <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">The herd successfully rooted them out.</p>
                </motion.div>
             )}
          </div>
       </div>
    </div>
  );
}

/* ── Role Card ── */
function RoleCard({ title, icon, tagline, desc, strategy, color, border, glow, badge }: {
  title: string; icon: React.ReactNode; tagline: string; desc: string; strategy: string[];
  color: string; border: string; glow: string; badge: string | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [rot, setRot] = useState({ x: 0, y: 0 });
  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    setRot({ x: ((e.clientY - rect.top) / rect.height - 0.5) * 10, y: ((e.clientX - rect.left) / rect.width - 0.5) * -10 });
  };
  return (
    <div ref={ref} className={`relative rounded-3xl border ${border} p-8 cursor-default glass-card hover:-translate-y-2 transition-all duration-300 hover:shadow-2xl`}
      style={{ boxShadow: `0 0 40px ${glow}`, transform: `perspective(800px) rotateX(${rot.x}deg) rotateY(${rot.y}deg)` }}
      onMouseMove={handleMove} onMouseLeave={() => setRot({ x: 0, y: 0 })}>
      {badge && (
        <div className="absolute top-4 right-4 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest animate-pulse"
          style={{ background: `${color}15`, color, border: `1px solid ${color}30` }}>{badge}</div>
      )}
      <div className="mb-4" style={{ color }}>{icon}</div>
      <h3 className="font-display text-3xl mb-1" style={{ color }}>{title}</h3>
      <p className="font-bold text-slate-400 dark:text-gray-500 text-sm mb-4 italic">{tagline}</p>
      <p className="text-slate-600 dark:text-gray-400 text-sm leading-relaxed mb-6">{desc}</p>
      <div className="space-y-2">
        <p className="text-[10px] uppercase tracking-widest font-bold" style={{ color }}>Strategy Tips</p>
        {strategy.map(tip => (
          <div key={tip} className="flex items-start gap-2 text-sm text-slate-500 dark:text-gray-400">
            <span style={{ color }} className="mt-0.5 shrink-0">▸</span>{tip}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Login Modal Content ── */
function LoginModalContent({ onSuccess }: { onSuccess: () => void }) {
  const [alias, setAlias] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setAuth } = useAuthStore();
  const handleGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!alias.trim()) return;
    setLoading(true); setError(null);
    try {
      const res = await fetch((import.meta.env.PROD ? '' : `http://${window.location.hostname}:4001`) + '/api/auth/guest', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: alias }),
      });
      const data = await res.json();
      if (res.ok) { setAuth(data.token, data.user); onSuccess(); }
      else setError(data.message || 'Failed to join');
    } catch { setError('Could not reach server. Is the game server running?'); }
    finally { setLoading(false); }
  };
  return (
    <form onSubmit={handleGuest} className="space-y-3">
      <div>
        <label className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-widest block mb-1.5">Pick an Alias</label>
        <input value={alias} onChange={e => setAlias(e.target.value)} maxLength={15} placeholder="Your game name..."
          className="w-full px-4 py-3 rounded-xl text-slate-900 dark:text-white text-sm focus:outline-none focus:border-green-500/50 transition-colors"
          style={{ background: 'rgba(0,0,0,0.04)', border: '1px solid rgba(0,0,0,0.1)' }}/>
      </div>
      {error && <p className="text-red-500 text-xs">{error}</p>}
      <button type="submit" disabled={loading || !alias.trim()}
        className="w-full py-3 bg-green-500 hover:bg-green-400 disabled:opacity-50 text-white font-black rounded-xl transition-colors shadow-[0_0_20px_rgba(34,197,94,0.3)]">
        {loading ? 'Joining...' : 'Jump In →'}
      </button>
      <p className="text-center text-xs text-slate-400 pt-1">
        Have an account?{' '}
        <button type="button" onClick={() => window.location.href = '/login'} className="text-green-600 dark:text-green-400 hover:underline font-semibold">Sign In</button>
      </p>
    </form>
  );
}

/* ════════════════════════════════════════════════════════════
   MAIN LANDING PAGE
════════════════════════════════════════════════════════════ */
export default function Landing() {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [mx, setMx] = useState(0);
  const [my, setMy] = useState(0);
  const [navScrolled, setNavScrolled] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [onlineCount, setOnlineCount] = useState<number>(0);
  const [gamesPlayed, setGamesPlayed] = useState<number>(10000);

  useEffect(() => {
    // Generate a unique session ID for this browser tab
    const sessionId = Math.random().toString(36).substring(2, 15);
    
    const fetchStats = async () => {
      try {
        const pingUrl = import.meta.env.PROD ? '/api/stats/ping' : `http://${window.location.hostname}:4001/api/stats/ping`;
        const statsUrl = import.meta.env.PROD ? '/api/stats' : `http://${window.location.hostname}:4001/api/stats`;
        
        // Ping to register as an active visitor
        await fetch(pingUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId })
        });
        
        // Fetch real stats
        const res = await fetch(statsUrl);
        const data = await res.json();
        if (typeof data.online === 'number') {
          setOnlineCount(data.online);
        }
        if (typeof data.gamesPlayed === 'number' && data.gamesPlayed > 0) {
          setGamesPlayed(data.gamesPlayed);
        }
      } catch (err) {
        // Silent catch
      }
    };
    
    fetchStats();
    const int = setInterval(fetchStats, 10000);
    return () => clearInterval(int);
  }, []);

  useEffect(() => {
    let curX = 0, curY = 0, tgtX = 0, tgtY = 0, raf: number;
    const onMove = (e: MouseEvent) => { tgtX = (e.clientX / window.innerWidth) * 2 - 1; tgtY = (e.clientY / window.innerHeight) * 2 - 1; };
    const tick = () => { curX = lerp(curX, tgtX, 0.06); curY = lerp(curY, tgtY, 0.06); setMx(+curX.toFixed(3)); setMy(+curY.toFixed(3)); raf = requestAnimationFrame(tick); };
    window.addEventListener('mousemove', onMove); tick();
    return () => { window.removeEventListener('mousemove', onMove); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const howRef = useRef(null);
  const rolesRef = useRef(null);
  const statsRef = useRef(null);
  const howInView = useInView(howRef, { once: true, margin: '-80px' });
  const rolesInView = useInView(rolesRef, { once: true, margin: '-80px' });
  const statsInView = useInView(statsRef, { once: true, margin: '-80px' });

  const STEPS = [
    { num: '01', title: 'A Secret Word', desc: 'Everyone receives the same secret word — except the Chameleon, who has no idea.', color: '#22c55e',
      icon: <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="24" cy="24" r="10"/><circle cx="24" cy="24" r="4" fill="currentColor" opacity="0.3"/><line x1="4" y1="4" x2="44" y2="44" strokeWidth="3" stroke="#ef4444"/></svg> },
    { num: '02', title: 'Give One Clue', desc: 'Say a single word proving you know the secret — but not so obvious the Chameleon can copy you.', color: '#8b5cf6',
      icon: <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M8 12 C8 8 11 6 15 6 L33 6 C37 6 40 8 40 12 L40 26 C40 30 37 32 33 32 L26 32 L20 42 L20 32 L15 32 C11 32 8 30 8 26 Z"/><circle cx="18" cy="19" r="2" fill="currentColor"/><circle cx="24" cy="19" r="2" fill="currentColor"/><circle cx="30" cy="19" r="2" fill="currentColor"/></svg> },
    { num: '03', title: "Vote 'Em Out", desc: 'Debate, accuse, vote — most votes faces the verdict.', color: '#f59e0b',
      icon: <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><circle cx="20" cy="20" r="12"/><line x1="29" y1="29" x2="42" y2="42" strokeWidth="4"/></svg> },
    { num: '04', title: 'The Big Reveal', desc: "If caught, the Chameleon gets one shot: guess the secret word to steal the win!", color: '#ec4899',
      icon: <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><rect x="8" y="18" width="32" height="24" rx="4"/><path d="M16 18 V12 C16 7 20 4 24 4 C28 4 32 7 32 12 V18"/><circle cx="24" cy="30" r="4" fill="currentColor" opacity="0.4"/></svg> },
  ];

  return (
    <div ref={containerRef} className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-sans min-h-screen overflow-x-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap');
        .font-display { font-family: 'Bebas Neue', sans-serif; }
        @keyframes ch-breathe { 0%,100%{transform:scaleY(1)} 50%{transform:scaleY(0.97)} }
        @keyframes tongue-flick { 0%,78%,100%{transform:scaleY(0);opacity:0} 80%,88%{transform:scaleY(1);opacity:1} 92%{transform:scaleY(0);opacity:0} }
        @keyframes tail-swing { 0%,100%{transform:rotate(-8deg)} 50%{transform:rotate(8deg)} }
        @keyframes particle-rise { 0%{transform:translateY(0);opacity:0.2} 100%{transform:translateY(-100px);opacity:0} }
        @keyframes sonar-ring { 0%{transform:scale(1);opacity:0.5} 100%{transform:scale(2.2);opacity:0} }
        @keyframes glow-pulse { 0%,100%{box-shadow:0 4px 20px rgba(34,197,94,0.25)} 50%{box-shadow:0 4px 35px rgba(34,197,94,0.5)} }
        @keyframes grid-move { 0%{transform:perspective(800px) rotateX(70deg) translateY(0)} 100%{transform:perspective(800px) rotateX(70deg) translateY(60px)} }
        @keyframes float-hex { 0%,100%{transform:translateY(0) rotate(0deg)} 50%{transform:translateY(-16px) rotate(180deg)} }
        @keyframes aurora { 0%{transform:translate(-50%,-50%) scale(1)} 50%{transform:translate(-50%,-50%) scale(1.2) rotate(180deg)} 100%{transform:translate(-50%,-50%) scale(1) rotate(360deg)} }
        @keyframes line-draw { from{stroke-dashoffset:1200} to{stroke-dashoffset:0} }
        @keyframes scroll-wheel { 0%{transform:translateY(0);opacity:1} 100%{transform:translateY(16px);opacity:0} }
        .sonar { position:relative; }
        .sonar::before,.sonar::after { content:''; position:absolute; inset:-3px; border-radius:inherit; border:1.5px solid rgba(34,197,94,0.4); animation:sonar-ring 2.5s ease-out infinite; pointer-events:none; }
        .sonar::after { animation-delay:1.25s; }
        .glass-card { background:rgba(255,255,255,0.7); border:1px solid rgba(0,0,0,0.06); backdrop-filter:blur(20px); -webkit-backdrop-filter:blur(20px); }
        .dark .glass-card { background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.07); }
        .glass-nav-bg { background:rgba(255,255,255,0.75); backdrop-filter:blur(24px); -webkit-backdrop-filter:blur(24px); }
        .dark .glass-nav-bg { background:rgba(15,23,42,0.75); backdrop-filter:blur(24px); -webkit-backdrop-filter:blur(24px); }
        .no-scrollbar::-webkit-scrollbar{display:none} .no-scrollbar{-ms-overflow-style:none;scrollbar-width:none}
      `}</style>

      {/* NAV */}
      <nav className={`fixed left-0 right-0 z-50 transition-all duration-500 flex justify-center ${navScrolled ? 'top-2 sm:top-3' : 'top-0 sm:top-2'}`}>
        <div className={`flex items-center justify-between transition-all duration-500 ease-out overflow-hidden ${navScrolled ? 'w-[95%] max-w-5xl glass-nav-bg rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.3)] px-4 sm:px-6 py-2.5 sm:py-3 h-[60px] sm:h-[70px] border border-slate-200/80 dark:border-white/10' : 'w-full max-w-[90rem] px-6 sm:px-12 py-4 h-[80px] sm:h-[90px]'}`}>
          
          <div className="flex items-center gap-3 group cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className={`flex items-center justify-center transition-all duration-500 ${navScrolled ? 'w-9 h-9 sm:w-10 sm:h-10' : 'w-10 h-10 sm:w-12 sm:h-12'} bg-gradient-to-br from-green-500 to-emerald-600 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.4)]`}>
              <svg viewBox="0 0 100 100" className="w-[60%] h-[60%] text-white group-hover:-translate-y-0.5 transition-transform duration-300" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
                <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75"/>
                <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" stroke="none"/>
              </svg>
            </div>
            <span className={`font-display tracking-widest transition-all duration-500 text-transparent bg-clip-text bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-300 ${navScrolled ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'}`}>CHAMELEONS</span>
          </div>

          <div className="hidden lg:flex items-center gap-0.5 xl:gap-1">
            {[['Rules', '/rules'], ['Leaderboard', '/leaderboards'], ['About', '/about'], ['Support', '/support'], ['Changelog', '/changelog']].map(([label, path]) => (
              <button key={label} onClick={() => navigate(path)} className="px-3 xl:px-5 py-2.5 rounded-full text-sm font-bold text-slate-500 dark:text-gray-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white transition-all duration-300">
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/login')}
              className="relative px-6 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm rounded-full transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_8px_25px_rgba(0,0,0,0.15)] dark:hover:shadow-[0_8px_25px_rgba(255,255,255,0.25)] flex items-center gap-2 border border-slate-700 dark:border-transparent group/btn">
              Register / Login
              <svg className="w-4 h-4 group-hover/btn:translate-x-0.5 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
            </button>
          </div>
        </div>
      </nav>

      {/* §1 HERO */}
      <section className="relative min-h-[100dvh] flex items-start pt-32 lg:pt-40 overflow-hidden">
        {/* Animated grid floor */}
        <div className="absolute bottom-0 left-0 right-0 h-[45vh] pointer-events-none overflow-hidden">
          <div className="absolute inset-0 animate-[grid-move_8s_linear_infinite]"
            style={{ backgroundImage: 'linear-gradient(rgba(34,197,94,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(34,197,94,0.07) 1px, transparent 1px)', backgroundSize: '60px 60px', transform: 'perspective(800px) rotateX(70deg)', transformOrigin: 'top center' }}/>
        </div>
        {/* Ambient blobs */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(ellipse, rgba(34,197,94,0.05) 0%, transparent 70%)', transform: `translate(${mx * -25}px, ${my * -25}px)` }}/>
        {/* Hexagons */}
        {[{ size: 70, x: '8%', y: '20%', d: '0s', du: '6s' }, { size: 45, x: '82%', y: '18%', d: '2s', du: '8s' }, { size: 85, x: '76%', y: '62%', d: '1s', du: '7s' }, { size: 50, x: '4%', y: '68%', d: '3s', du: '9s' }].map((h, i) => (
          <div key={i} className="absolute pointer-events-none opacity-50 dark:opacity-30" style={{ left: h.x, top: h.y, animation: `float-hex ${h.du} ${h.d} ease-in-out infinite` }}>
            <svg width={h.size} height={h.size} viewBox="0 0 100 100" fill="none"><path d="M50 5 L95 27.5 L95 72.5 L50 95 L5 72.5 L5 27.5 Z" stroke="rgba(34,197,94,0.25)" strokeWidth="2" fill="rgba(34,197,94,0.02)"/></svg>
          </div>
        ))}
        <Particles />

        <div className="max-w-[90rem] mx-auto px-6 pb-16 w-full grid grid-cols-1 xl:grid-cols-[1fr_1.3fr] gap-12 lg:gap-16 items-stretch z-10">
          {/* Left: Text & CTA */}
          <div className="text-left flex flex-col justify-center h-full w-full max-w-xl mx-auto xl:mx-0 xl:ml-auto xl:mr-10">
            <div className="flex flex-wrap items-center gap-4 mb-6 self-start">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
                className="inline-flex items-center gap-2 px-4 py-2 border border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400 rounded-full text-xs font-bold tracking-widest uppercase shadow-[0_0_15px_rgba(34,197,94,0.1)]">
                A Psychological Game of Deception
              </motion.div>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}
                className="hidden sm:flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                </span>
                {onlineCount} Online
              </motion.div>
            </div>
            
            <div className="overflow-hidden mb-5">
              <motion.h1 className="font-display flex flex-col" initial={{ y: '100%' }} animate={{ y: 0 }} transition={{ delay: 0.35, ...easeOut }}>
                <span className="block text-3xl sm:text-5xl tracking-[0.2em] text-slate-400 dark:text-slate-500 mb-1">WHO IS THE</span>
                <span className="block text-6xl sm:text-8xl lg:text-[5.5rem] xl:text-[6.5rem] leading-[0.85] text-transparent bg-clip-text bg-gradient-to-br from-slate-800 via-green-600 to-emerald-500 dark:from-white dark:via-green-300 dark:to-emerald-400 -ml-1"
                  style={{ filter: 'drop-shadow(0 0 20px rgba(34,197,94,0.15))' }}>
                  CHAMELEON?
                </span>
              </motion.h1>
            </div>
            
            <motion.p className="text-lg text-slate-500 dark:text-gray-400 max-w-xl leading-relaxed mb-8"
              initial={{ opacity: 0, filter: 'blur(8px)' }} animate={{ opacity: 1, filter: 'blur(0px)' }} transition={{ delay: 0.6, duration: 0.8 }}>
              One secret word. One imposter with no idea.{' '}
              <strong className="text-green-600 dark:text-green-400 font-bold">Blend in. Deceive. Survive.</strong>{' '}
              Or unmask the liar before they steal the win. Experience the ultimate party game of deduction, trust, and beautiful betrayal.
            </motion.p>

            <motion.div className="flex flex-col sm:flex-row gap-4 mb-8 justify-start" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }}>
              <button onClick={() => setShowLoginModal(true)}
                className="relative sonar group px-8 py-4 bg-green-500 hover:bg-green-400 text-white font-black rounded-2xl text-lg transition-all duration-200 hover:-translate-y-1 animate-[glow-pulse_3s_ease-in-out_infinite] flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                Play Now — Free
              </button>
              <button onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })}
                className="px-8 py-4 border border-slate-200 dark:border-white/10 hover:border-green-500/40 text-slate-600 dark:text-gray-300 hover:text-green-600 dark:hover:text-green-400 font-bold rounded-2xl text-lg transition-all duration-200 hover:-translate-y-0.5 flex items-center justify-center gap-2">
                How It Works <span className="animate-bounce">↓</span>
              </button>
            </motion.div>
            
            <motion.div className="flex gap-6 flex-wrap justify-start" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
              {[
                { icon: <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" /></svg>, label: 'Always Free' },
                { icon: <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>, label: 'Instant Play' },
                { icon: <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"/></svg>, label: 'No Download' }
              ].map(({icon, label}) => (
                <div key={label} className="flex items-center gap-1.5 text-sm text-slate-400 dark:text-slate-500"><span>{icon}</span><span>{label}</span></div>
              ))}
            </motion.div>

            <motion.div className="mt-10 pt-8 border-t border-slate-200/50 dark:border-white/5 flex flex-col sm:flex-row items-start sm:items-center gap-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
              <div className="flex -space-x-3">
                {['Aria', 'Blaze', 'Nova', 'Zara'].map((seed, i) => (
                  <img key={seed} src={`https://api.dicebear.com/7.x/notionists/svg?seed=${seed}&backgroundColor=e2e8f0`} className="w-10 h-10 rounded-full border-2 border-slate-50 dark:border-slate-900 shadow-sm" alt="player avatar" />
                ))}
                <div className="w-10 h-10 rounded-full border-2 border-slate-50 dark:border-slate-900 bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-400 shadow-sm">
                  +12k
                </div>
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-1 text-amber-400 mb-1">
                  {[1,2,3,4,5].map(i => <svg key={i} className="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>)}
                </div>
                <span className="text-sm text-slate-500 dark:text-slate-400 font-medium">Highly rated by <strong className="text-slate-700 dark:text-slate-300">12,482+</strong> players</span>
              </div>
            </motion.div>
          </div>

          {/* Right: WATCH A ROUND */}
          <motion.div className="w-full" 
             initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5, type: 'spring', stiffness: 50 }}
             style={{ transform: `translate(${mx * -4}px, ${my * -2}px)` }}>
            <div className="flex items-center gap-3 mb-6">
               <p className="text-green-600 dark:text-green-400 text-xs font-bold tracking-[0.3em] uppercase">▶ Watch A Round</p>
               <div className="flex-1 h-px bg-slate-300 dark:bg-slate-700"></div>
            </div>
            <GameplayMockup />
          </motion.div>
        </div>
        <motion.div className="absolute bottom-2 sm:bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 cursor-pointer group z-20" 
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.5, duration: 1 }} 
          onClick={() => window.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' })}>
          <span className="text-[9px] font-bold tracking-[0.3em] text-slate-400 dark:text-slate-500 uppercase group-hover:text-green-500 transition-colors">Discover</span>
          <div className="w-[26px] h-[40px] rounded-full border-2 border-slate-300 dark:border-slate-700/80 flex justify-center p-1 group-hover:border-green-500/50 transition-all shadow-[0_0_15px_rgba(0,0,0,0.05)] dark:shadow-[0_0_15px_rgba(255,255,255,0.02)] backdrop-blur-md">
             <div className="w-1 h-1.5 rounded-full bg-green-500 animate-[scroll-wheel_1.5s_infinite]" />
          </div>
        </motion.div>
      </section>

      {/* §2 HOW IT WORKS */}
      <section id="how-it-works" ref={howRef} className="py-24 lg:py-32 px-6 max-w-7xl mx-auto">
        <motion.div className="text-center mb-16" initial={{ opacity: 0, y: 30 }} animate={howInView ? { opacity: 1, y: 0 } : {}} transition={easeOut}>
          <p className="text-green-600 dark:text-green-400 text-xs font-bold tracking-[0.3em] uppercase mb-4">The Rules</p>
          <h2 className="font-display text-5xl sm:text-7xl text-slate-900 dark:text-white">HOW IT WORKS</h2>
        </motion.div>
        <div className="relative">
          <svg className="absolute top-20 left-0 w-full h-2 hidden lg:block" viewBox="0 0 1200 8" preserveAspectRatio="none">
            <path d="M0 4 H1200" stroke="rgba(34,197,94,0.15)" strokeWidth="1.5" strokeDasharray="8 6"/>
            {howInView && <path d="M0 4 H1200" stroke="rgba(34,197,94,0.45)" strokeWidth="2" strokeDasharray="1200" style={{ animation: 'line-draw 2s ease forwards' }}/>}
          </svg>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((step, i) => (
              <motion.div key={step.num} initial={{ opacity: 0, y: 40 }} animate={howInView ? { opacity: 1, y: 0 } : {}} transition={stagger(i)}
                className="relative group p-8 rounded-3xl glass-card hover:-translate-y-2 transition-all duration-300 border border-slate-200/60 dark:border-white/10 hover:shadow-[0_8px_30px_rgba(34,197,94,0.12)]">
                <div className="absolute top-4 right-6 font-display text-7xl opacity-[0.03] select-none pointer-events-none transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 group-hover:opacity-[0.06]" style={{ color: step.color }}>{step.num}</div>
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300 shadow-sm"
                  style={{ background: `${step.color}12`, color: step.color, border: `1px solid ${step.color}25` }}>{step.icon}</div>
                <div className="text-xs font-bold tracking-widest uppercase mb-2" style={{ color: step.color }}>{step.num}</div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">{step.title}</h3>
                <p className="text-sm text-slate-500 dark:text-gray-400 leading-relaxed">{step.desc}</p>
                <div className="absolute bottom-0 left-4 right-4 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-full"
                  style={{ background: `linear-gradient(90deg, transparent, ${step.color}50, transparent)` }}/>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* §3 ROLES */}
      <section ref={rolesRef} className="relative py-24 px-6 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-green-500/5 dark:bg-green-500/10 rounded-full blur-[100px] pointer-events-none" />
        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div className="text-center mb-16" initial={{ opacity: 0, y: 30 }} animate={rolesInView ? { opacity: 1, y: 0 } : {}} transition={easeOut}>
            <p className="text-green-600 dark:text-green-400 text-xs font-bold tracking-[0.3em] uppercase mb-4">Choose Your Side</p>
            <h2 className="font-display text-5xl sm:text-7xl text-slate-900 dark:text-white drop-shadow-sm">TWO ROLES.<br/>ONE TRUTH.</h2>
          </motion.div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
          <motion.div initial={{ opacity: 0, x: -40 }} animate={rolesInView ? { opacity: 1, x: 0 } : {}} transition={{ ...easeOut, delay: 0.1 }}>
            <RoleCard title="THE HERD" 
              icon={<svg className="w-12 h-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>} 
              tagline="Know the word. Root out the liar."
              desc="You share the secret word with everyone else. Give a clue that proves you know it — then catch the Chameleon before they escape."
              strategy={['Listen for vague or off-topic clues', 'Ask leading follow-up questions', 'Vote confidently — hesitation is suspicious']}
              color="#22c55e" border="border-green-500/20" glow="rgba(34,197,94,0.05)" badge={null}/>
          </motion.div>
          <motion.div initial={{ opacity: 0, x: 40 }} animate={rolesInView ? { opacity: 1, x: 0 } : {}} transition={{ ...easeOut, delay: 0.2 }}>
            <RoleCard title="THE CHAMELEON" 
              icon={<svg className="w-12 h-12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>} 
              tagline="You have no idea. Survive."
              desc="You don't know the secret word. Listen to others' clues, improvise convincingly, and pray they don't catch on."
              strategy={['Give broad, safe one-word clues', 'Mirror the energy of confident players', 'If caught, guess the word to steal the win']}
              color="#ec4899" border="border-rose-500/20" glow="rgba(236,72,153,0.05)" badge="Most fun role"/>
          </motion.div>
        </div>
        </div>
      </section>

      {/* §5 STATS */}
      <section ref={statsRef} className="relative py-24 px-6 overflow-hidden">
        {/* Deep immersive background for stats */}
        <div className="absolute inset-0 bg-slate-900 overflow-hidden -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-green-900/20 via-slate-900 to-slate-900"></div>
          {/* Subtle grid in the background */}
          <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        </div>
        
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-display text-4xl sm:text-5xl text-white mb-4 tracking-wider">BY THE NUMBERS</h2>
            <div className="w-20 h-1 bg-gradient-to-r from-transparent via-green-500 to-transparent mx-auto rounded-full opacity-50"></div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {[
              { value: gamesPlayed, suffix: '', label: 'Live Games Played', icon: <svg className="w-8 h-8 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 12h4"/><path d="M8 10v4"/><path d="M15 11h.01"/><path d="M18 13h.01"/></svg> }, 
              { value: 5, suffix: 'm', label: 'Avg Round Time', icon: <svg className="w-8 h-8 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg> }, 
              { value: 100, suffix: '%', label: 'Free Forever', icon: <svg className="w-8 h-8 text-green-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/></svg> }
            ].map(({ value, suffix, label, icon }, i) => (
              <motion.div key={label} initial={{ opacity: 0, y: 40 }} animate={statsInView ? { opacity: 1, y: 0 } : {}} transition={{ delay: i * 0.15, ...easeOut }}
                className="relative group p-8 sm:p-10 rounded-3xl bg-white/[0.02] border border-white/10 backdrop-blur-xl overflow-hidden hover:-translate-y-2 transition-all duration-300">
                
                {/* Glow effect on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-green-500/0 via-green-500/0 to-green-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                <div className="absolute -inset-1 bg-gradient-to-r from-green-500 to-emerald-600 opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-500 -z-10"></div>
                
                <div className="relative z-10 flex flex-col items-center text-center">
                  <div className="w-16 h-16 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-6 shadow-inner group-hover:scale-110 group-hover:border-green-500/30 transition-all duration-500">
                    {icon}
                  </div>
                  
                  <div className="font-display text-5xl sm:text-6xl text-transparent bg-clip-text bg-gradient-to-br from-white to-slate-400 mb-2 drop-shadow-sm flex items-baseline justify-center gap-1">
                    <Counter to={value} suffix={suffix} />
                  </div>
                  
                  <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-xs sm:text-sm">{label}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* §6 TESTIMONIALS */}
      <section className="py-32 px-6 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <p className="text-green-600 dark:text-green-400 text-xs font-bold tracking-[0.3em] uppercase mb-4">Wall of Fame</p>
            <h2 className="font-display text-4xl sm:text-6xl text-slate-900 dark:text-white">PLAYERS LOVE IT</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
            {[
              { name: 'Shritik', avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=shudarsan&backgroundColor=e2e8f0', quote: "My friends and I play every Friday. Someone always flips out when caught. 10/10." },
              { name: 'Alisha', avatar: 'https://api.dicebear.com/7.x/lorelei/svg?seed=alisha&backgroundColor=e2e8f0', quote: "I was the Chameleon and guessed the word at the last second. The room went insane!" },
              { name: 'Bikash', avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=bikash&backgroundColor=e2e8f0', quote: "Best free party game online. No downloads, no ads. Just pure chaos with friends." },
              { name: 'Sumant', avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=mia&backgroundColor=e2e8f0', quote: "Revealing the Chameleon feels like the best plot twist every single time." },
              { name: 'Shudarsan', avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=shritik&backgroundColor=e2e8f0', quote: "We played 12 rounds in one sitting. Lost count of how many times I was accused." },
              { name: 'Purnima', avatar: 'https://api.dicebear.com/7.x/lorelei/svg?seed=purnima&backgroundColor=e2e8f0', quote: "Simple rules, deep strategy. Perfect for any group size. My whole family loves it!" },
            ].map((t, i) => (
              <motion.div key={t.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={stagger(i)}
                className="p-8 rounded-3xl glass-card hover:-translate-y-2 transition-all duration-300 border border-slate-200/60 dark:border-white/10 hover:shadow-[0_8px_30px_rgba(34,197,94,0.08)] flex flex-col justify-between">
                <div>
                  <div className="flex gap-1 text-amber-400 mb-4">
                    {[1,2,3,4,5].map(star => <svg key={star} className="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>)}
                  </div>
                  <p className="text-slate-700 dark:text-gray-300 text-base leading-relaxed mb-8 italic">"{t.quote}"</p>
                </div>
                <div className="flex items-center gap-3 pt-4 border-t border-slate-200/50 dark:border-white/10">
                  <img src={t.avatar} alt={t.name} className="w-10 h-10 rounded-full border border-slate-200 dark:border-slate-700"/>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* §7 FOOTER CTA */}
      <section className="relative py-32 px-6 overflow-hidden">
        <div className="absolute top-1/2 left-1/2 w-[600px] h-[600px] pointer-events-none" style={{ background: 'radial-gradient(ellipse, rgba(34,197,94,0.05) 0%, transparent 60%)', animation: 'aurora 15s linear infinite', transform: 'translate(-50%,-50%)' }}/>
        <div className="absolute inset-0 pointer-events-none opacity-[0.02]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 40 40' xmlns='http://www.w3.org/2000/svg'%3E%3Cellipse cx='10' cy='10' rx='5' ry='7' fill='%2322c55e'/%3E%3Cellipse cx='30' cy='30' rx='5' ry='7' fill='%2322c55e'/%3E%3C/svg%3E")`, backgroundSize: '80px 80px' }}/>
        <div className="max-w-3xl mx-auto text-center relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={easeOut}>
            <h2 className="font-display text-6xl sm:text-8xl text-slate-900 dark:text-white mb-6 drop-shadow-sm">
              READY TO<br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-500 dark:from-green-400 dark:to-emerald-300">BLEND IN?</span>
            </h2>
            <p className="text-slate-500 dark:text-gray-400 text-lg mb-12 max-w-md mx-auto">No account needed. No download. No ads. Pick an alias and start playing in seconds.</p>
            <button onClick={async () => { setShowLoginModal(true); try { const c = (await import('canvas-confetti')).default; c({ particleCount: 120, spread: 80, colors: ['#22c55e', '#4ade80', '#86efac', '#ffffff'] }); } catch {} }}
              className="relative sonar inline-flex items-center gap-3 px-10 py-5 bg-green-500 hover:bg-green-400 text-white font-black text-xl rounded-full transition-all duration-300 hover:-translate-y-1 hover:scale-105 shadow-[0_0_30px_rgba(34,197,94,0.3)]">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
              Start Playing — It's Free
            </button>
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-100 dark:border-white/5 py-10 px-6 bg-slate-50 dark:bg-slate-900">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <svg viewBox="0 0 100 100" className="w-5 h-5 text-green-500" fill="none" stroke="currentColor" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round">
              <path d="M 85,25 C 50,5 15,10 10,50 C 5,85 40,95 70,85 C 85,80 90,65 75,60 C 60,55 50,65 55,75 C 60,80 70,80 70,75"/>
              <path d="M 75,10 C 95,0 100,25 85,35 Z" fill="currentColor" stroke="none"/>
            </svg>
            <span className="font-display text-lg tracking-widest text-slate-300 dark:text-slate-600">CHAMELEONS</span>
          </div>
          <div className="flex gap-6 flex-wrap justify-center">
            {[['Rules', '/rules'], ['Leaderboard', '/leaderboards'], ['About', '/about'], ['Support', '/support'], ['Changelog', '/changelog']].map(([label, path]) => (
              <button key={label} onClick={() => navigate(path)} className="text-xs text-slate-400 dark:text-slate-600 hover:text-green-600 dark:hover:text-green-400 transition-colors">{label}</button>
            ))}
          </div>
          <p className="text-xs text-slate-300 dark:text-slate-700">© 2025 Chameleons • v2.2.0</p>
        </div>
      </footer>

      {/* LOGIN MODAL */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setShowLoginModal(false)}/>
          <motion.div className="relative w-full max-w-sm rounded-3xl overflow-hidden shadow-2xl glass-card"
            initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 25 }}>
            <div className="h-[2px]" style={{ background: 'linear-gradient(90deg,transparent,rgba(34,197,94,0.8),transparent)' }}/>
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-3xl text-slate-900 dark:text-white">LET'S PLAY</h3>
                <button onClick={() => setShowLoginModal(false)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <LoginModalContent onSuccess={() => { setShowLoginModal(false); navigate('/lobby'); }}/>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
