const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const wordBankService = require('../services/WordBankService');

let girgitBankCache = null;
let classicBankCache = null;

function loadJsonOnce(filePath, cacheSetter) {
  if (!fs.existsSync(filePath)) return null;
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  cacheSetter(data);
  return data;
}

// GET /api/categories?mode=classic|girgit
// - mode=girgit: returns the 23 curated Excel categories (4,245 deduplicated pairs)
// - mode=classic: returns the 17 curated Classic categories (408 words)
// - no mode: returns MongoDB categories (preserves Admin/legacy behavior)
router.get('/', async (req, res) => {
  try {
    const mode = req.query.mode;

    if (mode === 'girgit') {
      const bank = girgitBankCache || loadJsonOnce(path.join(__dirname, '../data/girgit-pairs.json'), (d) => { girgitBankCache = d; });
      if (bank) {
        return res.json(
          Object.entries(bank).map(([name, info]) => ({
            _id: `girgit:${name}`,
            name,
            icon: info.icon || 'sparkles',
            count: Array.isArray(info.pairs) ? info.pairs.length : 0,
            isActive: true,
            words: [],
          }))
        );
      }
    }

    if (mode === 'classic') {
      const bank = classicBankCache || loadJsonOnce(path.join(__dirname, '../data/classic-words.json'), (d) => { classicBankCache = d; });
      if (bank) {
        return res.json(
          Object.entries(bank).map(([name, info]) => ({
            _id: `classic:${name}`,
            name,
            icon: info.icon || 'grid',
            count: Array.isArray(info.words) ? info.words.length : 0,
            isActive: true,
            words: (info.words || []).map((text) => ({ text, isActive: true })),
          }))
        );
      }
    }

    const categories = await wordBankService.getCategories(false); // Only active
    
    // Filter out inactive words before sending
    const filteredCategories = categories.map(cat => {
      const catObj = cat.toObject ? cat.toObject() : cat;
      return {
        ...catObj,
        words: catObj.words.filter(w => w.isActive)
      };
    });

    res.json(filteredCategories);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
