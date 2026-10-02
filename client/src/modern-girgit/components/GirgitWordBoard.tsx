/**
 * GirgitWordBoard.tsx — 9-word board grid with player's secret word highlighted.
 * Matches Modern Girgit violet design system.
 */

interface Props {
  words: string[];
  highlightWord?: string | null;   // agent's word or girgit decoy
  isGirgit?: boolean;
}

export default function GirgitWordBoard({ words, highlightWord, isGirgit = false }: Props) {
  if (!words.length) {
    return (
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            className="h-10 rounded-xl bg-white/[0.03] border border-white/5 animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      {words.map((word) => {
        const isHighlighted = highlightWord && word === highlightWord;

        return (
          <div
            key={word}
            className={`relative flex items-center justify-center px-2 py-2.5 rounded-xl border text-center transition-all duration-200 ${
              isHighlighted
                ? isGirgit
                  ? 'bg-teal-500/20 border-teal-400/60 shadow-[0_0_16px_rgba(217,70,239,0.35)]'
                  : 'bg-emerald-500/20 border-emerald-400/60 shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                : 'bg-white/[0.03] border-white/8 hover:border-emerald-500/25 hover:bg-emerald-500/8'
            }`}
          >
            {isHighlighted && (
              /* Subtle pulse glow behind highlighted word */
              <div
                className={`absolute inset-0 rounded-xl blur-xl ${
                  isGirgit ? 'bg-teal-500/10' : 'bg-emerald-500/10'
                } pointer-events-none`}
              />
            )}
            <span
              className={`relative z-10 text-xs font-black tracking-wide uppercase ${
                isHighlighted
                  ? isGirgit
                    ? 'text-teal-300'
                    : 'text-emerald-200'
                  : 'text-white/50'
              }`}
            >
              {word}
            </span>
            {isHighlighted && (
              <span
                className={`absolute -top-1.5 -right-1.5 text-[8px] font-black px-1 py-0.5 rounded-full ${
                  isGirgit
                    ? 'bg-teal-500 text-white'
                    : 'bg-emerald-500 text-white'
                }`}
              >
                {isGirgit ? 'DECOY' : 'YOURS'}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
