jest.mock('../ai/OpenAIIntegration', () => ({
  OpenAIIntegration: jest.fn(),
}));

import { VibeCoding } from './VibeCoding';

describe('VibeCoding statistics', () => {
  test('reports active sessions and aggregate activity', async () => {
    const vibeCoding = new VibeCoding({
      enableAI: false,
      aiModel: 'unused',
      aiTemperature: 0,
      aiMaxTokens: 0,
      enableAutoComplete: false,
      enableCodeReview: false,
      enableErrorDetection: false,
      enableRefactoring: false,
      enableDocumentation: false,
    });

    vibeCoding.createSession('src/example.ts', 'typescript');
    expect(vibeCoding.getVibeCodingStats()).toMatchObject({
      isRunning: false,
      totalSessions: 1,
      activeSessions: 1,
      interactions: 0,
      suggestions: 0,
      improvements: 0,
    });

    await vibeCoding.start();
    expect(vibeCoding.getVibeCodingStats().isRunning).toBe(true);
    await vibeCoding.stop();
  });
});
