import { AITableService, type AITableGateway } from './AITableService';
import { logger } from '../utils/logger';

describe('AITableService', () => {
  test('stays disabled without a backend gateway', async () => {
    const service = new AITableService();

    await expect(service.start()).resolves.toBeUndefined();
    expect(service.isAITableServiceRunning()).toBe(false);
    expect(service.getAITableServiceStats().isConfigured).toBe(false);
    const errorLog = jest.spyOn(logger, 'error').mockImplementation(() => {});
    await expect(service.createTable({ name: 'test' })).rejects.toThrow(
      'AITable backend gateway is not configured',
    );
    expect(errorLog).toHaveBeenCalled();
  });

  test('starts and writes through an injected gateway', async () => {
    const gateway: AITableGateway = {
      initialize: jest.fn().mockResolvedValue(undefined),
      getSpaceId: jest.fn().mockResolvedValue('space-1'),
      getDatasheetId: jest.fn().mockResolvedValue('datasheet-1'),
      createRecord: jest.fn().mockResolvedValue({ recordId: 'record-1' }),
      updateRecord: jest.fn().mockResolvedValue({}),
      deleteRecord: jest.fn().mockResolvedValue({}),
      getRecord: jest.fn().mockResolvedValue({}),
      getAllRecords: jest.fn().mockResolvedValue([]),
      findRecordByFilter: jest.fn().mockResolvedValue([]),
    };
    const service = new AITableService(gateway);

    await service.start();
    expect(service.isAITableServiceRunning()).toBe(true);
    expect(service.getAITableServiceStats()).toMatchObject({
      isConfigured: true,
      spaceId: 'space-1',
      datasheetId: 'datasheet-1',
      genesisChronicleId: 'record-1',
    });

    await expect(service.getAllRecords()).resolves.toEqual([]);
    expect(gateway.getAllRecords).toHaveBeenCalledTimes(1);
  });
});
