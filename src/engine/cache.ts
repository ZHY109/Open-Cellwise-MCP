import crypto from "crypto";

export interface AnalysisResult {
  sentiment?: string;
  confidence?: number;
  aspects?: Array<{ category: string; sentiment: string; keywords: string[] }>;
  intensity?: number;
  sarcasm_detected?: boolean;
  [key: string]: any;
}

export interface TextItem {
  index: number;
  content: string;
}

export class ResultCache {
  private cache: Map<string, string> = new Map();
  private ttl: number = 3600; // 1 hour default

  private generateFingerprint(text: string, profile: string): string {
    return crypto
      .createHash("md5")
      .update(`${text}:${profile}`)
      .digest("hex");
  }

  async get(text: string, profile: string): Promise<AnalysisResult | null> {
    const key = this.generateFingerprint(text, profile);
    const cached = this.cache.get(key);
    return cached ? JSON.parse(cached) : null;
  }

  async set(text: string, profile: string, result: AnalysisResult): Promise<void> {
    const key = this.generateFingerprint(text, profile);
    this.cache.set(key, JSON.stringify(result));
  }

  async deduplicate(
    texts: string[],
    profile: string
  ): Promise<{
    cached: Map<number, AnalysisResult>;
    toAnalyze: { index: number; content: string }[];
  }> {
    const cached = new Map<number, AnalysisResult>();
    const toAnalyze: { index: number; content: string }[] = [];

    for (let i = 0; i < texts.length; i++) {
      const hit = await this.get(texts[i], profile);
      if (hit) {
        cached.set(i, hit);
      } else {
        toAnalyze.push({ index: i, content: texts[i] });
      }
    }

    return { cached, toAnalyze };
  }

  async close(): Promise<void> {
    this.cache.clear();
  }
}
