# Cellwise MCP Example

> **⚡ Looking for the Pro version?**
> 
> This is the **open-source lite** version. For production use, check out 
> **[Cellwise AI](https://cellwise-ai.vercel.app)** with:
> - 🚀 10x faster (Redis + BullMQ queue)
> - 💰 60% cost savings (smart caching)
> - 📊 Web dashboard (no code required)
> - 👥 Team management (API keys, usage tracking)
> - 🆓 **200 free analyses/day** - No credit card required
> 
> **Start free trial →** https://cellwise-ai.vercel.app

A minimal MCP (Model Context Protocol) server for batch text analysis with LLMs. Supports any OpenAI-compatible API endpoint.

## Features

- ✅ **Any LLM Provider**: OpenAI, Ollama, DeepSeek, Groq, Moonshot, or any OpenAI-compatible API
- ✅ **Batch text analysis** (sentiment, features, intent)
- ✅ **Cost estimation** before execution
- ✅ **In-memory caching** (no Redis required)
- ✅ **Progress tracking**
- ✅ **Error isolation and retry**
- ✅ **MCP protocol compatible**

---

## Open-Source vs Pro

| Feature | Open-Source | **[Cellwise AI Pro](https://cellwise-ai.vercel.app)** |
|---------|-------------|---------------------|
| **Processing** | Sequential | Parallel (10x faster) |
| **Caching** | Memory only | Redis (persistent, 60% cost savings) |
| **Queue System** | ❌ | ✅ BullMQ job queue |
| **Web Dashboard** | ❌ | ✅ Real-time progress + export |
| **Team Management** | ❌ | ✅ API keys, quotas, billing |
| **Daily Free Quota** | N/A | ✅ 200 analyses/day free |
| **Support** | Community | Priority 24/7 |
| **Price** | Free | From $49/mo (or free tier) |

> **Need production-ready performance?** → [Start free at Cellwise AI](https://cellwise-ai.vercel.app)

---

## Quick Start

```bash
# Install dependencies
npm install

# Set your API key
export OPENAI_API_KEY=sk-xxx

# Build
npm run build

# Run tests
npm test

# Run the MCP server
npm start
```

---

## 🧪 Test Your Custom Provider

Before integrating with MCP, test your LLM provider first:

### Step 1: Configure Your Provider

Edit `test/test-customProvider.ts`:

```typescript
const CUSTOM_PROVIDER_CONFIG = {
  baseURL: 'https://your-api-endpoint.com/v1',  // Your API endpoint
  apiKey: 'sk-your-api-key',                     // Your API key
  model: 'your-model-name'                       // Your model name
};
```

### Step 2: Run the Test

```bash
npx tsx test/test-customProvider.ts
```

### Step 3: Check Results

The test will analyze 3 sample texts and display:
- ✅ Sentiment analysis results for each text
- 📊 Token usage and cost breakdown
- ⏱️ Processing statistics

### Supported Providers

Any **OpenAI-compatible** API works out of the box:

| Provider | Base URL | Get API Key |
|:---|:---|:---|
| **OpenAI** | `https://api.openai.com/v1` | platform.openai.com |
| **Moonshot (Kimi)** | `https://api.moonshot.cn/v1` | platform.moonshot.cn |
| **DeepSeek** | `https://api.deepseek.com/v1` | platform.deepseek.com |
| **Groq** | `https://api.groq.com/openai/v1` | console.groq.com |
| **Ollama** | `http://localhost:11434/v1` | Local installation |
| **Together AI** | `https://api.together.xyz/v1` | together.ai |
| **Custom API** | Your endpoint | Your provider |

---

## Configuration

### Option 1: Environment Variables

```bash
# For OpenAI
export OPENAI_API_KEY=sk-xxx

# For Ollama (local)
export OPENAI_BASE_URL=http://localhost:11434/v1
export OPENAI_API_KEY=ollama
export OPENAI_MODEL=llama2

# For Moonshot (Kimi)
export OPENAI_BASE_URL=https://api.moonshot.cn/v1
export OPENAI_API_KEY=sk-your-moonshot-key
export OPENAI_MODEL=k2.5

# For DeepSeek
export OPENAI_BASE_URL=https://api.deepseek.com/v1
export OPENAI_API_KEY=sk-your-deepseek-key
export OPENAI_MODEL=deepseek-chat

# For Groq
export OPENAI_BASE_URL=https://api.groq.com/openai/v1
export OPENAI_API_KEY=sk-your-groq-key
export OPENAI_MODEL=mixtral-8x7b-32768
```

### Option 2: .env File

Create a `.env` file in the project root:

```env
# OpenAI
OPENAI_API_KEY=sk-xxx

# Or Ollama (uncomment to use)
# OPENAI_BASE_URL=http://localhost:11434/v1
# OPENAI_API_KEY=ollama
# OPENAI_MODEL=llama2

# Or Moonshot (uncomment to use)
# OPENAI_BASE_URL=https://api.moonshot.cn/v1
# OPENAI_API_KEY=sk-your-moonshot-key
# OPENAI_MODEL=k2.5
```

### Option 3: Programmatic

```typescript
import { CellwiseServer } from './mcp/server.js';

const server = new CellwiseServer({
  baseURL: 'http://localhost:11434/v1',
  apiKey: 'ollama',
  model: 'llama2'
});

server.run();
```

---

## MCP Tools

### analyze_batch

Analyze multiple texts in batch with sentiment, feature extraction, or intent classification.

**Parameters:**

| Parameter | Type | Required | Description |
|:---|:---|:---|:---|
| `texts` | string[] | Yes | Array of texts to analyze (max 100 items) |
| `profile` | string | Yes | Analysis type: `sentiment` \| `features` \| `intent` \| `custom` |
| `budget` | string | No | Cost strategy: `fast` \| `balanced` \| `accurate` (default: `balanced`) |
| `custom_prompt` | string | No | Custom analysis prompt (required when profile=`custom`) |

**Example Request:**

```json
{
  "texts": [
    "Product is great, love it!",
    "Very bad quality, disappointed",
    "It's okay, nothing special"
  ],
  "profile": "sentiment",
  "budget": "balanced"
}
```

**Example Response:**

```json
{
  "task_id": "cw_1708234567890_abc123",
  "status": "completed",
  "progress": {
    "total": 3,
    "completed": 3,
    "failed": 0,
    "cached": 0
  },
  "results": [
    {
      "index": 0,
      "input": "Product is great, love it!",
      "output": {
        "sentiment": "positive",
        "confidence": 0.95,
        "aspects": [
          {
            "category": "product_quality",
            "sentiment": "positive",
            "keywords": ["great", "love"]
          }
        ],
        "intensity": 5,
        "sarcasm_detected": false
      },
      "model": "gpt-4o-mini",
      "cost_usd": 0.000015,
      "cached": false
    }
  ],
  "cost_summary": {
    "total_tokens_input": 150,
    "total_tokens_output": 75,
    "total_cost_usd": 0.000045,
    "cache_hit_rate": 0.0,
    "model_breakdown": {
      "gpt-4o-mini": { "count": 3, "cost": 0.000045 }
    }
  }
}
```

### estimate_cost

Estimate the cost of batch analysis before execution.

**Parameters:**

| Parameter | Type | Required | Description |
|:---|:---|:---|:---|
| `text_count` | number | Yes | Number of texts to analyze |
| `avg_length` | number | Yes | Average text length (characters) |
| `profile` | string | Yes | Analysis type |
| `budget` | string | Yes | Cost strategy |

**Example Request:**

```json
{
  "text_count": 1000,
  "avg_length": 150,
  "profile": "sentiment",
  "budget": "balanced"
}
```

**Example Response:**

```json
{
  "estimatedUsd": 0.075,
  "estimatedTokens": 50000,
  "recommendedModel": "balanced_mix",
  "alternativeOptions": [
    { "model": "gpt-4o-mini", "cost": 0.025 },
    { "model": "gpt-4o", "cost": 0.15 }
  ],
  "note": "Actual cost may be reduced by 20-40% due to cache hit rate"
}
```

---

## Integration Examples

### Claude Desktop with OpenAI

Edit Claude Desktop config:

**Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
**macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "cellwise-openai": {
      "command": "node",
      "args": ["/path/to/cellwise-mcp-example/dist/index.js"],
      "env": {
        "OPENAI_API_KEY": "sk-xxx"
      }
    }
  }
}
```

### Claude Desktop with Ollama

```json
{
  "mcpServers": {
    "cellwise-ollama": {
      "command": "node",
      "args": ["/path/to/cellwise-mcp-example/dist/index.js"],
      "env": {
        "OPENAI_BASE_URL": "http://localhost:11434/v1",
        "OPENAI_API_KEY": "ollama",
        "OPENAI_MODEL": "llama2"
      }
    }
  }
}
```

### Claude Desktop with Moonshot (Kimi)

```json
{
  "mcpServers": {
    "cellwise-moonshot": {
      "command": "node",
      "args": ["/path/to/cellwise-mcp-example/dist/index.js"],
      "env": {
        "OPENAI_BASE_URL": "https://api.moonshot.cn/v1",
        "OPENAI_API_KEY": "sk-your-moonshot-key",
        "OPENAI_MODEL": "k2.5"
      }
    }
  }
}
```

---

## Provider Setup Guides

### Ollama (Local)

```bash
# Install Ollama
curl -fsSL https://ollama.ai/install.sh | sh

# Pull a model
ollama pull llama2

# Start Ollama server
ollama serve

# Configure Cellwise
export OPENAI_BASE_URL=http://localhost:11434/v1
export OPENAI_API_KEY=ollama
export OPENAI_MODEL=llama2
```

### Moonshot (Kimi)

1. Get API key from [platform.moonshot.cn](https://platform.moonshot.cn)
2. Configure:
```bash
export OPENAI_BASE_URL=https://api.moonshot.cn/v1
export OPENAI_API_KEY=sk-your-moonshot-key
export OPENAI_MODEL=k2.5
```

### DeepSeek

1. Get API key from [platform.deepseek.com](https://platform.deepseek.com)
2. Configure:
```bash
export OPENAI_BASE_URL=https://api.deepseek.com/v1
export OPENAI_API_KEY=sk-your-deepseek-key
export OPENAI_MODEL=deepseek-chat
```

### Groq

1. Get API key from [console.groq.com](https://console.groq.com)
2. Configure:
```bash
export OPENAI_BASE_URL=https://api.groq.com/openai/v1
export OPENAI_API_KEY=sk-your-groq-key
export OPENAI_MODEL=mixtral-8x7b-32768
```

---

## Testing

```bash
# Run default tests
npm test

# Test with custom provider
npx tsx test/test-customProvider.ts

# Test with environment variables
export OPENAI_BASE_URL=http://localhost:11434/v1
export OPENAI_API_KEY=ollama
npm test
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  Client (Claude Desktop / Cursor / Agent)               │
│         ↓ MCP Protocol (Stdio/SSE)                      │
├─────────────────────────────────────────────────────────┤
│  Cellwise MCP Server                                    │
│  ┌───────────────────────────────────────────────────┐  │
│  │  MCP Layer                                        │  │
│  │  • analyze_batch  • estimate_cost                 │  │
│  │  • task://{id} Resource (progress stream)         │  │
│  └───────────────────────────────────────────────────┘  │
│         ↓                                               │
│  ┌───────────────────────────────────────────────────┐  │
│  │  Batch Engine                                     │  │
│  │  • Cache Deduplication (MD5)                      │  │
│  │  • Batch Splitting (10 items/batch)               │  │
│  │  • Concurrent Processing (5-20 workers)           │  │
│  │  • Retry with Exponential Backoff                 │  │
│  └───────────────────────────────────────────────────┘  │
│         ↓                                               │
│  ┌───────────────────────────────────────────────────┐  │
│  │  Model Router                                     │  │
│  │  • fast → gpt-4o-mini                             │  │
│  │  • balanced → 70% gpt-4o-mini + 30% gpt-4o       │  │
│  │  • accurate → gpt-4o                              │  │
│  └───────────────────────────────────────────────────┘  │
│         ↓                                               │
│  ┌───────────────────────────────────────────────────┐  │
│  │  Provider (OpenAI Compatible)                     │  │
│  │  • OpenAI / Ollama / DeepSeek / Groq / Moonshot  │  │
│  └───────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## Troubleshooting

### Connection Error

If you get connection errors:
1. Verify the base URL is correct
2. Check if the API service is running
3. For local providers (Ollama), ensure the server is started

### Model Not Found

If you get "model not found" error:
1. Set `OPENAI_MODEL` environment variable
2. Verify the model name is correct for your provider
3. Check if the model is available on your provider

### API Key Invalid

If you get authentication errors:
1. Double-check your API key
2. Ensure no extra spaces in `.env` file
3. Verify the API key has proper permissions

---

## License

MIT

---

## More Resources

- **Main Project**: [Cellwise MCP](https://github.com/cellwise-mcp/cellwise) - Full-featured version with Redis caching, job queue, and web dashboard
- **MCP Protocol**: [Model Context Protocol](https://modelcontextprotocol.io)
