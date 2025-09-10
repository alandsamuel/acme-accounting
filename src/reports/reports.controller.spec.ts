import { Test, TestingModule } from '@nestjs/testing';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

describe('ReportsController', () => {
  let controller: ReportsController;
  let service: ReportsService;

  const initialState = {
    prepareData: 'idle',
    accounts: 'idle',
    yearly: 'idle',
    fs: 'idle',
  };

  const mockReportsService: Partial<ReportsService> = {
    state: (scope) => initialState[scope] as string,
    handleReportGeneration: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ReportsController],
      providers: [{ provide: ReportsService, useValue: mockReportsService }],
    }).compile();

    controller = module.get<ReportsController>(ReportsController);
    service = module.get<ReportsService>(ReportsService);

    jest.clearAllMocks();
  });

  it('controller should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('report', () => {
    it('should return the initial state', () => {
      const expectedOutput = {
        'accounts.csv': 'idle',
        'fs.csv': 'idle',
        'prepare-data': 'idle',
        'yearly.csv': 'idle',
      };

      const result = controller.report();

      expect(result).toEqual(expectedOutput);
    });
  });

  describe('generate', () => {
    it('should start report generation and return started message', () => {
      const result = controller.generate();

      expect(
        (service.handleReportGeneration as jest.Mock).mock.calls.length,
      ).toBe(1);
      expect(result).toEqual({ message: 'started' });
    });
  });
});
