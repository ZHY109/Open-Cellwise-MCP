export type BudgetStrategy = "fast" | "balanced" | "accurate";

export interface ModelConfig {
  inputCost: number;
  outputCost: number;
  maxTokens: number;
  qualityScore: number;
}

export const MODELS: Record<string, ModelConfig> = {
  "gpt-3.5-turbo": {
    inputCost: 0.0005,
    outputCost: 0.0015,
    maxTokens: 4096,
    qualityScore: 7
  },
  "gpt-4o-mini": {
    inputCost: 0.00015,
    outputCost: 0.0006,
    maxTokens: 128000,
    qualityScore: 8
  },
  "gpt-4o": {
    inputCost: 0.0025,
    outputCost: 0.01,
    maxTokens: 128000,
    qualityScore: 10
  }
};

export function selectModel(
  budget: BudgetStrategy,
  profile: string,
  textComplexity?: number
): string {
  switch (budget) {
    case "fast":
      return "gpt-4o-mini";
      
    case "accurate":
      return "gpt-4o";
      
    case "balanced":
    default:
      if (profile === "sentiment") {
        return Math.random() < 0.7 ? "gpt-4o-mini" : "gpt-4o";
      }
      if (profile === "features" || profile === "intent") {
        return Math.random() < 0.7 ? "gpt-4o-mini" : "gpt-4o";
      }
      return "gpt-4o";
  }
}

export interface CostEstimate {
  estimatedUsd: number;
  estimatedTokens: number;
  recommendedModel: string;
  alternativeOptions: Array<{ model: string; cost: number }>;
  note: string;
}

export function estimateCost(
  textCount: number,
  avgLength: number,
  profile: string,
  budget: BudgetStrategy
): CostEstimate {
  const model = selectModel(budget, profile);
  const config = MODELS[model];
  
  const estimatedTokens = textCount * (avgLength / 3);
  const inputCost = (estimatedTokens / 1000) * config.inputCost;
  const outputCost = (estimatedTokens / 1000) * 0.5 * config.outputCost;
  
  const fastCost = calculateFor(textCount, avgLength, "gpt-4o-mini");
  const accurateCost = calculateFor(textCount, avgLength, "gpt-4o");
  
  return {
    estimatedUsd: parseFloat((inputCost + outputCost).toFixed(6)),
    estimatedTokens: Math.ceil(estimatedTokens),
    recommendedModel: budget === "balanced" ? "balanced_mix" : model,
    alternativeOptions: [
      { model: "gpt-4o-mini", cost: parseFloat(fastCost.toFixed(6)) },
      { model: "gpt-4o", cost: parseFloat(accurateCost.toFixed(6)) }
    ],
    note: "Actual cost may be reduced by 20-40% due to cache hit rate"
  };
}

function calculateFor(textCount: number, avgLength: number, model: string): number {
  const config = MODELS[model];
  const estimatedTokens = textCount * (avgLength / 3);
  const inputCost = (estimatedTokens / 1000) * config.inputCost;
  const outputCost = (estimatedTokens / 1000) * 0.5 * config.outputCost;
  return inputCost + outputCost;
}
