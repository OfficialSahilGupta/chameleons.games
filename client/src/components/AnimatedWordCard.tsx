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
  const cat = category.toLowerCase();
  
  if (cat.includes('bird') || cat.includes('insect') || cat.includes('airline')) {
    // Flapping / floating
    return { y: [-4, 4, -4], transition: { duration: 1.5, repeat: Infinity, ease: "easeInOut" } };
  }
  if (cat.includes('transport') || cat.includes('car') || cat.includes('motorcycle')) {
    // Parallax / driving forward
    return { x: [-2, 2, -2], skewX: [-2, 2, -2], transition: { duration: 2, repeat: Infinity, ease: "easeInOut" } };
  }
  if (cat.includes('food') || cat.includes('dessert') || cat.includes('beverage') || cat.includes('fruit') || cat.includes('veg')) {
    // Soft bounce / steam
    return { scale: [1, 1.05, 1], rotate: [-2, 2, -2], transition: { duration: 2.5, repeat: Infinity, ease: "easeInOut" } };
  }
  if (cat.includes('planet') || cat.includes('ocean') || cat.includes('constellation')) {
    // Slow rotation
    return { rotate: [0, 360], transition: { duration: 25, repeat: Infinity, ease: "linear" } };
  }
  if (cat.includes('country') || cat.includes('state') || cat.includes('city') || cat.includes('river')) {
    // Gentle flag wave / sway
    return { rotateZ: [-3, 3, -3], transformOrigin: "bottom center", transition: { duration: 3.5, repeat: Infinity, ease: "easeInOut" } };
  }
  if (cat.includes('people') || cat.includes('bollywood') || cat.includes('hollywood') || cat.includes('poet') || cat.includes('star') || cat.includes('author') || cat.includes('scientist')) {
    // Soft pulsing / glowing presence
    return { scale: [0.97, 1.03, 0.97], filter: ["brightness(1)", "brightness(1.1)", "brightness(1)"], transition: { duration: 3, repeat: Infinity, ease: "easeInOut" } };
  }
  
  // Default elegant breathing effect for everything else
  return { scale: [0.98, 1.02, 0.98], transition: { duration: 3, repeat: Infinity, ease: "easeInOut" } };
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
      className={`group relative flex flex-col items-center justify-center w-full h-full p-2 md:p-3 rounded-2xl transition-all duration-300 cursor-pointer overflow-hidden select-none
        ${
          isSecret 
            ? 'bg-gradient-to-b from-emerald-900/40 to-emerald-900/80 border-2 border-emerald-500/50 hover:border-emerald-400 shadow-[0_4px_20px_rgba(16,185,129,0.15)] hover:shadow-[0_8px_30px_rgba(16,185,129,0.3)]' 
            : 'bg-gradient-to-b from-slate-800 to-slate-900 border-2 border-slate-700/80 hover:border-blue-500/60 shadow-lg hover:shadow-[0_8px_30px_rgba(59,130,246,0.2)]'
        }
      `}
    >
      {/* Dark mode overlay / Highlights */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />

      {/* Holographic shimmer effect */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-10 bg-[linear-gradient(110deg,transparent,rgba(255,255,255,1),transparent)] -translate-x-[100%] group-hover:animate-[shimmer_1.5s_infinite] pointer-events-none" />

      {/* The Actual Picture with Category-Specific Physics */}
      <div className="mb-2 md:mb-3 w-14 h-14 sm:w-16 sm:h-16 md:w-20 md:h-20 shrink-0 relative flex items-center justify-center rounded-full overflow-hidden bg-slate-950/50 shadow-inner ring-1 ring-white/10">
        {!imgLoaded && (
          <div className="absolute inset-0 animate-pulse bg-slate-800" />
        )}
        {imageUrl && (
          <motion.img 
            animate={categoryAnim}
            src={imageUrl} 
            alt=""
            onLoad={() => setImgLoaded(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${imgLoaded ? 'opacity-100' : 'opacity-0'}`}
            style={{ WebkitUserDrag: 'none' }}
          />
        )}
      </div>

      <span className={`text-[10px] sm:text-xs md:text-sm font-black text-center uppercase tracking-wider relative z-10 transition-colors duration-300 w-full px-1 leading-tight break-words
        ${isSecret ? 'text-emerald-400 drop-shadow-sm group-hover:text-emerald-300' : 'text-slate-300 group-hover:text-blue-400'}
      `}>
        {word}
      </span>
      
      {isSecret && (
        <div className="absolute top-2 right-2 bg-emerald-500 text-white text-[8px] md:text-[9px] font-bold px-2 py-0.5 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse uppercase tracking-wider">
          Target
        </div>
      )}
    </motion.div>
  );
}
