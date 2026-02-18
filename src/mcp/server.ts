import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { BatchEngine } from "../engine/batcher.js";
import { estimateCost } from "../engine/router.js";
import { ResultCache } from "../engine/cache.js";
import { ProgressTracker } from "../engine/progress.js";
import { ProviderConfig } from "../providers/openai.js";

export class CellwiseServer {
  private server: Server;
  private batchEngine: BatchEngine;
  private cache: ResultCache;
  private progressTracker: ProgressTracker;

  constructor(providerConfig?: ProviderConfig) {
    this.server = new Server(
      { name: "cellwise-example", version: "0.1.0" },
      { capabilities: { tools: {}, resources: {} } }
    );

    this.cache = new ResultCache();
    this.progressTracker = new ProgressTracker();
    this.batchEngine = new BatchEngine(this.cache, this.progressTracker, providerConfig);

    this.registerTools();
    this.registerResources();
  }

  private registerTools() {
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: "analyze_batch",
          description: "Analyze batch of texts with sentiment, features, or intent",
          inputSchema: {
            type: "object",
            properties: {
              texts: {
                type: "array",
                items: { type: "string", maxLength: 2000 },
                maxItems: 100,
                description: "Array of texts to analyze, max 100 items"
              },
              profile: {
                type: "string",
                enum: ["sentiment", "features", "intent", "custom"],
                description: "Analysis type"
              },
              custom_prompt: {
                type: "string",
                description: "Custom analysis prompt (required when profile=custom)"
              },
              budget: {
                type: "string",
                enum: ["fast", "balanced", "accurate"],
                default: "balanced",
                description: "Cost strategy: fast/balanced/accurate"
              }
            },
            required: ["texts", "profile"]
          }
        },
        {
          name: "estimate_cost",
          description: "Estimate analysis cost without execution",
          inputSchema: {
            type: "object",
            properties: {
              text_count: { type: "number" },
              avg_length: { type: "number" },
              profile: { type: "string" },
              budget: { type: "string" }
            },
            required: ["text_count", "avg_length", "profile", "budget"]
          }
        }
      ]
    }));

    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      if (name === "analyze_batch") {
        const { texts, profile, custom_prompt, budget = "balanced" } = args as Record<string, any>;
        
        if (!Array.isArray(texts) || texts.length === 0) {
          return {
            content: [{ type: "text", text: JSON.stringify({ error: "texts must be a non-empty array" }) }],
            isError: true
          };
        }

        if (!["sentiment", "features", "intent", "custom"].includes(profile)) {
          return {
            content: [{ type: "text", text: JSON.stringify({ error: "profile must be one of: sentiment, features, intent, custom" }) }],
            isError: true
          };
        }

        if (profile === "custom" && !custom_prompt) {
          return {
            content: [{ type: "text", text: JSON.stringify({ error: "custom_prompt is required when profile=custom" }) }],
            isError: true
          };
        }

        try {
          const result = await this.batchEngine.analyzeBatch(
            texts,
            profile,
            budget,
            custom_prompt
          );
          return {
            content: [{ type: "text", text: JSON.stringify(result, null, 2) }]
          };
        } catch (error: any) {
          return {
            content: [{ type: "text", text: JSON.stringify({ error: error.message }) }],
            isError: true
          };
        }
      }

      if (name === "estimate_cost") {
        const { text_count, avg_length, profile, budget } = args as Record<string, any>;
        
        try {
          const estimate = estimateCost(text_count, avg_length, profile, budget);
          return {
            content: [{ type: "text", text: JSON.stringify(estimate, null, 2) }]
          };
        } catch (error: any) {
          return {
            content: [{ type: "text", text: JSON.stringify({ error: error.message }) }],
            isError: true
          };
        }
      }

      return {
        content: [{ type: "text", text: JSON.stringify({ error: `Unknown tool: ${name}` }) }],
        isError: true
      };
    });
  }

  private registerResources() {
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => ({
      resources: [
        {
          uri: "task://{task_id}",
          name: "Task Progress",
          description: "Get real-time batch analysis task progress",
          mimeType: "application/json"
        }
      ]
    }));

    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const { uri } = request.params;
      const match = uri.match(/^task:\/\/(.+)$/);
      
      if (!match) {
        return {
          contents: [{
            uri,
            mimeType: "application/json",
            text: JSON.stringify({ error: "Invalid task URI" })
          }]
        };
      }

      const taskId = match[1];
      const progress = this.progressTracker.get(taskId);

      if (!progress) {
        return {
          contents: [{
            uri,
            mimeType: "application/json",
            text: JSON.stringify({ error: "Task not found or expired" })
          }]
        };
      }

      return {
        contents: [{
          uri,
          mimeType: "application/json",
          text: JSON.stringify(progress)
        }]
      };
    });
  }

  async run() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error("Cellwise MCP Example Server running on stdio");
  }
}
