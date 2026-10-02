const fs = require('fs');

const bgReplacementLobby = `      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden bg-[#020b0e]">
        {/* Symmetrical Emerald glows in all 4 corners so the green is everywhere */}
        <div className="absolute -top-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -bottom-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        {/* Center fill to make it completely smooth and unified */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] rounded-full bg-emerald-500/5 blur-[150px]" />

        <div
          className="absolute inset-0 opacity-[0.02]"`;

const bgReplacementModal = `      {/* ── BACKGROUND ── */}
      <div className="absolute inset-0 bg-[#020b0e]/95 backdrop-blur-xl pointer-events-none" />
      {/* Symmetrical Emerald glows in all 4 corners so the green is everywhere */}
      <div className="absolute -top-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none" />
      <div className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] rounded-full bg-emerald-500/5 blur-[150px] pointer-events-none" />

      <div
        className="absolute inset-0 opacity-[0.02] pointer-events-none"`;

const bgReplacementGame = `      {/* ── Background ambiance ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl bg-[#020b0e]">
        {/* Symmetrical Emerald glows in all 4 corners so the green is everywhere */}
        <div className="absolute -top-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -bottom-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] rounded-full bg-emerald-500/5 blur-[150px]" />

        {/* Pixel grid */}
        <div
          className="absolute inset-0 opacity-[0.02]"`;

const bgReplacementPreview = `      {/* ── BACKGROUND ── */}
      <div className="absolute inset-0 bg-[#020b0e]" />
      
      {/* Symmetrical Emerald glows in all 4 corners so the green is everywhere */}
      <div className="absolute -top-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none animate-[pulse_8s_ease-in-out_infinite]" />
      <div className="absolute -top-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none animate-[pulse_10s_ease-in-out_2s_infinite]" />
      <div className="absolute -bottom-1/4 -left-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none animate-[pulse_9s_ease-in-out_1s_infinite]" />
      <div className="absolute -bottom-1/4 -right-1/4 w-[60%] h-[60%] rounded-full bg-emerald-500/15 blur-[120px] pointer-events-none animate-[pulse_11s_ease-in-out_3s_infinite]" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] rounded-full bg-emerald-500/5 blur-[150px] pointer-events-none" />

      {/* Pixel grid */}
      <div
        className="absolute inset-0 opacity-[0.02] pointer-events-none"`;

function replaceRegex(file, regex, replacement) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(regex, replacement);
  fs.writeFileSync(file, content);
}

// 1. Lobby
replaceRegex(
  'client/src/modern-girgit/ModernGirgitLobby.tsx',
  /\{\/\* Background Ambience \*\/\}[\s\S]*?className="absolute inset-0 opacity-\[0\.02\]"/,
  bgReplacementLobby
);

// 2. Modal
replaceRegex(
  'client/src/modern-girgit/ModernGirgitLobbyModal.tsx',
  /\{\/\* ── BACKGROUND ── \*\/\}[\s\S]*?className="absolute inset-0 opacity-\[0\.02\] pointer-events-none"/,
  bgReplacementModal
);

// 3. Game
replaceRegex(
  'client/src/modern-girgit/ModernGirgitGame.tsx',
  /\{\/\* ── Background ambiance ── \*\/\}[\s\S]*?className="absolute inset-0 opacity-\[0\.02\]"/,
  bgReplacementGame
);

// 4. Preview
replaceRegex(
  'client/src/components/ModernGirgitPreview.tsx',
  /\{\/\* ── BACKGROUND ── \*\/\}[\s\S]*?className="absolute inset-0 opacity-\[0\.02\] pointer-events-none"/,
  bgReplacementPreview
);

console.log("Done updating backgrounds.");
