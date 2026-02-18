#!/usr/bin/env node

import { CellwiseServer } from './mcp/server.js';

// Support for custom base URL and model
const providerConfig = {
  baseURL: process.env.OPENAI_BASE_URL,  // For custom endpoints like Ollama, DeepSeek, etc.
  apiKey: process.env.OPENAI_API_KEY,
  model: process.env.OPENAI_MODEL  // Optional: default model
};

const server = new CellwiseServer(providerConfig);

server.run().catch((error) => {
  console.error('Fatal error running server:', error);
  process.exit(1);
});
