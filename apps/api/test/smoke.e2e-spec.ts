import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('M0 foundation smoke (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health reports API and database availability', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/health').expect(200);

    expect(response.body).toMatchObject({
      success: true,
      data: { status: 'ok', database: 'up' },
    });
    expect(response.headers['x-request-id']).toMatch(/^req_/);
  });

  it('GET /api/v1/catalog/bootstrap returns the seeded master data', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/catalog/bootstrap')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.makes).toHaveLength(8);
    expect(response.body.data.bodyTypes).toHaveLength(5);
    expect(response.body.data.provinces).toHaveLength(63);

    const toyota = response.body.data.makes.find(
      (make: { name: string }) => make.name === 'Toyota',
    );
    expect(toyota.models.map((model: { name: string }) => model.name)).toEqual([
      'Camry',
      'Corolla Cross',
      'Vios',
    ]);
  });

  it('unknown routes return the documented error envelope', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1/unknown').expect(404);

    expect(response.body.success).toBe(false);
    expect(response.body.error).toMatchObject({ code: 'NOT_FOUND' });
    expect(response.body.error.requestId).toMatch(/^req_/);
  });
});
