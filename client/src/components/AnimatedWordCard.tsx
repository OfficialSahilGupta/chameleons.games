import React, { useRef, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { getWordAsset } from '../utils/assetMap';

interface AnimatedWordCardProps {
  word: string;
  category: string;
  isSecret: boolean;
}

// Map for caching images so we don't hit Wikipedia multiple times for the same word
const imageCache: Record<string, string> = {};

// Intercept broad terms that usually return Wikipedia collages and redirect them to specific species
const WIKIPEDIA_IMAGE_OVERRIDES: Record<string, string> = {
  'Eagle': 'Bald eagle',
  'Hummingbird': 'Ruby-throated hummingbird',
  'Woodpecker': 'Downy woodpecker',
  'Ostrich': 'Common ostrich',
  'Owl': 'Barn owl',
  'Parrot': 'Macaw',
  'Penguin': 'Emperor penguin',
  'Bear': 'Brown bear',
  'Monkey': 'Macaque',
  'Frog': 'Tree frog',
  'Snake': 'Python',
  'Spider': 'Tarantula',
  'Shark': 'Great white shark',
  'Whale': 'Humpback whale',
  'Dolphin': 'Bottlenose dolphin',
  'Turtle': 'Sea turtle',
  'Car': 'Sports car',
  'Tree': 'Oak',
  'Flower': 'Rose',
  'Dog': 'Golden Retriever',
  'Cat': 'Tabby cat'
};

const fetchImageForWord = async (word: string, category: string): Promise<string> => {
  if (imageCache[word]) return imageCache[word];

  const tryFetch = async (query: string) => {
    const url = `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(query)}&prop=pageimages&format=json&pithumbsize=300&redirects=1&origin=*`;
    const res = await fetch(url);
    const data = await res.json();
    const pages = data.query?.pages;
    if (!pages) return null;
    const pageId = Object.keys(pages)[0];
    if (pageId === '-1' || !pages[pageId].thumbnail) return null;
    return pages[pageId].thumbnail.source;
  };

  // 1. Check if there's an override to avoid collages
  const searchWord = WIKIPEDIA_IMAGE_OVERRIDES[word] || word;

  // 2. Try exact word (or overridden word)
  let imgSrc = await tryFetch(searchWord);
  
  // 3. If exact word fails, try word + category (e.g. "Apple (Fruit)")
  if (!imgSrc && searchWord === word) {
    imgSrc = await tryFetch(`${word} (${category})`);
  }

  // 4. If still fails, try just getting a summary search result (opensearch) to find the right article title
  if (!imgSrc) {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(searchWord)}&limit=1&format=json&origin=*`;
    try {
      const searchRes = await fetch(searchUrl);
      const searchData = await searchRes.json();
      if (searchData[1] && searchData[1].length > 0) {
        imgSrc = await tryFetch(searchData[1][0]);
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (imgSrc) {
    imageCache[word] = imgSrc;
    return imgSrc;
  }

  // If Wikipedia absolutely fails to find any picture, use a beautiful abstract generative mesh based on the word
  // This guarantees NO repeated placeholder icons (like the grey bird) ever appear.
  const fallback = `https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(word + category)}&backgroundColor=0a5b83,1c799f,69d2e7,f1f4f8`;
  imageCache[word] = fallback;
  return fallback;
};

const getCategoryAnimation = (category: string) => {
  // Removed shaking/moving animations to keep cards completely still as requested
  return {};
};

export default function AnimatedWordCard({ word, category, isSecret }: AnimatedWordCardProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  
  // We keep soundUrl and confettiShape from assetMap for audio & particle bursts
  const { soundUrl, confettiShape } = getWordAsset(word, category);

  useEffect(() => {
    let mounted = true;
    fetchImageForWord(word, category).then(url => {
      if (mounted) setImageUrl(url);
    });
    return () => { mounted = false; };
  }, [word, category]);

  useEffect(() => {
    audioRef.current = new Audio(soundUrl);
    audioRef.current.volume = 0.5;
  }, [soundUrl]);

  const fireEffect = () => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (rect.left + rect.width / 2) / window.innerWidth;
    const y = (rect.top + rect.height / 2) / window.innerHeight;

    const defaults = { origin: { x, y }, zIndex: 150 };

    try {
      const shape = confetti.shapeFromText({ text: confettiShape, scalar: 2 });
      confetti({
        ...defaults,
        particleCount: 15,
        scalar: 2,
        shapes: [shape],
        gravity: 0.6,
        drift: 0,
        ticks: 150,
      });
    } catch (e) {
      confetti({
        ...defaults,
        particleCount: 30,
        spread: 60,
        colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
      });
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(e => console.log('Audio play failed', e));
    }
    fireEffect();
  };

  const categoryAnim = getCategoryAnimation(category);

  return (
    <motion.div 
      ref={cardRef}
      whileHover={{ scale: 1.05, y: -4, zIndex: 30 }}
      whileTap={{ scale: 0.95 }}
      onClick={handleClick}
      className={`group relative flex flex-col items-center justify-end w-full h-full rounded-2xl transition-all duration-300 cursor-pointer overflow-hidden select-none
        ${
          isSecret 
            ? 'ring-2 ring-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.3)]' 
            : 'ring-1 ring-slate-700/80 hover:ring-2 hover:ring-blue-500/60 shadow-lg hover:shadow-[0_8px_30px_rgba(59,130,246,0.2)]'
        }
      `}
    >
      {/* Background Image Container */}
      <div className="absolute inset-0 bg-slate-900 flex items-center justify-center">
        {!imgLoaded && (
          <div className="absolute inset-0 animate-pulse bg-slate-800" />
        )}
        {imageUrl && (
          <motion.img 
            animate={categoryAnim}
            src={imageUrl} 
            alt=""
            onLoad={() => setImgLoaded(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 ${imgLoaded ? 'opacity-90 group-hover:opacity-100' : 'opacity-0'}`}
            style={{ WebkitUserDrag: 'none' }}
          />
        )}
      </div>

      {/* Gradient Overlay for Text Legibility */}
      <div className={`absolute inset-0 transition-opacity duration-300 pointer-events-none 
        ${isSecret ? 'bg-gradient-to-t from-slate-950 via-emerald-950/70 to-emerald-900/30 opacity-90' : 'bg-gradient-to-t from-slate-950 via-slate-900/60 to-transparent opacity-80 group-hover:opacity-70'}`} 
      />

      {/* Word Text Wrapper */}
      <div className="relative z-10 w-full px-1 sm:px-2 pb-1.5 sm:pb-3 pt-6 flex flex-col items-center justify-end">
        <span className={`font-black text-center uppercase tracking-normal sm:tracking-wider md:tracking-widest leading-none drop-shadow-lg
          ${isSecret ? 'text-emerald-300 group-hover:text-emerald-200' : 'text-slate-200 group-hover:text-white'}
          ${word.length > 8 ? 'text-[8px] sm:text-[9px] md:text-xs' : 'text-[9px] sm:text-[11px] md:text-sm'}
        `} style={{ wordBreak: 'keep-all', overflowWrap: 'normal' }}>
          {word}
        </span>
      </div>
      
      {isSecret && (
        <div className="absolute top-1 sm:top-2 right-1 sm:right-2 bg-emerald-500 text-white text-[7px] sm:text-[8px] md:text-[9px] font-bold px-1.5 sm:px-2 py-0.5 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.8)] animate-[pulse_2s_infinite] uppercase tracking-wider z-20 border border-emerald-300/50">
          Target
        </div>
      )}

      {/* Holographic shimmer effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-15 bg-[linear-gradient(110deg,transparent,rgba(255,255,255,1),transparent)] -translate-x-[100%] group-hover:animate-[shimmer_1.5s_infinite] pointer-events-none z-20" />
    </motion.div>
  );
}
