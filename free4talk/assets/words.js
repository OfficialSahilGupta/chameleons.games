/**
 * words.js — Curated word categories & Girgit semantic closeness engine.
 *
 * Includes tight semantic clusters (high closeness for Easy decoys),
 * sibling words (medium closeness), and distant category words (hard),
 * with Levenshtein fallback mirroring server/services/WordPairEngine.js.
 */
(function (global) {
  'use strict';

  // Each category has curated words AND semantic clusters (words inside a cluster are strongly related).
  const CATEGORIES = {
    'Coffee & Drinks': {
      icon: 'coffee',
      clusters: [
        ['Espresso', 'Americano', 'Ristretto', 'Macchiato'],
        ['Latte', 'Cappuccino', 'Flatwhite', 'Mocha'],
        ['Matcha', 'Chai', 'GreenTea', 'Oolong'],
        ['Lemonade', 'IcedTea', 'Kombucha', 'Smoothie'],
        ['Milkshake', 'Frappe', 'HotCocoa', 'Affogato'],
      ],
    },
    'Animals': {
      icon: 'paw',
      clusters: [
        ['Tiger', 'Lion', 'Leopard', 'Cheetah'],
        ['Wolf', 'Fox', 'Coyote', 'Jackal'],
        ['Dolphin', 'Whale', 'Orca', 'Porpoise'],
        ['Eagle', 'Falcon', 'Hawk', 'Osprey'],
        ['Panda', 'Koala', 'Sloth', 'Raccoon'],
        ['Octopus', 'Squid', 'Jellyfish', 'Starfish'],
      ],
    },
    'Food & Cuisine': {
      icon: 'pizza',
      clusters: [
        ['Pizza', 'Calzone', 'Lasagna', 'Pasta'],
        ['Sushi', 'Ramen', 'Sashimi', 'Udon'],
        ['Taco', 'Burrito', 'Quesadilla', 'Nachos'],
        ['Burger', 'Sandwich', 'Wrap', 'Sub'],
        ['Croissant', 'Brioche', 'Baguette', 'Muffin'],
        ['Curry', 'Biryani', 'Tandoori', 'Masala'],
      ],
    },
    'Tech & Apps': {
      icon: 'cpu',
      clusters: [
        ['Laptop', 'Desktop', 'Tablet', 'Notebook'],
        ['Router', 'Modem', 'Switch', 'Hotspot'],
        ['Keyboard', 'Mouse', 'Trackpad', 'Stylus'],
        ['Browser', 'Firewall', 'Server', 'Database'],
        ['Podcast', 'Stream', 'Playlist', 'Channel'],
        ['Camera', 'Drone', 'Webcam', 'GoPro'],
      ],
    },
    'Travel & Places': {
      icon: 'plane',
      clusters: [
        ['Airport', 'Station', 'Harbor', 'Terminal'],
        ['Hotel', 'Hostel', 'Resort', 'Motel'],
        ['Beach', 'Island', 'Lagoon', 'Coast'],
        ['Desert', 'Canyon', 'Dune', 'Oasis'],
        ['Glacier', 'Mountain', 'Volcano', 'Valley'],
        ['Museum', 'Gallery', 'Theater', 'Library'],
      ],
    },
    'Sports': {
      icon: 'trophy',
      clusters: [
        ['Soccer', 'Futsal', 'Rugby', 'Hockey'],
        ['Tennis', 'Badminton', 'Squash', 'PingPong'],
        ['Boxing', 'Karate', 'Judo', 'Fencing'],
        ['Surfing', 'Sailing', 'Kayaking', 'Rowing'],
        ['Cycling', 'Running', 'Triathlon', 'Marathon'],
        ['Chess', 'Poker', 'Checkers', 'Domino'],
      ],
    },
    'Movies & Genres': {
      icon: 'film',
      clusters: [
        ['Thriller', 'Mystery', 'Noir', 'Detective'],
        ['Comedy', 'Parody', 'Sitcom', 'Satire'],
        ['Fantasy', 'SciFi', 'Dystopia', 'Mythology'],
        ['Director', 'Producer', 'Editor', 'Actor'],
        ['Cinema', 'Popcorn', 'Trailer', 'Sequel'],
        ['Oscar', 'Premiere', 'Casting', 'Script'],
      ],
    },
    'Everyday Objects': {
      icon: 'bag',
      clusters: [
        ['Backpack', 'Suitcase', 'Duffel', 'Satchel'],
        ['Watch', 'Clock', 'Timer', 'Compass'],
        ['Umbrella', 'Raincoat', 'Poncho', 'Boots'],
        ['Mirror', 'Window', 'Lens', 'Prism'],
        ['Candle', 'Lantern', 'Torch', 'Lamp'],
        ['Pillow', 'Blanket', 'Cushion', 'Hammock'],
      ],
    },
    'Nature & Weather': {
      icon: 'cloud',
      clusters: [
        ['Storm', 'Thunder', 'Lightning', 'Hurricane'],
        ['Rainbow', 'Aurora', 'Sunset', 'Eclipse'],
        ['Breeze', 'Monsoon', 'Tornado', 'Blizzard'],
        ['River', 'Waterfall', 'Lake', 'Pond'],
        ['Forest', 'Jungle', 'Meadow', 'Orchard'],
        ['Pebble', 'Boulder', 'Crystal', 'Fossil'],
      ],
    },
    'Space & Science': {
      icon: 'rocket',
      clusters: [
        ['Planet', 'Moon', 'Asteroid', 'Comet'],
        ['Galaxy', 'Nebula', 'Pulsar', 'Quasar'],
        ['Rocket', 'Satellite', 'Shuttle', 'Probe'],
        ['Gravity', 'Orbit', 'Eclipse', 'Horizon'],
        ['Atom', 'Proton', 'Neutron', 'Electron'],
        ['Magnet', 'Battery', 'Circuit', 'Laser'],
      ],
    },
    'Marvel': {
      icon: 'bolt',
      clusters: [
        ['Thor', 'Loki', 'Hela', 'Surtur'],
        ['Wolverine', 'Sabretooth', 'Cyclops', 'Magneto'],
        ['Venom', 'Carnage', 'Spider', 'Goblin'],
        ['Thanos', 'Ultron', 'Galactus', 'Doom'],
        ['Deadpool', 'Cable', 'Domino', 'Gambit'],
        ['Vision', 'Hawkeye', 'Falcon', 'Hulk'],
      ],
    },
    'Music': {
      icon: 'music',
      clusters: [
        ['Guitar', 'Ukulele', 'Banjo', 'Violin'],
        ['Piano', 'Keyboard', 'Organ', 'Synth'],
        ['Drums', 'Bongo', 'Cymbal', 'Tambourine'],
        ['Trumpet', 'Trombone', 'Saxophone', 'Clarinet'],
        ['Melody', 'Harmony', 'Rhythm', 'Tempo'],
        ['Concert', 'Festival', 'Encore', 'Vinyl'],
      ],
    },
  };

  const CATEGORY_NAMES = Object.keys(CATEGORIES);

  function getCategoryMeta() {
    return CATEGORY_NAMES.map((name) => ({
      name,
      icon: CATEGORIES[name].icon,
      count: flattenCategory(name).length,
    }));
  }

  function flattenCategory(categoryName) {
    const cat = CATEGORIES[categoryName];
    if (!cat) return [];
    const seen = new Set();
    const out = [];
    cat.clusters.forEach((cluster) => {
      cluster.forEach((word) => {
        const key = word.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(word);
        }
      });
    });
    return out;
  }

  function findClusterIndex(categoryName, word) {
    const cat = CATEGORIES[categoryName];
    if (!cat) return -1;
    const target = word.toLowerCase();
    for (let i = 0; i < cat.clusters.length; i++) {
      if (cat.clusters[i].some((w) => w.toLowerCase() === target)) return i;
    }
    return -1;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function levenshtein(a, b) {
    const s = a.toLowerCase();
    const t = b.toLowerCase();
    if (!s.length) return t.length;
    if (!t.length) return s.length;
    const prev = new Array(t.length + 1);
    const curr = new Array(t.length + 1);
    for (let j = 0; j <= t.length; j++) prev[j] = j;
    for (let i = 1; i <= s.length; i++) {
      curr[0] = i;
      for (let j = 1; j <= t.length; j++) {
        const cost = s[i - 1] === t[j - 1] ? 0 : 1;
        curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j <= t.length; j++) prev[j] = curr[j];
    }
    return prev[t.length];
  }

  function similarityScore(categoryName, a, b) {
    const ca = findClusterIndex(categoryName, a);
    const cb = findClusterIndex(categoryName, b);
    if (ca !== -1 && ca === cb) return 0.88;
    const maxLen = Math.max(a.length, b.length) || 1;
    const lev = 1 - levenshtein(a, b) / maxLen;
    // Different clusters stay in medium (0.58-0.72) or hard (0.25-0.52) band
    return Math.min(0.72, 0.34 + lev * 0.38);
  }

  function pickCategory(enabledCategories) {
    const valid = Array.isArray(enabledCategories)
      ? enabledCategories.filter((c) => Boolean(CATEGORIES[c]))
      : [];
    const pool = valid.length > 0 ? valid : CATEGORY_NAMES;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function getClassicBoard(categoryName) {
    const all = flattenCategory(categoryName);
    const picked = shuffle(all).slice(0, 9);
    const secretWord = picked[Math.floor(Math.random() * picked.length)];
    return { boardWords: picked, secretWord };
  }

  function getGirgitRoundWords(categoryName, difficulty, girgitCount, assignment, usedSecrets) {
    const all = flattenCategory(categoryName);
    const banned = new Set((usedSecrets || []).map((w) => w.toLowerCase()));
    const candidates = all.filter((w) => !banned.has(w.toLowerCase()));
    const secretPool = candidates.length > 0 ? candidates : all;
    const secretWord = secretPool[Math.floor(Math.random() * secretPool.length)];

    const ranked = all
      .filter((w) => w.toLowerCase() !== secretWord.toLowerCase())
      .map((word) => ({
        word,
        score: similarityScore(categoryName, secretWord, word),
      }))
      .sort((a, b) => b.score - a.score);

    // Band selection mirroring server/services/WordPairEngine.js
    // Easy: >= 0.80 (same tight semantic cluster)
    // Medium: 0.48 - 0.79 (neighboring concept in category)
    // Hard: < 0.48 (distant word in same category)
    let band = [];
    if (difficulty === 'easy') {
      band = ranked.filter((x) => x.score >= 0.8);
    } else if (difficulty === 'hard') {
      band = ranked.filter((x) => x.score < 0.48);
    } else {
      band = ranked.filter((x) => x.score >= 0.48 && x.score < 0.8);
    }
    if (band.length === 0) band = ranked;
    band = shuffle(band);

    const decoys = [];
    if (girgitCount <= 1 || assignment === 'same') {
      const w = band[0] ? band[0].word : secretWord;
      for (let i = 0; i < girgitCount; i++) decoys.push(w);
    } else {
      for (let i = 0; i < girgitCount; i++) {
        decoys.push(band[i % band.length].word);
      }
    }

    // Build a compact 12-word board containing secretWord + decoys + fillers
    const boardSet = new Set([secretWord, ...decoys]);
    const fillers = shuffle(all.filter((w) => !boardSet.has(w)));
    for (let i = 0; i < fillers.length && boardSet.size < 12; i++) {
      boardSet.add(fillers[i]);
    }
    const boardWords = shuffle(Array.from(boardSet));

    return { secretWord, decoys, boardWords };
  }

  global.ChameleonWords = {
    CATEGORIES,
    CATEGORY_NAMES,
    getCategoryMeta,
    flattenCategory,
    pickCategory,
    getClassicBoard,
    getGirgitRoundWords,
    shuffle,
  };
})(window);
