import { BatchEngine } from "../src/engine/batcher.js";
import { ResultCache } from "../src/engine/cache.js";
import { ProgressTracker } from "../src/engine/progress.js";
import { estimateCost } from "../src/engine/router.js";

// Support for custom base URL in tests
const providerConfig = {
  baseURL: process.env.OPENAI_BASE_URL,
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL
};

const cache = new ResultCache();
const progressTracker = new ProgressTracker();
const engine = new BatchEngine(cache, progressTracker, providerConfig);

console.log("=== Cellwise MCP Example Test ===\n");

async function testSentimentAnalysis() {
  console.log("Test 1: Sentiment Analysis");
  console.log("-".repeat(40));
  
  const texts = [
    "This product is amazing!",
    "Very disappointed with the quality.",
    "It's okay, nothing special."
  ];
  
  const result = await engine.analyzeBatch(texts, "sentiment", "balanced");
  
  console.log(`Status: ${result.status}`);
  console.log(`Progress: ${result.progress.completed}/${result.progress.total}`);
  console.log(`Cost: $${result.cost_summary.total_cost_usd}`);
  console.log(`\nSample output:`);
  console.log(JSON.stringify(result.results[0]?.output, null, 2));
  console.log();
  
  return result.status === "completed";
}

async function testFeaturesExtraction() {
  console.log("Test 2: Features Extraction");
  console.log("-".repeat(40));
  
  const texts = [
    "iPhone 15 Pro with titanium design, A17 chip, and 48MP camera.",
    "MacBook Pro features M3 chip, 18-hour battery life, and 120Hz display."
  ];
  
  const result = await engine.analyzeBatch(texts, "features", "fast");
  
  console.log(`Status: ${result.status}`);
  console.log(`Cost: $${result.cost_summary.total_cost_usd}`);
  console.log();
  
  return result.status === "completed";
}

async function testCostEstimation() {
  console.log("Test 3: Cost Estimation");
  console.log("-".repeat(40));
  
  const estimate = estimateCost(1000, 150, "sentiment", "balanced");
  
  console.log(`Estimated Cost: $${estimate.estimatedUsd}`);
  console.log(`Estimated Tokens: ${estimate.estimatedTokens}`);
  console.log(`Recommended: ${estimate.recommendedModel}`);
  console.log();
  
  return estimate.estimatedUsd > 0;
}

async function runAllTests() {
  const results: boolean[] = [];
  
  results.push(await testSentimentAnalysis());
  results.push(await testFeaturesExtraction());
  results.push(await testCostEstimation());
  
  console.log("=== Test Summary ===");
  console.log(`Passed: ${results.filter(r => r).length}/${results.length}`);
  
  if (results.every(r => r)) {
    console.log("✅ All tests passed!\n");
  } else {
    console.log("❌ Some tests failed\n");
  }
  
  await cache.close();
  process.exit(results.every(r => r) ? 0 : 1);
}

runAllTests().catch(console.error);
