import { Test, TestingModule } from '@nestjs/testing';
import mock from 'mock-fs';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  const csvData = [
    '2019-12-31',
    'Accounts Payable',
    'Rent payment',
    '',
    84199.88,
    '2019-12-31',
    'Sales Revenue',
    'Tax payment',
    117828.06,
    '2019-12-31',
    'Prepaid Expenses',
    'Interest income',
    69004.34,
  ].join('\n');

  let service: ReportsService;

  beforeEach(async () => {
    mock({
      tmp: {
        'file1.csv': csvData,
      },
      out: {},
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [ReportsService],
    }).compile();

    service = module.get<ReportsService>(ReportsService);
  });

  it('service should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('state', () => {
    it('should return initial state as idle', () => {
      expect(service.state('prepareData')).toBe('idle');
      expect(service.state('accounts')).toBe('idle');
      expect(service.state('yearly')).toBe('idle');
      expect(service.state('fs')).toBe('idle');
    });
  });

  describe('handleReportGeneration', () => {
    it('should set prepareData state to started', async () => {
      const promise = service.handleReportGeneration();

      expect(service.state('prepareData')).toBe('started');
      expect(service.state('accounts')).toBe('idle');
      expect(service.state('yearly')).toBe('idle');
      expect(service.state('fs')).toBe('idle');
      await promise;
    });

    it('should throw if reading directory fails', () => {
      const error = new Error("EACCES, permission denied 'tmp'");

      mock({
        tmp: mock.directory({
          mode: 0o000, // no permissions
          items: {},
        }),
      });

      void expect(service.handleReportGeneration()).rejects.toThrow(error);
    });

    it('should throw if reading file fails', () => {
      const error = new Error("EACCES, permission denied 'tmp\\bad-file.csv'");

      mock({
        tmp: {
          'bad-file.csv': mock.file({
            content: csvData,
            mode: 0o000, // unreadable file
          }),
        },
      });

      void expect(service.handleReportGeneration()).rejects.toThrow(error);
    });
  });
});
