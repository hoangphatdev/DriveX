import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { io, type Socket } from 'socket.io-client';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/common/prisma/prisma.service';

const API = '/api/v1';

async function login(app: NestExpressApplication, email: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post(`${API}/auth/login`)
    .send({ email, password: 'DriveX@12345' });
  const raw = response.headers['set-cookie'];
  const cookies = (Array.isArray(raw) ? raw : raw ? [raw] : []) as string[];
  const cookie = cookies
    .map((value) => value.split(';')[0] ?? '')
    .find((value) => value.startsWith('access_token='));
  if (!cookie) throw new Error(`login failed for ${email}`);
  return cookie;
}

function waitForEvent(socket: Socket, event: string, timeoutMs = 5000): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout waiting for ${event}`)), timeoutMs);
    socket.once(event, (payload: Record<string, unknown>) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

describe('QA WS protocol: handshake auth + participant enforcement (DEF-013)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let port: number;
  let buyerCookie: string;
  let outsiderCookie: string;
  let threadId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.listen(0);
    const address = app.getHttpServer().address() as { port: number };
    port = address.port;

    prisma = app.get(PrismaService);
    buyerCookie = await login(app, 'tuan.nguyen@drivex.vn');
    outsiderCookie = await login(app, 'contact@saigonpremiumauto.vn');

    const listing = await prisma.carListing.findFirst({
      where: { seller: { email: 'sales@hoangnamauto.vn' }, status: 'AVAILABLE' },
      select: { id: true },
    });
    if (!listing) throw new Error('WS fixture listing unavailable.');
    const created = await request(app.getHttpServer())
      .post(`${API}/chat/threads`)
      .set('Cookie', buyerCookie)
      .send({ listingId: listing.id });
    threadId = created.body.data.id as string;
  });

  afterAll(async () => {
    await app.close();
  });

  it('disconnects a socket without an access cookie', async () => {
    const socket = io(`http://127.0.0.1:${port}/chat`, { transports: ['websocket'] });
    const disconnected = await new Promise<boolean>((resolve) => {
      socket.on('disconnect', () => resolve(true));
      setTimeout(() => resolve(false), 3000);
    });
    socket.disconnect();
    expect(disconnected).toBe(true);
  });

  it('rejects chat:send from a non-participant with FORBIDDEN_PARTICIPANT', async () => {
    jest.setTimeout(15_000);
    const socket = io(`http://127.0.0.1:${port}/chat`, {
      transports: ['polling', 'websocket'],
      reconnection: false,
      extraHeaders: { Cookie: outsiderCookie },
      withCredentials: true,
    });
    try {
      await waitForEvent(socket, 'connect');
      const errorPromise = waitForEvent(socket, 'chat:error');
      socket.emit('chat:send', { threadId, body: 'intruder message' });
      const error = await errorPromise;
      expect(error.code).toBe('FORBIDDEN_PARTICIPANT');
    } finally {
      socket.disconnect();
    }
  });
});
