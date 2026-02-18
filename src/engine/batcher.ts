import { ResultCache, AnalysisResult } from "./cache.js";
import { selectModel, BudgetStrategy, MODELS } from "./router.js";
import { OpenAIProvider, ProviderConfig } from "../providers/openai.js";
import { buildPrompt } from "../utils/prompt.js";
import { ProgressTracker } from "./progress.js";

export interface BatchResult {
  task_id: string;
  status: "processing" | "completed" | "partial_failed" | "failed";
  progress: {
    total: number;
    completed: number;
    failed: number;
    cached: number;
  };
  results: Array<{
    index: number;
    input: string;
    output: AnalysisResult;
    tokens_used: number;
    cost_usd: number;
    model: string;
    cached: boolean;
    processing_time_ms: number;
  }>;
  failed_indices: number[];
  cost_summary: {
    total_tokens_input: number;
    total_tokens_output: number;
    total_cost_usd: number;
    cache_hit_rate: number;
    model_breakdown: Record<string, { count: number; cost: number }>;
  };
}

export interface BatchConfig {
  batchSize: number;
  concurrency: number;
  retryAttempts: number;
  timeoutMs: number;
}

const DEFAULT_CONFIG: BatchConfig = {
  batchSize: 10,
  concurrency: 5,
  retryAttempts: 3,
  timeoutMs: 30000
};

export class BatchEngine {
  private cache: ResultCache;
  private openai: OpenAIProvider;
  private progressTracker: ProgressTracker;
  private providerConfig?: ProviderConfig;

  constructor(cache: ResultCache, progressTracker: ProgressTracker, providerConfig?: ProviderConfig) {
    this.cache = cache;
    this.openai = new OpenAIProvider(providerConfig);
    this.progressTracker = progressTracker;
    this.providerConfig = providerConfig;
  }

  async analyzeBatch(
    texts: string[],
    profile: string,
    budget: BudgetStrategy,
    custom_prompt?: string
  ): Promise<BatchResult> {
    const taskId = `cw_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const startTime = Date.now();

    const { cached: cachedResults, toAnalyze } = await this.cache.deduplicate(texts, profile);

    const results: BatchResult["results"] = new Array(texts.length);
    const failedIndices: number[] = [];
    let totalTokensInput = 0;
    let totalTokensOutput = 0;
    let totalCost = 0;
    const modelBreakdown: Record<string, { count: number; cost: number }> = {};

    for (const [index, result] of cachedResults.entries()) {
      results[index] = {
        index,
        input: texts[index],
        output: result,
        tokens_used: 0,
        cost_usd: 0,
        model: "cache",
        cached: true,
        processing_time_ms: 0
      };
    }

    const batches = this.createBatches(toAnalyze, DEFAULT_CONFIG.batchSize);
    this.progressTracker.create(taskId, texts.length, batches.length);

    const batchPromises = batches.map((batch, batchIndex) =>
      this.processBatch(batch, profile, budget, custom_prompt, batchIndex, taskId)
        .then(batchResults => {
          for (const item of batchResults) {
            results[item.index] = item;
            if (item.output.error) {
              failedIndices.push(item.index);
            } else {
              totalTokensInput += item.tokens_used;
              totalTokensOutput += Math.floor(item.tokens_used * 0.5);
              totalCost += item.cost_usd;
              
              if (!modelBreakdown[item.model]) {
                modelBreakdown[item.model] = { count: 0, cost: 0 };
              }
              modelBreakdown[item.model].count++;
              modelBreakdown[item.model].cost += item.cost_usd;
            }
          }
        })
        .catch(error => {
          for (const item of batch) {
            results[item.index] = {
              index: item.index,
              input: item.content,
              output: { error: error.message },
              tokens_used: 0,
              cost_usd: 0,
              model: "error",
              cached: false,
              processing_time_ms: 0
            };
            failedIndices.push(item.index);
          }
        })
    );

    await Promise.all(batchPromises);

    const completed = texts.length - failedIndices.length - cachedResults.size;
    const status = failedIndices.length === 0 
      ? "completed" 
      : failedIndices.length === texts.length 
        ? "failed" 
        : "partial_failed";

    return {
      task_id: taskId,
      status,
      progress: {
        total: texts.length,
        completed,
        failed: failedIndices.length,
        cached: cachedResults.size
      },
      results,
      failed_indices: failedIndices,
      cost_summary: {
        total_tokens_input: totalTokensInput,
        total_tokens_output: Math.floor(totalTokensInput * 0.5),
        total_cost_usd: parseFloat(totalCost.toFixed(6)),
        cache_hit_rate: parseFloat((cachedResults.size / texts.length).toFixed(2)),
        model_breakdown: modelBreakdown
      }
    };
  }

  private createBatches(
    items: { index: number; content: string }[],
    size: number
  ): { index: number; content: string }[][] {
    const batches: { index: number; content: string }[][] = [];
    for (let i = 0; i < items.length; i += size) {
      batches.push(items.slice(i, i + size));
    }
    return batches;
  }

  private async processBatch(
    batch: { index: number; content: string }[],
    profile: string,
    budget: BudgetStrategy,
    custom_prompt?: string,
    batchIndex?: number,
    taskId?: string
  ): Promise<BatchResult["results"]> {
    // Use configured model if available, otherwise use selectModel
    const model = this.providerConfig?.model || selectModel(budget, profile);
    const results: BatchResult["results"] = [];

    for (const item of batch) {
      const startTime = Date.now();
      
      try {
        const prompt = buildPrompt(profile, item.content, custom_prompt);
        const response = await this.completeWithRetry(prompt, model);
        
        const output = this.parseResponse(response);
        const processingTime = Date.now() - startTime;
        
        // Use model-specific cost or default cost for custom models
        const modelConfig = MODELS[model] || { inputCost: 0.002, outputCost: 0.006 }; // Default cost for unknown models
        const cost = (response.usage.total_tokens / 1000) * modelConfig.inputCost;

        results.push({
          index: item.index,
          input: item.content,
          output,
          tokens_used: response.usage.total_tokens,
          cost_usd: parseFloat(cost.toFixed(6)),
          model,
          cached: false,
          processing_time_ms: processingTime
        });

        await this.cache.set(item.content, profile, output);
        
        if (taskId && batchIndex !== undefined) {
          this.progressTracker.update(taskId, batchIndex, 'completed', 0);
        }
      } catch (error: any) {
        results.push({
          index: item.index,
          input: item.content,
          output: { error: error.message },
          tokens_used: 0,
          cost_usd: 0,
          model: "error",
          cached: false,
          processing_time_ms: Date.now() - startTime
        });
        
        if (taskId && batchIndex !== undefined) {
          this.progressTracker.update(taskId, batchIndex, 'failed', 0);
        }
      }
    }

    return results;
  }

  private async completeWithRetry(
    prompt: string,
    model: string,
    maxAttempts = 3
  ): Promise<any> {
    let lastError: any;
    
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await this.openai.complete(prompt, model);
        return response;
      } catch (error: any) {
        lastError = error;
        
        if (attempt < maxAttempts) {
          const delay = Math.pow(2, attempt) * 1000;
          await this.sleep(delay);
        }
      }
    }
    
    throw lastError;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private parseResponse(response: any): AnalysisResult {
    try {
      const parsed = JSON.parse(response.content);
      return parsed;
    } catch {
      return { raw: response.content };
    }
  }
}
