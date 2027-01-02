/**
 * AITableIntegration 測試文件
 * 測試萬能雙向同步永憶智慧知識庫的功能
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AITableIntegration, AITableUtils, type AITableSyncAdapter } from './AITableIntegration';
import type { SystemState } from './types';

// 模擬 fetch API
global.fetch = jest.fn();

// 模擬 localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock as any;

// 模擬系統狀態
const mockSystemState: SystemState = {
  entropy: 7.8,
  balance: {
    performance: 9.2,
    security: 9.5,
    maintainability: 8.7
  },
  cards: {
    events: [
      {
        id: 'event-1',
        name: '數據流斷裂',
        type: 'EVENT',
        color: '🌪',
        rarity: 'COMMON',
        description: '監測到資料流異常中斷',
        cosmicLink: { axiom: 'CHRONICLE', pillar: 'SPEED' },
        commit: {
          author: '萬能監控體',
          cycle: '週期1.1',
          purpose: '保障數據管道完整性'
        },
        triggerCondition: '外部API連續3週期無響應',
        detectedBy: '邊界感知器',
        relatedModule: '萬能同步矩陣',
        timestamp: new Date()
      }
    ],
    problems: [
      {
        id: 'problem-1',
        name: '診斷: 數據流斷裂',
        type: 'PROBLEM',
        color: '⚫',
        rarity: 'UNCOMMON',
        description: '由"數據流斷裂"引發的系統失衡',
        cosmicLink: { axiom: 'BALANCE', pillar: 'STABILITY' },
        commit: {
          author: '概念面核心',
          cycle: '週期1.1',
          purpose: '診斷數據流斷裂導致的系統失衡'
        },
        severity: 5,
        impact: ['PERFORMANCE'],
        causeAnalysis: '監控系統檢測到...',
        relatedEventIds: ['event-1']
      }
    ],
    solutions: [
      {
        id: 'solution-1',
        name: '解決: 數據流斷裂',
        type: 'SOLUTION',
        color: '🟢',
        rarity: 'RARE',
        description: '修復數據流中斷問題',
        cosmicLink: { axiom: 'BALANCE', pillar: 'EVOLUTION' },
        commit: {
          author: '第一建築師',
          cycle: '週期1.2',
          purpose: '終結數據流斷裂狀況'
        },
        requiredResources: ['萬能符文', '進化引擎'],
        executingAgents: ['萬能代理'],
        entropyReduction: 2.5,
        chronicleRecord: true
      }
    ]
  },
  evolution: {
    cycle: 1,
    loyalty: 5
  }
};

// 模擬 onSyncComplete 回調
const mockOnSyncComplete = jest.fn();

// 測試組件渲染
describe('AITableIntegration', () => {
  beforeEach(() => {
    // 清空所有模擬
    jest.clearAllMocks();
  });

  test('未配置安全 adapter 時不提供虛假的同步成功或瀏覽器金鑰欄位', () => {
    render(<AITableIntegration state={mockSystemState} onSyncComplete={mockOnSyncComplete} />);
    
    expect(screen.getByText('萬能雙向同步永憶智慧知識庫')).toBeInTheDocument();
    expect(screen.getByText('同步服務未連接')).toBeInTheDocument();
    expect(screen.getByText(/未配置具衝突檢查與版本比對的後端前，不會執行同步/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/API Key/i)).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText('輸入 AITable API Key')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '雙向同步' })).toBeDisabled();
    expect(screen.getByPlaceholderText('搜索知識庫...')).toBeInTheDocument();
  });

  test('注入 adapter 完成操作後才顯示成功並回報資料', async () => {
    const syncedRecords = AITableUtils.systemStateToRecords(mockSystemState);
    const syncAdapter: AITableSyncAdapter = {
      sync: jest.fn().mockResolvedValue(syncedRecords),
    };
    render(
      <AITableIntegration
        state={mockSystemState}
        syncAdapter={syncAdapter}
        onSyncComplete={mockOnSyncComplete}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '雙向同步' }));

    await waitFor(() => {
      expect(screen.getByText('同步完成')).toBeInTheDocument();
    });
    expect(syncAdapter.sync).toHaveBeenCalledWith('bidirectional', syncedRecords);
    expect(mockOnSyncComplete).toHaveBeenCalledWith(syncedRecords);
  });

  test('adapter 失敗時不更新成功狀態並呈現錯誤', async () => {
    const syncAdapter: AITableSyncAdapter = {
      sync: jest.fn().mockRejectedValue(new Error('版本衝突')),
    };
    render(<AITableIntegration state={mockSystemState} syncAdapter={syncAdapter} />);

    fireEvent.click(screen.getByRole('button', { name: '雙向同步' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('版本衝突');
    expect(screen.getByText('同步失敗')).toBeInTheDocument();
  });

  test('應該過濾知識庫記錄', () => {
    render(<AITableIntegration state={mockSystemState} onSyncComplete={mockOnSyncComplete} />);
    
    expect(screen.getByText('事件: 數據流斷裂')).toBeInTheDocument();
    
    // 在搜索框中輸入進行過濾
    const searchInput = screen.getByPlaceholderText('搜索知識庫...');
    fireEvent.change(searchInput, { target: { value: '事件:' } });
    
    expect(screen.getByText('事件: 數據流斷裂')).toBeInTheDocument();
    expect(screen.queryByText('問題: 診斷: 數據流斷裂')).not.toBeInTheDocument();
  });

  test('應該按類別過濾知識庫記錄', () => {
    render(<AITableIntegration state={mockSystemState} onSyncComplete={mockOnSyncComplete} />);
    
    // Select the category present in the current system state.
    const categorySelect = screen.getByDisplayValue('所有類別');
    fireEvent.change(categorySelect, { target: { value: '系統事件' } });
    
    expect(screen.getByText('事件: 數據流斷裂')).toBeInTheDocument();
  });

  test('應該正確顯示知識庫統計信息', () => {
    render(<AITableIntegration state={mockSystemState} onSyncComplete={mockOnSyncComplete} />);
    
    // 檢查統計信息（使用更具體的選擇器）
    expect(screen.getAllByText('3')).toHaveLength(2);
    expect(screen.getByText('0')).toBeInTheDocument();
  });
});

// 測試 AITableUtils 工具函數
describe('AITableUtils', () => {
  test('systemStateToRecords 應該正確轉換系統狀態為 AITable 記錄', () => {
    const records = AITableUtils.systemStateToRecords(mockSystemState);
    
    // 檢查記錄數量
    expect(records.length).toBeGreaterThan(0);
    
    // 檢查記錄結構
    const eventRecord = records.find(r => r.id === 'event-event-1');
    expect(eventRecord).toBeDefined();
    expect(eventRecord?.title).toBe('事件: 數據流斷裂');
    expect(eventRecord?.category).toBe('系統事件');
    expect(eventRecord?.source).toBe('system');
  });

});
