const assert = require('assert');
const wordPairEngine = require('../services/WordPairEngine');

// Mock load category pairs
wordPairEngine._loadCategoryPairs = function(categoryName) {
  if (categoryName === 'TestCategory') {
    return {
      "Sparrow": [
        { word: "Finch", score: 0.9 },
        { word: "Robin", score: 0.85 },
        { word: "Pigeon", score: 0.7 },
        { word: "Crow", score: 0.6 },
        { word: "Eagle", score: 0.4 },
        { word: "Hawk", score: 0.3 }
      ]
    };
  }
  return null; // Force fallback
};

const allCategoryWords = ["Sparrow", "Finch", "Robin", "Pigeon", "Crow", "Eagle", "Hawk", "Penguin"];

console.log("Running WordPairEngine Unit Tests...\n");

try {
  // Test 1: Band Selection - Easy
  const easyWords = wordPairEngine.getGirgitWords("TestCategory", "Sparrow", allCategoryWords, "easy", 1, true, []);
  assert(easyWords.length === 1, "Should return 1 word");
  assert(["Finch", "Robin"].includes(easyWords[0]), "Easy word should be Finch or Robin (>=0.8)");
  console.log("✅ Test 1 Passed: Band Selection - Easy");

  // Test 2: Band Selection - Medium
  const mediumWords = wordPairEngine.getGirgitWords("TestCategory", "Sparrow", allCategoryWords, "medium", 1, true, []);
  assert(mediumWords.length === 1, "Should return 1 word");
  assert(["Pigeon", "Crow"].includes(mediumWords[0]), "Medium word should be Pigeon or Crow (0.55 - 0.79)");
  console.log("✅ Test 2 Passed: Band Selection - Medium");

  // Test 3: Band Selection - Hard
  const hardWords = wordPairEngine.getGirgitWords("TestCategory", "Sparrow", allCategoryWords, "hard", 1, true, []);
  assert(hardWords.length === 1, "Should return 1 word");
  assert(["Eagle", "Hawk"].includes(hardWords[0]), "Hard word should be Eagle or Hawk (<0.55)");
  console.log("✅ Test 3 Passed: Band Selection - Hard");

  // Test 4: Multiple Girgits - Same Word
  const multiSame = wordPairEngine.getGirgitWords("TestCategory", "Sparrow", allCategoryWords, "easy", 3, true, []);
  assert(multiSame.length === 3, "Should return 3 words for 3 girgits");
  assert(multiSame[0] === multiSame[1] && multiSame[1] === multiSame[2], "All girgits should get the EXACT same word");
  console.log("✅ Test 4 Passed: Multiple Girgits - Same Word");

  // Test 5: Multiple Girgits - Different Words
  const multiDiff = wordPairEngine.getGirgitWords("TestCategory", "Sparrow", allCategoryWords, "easy", 2, false, []);
  assert(multiDiff.length === 2, "Should return 2 words for 2 girgits");
  assert(multiDiff[0] !== multiDiff[1], "Girgits should get different words");
  assert(["Finch", "Robin"].includes(multiDiff[0]), "Must be from correct band");
  assert(["Finch", "Robin"].includes(multiDiff[1]), "Must be from correct band");
  console.log("✅ Test 5 Passed: Multiple Girgits - Different Words");

  // Test 6: No-repeat words
  const previouslyUsed = ["Finch"]; // Pretend Finch was used in a previous round
  const easyNoRepeat = wordPairEngine.getGirgitWords("TestCategory", "Sparrow", allCategoryWords, "easy", 1, true, previouslyUsed);
  assert(easyNoRepeat[0] === "Robin", "Should be forced to Robin because Finch is used");
  console.log("✅ Test 6 Passed: No-repeat words");

  // Test 7: Fallback string similarity (Missing file)
  const fallback = wordPairEngine.getGirgitWords("MissingCategory", "Sparrow", allCategoryWords, "easy", 1, true, []);
  assert(fallback.length === 1, "Should successfully use fallback generator");
  assert(fallback[0] !== "Sparrow", "Should not assign the secret word");
  console.log("✅ Test 7 Passed: Fallback string similarity generator");

  console.log("\nAll tests passed successfully! 🎉");
} catch (err) {
  console.error("❌ Test Failed!");
  console.error(err.message);
  process.exit(1);
}
