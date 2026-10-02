const fs = require('fs');

let code = fs.readFileSync('client/src/modern-girgit/ModernGirgitLobby.tsx', 'utf8');

// Update Props interface
code = code.replace(
  '  onKickPlayer: (userId: string) => void;',
  '  onKickPlayer: (userId: string) => void;\n  onRemovePlayer?: (userId: string) => void;\n  onPromoteHost?: (userId: string) => void;'
);

// Update destructured props
code = code.replace(
  'export default function ModernGirgitLobby({ room, socket, user, onStartGame, onKickPlayer, onEditSettings, onLeaveRoom }: Props) {',
  'export default function ModernGirgitLobby({ room, socket, user, onStartGame, onKickPlayer, onRemovePlayer, onPromoteHost, onEditSettings, onLeaveRoom }: Props) {'
);

// Add openMenuId state
const stateHook = `  const [isChatOpen, setIsChatOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    const handleClick = () => setOpenMenuId(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);`;
code = code.replace('  const [isChatOpen, setIsChatOpen] = useState(false);', stateHook);

// Replace the hover actions with 3 dots menu
const hoverActionsRegex = /\{isHost && !isPlayerHost && \([\s\S]*?<\/div>[\s\S]*?\}\)/;
const newMenuCode = `{isHost && !isPlayerHost && (
                          <div className="absolute top-0 right-0 z-30" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => setOpenMenuId(openMenuId === p.userId._id ? null : p.userId._id)}
                              className="w-7 h-7 rounded-full bg-black/60 border border-white/10 hover:bg-black/80 flex items-center justify-center text-white/70 hover:text-white transition-colors shadow-lg backdrop-blur-md"
                              title="Manage Player"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" /></svg>
                            </button>
                            
                            {openMenuId === p.userId._id && (
                              <div className="absolute top-full right-0 mt-2 w-32 bg-slate-900 border border-white/10 rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.5)] overflow-hidden fade-up py-1 flex flex-col z-[100] backdrop-blur-xl">
                                <button
                                  onClick={() => {
                                    onPromoteHost?.(p.userId._id);
                                    setOpenMenuId(null);
                                  }}
                                  className="px-4 py-2.5 text-[10px] font-bold text-left text-emerald-300 hover:bg-emerald-500/10 uppercase tracking-wider transition-colors"
                                >
                                  Make Co-Host
                                </button>
                                <button
                                  onClick={() => {
                                    onRemovePlayer?.(p.userId._id);
                                    setOpenMenuId(null);
                                  }}
                                  className="px-4 py-2.5 text-[10px] font-bold text-left text-orange-300 hover:bg-orange-500/10 uppercase tracking-wider transition-colors"
                                >
                                  Remove
                                </button>
                                <button
                                  onClick={() => {
                                    onKickPlayer(p.userId._id);
                                    setOpenMenuId(null);
                                  }}
                                  className="px-4 py-2.5 text-[10px] font-bold text-left text-red-400 hover:bg-red-500/10 uppercase tracking-wider border-t border-white/5 transition-colors"
                                >
                                  Kick (Ban)
                                </button>
                              </div>
                            )}
                          </div>
                        )}`;

code = code.replace(hoverActionsRegex, newMenuCode);

fs.writeFileSync('client/src/modern-girgit/ModernGirgitLobby.tsx', code);
console.log("Done");
