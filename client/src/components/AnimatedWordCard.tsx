interface AnimatedWordCardProps {
  word: string;
  category?: string;
  isSecret: boolean;
  isInteractive?: boolean;
  isSelected?: boolean;
  onSelect?: (word: string) => void;
}

/**
 * AnimatedWordCard — Canonical free4talk/ text-only 3×3 word tile.
 * Zero Wikipedia fetches, zero external image/audio requests, zero confetti.
 */
export default function AnimatedWordCard({
  word,
  isSecret,
  isInteractive = false,
  isSelected = false,
  onSelect,
}: AnimatedWordCardProps) {
  const Component = isInteractive ? 'button' : 'div';

  return (
    <Component
      type={isInteractive ? 'button' : undefined}
      onClick={isInteractive && onSelect ? () => onSelect(word) : undefined}
      className={`group relative flex flex-col items-center justify-center w-full h-full rounded-2xl transition-all duration-200 select-none px-2 py-3 text-center border overflow-hidden ${
        isInteractive ? 'cursor-pointer active:scale-[0.97]' : 'cursor-default'
      } ${
        isSecret
          ? 'bg-[#064e3b]/45 border-[#34d399]/60 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
          : isSelected
          ? 'bg-[#22c55e]/20 border-[#22c55e] shadow-[0_0_18px_rgba(34,197,94,0.25)]'
          : 'bg-[#1e293b]/72 border-[#94a3b8]/20 hover:bg-[#334155]/78 hover:border-[#34d399]/42'
      }`}
    >
      {isSecret && (
        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-[#22c55e] text-[#04130b] text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
          Target
        </span>
      )}

      <span
        className={`font-extrabold uppercase tracking-wider leading-tight break-words ${
          isSecret
            ? 'text-[#6ee7b7]'
            : isSelected
            ? 'text-[#86efac]'
            : 'text-[#f8fafc]'
        } ${
          word.length > 10
            ? 'text-[10px] sm:text-xs md:text-sm'
            : 'text-xs sm:text-sm md:text-base'
        }`}
      >
        {word}
      </span>
    </Component>
  );
}
