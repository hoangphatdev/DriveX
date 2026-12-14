import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { AuthenticatedUser } from '../../common/types/request';
import { ChatService } from './chat.service';
import { SendMessageDto } from './chat.dto';

interface ChatSocket extends Socket {
  data: Socket['data'] & { user?: AuthenticatedUser };
}

@WebSocketGateway({
  namespace: '/chat',
  cors: {
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',').map((o) => o.trim()),
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(ChatGateway.name);
  private readonly sendLog = new Map<string, number[]>();

  @WebSocketServer()
  server!: Server;

  constructor(
    private readonly chat: ChatService,
    private readonly jwt: JwtService,
  ) {}

  handleConnection(client: ChatSocket): void {
    const user = this.authenticate(client);
    if (!user) {
      client.disconnect(true);
      return;
    }
    client.data.user = user;
    void this.joinOwnThreads(client, user);
  }

  handleDisconnect(client: ChatSocket): void {
    if (client.data.user) this.sendLog.delete(client.data.user.sub);
  }

  @SubscribeMessage('chat:join')
  async join(client: ChatSocket, payload: { threadId?: string }): Promise<void> {
    const user = client.data.user;
    if (!user || !payload?.threadId) return;
    try {
      await this.chat.assertParticipant(user, payload.threadId);
      await client.join(`thread:${payload.threadId}`);
    } catch {
      client.emit('chat:error', { code: 'FORBIDDEN_PARTICIPANT', message: 'Not a participant of this thread.' });
    }
  }

  @SubscribeMessage('chat:send')
  async send(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() payload: SendMessageDto,
  ): Promise<void> {
    const user = client.data.user;
    if (!user) return;
    if (!payload?.threadId || typeof payload.body !== 'string') {
      client.emit('chat:error', { code: 'VALIDATION_ERROR', message: 'threadId and body are required.' });
      return;
    }
    if (!this.allowSend(user.sub)) {
      client.emit('chat:error', { code: 'RATE_LIMITED', message: 'Too many messages. Slow down.' });
      return;
    }
    try {
      const message = await this.chat.sendMessage(user, payload.threadId, payload.body);
      await client.join(`thread:${payload.threadId}`);
      this.server.to(`thread:${payload.threadId}`).emit('chat:message', message);
    } catch (error) {
      const body = error as { getResponse?: () => { code?: string; message?: string }; message?: string };
      const response = typeof body.getResponse === 'function' ? body.getResponse() : undefined;
      client.emit('chat:error', {
        code: response?.code ?? 'VALIDATION_ERROR',
        message: response?.message ?? body.message ?? 'Message could not be sent.',
      });
    }
  }

  @SubscribeMessage('chat:read')
  async read(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() payload: { threadId?: string },
  ): Promise<void> {
    const user = client.data.user;
    if (!user || !payload?.threadId) return;
    try {
      await this.chat.markRead(user, payload.threadId);
      this.server.to(`thread:${payload.threadId}`).emit('chat:read', {
        threadId: payload.threadId,
        readerId: user.sub,
      });
    } catch {
      client.emit('chat:error', { code: 'FORBIDDEN_PARTICIPANT', message: 'Not a participant of this thread.' });
    }
  }

  private authenticate(client: ChatSocket): AuthenticatedUser | null {
    const cookieHeader = client.handshake.headers.cookie ?? '';
    const token = cookieHeader
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('access_token='))
      ?.slice('access_token='.length);
    if (!token) return null;
    try {
      return this.jwt.verify<AuthenticatedUser>(token);
    } catch {
      this.logger.warn('Rejected chat handshake with invalid access token');
      return null;
    }
  }

  private async joinOwnThreads(client: ChatSocket, user: AuthenticatedUser): Promise<void> {
    try {
      const threads = await this.chat.listThreads(user);
      for (const thread of threads) {
        if (thread.status === 'ACTIVE') await client.join(`thread:${thread.id}`);
      }
    } catch (error) {
      this.logger.warn(`chat join failed: ${(error as Error).message}`);
    }
  }

  private allowSend(userId: string): boolean {
    const now = Date.now();
    const windowMs = 60_000;
    const limit = 30;
    const recent = (this.sendLog.get(userId) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= limit) return false;
    recent.push(now);
    this.sendLog.set(userId, recent);
    return true;
  }
}
