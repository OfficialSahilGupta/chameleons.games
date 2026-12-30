/**
 * words.js — Original 17-category curated word bank & Girgit closeness engine.
 *
 * Categories match Modern Girgit rules (100% original curated words — zero
 * scraped copyrighted lists, compliant with Free4Talk Publish.md §6).
 * Words inside a cluster share high semantic closeness (Easy decoy band);
 * cross-cluster words serve Medium & Hard bands with Levenshtein fallback.
 */
(function (global) {
  'use strict';

  const CATEGORIES = {
    'Animals': {
      icon: 'paw',
      clusters: [
        ['Tiger', 'Lion', 'Leopard', 'Cheetah'],
        ['Wolf', 'Fox', 'Coyote', 'Jackal'],
        ['Dolphin', 'Whale', 'Orca', 'Seal'],
        ['Eagle', 'Falcon', 'Hawk', 'Owl'],
        ['Panda', 'Koala', 'Sloth', 'Raccoon'],
        ['Octopus', 'Squid', 'Crab', 'Lobster'],
      ],
    },
    'Food & Drink': {
      icon: 'pizza',
      clusters: [
        ['Espresso', 'Latte', 'Cappuccino', 'Mocha'],
        ['Pizza', 'Pasta', 'Lasagna', 'Risotto'],
        ['Sushi', 'Ramen', 'Dumpling', 'Noodle'],
        ['Taco', 'Burrito', 'Nachos', 'Salsa'],
        ['Croissant', 'Bagel', 'Pancake', 'Waffle'],
        ['Curry', 'Biryani', 'Soup', 'Stew'],
      ],
    },
    'Around the House': {
      icon: 'home',
      clusters: [
        ['Sofa', 'Armchair', 'Cushion', 'Recliner'],
        ['Kettle', 'Toaster', 'Blender', 'Microwave'],
        ['Pillow', 'Blanket', 'Mattress', 'Curtain'],
        ['Mirror', 'Candle', 'Vase', 'Lamp'],
        ['Broom', 'Vacuum', 'Bucket', 'Sponge'],
        ['Staircase', 'Balcony', 'Garage', 'Attic'],
      ],
    },
    'Nature & Weather': {
      icon: 'cloud',
      clusters: [
        ['Storm', 'Thunder', 'Lightning', 'Hurricane'],
        ['Rainbow', 'Aurora', 'Sunrise', 'Eclipse'],
        ['Breeze', 'Monsoon', 'Blizzard', 'Tornado'],
        ['River', 'Waterfall', 'Lake', 'Stream'],
        ['Forest', 'Jungle', 'Meadow', 'Orchard'],
        ['Glacier', 'Volcano', 'Canyon', 'Desert'],
      ],
    },
    'The Body & Health': {
      icon: 'heart',
      clusters: [
        ['Heart', 'Pulse', 'Lungs', 'Breath'],
        ['Muscle', 'Skeleton', 'Spine', 'Joint'],
        ['Fever', 'Cough', 'Allergy', 'Migraine'],
        ['Bandage', 'Stethoscope', 'Syringe', 'Tablet'],
        ['Sleep', 'Stretch', 'Sprint', 'Posture'],
        ['Vision', 'Hearing', 'Balance', 'Reflex'],
      ],
    },
    'People & Family': {
      icon: 'users',
      clusters: [
        ['Mother', 'Father', 'Sister', 'Brother'],
        ['Cousin', 'Uncle', 'Aunt', 'Niece'],
        ['Neighbor', 'Roommate', 'Partner', 'Friend'],
        ['Captain', 'Mentor', 'Coach', 'Guide'],
        ['Toddler', 'Teenager', 'Adult', 'Elder'],
        ['Host', 'Guest', 'Stranger', 'Crowd'],
      ],
    },
    'Feelings & Thoughts': {
      icon: 'brain',
      clusters: [
        ['Joy', 'Relief', 'Pride', 'Gratitude'],
        ['Worry', 'Panic', 'Doubt', 'Nerves'],
        ['Anger', 'Envy', 'Spite', 'Regret'],
        ['Focus', 'Memory', 'Logic', 'Instinct'],
        ['Dream', 'Wish', 'Wonder', 'Curiosity'],
        ['Calm', 'Patience', 'Courage', 'Trust'],
      ],
    },
    'Jobs, Money & Politics': {
      icon: 'briefcase',
      clusters: [
        ['Doctor', 'Surgeon', 'Nurse', 'Dentist'],
        ['Lawyer', 'Judge', 'Senator', 'Mayor'],
        ['Salary', 'Budget', 'Savings', 'Invoice'],
        ['Election', 'Ballot', 'Debate', 'Treaty'],
        ['Pilot', 'Chef', 'Architect', 'Baker'],
        ['Tax', 'Loan', 'Stock', 'Profit'],
      ],
    },
    'Travel & Places': {
      icon: 'plane',
      clusters: [
        ['Airport', 'Station', 'Harbor', 'Subway'],
        ['Hotel', 'Hostel', 'Resort', 'Cabin'],
        ['Beach', 'Island', 'Lagoon', 'Coast'],
        ['Museum', 'Gallery', 'Theater', 'Library'],
        ['Passport', 'Luggage', 'Compass', 'Ticket'],
        ['Bridge', 'Tunnel', 'Castle', 'Tower'],
      ],
    },
    'Technology & Materials': {
      icon: 'cpu',
      clusters: [
        ['Laptop', 'Tablet', 'Phone', 'Monitor'],
        ['Router', 'Server', 'Sensor', 'Battery'],
        ['Camera', 'Drone', 'Speaker', 'Headset'],
        ['Copper', 'Steel', 'Marble', 'Granite'],
        ['Glass', 'Ceramic', 'Rubber', 'Leather'],
        ['Software', 'Circuit', 'Signal', 'Pixel'],
      ],
    },
    'Music, Art & Stories': {
      icon: 'music',
      clusters: [
        ['Guitar', 'Violin', 'Banjo', 'Ukulele'],
        ['Piano', 'Drums', 'Flute', 'Trumpet'],
        ['Novel', 'Poem', 'Fable', 'Comic'],
        ['Canvas', 'Sketch', 'Statue', 'Mural'],
        ['Chorus', 'Melody', 'Rhythm', 'Tempo'],
        ['Cinema', 'Trailer', 'Encore', 'Script'],
      ],
    },
    'Sports & Games': {
      icon: 'trophy',
      clusters: [
        ['Soccer', 'Rugby', 'Hockey', 'Cricket'],
        ['Tennis', 'Badminton', 'Squash', 'Golf'],
        ['Boxing', 'Karate', 'Judo', 'Fencing'],
        ['Chess', 'Checkers', 'Poker', 'Puzzle'],
        ['Surfing', 'Rowing', 'Sailing', 'Diving'],
        ['Cycling', 'Running', 'Archery', 'Skiing'],
      ],
    },
    'Clothes & Fabric': {
      icon: 'shirt',
      clusters: [
        ['Jacket', 'Hoodie', 'Sweater', 'Blazer'],
        ['Jeans', 'Shorts', 'Trousers', 'Skirt'],
        ['Scarf', 'Gloves', 'Beanie', 'Belt'],
        ['Cotton', 'Wool', 'Silk', 'Linen'],
        ['Denim', 'Velvet', 'Satin', 'Fleece'],
        ['Sneaker', 'Boot', 'Sandal', 'Loafer'],
      ],
    },
    'Fantasy & Crime': {
      icon: 'flame',
      clusters: [
        ['Dragon', 'Griffin', 'Phoenix', 'Unicorn'],
        ['Wizard', 'Potion', 'Spell', 'Wand'],
        ['Castle', 'Dungeon', 'Knight', 'Crown'],
        ['Heist', 'Alibi', 'Witness', 'Ransom'],
        ['Clue', 'Mask', 'Vault', 'Escape'],
        ['Shadow', 'Portal', 'Curse', 'Oracle'],
      ],
    },
    'Colours, Numbers & Time': {
      icon: 'clock',
      clusters: [
        ['Crimson', 'Amber', 'Indigo', 'Emerald'],
        ['Silver', 'Bronze', 'Ivory', 'Cobalt'],
        ['Second', 'Minute', 'Hour', 'Decade'],
        ['Morning', 'Noon', 'Dusk', 'Midnight'],
        ['Zero', 'Dozen', 'Century', 'Million'],
        ['Spring', 'Summer', 'Autumn', 'Winter'],
      ],
    },
    'School & Learning': {
      icon: 'book',
      clusters: [
        ['Pencil', 'Notebook', 'Marker', 'Ruler'],
        ['Essay', 'Quiz', 'Lecture', 'Thesis'],
        ['Algebra', 'Physics', 'History', 'Biology'],
        ['Globe', 'Atlas', 'Diploma', 'Locker'],
        ['Chalk', 'Project', 'Tutor', 'Lesson'],
        ['Library', 'Canvas', 'Campus', 'Debate'],
      ],
    },
    'Ideas & Concepts': {
      icon: 'sparkles',
      clusters: [
        ['Freedom', 'Justice', 'Honor', 'Mercy'],
        ['Secret', 'Rumor', 'Truth', 'Legend'],
        ['Chaos', 'Order', 'Balance', 'Karma'],
        ['Gravity', 'Orbit', 'Echo', 'Horizon'],
        ['Legacy', 'Habit', 'Luck', 'Destiny'],
        ['Mirror', 'Symbol', 'Pattern', 'Riddle'],
      ],
    },
  };

  const CATEGORY_NAMES = Object.keys(CATEGORIES);

  function getGirgitBank() {
    const bank = global.GirgitPairBank;
    return bank && typeof bank === 'object' ? bank : null;
  }

  function getCategoryNames(mode) {
    if (mode === 'girgit') {
      const bank = getGirgitBank();
      if (bank) return Object.keys(bank);
    }
    return CATEGORY_NAMES;
  }

  function getCategoryMeta(mode) {
    if (mode === 'girgit') {
      const bank = getGirgitBank();
      if (bank) {
        return Object.keys(bank).map((name) => ({
          name,
          icon: bank[name].icon || 'sparkles',
          count: Array.isArray(bank[name].pairs) ? bank[name].pairs.length : 0,
        }));
      }
    }
    return CATEGORY_NAMES.map((name) => ({
      name,
      icon: CATEGORIES[name].icon,
      count: flattenCategory(name).length,
    }));
  }

  function getGirgitTotalPairs() {
    const bank = getGirgitBank();
    if (!bank) return 0;
    return Object.keys(bank).reduce(
      (sum, name) => sum + (Array.isArray(bank[name].pairs) ? bank[name].pairs.length : 0),
      0
    );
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

    const boardSet = new Set([secretWord, ...decoys]);
    const fillers = shuffle(all.filter((w) => !boardSet.has(w)));
    for (let i = 0; i < fillers.length && boardSet.size < 12; i++) {
      boardSet.add(fillers[i]);
    }
    const boardWords = shuffle(Array.from(boardSet));

    return { secretWord, decoys, boardWords };
  }

  function getGirgitRoundPair(enabledCategories, girgitCount, usedPairKeys) {
    const bank = getGirgitBank();
    if (!bank) return null;
    const allNames = Object.keys(bank);
    const valid = Array.isArray(enabledCategories)
      ? enabledCategories.filter((c) => bank[c] && Array.isArray(bank[c].pairs) && bank[c].pairs.length > 0)
      : [];
    const activeCats = valid.length > 0 ? valid : allNames;

    const pool = [];
    for (let i = 0; i < activeCats.length; i++) {
      const cat = activeCats[i];
      const pairs = bank[cat].pairs;
      for (let j = 0; j < pairs.length; j++) {
        const w1 = pairs[j][0];
        const w2 = pairs[j][1];
        pool.push({ category: cat, w1, w2, key: cat + '::' + w1.toLowerCase() + '::' + w2.toLowerCase() });
      }
    }
    if (pool.length === 0) return null;

    const used = new Set(Array.isArray(usedPairKeys) ? usedPairKeys : []);
    let candidates = pool.filter((item) => !used.has(item.key));
    let bagReset = false;
    if (candidates.length === 0) {
      candidates = pool;
      bagReset = true;
    }

    const picked = shuffle(candidates)[0];
    const count = Math.max(1, girgitCount || 1);
    const decoys = [];
    for (let i = 0; i < count; i++) decoys.push(picked.w2);

    return {
      category: picked.category,
      secretWord: picked.w1,
      decoyWord: picked.w2,
      decoys,
      pairKey: picked.key,
      bagReset,
      boardWords: [],
    };
  }

  global.ChameleonWords = {
    CATEGORIES,
    CATEGORY_NAMES,
    getGirgitBank,
    getCategoryNames,
    getCategoryMeta,
    getGirgitTotalPairs,
    flattenCategory,
    pickCategory,
    getClassicBoard,
    getGirgitRoundWords,
    getGirgitRoundPair,
    shuffle,
  };
})(window);
