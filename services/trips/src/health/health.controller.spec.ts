import { ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('returns ok when the database answers', async () => {
    const db = {
      query: vi.fn().mockResolvedValue([]),
    } as unknown as DataSource;
    await expect(new HealthController(db).check()).resolves.toEqual({
      status: 'ok',
      db: 'up',
    });
  });

  it('returns 503 when the database is down', async () => {
    const db = {
      query: vi.fn().mockRejectedValue(new Error('down')),
    } as unknown as DataSource;
    await expect(new HealthController(db).check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});
