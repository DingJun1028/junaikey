import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AITableIntegration, AITableUtils } from './AITableIntegration';
import type { SystemState } from './types';

const emptyState: SystemState = {
  entropy: 0,
  balance: { performance: 0, security: 0, maintainability: 0 },
  cards: { events: [], problems: [], solutions: [] },
  evolution: { cycle: 0, loyalty: 0 },
};

describe('AITableIntegration', () => {
  test('renders as unavailable and disables writes without an injected adapter', () => {
    const html = renderToStaticMarkup(
      React.createElement(AITableIntegration, { state: emptyState }),
    );

    expect(html).toContain('同步服務未連接');
    expect(html).toContain('不會執行同步');
    expect(html).toMatch(/<button[^>]*disabled=""/);
    expect(html).not.toContain('type="password"');
    expect(html).toContain('0%');
  });

  test('renders mapped local system records without claiming they came from AITable', () => {
    const state: SystemState = {
      ...emptyState,
      cards: {
        ...emptyState.cards,
        events: [{
          id: 'event-1',
          name: '資料流中斷',
          type: 'EVENT',
          color: '🌪',
          rarity: 'COMMON',
          description: '偵測到資料流中斷',
          cosmicLink: { axiom: 'CHRONICLE', pillar: 'SPEED' },
          commit: { author: 'test', cycle: '1', purpose: 'test' },
          triggerCondition: 'test',
          detectedBy: 'test',
          relatedModule: 'sync',
          timestamp: new Date('2027-01-01T00:00:00.000Z'),
        }],
      },
    };
    const records = AITableUtils.systemStateToRecords(state);
    const html = renderToStaticMarkup(
      React.createElement(AITableIntegration, { state }),
    );

    expect(records).toHaveLength(1);
    expect(records[0].title).toBe('事件: 資料流中斷');
    expect(html).toContain('事件: 資料流中斷');
    expect(html).toContain('同步服務未連接');
  });
});
