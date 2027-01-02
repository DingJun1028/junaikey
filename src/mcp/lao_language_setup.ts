import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListResourcesRequestSchema,
  ReadResourceRequestSchema
} from '@modelcontextprotocol/sdk/types.js';

const resourceUri = 'system://config';

const server = new Server(
  { name: 'junaikey-system-config', version: '1.0.0' },
  { capabilities: { resources: {} } }
);

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
  resources: [{
    uri: resourceUri,
    name: 'system-config',
    title: 'System Configuration',
    description: 'Configuration data for JunAIKey system',
    mimeType: 'text/plain'
  }]
}));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri !== resourceUri) {
    throw new Error(`Unknown resource: ${request.params.uri}`);
  }

  return {
    contents: [{
      uri: resourceUri,
      mimeType: 'text/plain',
      text: 'JunAIKey System Configuration\n\nCurrent version: 1.0.0'
    }]
  };
});

async function main(): Promise<void> {
  await server.connect(new StdioServerTransport());
}

void main().catch((error: unknown) => {
  console.error('Failed to start JunAiKey configuration resource server:', error);
  process.exitCode = 1;
});
