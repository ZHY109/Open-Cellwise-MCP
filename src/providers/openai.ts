import OpenAI from "openai";

export interface LLMResponse {
  content: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
    total_tokens: number;
  };
}

export interface ProviderConfig {
  baseURL?: string;
  apiKey?: string;
  model?: string;
}

export class OpenAIProvider {
  private client: OpenAI;
  private config: ProviderConfig;

  constructor(config?: ProviderConfig) {
    this.config = config || {};
    const apiKey = this.config.apiKey || process.env.OPENAI_API_KEY;
    const baseURL = this.config.baseURL || process.env.OPENAI_BASE_URL;
    
    if (!apiKey) {
      console.warn("OPENAI_API_KEY not set, using mock responses");
    }
    
    this.client = new OpenAI({ 
      apiKey: apiKey || "mock-key",
      baseURL: baseURL
    });
  }

  async complete(prompt: string, model: string = "gpt-4o-mini"): Promise<LLMResponse> {
    // Check both config.apiKey and env variable
    const hasApiKey = this.config.apiKey || process.env.OPENAI_API_KEY;
    if (!hasApiKey) {
      console.warn("No API key provided, using mock responses");
      return this.mockResponse(prompt);
    }

    // kimi-k2.5 requires temperature=1, other models can use 0.1
    const temperature = model.includes('kimi') ? 1 : 0.1;
    
    const response = await this.client.chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content: "You are a text analysis assistant. Output valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature,
      max_tokens: 500
    });

    // Clean up the response content (remove markdown code blocks if present)
    let content = response.choices[0]?.message?.content || "";
    content = this.cleanContent(content);

    return {
      content,
      usage: {
        input_tokens: response.usage?.prompt_tokens || 0,
        output_tokens: response.usage?.completion_tokens || 0,
        total_tokens: response.usage?.total_tokens || 0
      }
    };
  }

  private cleanContent(content: string): string {
    // Remove markdown code block markers
    content = content.replace(/```json\n/g, '');
    content = content.replace(/```\n/g, '');
    content = content.replace(/```/g, '');
    content = content.trim();
    return content;
  }

  private mockResponse(prompt: string): LLMResponse {
    const mockResult = {
      sentiment: "neutral",
      confidence: 0.8,
      aspects: [],
      intensity: 3,
      sarcasm_detected: false
    };

    return {
      content: JSON.stringify(mockResult),
      usage: {
        input_tokens: 50,
        output_tokens: 30,
        total_tokens: 80
      }
    };
  }
}
