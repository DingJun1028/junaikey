import { OpenAIIntegration } from './OpenAIIntegration';

describe('OpenAIIntegration', () => {
  let fetchMock: jest.SpyInstance;

  beforeEach(() => {
    fetchMock = jest.spyOn(globalThis, 'fetch');
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  test('sends authenticated requests without mutating caller messages', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      choices: [{ message: { content: 'hello' }, finish_reason: 'stop' }]
    }), { status: 200 }));

    const messages = [{ role: 'system' as const, content: 'be concise' }];
    const integration = new OpenAIIntegration({ apiKey: 'test-key' });
    await expect(integration.generateText('hi', { messages })).resolves.toEqual({
      content: 'hello',
      tool_calls: undefined,
      finish_reason: 'stop'
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer test-key');
    expect(JSON.parse(String(init.body)).messages).toEqual([
      { role: 'system', content: 'be concise' },
      { role: 'user', content: 'hi' }
    ]);
    expect(messages).toHaveLength(1);
  });

  test('rejects requests without an API key', async () => {
    const integration = new OpenAIIntegration({ apiKey: '' });
    await expect(integration.generateText('hi')).rejects.toThrow('An API key is required');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('parses streamed completion chunks', async () => {
    fetchMock.mockResolvedValue(new Response([
      'data: {"choices":[{"delta":{"content":"hello "},"finish_reason":null}]}',
      'data: {"choices":[{"delta":{"content":"world"},"finish_reason":"stop"}]}',
      'data: [DONE]',
      ''
    ].join('\n'), { status: 200 }));

    const integration = new OpenAIIntegration({ apiKey: 'test-key' });
    await expect(integration.generateText('hi', { stream: true })).resolves.toEqual({
      content: 'hello world',
      tool_calls: [],
      finish_reason: 'stop'
    });
  });

  test('surfaces API errors without swallowing the response', async () => {
    fetchMock.mockResolvedValue(new Response('invalid key', { status: 401 }));

    const integration = new OpenAIIntegration({ apiKey: 'test-key' });
    await expect(integration.generateText('hi')).rejects.toThrow(
      'OpenAI API request failed (401): invalid key'
    );
  });
});
