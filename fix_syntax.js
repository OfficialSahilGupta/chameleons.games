const fs = require('fs');

let code = fs.readFileSync('client/src/modern-girgit/ModernGirgitLobby.tsx', 'utf8');

code = code.replace(
  `                              </div>
                            )}
                          </div>
                      </div>
                      <span className="text-[11px] font-black tracking-widest uppercase truncate w-full text-center text-white/80 mt-1.5 drop-shadow-md">
                        {p.userId.username}`,
  `                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] font-black tracking-widest uppercase truncate w-full text-center text-white/80 mt-1.5 drop-shadow-md">
                        {p.userId.username}`
);

fs.writeFileSync('client/src/modern-girgit/ModernGirgitLobby.tsx', code);
console.log("Done");
