require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const Category = require('../server/models/Category');

const DATA_DIR = path.join(__dirname, '../server/data/pairs');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function stringSimilarity(a, b) {
  if (a.length === 0) return b.length === 0 ? 1 : 0;
  if (b.length === 0) return 0;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1));
      }
    }
  }
  const max = Math.max(a.length, b.length);
  return 1 - matrix[b.length][a.length] / max;
}

// Minimal stub for LLM API via fetch
async function generatePairsWithLLM(categoryName, words) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not set in .env');
  }

  const prompt = `You are a word game engine. 
Category: "${categoryName}"
Available Words: ${JSON.stringify(words)}

For EVERY word in the available words list, find the 6 MOST closely related words from the SAME available words list.
Assign a closeness score from 0.0 to 1.0 (where 1.0 is identical, 0.8 is very similar, 0.5 is somewhat related, 0.1 is unrelated).
Return a JSON object where each key is a word, and the value is an array of objects { "word": string, "score": number }.
Ensure there are exactly 6 items per word (if enough words exist). Do NOT include the word itself.

Output ONLY valid JSON. No markdown formatting.`;

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json"
      }
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`API Error: ${response.status} - ${text}`);
  }

  const data = await response.json();
  const content = data.candidates[0].content.parts[0].text;
  
  // Clean up any potential markdown formatting
  let jsonStr = content.trim();
  if (jsonStr.startsWith('```json')) jsonStr = jsonStr.substring(7);
  if (jsonStr.startsWith('```')) jsonStr = jsonStr.substring(3);
  if (jsonStr.endsWith('```')) jsonStr = jsonStr.substring(0, jsonStr.length - 3);

  return JSON.parse(jsonStr);
}

function runValidator(categoryName, pairsData, allWords, report) {
  const wordsSet = new Set(allWords.map(w => w.toLowerCase()));
  let issues = 0;

  if (allWords.length < 7) {
    report.push(`[${categoryName}] WARNING: Category has too few words (${allWords.length}) to generate 6 pairs.`);
    issues++;
  }

  for (const [word, pairs] of Object.entries(pairsData)) {
    if (!wordsSet.has(word.toLowerCase())) {
      report.push(`[${categoryName}] ERROR: Key '${word}' is not in the category words list.`);
      issues++;
    }

    if (!Array.isArray(pairs)) {
      report.push(`[${categoryName}] ERROR: Key '${word}' does not contain an array.`);
      issues++;
      continue;
    }

    if (pairs.length < Math.min(6, allWords.length - 1)) {
      report.push(`[${categoryName}] WARNING: '${word}' has too few pairs (${pairs.length}). Expected 6.`);
      issues++;
    }

    for (const pair of pairs) {
      if (!pair.word || typeof pair.score !== 'number') {
        report.push(`[${categoryName}] ERROR: Invalid pair format for '${word}': ${JSON.stringify(pair)}`);
        issues++;
        continue;
      }
      
      const pWord = pair.word.toLowerCase();
      
      if (!wordsSet.has(pWord)) {
        report.push(`[${categoryName}] WARNING: '${pair.word}' (paired with '${word}') is not in the original list.`);
        issues++;
      }

      if (pWord === word.toLowerCase()) {
        report.push(`[${categoryName}] ERROR: '${word}' is paired with itself.`);
        issues++;
      }

      if (stringSimilarity(pWord, word.toLowerCase()) >= 0.95) {
        report.push(`[${categoryName}] WARNING: '${pair.word}' is a near-synonym/identical to '${word}'.`);
        issues++;
      }

      if (pair.score < 0 || pair.score > 1) {
        report.push(`[${categoryName}] ERROR: '${pair.word}' has out-of-band score ${pair.score}.`);
        issues++;
      }

      if (pair.word.trim().includes(' ') && pair.word.toLowerCase() !== pair.word) {
        // Just a mild warning for odd casing in multi-word pairs, usually Title Case is fine.
      }
    }
  }
  return issues;
}

async function main() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI not found in .env");
    process.exit(1);
  }

  console.log('Connecting to DB...');
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected.');

  const categories = await Category.find({ isActive: true });
  console.log(`Found ${categories.length} active categories.`);

  const report = [];

  for (const cat of categories) {
    const activeWords = cat.words.filter(w => w.isActive).map(w => w.text);
    if (activeWords.length === 0) continue;

    console.log(`\nProcessing '${cat.name}' (${activeWords.length} words)...`);
    
    try {
      if (!process.env.GEMINI_API_KEY) {
        console.log(`Skipping LLM call for ${cat.name} - No GEMINI_API_KEY. (Mocking output...)`);
        const mockPairs = {};
        for (const w of activeWords) {
            mockPairs[w] = activeWords.filter(x => x !== w).slice(0, 6).map(x => ({ word: x, score: Math.random() }));
        }
        
        const issues = runValidator(cat.name, mockPairs, activeWords, report);
        const safeName = cat.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        fs.writeFileSync(path.join(DATA_DIR, `${safeName}.json`), JSON.stringify(mockPairs, null, 2));
        console.log(`Saved ${safeName}.json (${issues} issues)`);
        continue;
      }

      const pairsData = await generatePairsWithLLM(cat.name, activeWords);
      const issues = runValidator(cat.name, pairsData, activeWords, report);
      
      const safeName = cat.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
      fs.writeFileSync(path.join(DATA_DIR, `${safeName}.json`), JSON.stringify(pairsData, null, 2));
      console.log(`Saved ${safeName}.json (${issues} issues flagged).`);
      
    } catch (err) {
      console.error(`Error processing category '${cat.name}':`, err.message);
      report.push(`[${cat.name}] FAILED: ${err.message}`);
    }
  }

  console.log('\n================ REVIEW REPORT ================');
  if (report.length === 0) {
    console.log('No issues found! All clean.');
  } else {
    report.forEach(r => console.log(r));
  }
  console.log('===============================================');

  mongoose.disconnect();
}

main().catch(console.error);
