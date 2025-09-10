import { Test, TestingModule } from '@nestjs/testing';
import { HealthcheckController } from './healthcheck.controller';

describe('ReportController', () => {
  let controller: HealthcheckController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [HealthcheckController],
    }).compile();

    controller = module.get<HealthcheckController>(HealthcheckController);
  });

  it('controller should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('healthcheck', () => {
    it('should return OK', async () => {
      const result = await controller.ping();
      expect(result).toEqual({ OK: true });
    });
  });
});
