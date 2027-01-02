import { readFile } from 'node:fs/promises';

export interface OpenAIConfig {
  apiKey: string;
  model?: string;
  baseURL?: string;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content?: string | null;
}

export interface OpenAIFunctionTool {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters: Record<string, unknown>;
    strict?: boolean;
  };
}

export type FunctionTool = OpenAIFunctionTool;

export interface WebSearchTool {
  type: 'web_search';
}

export interface FileSearchTool {
  type: 'file_search';
  vector_store_ids: string[];
}

export interface MCPTool {
  type: 'mcp';
  server_label: string;
  server_description: string;
  server_url: string;
  require_approval: 'never' | 'always' | 'auto';
}

export type Tool = OpenAIFunctionTool | WebSearchTool | FileSearchTool | MCPTool;

export interface ChatOptions {
  model?: string;
  messages: ChatMessage[];
  tools?: Tool[];
  stream?: boolean;
}

export interface ChatResponse {
  content?: string | null;
  tool_calls?: unknown[];
  finish_reason?: string;
}

interface CompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
      tool_calls?: unknown[];
    };
    finish_reason?: string | null;
  }>;
}

interface StreamChunk {
  choices?: Array<{
    delta?: {
      content?: string | null;
      tool_calls?: unknown[];
    };
    finish_reason?: string | null;
  }>;
}

export class OpenAIIntegration {
  private readonly baseURL: string;

  constructor(private readonly config: OpenAIConfig) {
    this.baseURL = (config.baseURL || 'https://api.openai.com/v1').replace(/\/+$/, '');
  }

  public async generateText(
    input: string,
    options: Partial<ChatOptions> = {}
  ): Promise<ChatResponse> {
    const messages: ChatMessage[] = [...(options.messages || []), { role: 'user', content: input }];
    return this.createCompletion({
      model: options.model || this.config.model || 'gpt-4',
      messages: messages.map(({ role, content }) => ({ role, content: content ?? undefined })),
      ...(options.tools && { tools: options.tools.map(tool => this.convertToolToOpenAIFormat(tool)) }),
      ...(options.stream !== undefined && { stream: options.stream })
    }, options.stream === true);
  }

  public async analyzeImage(
    imageUrl: string,
    question: string,
    model = 'gpt-4'
  ): Promise<ChatResponse> {
    return this.createCompletion({
      model,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: question },
          { type: 'image_url', image_url: { url: imageUrl, detail: 'auto' } }
        ]
      }]
    });
  }

  public async analyzeFile(
    fileUrl: string,
    question: string,
    model = 'gpt-4'
  ): Promise<ChatResponse> {
    return this.createCompletion({
      model,
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: question },
          { type: 'text', text: `文件連結: ${fileUrl}` }
        ]
      }]
    });
  }

  public async uploadFile(filePath: string, purpose = 'assistants'): Promise<unknown> {
    const fileContents = await readFile(filePath);
    const form = new FormData();
    const filename = filePath.split(/[\\/]/).pop() || 'upload';
    form.append('file', new Blob([Uint8Array.from(fileContents)]), filename);
    form.append('purpose', purpose);

    const response = await this.request('/files', { method: 'POST', body: form });
    return response.json();
  }

  public async useTools(
    input: string,
    tools: Tool[],
    model?: string
  ): Promise<ChatResponse> {
    return this.createCompletion({
      model: model || this.config.model || 'gpt-4',
      messages: [{ role: 'user', content: input }],
      tools: tools.map(tool => this.convertToolToOpenAIFormat(tool))
    });
  }

  public async getModels(): Promise<unknown> {
    const response = await this.request('/models');
    return response.json();
  }

  public async getModelInfo(modelId: string): Promise<unknown> {
    const response = await this.request(`/models/${encodeURIComponent(modelId)}`);
    return response.json();
  }

  private async createCompletion(
    payload: Record<string, unknown>,
    stream = false
  ): Promise<ChatResponse> {
    const response = await this.request('/chat/completions', {
      method: 'POST',
      body: JSON.stringify({ ...payload, ...(stream && { stream: true }) })
    });

    if (stream) {
      return this.handleStreamResponse(response);
    }

    const data = await response.json() as CompletionResponse;
    const choice = data.choices?.[0];
    return {
      content: choice?.message?.content ?? undefined,
      tool_calls: choice?.message?.tool_calls,
      finish_reason: choice?.finish_reason ?? undefined
    };
  }

  private async request(path: string, init: RequestInit = {}): Promise<Response> {
    if (!this.config.apiKey) {
      throw new Error('An API key is required to call the OpenAI API.');
    }

    const isFormData = typeof FormData !== 'undefined' && init.body instanceof FormData;
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${this.config.apiKey}`);
    if (!isFormData && init.body) {
      headers.set('Content-Type', 'application/json');
    }

    const response = await fetch(`${this.baseURL}${path}`, {
      ...init,
      headers
    });

    if (!response.ok) {
      const responseBody = await response.text();
      throw new Error(`OpenAI API request failed (${response.status}): ${responseBody}`);
    }

    return response;
  }

  private convertToolToOpenAIFormat(tool: Tool): OpenAIFunctionTool {
    if (tool.type === 'function') {
      return tool;
    }

    return {
      type: 'function',
      function: {
        name: `${tool.type}_tool`,
        description: `Tool for ${tool.type} operations`,
        parameters: {
          type: 'object',
          properties: {
            action: { type: 'string', enum: [tool.type] },
            input: { type: 'object', description: 'Input for the tool' }
          },
          required: ['action']
        }
      }
    };
  }

  private async handleStreamResponse(response: Response): Promise<ChatResponse> {
    if (!response.body) {
      throw new Error('OpenAI API returned an empty streaming response.');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let content = '';
    let finishReason: string | undefined;
    const toolCalls: unknown[] = [];

    const consumeLine = (line: string): void => {
      if (!line.startsWith('data:')) return;
      const data = line.slice(5).trim();
      if (!data || data === '[DONE]') return;

      const chunk = JSON.parse(data) as StreamChunk;
      const delta = chunk.choices?.[0]?.delta;
      if (typeof delta?.content === 'string') content += delta.content;
      if (delta?.tool_calls) toolCalls.push(...delta.tool_calls);
      finishReason = chunk.choices?.[0]?.finish_reason ?? finishReason;
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';
        lines.forEach(consumeLine);
        if (done) break;
      }
      if (buffer) consumeLine(buffer);
    } finally {
      reader.releaseLock();
    }

    return {
      content: content || undefined,
      tool_calls: toolCalls,
      finish_reason: finishReason
    };
  }
}
