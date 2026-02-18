import { BatchEngine } from "../src/engine/batcher.js";
import { ResultCache } from "../src/engine/cache.js";
import { ProgressTracker } from "../src/engine/progress.js";

const cache = new ResultCache();
const progressTracker = new ProgressTracker();

// ============================================================
// 🔧 Configure Your Custom Provider Here
// ============================================================
// 
// Supported providers (any OpenAI-compatible API):
// 
// | Provider      | Base URL                              |
// |---------------|---------------------------------------|
// | OpenAI        | https://api.openai.com/v1             |
// | Moonshot      | https://api.moonshot.cn/v1            |
// | DeepSeek      | https://api.deepseek.com/v1           |
// | Groq          | https://api.groq.com/openai/v1        |
// | Ollama        | http://localhost:11434/v1             |
// | Together AI   | https://api.together.xyz/v1           |
// | Custom        | Your endpoint                         |
//
// ============================================================

const CUSTOM_PROVIDER_CONFIG = {
  baseURL: 'https://api.moonshot.cn/v1',  // ← Change to your provider's base URL
  apiKey: 'sk-your-api-key',              // ← Change to your API key
  model: 'k2.5'                           // ← Change to your model name
};

const engine = new BatchEngine(cache, progressTracker, CUSTOM_PROVIDER_CONFIG);

console.log("=== Custom Provider Test ===\n");
console.log(`Base URL: ${CUSTOM_PROVIDER_CONFIG.baseURL}`);
console.log(`Model: ${CUSTOM_PROVIDER_CONFIG.model}\n`);

async function testCustomProvider() {
  console.log("Testing Custom Provider...\n");

  const texts = [
    "This product is amazing! Highly recommended.",
    "Very disappointed with the quality.",
    "It's okay, nothing special but works."
  ];

  try {
    const result = await engine.analyzeBatch(texts, "sentiment", "balanced");

    console.log("✅ Test completed successfully!");
    console.log(`Status: ${result.status}`);
    console.log(`Progress: ${result.progress.completed}/${result.progress.total}`);
    console.log(`Cost: $${result.cost_summary.total_cost_usd}`);
    console.log("\nResults:");
    result.results.forEach((item, i) => {
      console.log(`\n[${i}] ${item.input}`);
      console.log(`    Output: ${JSON.stringify(item.output, null, 2)}`);
    });
  } catch (error: any) {
    console.error("❌ Test failed:", error.message);
    console.error("\nTroubleshooting:");
    console.error("1. Check if the API endpoint is accessible");
    console.error("2. Verify the API key is valid");
    console.error("3. Check if the model name is correct");
    console.error("\nFull error:", error);
  }

  await cache.close();
  process.exit(0);
}

testCustomProvider();
