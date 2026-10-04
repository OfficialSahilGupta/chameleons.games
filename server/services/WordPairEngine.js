const fs = require('fs');
const path = require('path');

function levenshtein(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1)
        );
      }
    }
  }
  return matrix[b.length][a.length];
}

function stringSimilarity(a, b) {
  const max = Math.max(a.length, b.length);
  if (max === 0) return 1.0;
  const distance = levenshtein(a.toLowerCase(), b.toLowerCase());
  return 1 - distance / max;
}

class WordPairEngine {
  constructor() {
    this.dataDir = path.join(__dirname, '../../server/data/pairs');
    this.cache = new Map();
  }

  /**
   * Load pairs for a category from JSON.
   */
  _loadCategoryPairs(categoryName) {
    if (this.cache.has(categoryName)) {
      return this.cache.get(categoryName);
    }
    const safeName = categoryName.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    const filePath = path.join(this.dataDir, `${safeName}.json`);
    
    if (fs.existsSync(filePath)) {
      try {
        const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        this.cache.set(categoryName, data);
        return data;
      } catch (err) {
        console.error(`Error reading pair file for ${categoryName}:`, err.message);
      }
    }
    
    return null;
  }

  /**
   * Calculate string similarity fallback.
   */
  _getFallbackRankings(secretWord, categoryWords) {
    return categoryWords
      .filter(w => w.toLowerCase() !== secretWord.toLowerCase() && !/[\s-]/.test(w.trim()))
      .map(w => ({
        word: w,
        score: stringSimilarity(secretWord, w)
      }))
      .sort((a, b) => b.score - a.score);
  }

  /**
   * Pick word(s) for girgits based on rules.
   */
  getGirgitWords(categoryName, secretWord, allCategoryWords, difficulty, girgitCount, sameWord = true, previouslyUsed = []) {
    let ranked = [];
    const pairsData = this._loadCategoryPairs(categoryName);
    
    if (pairsData && pairsData[secretWord]) {
      ranked = pairsData[secretWord];
    } else {
      ranked = this._getFallbackRankings(secretWord, allCategoryWords);
    }

    // Filter out exactly identical/synonyms, the secret itself, previously used, AND hyphens/spaces
    const banned = new Set([secretWord.toLowerCase(), ...previouslyUsed.map(w => w.toLowerCase())]);
    ranked = ranked.filter(item => 
      !banned.has(item.word.toLowerCase()) && 
      item.score < 0.98 && 
      !/[\s-]/.test(item.word.trim())
    );

    // Band filtering
    // Easy: >= 0.8
    // Medium: 0.55 - 0.79
    // Hard: < 0.55
    let bandWords = [];
    if (difficulty === 'easy') {
      bandWords = ranked.filter(w => w.score >= 0.8);
    } else if (difficulty === 'hard') {
      bandWords = ranked.filter(w => w.score < 0.55);
    } else { // medium
      bandWords = ranked.filter(w => w.score >= 0.55 && w.score < 0.8);
    }

    // If band is empty, fallback to adjacent bands to prevent breaking the game
    if (bandWords.length === 0) {
      if (difficulty === 'easy') bandWords = ranked.filter(w => w.score >= 0.55); // expand down
      if (difficulty === 'hard') bandWords = ranked.filter(w => w.score < 0.8); // expand up
      if (bandWords.length === 0) bandWords = ranked; // absolute fallback
    }

    if (bandWords.length === 0) {
      // In worst-case where even category has no other words
      return Array(girgitCount).fill("MissingWord");
    }

    // Shuffle the band for randomness
    bandWords = bandWords.sort(() => 0.5 - Math.random());

    if (girgitCount === 1 || sameWord) {
      const selected = bandWords[0].word;
      return Array(girgitCount).fill(selected);
    } else {
      // Different words
      const results = [];
      for (let i = 0; i < girgitCount; i++) {
        // cycle through if not enough unique words
        const w = bandWords[i % bandWords.length].word;
        results.push(w);
      }
      return results;
    }
  }
}

module.exports = new WordPairEngine();
