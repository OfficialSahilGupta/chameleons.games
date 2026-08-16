import React from 'react';

// Generates a beautiful glassmorphic letter avatar for unknown words
const DynamicLetterIcon = ({ word }: { word: string }) => {
  const colors = [
    { from: '#f43f5e', to: '#fb923c' }, // Rose to Orange
    { from: '#8b5cf6', to: '#3b82f6' }, // Violet to Blue
    { from: '#10b981', to: '#14b8a6' }, // Emerald to Teal
    { from: '#ec4899', to: '#8b5cf6' }, // Pink to Violet
    { from: '#f59e0b', to: '#ef4444' }, // Amber to Red
    { from: '#0ea5e9', to: '#6366f1' }, // Sky to Indigo
  ];
  
  // Simple hash to consistently assign a color to a word
  const hash = word.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const color = colors[hash % colors.length];

  return (
    <div 
      className="w-12 h-12 md:w-16 md:h-16 rounded-full flex items-center justify-center shadow-lg border-2 border-white/20 dark:border-white/10"
      style={{
        background: `linear-gradient(135deg, ${color.from}, ${color.to})`,
        boxShadow: `0 10px 25px -5px ${color.from}66`
      }}
    >
      <span className="text-white text-2xl md:text-3xl font-black drop-shadow-md">
        {word.charAt(0).toUpperCase()}
      </span>
    </div>
  );
};

const EmojiIcon = ({ emoji }: { emoji: string }) => (
  <div className="w-12 h-12 md:w-16 md:h-16 flex items-center justify-center text-4xl md:text-5xl drop-shadow-xl hover:scale-110 transition-transform duration-300">
    {emoji}
  </div>
);

import { emojiMap } from './emojiMap';

export const categoryFallbacks: Record<string, { svg: (word: string) => JSX.Element, soundUrl: string, confettiShape: string }> = {
  "Birds": {
    svg: (word) => <DynamicLetterIcon word={word} />,
    soundUrl: "https://cdn.pixabay.com/download/audio/2022/03/15/audio_2d559ffecb.mp3",
    confettiShape: "🪶"
  },
  "Foods": {
    svg: (word) => <DynamicLetterIcon word={word} />,
    soundUrl: "https://cdn.pixabay.com/download/audio/2022/03/15/audio_9bb222718e.mp3",
    confettiShape: "✨"
  },
  "Wild Animals": {
    svg: (word) => <DynamicLetterIcon word={word} />,
    soundUrl: "https://cdn.pixabay.com/download/audio/2022/01/18/audio_1e5927c3bc.mp3",
    confettiShape: "🍃"
  },
  "default": {
    svg: (word) => <DynamicLetterIcon word={word} />,
    soundUrl: "https://cdn.pixabay.com/download/audio/2021/08/04/audio_12b0c7443c.mp3",
    confettiShape: "⭐"
  }
};

export const getWordAsset = (word: string, category: string) => {
  // If we have an exact emoji match, use it!
  if (emojiMap[word]) {
    const fallback = categoryFallbacks[category] || categoryFallbacks["default"];
    return {
      svg: <EmojiIcon emoji={emojiMap[word]} />,
      soundUrl: fallback.soundUrl,
      confettiShape: emojiMap[word] // Use the emoji itself for the confetti explosion!
    };
  }
  
  // Otherwise, use the fallback dynamic generator
  const fallback = categoryFallbacks[category] || categoryFallbacks["default"];
  return {
    svg: fallback.svg(word),
    soundUrl: fallback.soundUrl,
    confettiShape: fallback.confettiShape
  };
};
