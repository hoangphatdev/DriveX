import type { ChatMessageDto, ChatThreadDto } from '@drivex/shared';
import { Send } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { Link, useParams } from 'react-router';
import { io, type Socket } from 'socket.io-client';
import { AppHeader } from '../../components/layout/AppHeader';
import { apiGet, apiGetPaginated, apiPost } from '../../lib/api-client';
import { formatDateTime } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

export function ChatPage(): ReactElement {
  const { id: threadId } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [threads, setThreads] = useState<ChatThreadDto[]>([]);
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const socketRef = useRef<Socket | null>(null);

  const loadThreads = useCallback(async () => {
    try {
      setThreads(await apiGet<ChatThreadDto[]>('/chat/threads'));
    } catch {
      setThreads([]);
    }
  }, []);

  const loadMessages = useCallback(async () => {
    if (!threadId) return;
    try {
      const page = await apiGetPaginated<ChatMessageDto>(
        `/chat/threads/${threadId}/messages?page=1&limit=50`,
      );
      setMessages(page.data);
    } catch {
      setError('Không thể tải tin nhắn.');
    }
  }, [threadId]);

  useEffect(() => {
    if (authLoading || !user) return;
    setLoading(true);
    Promise.all([loadThreads(), loadMessages()]).finally(() => setLoading(false));
  }, [authLoading, user, loadThreads, loadMessages]);

  useEffect(() => {
    if (!threadId || !user) return;
    const socket = io('/chat', { withCredentials: true, transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    socket.on('connect', () => {
      socket.emit('chat:join', { threadId });
      socket.emit('chat:read', { threadId });
    });
    socket.on('chat:message', (message: ChatMessageDto) => {
      if (message.threadId !== threadId) return;
      setMessages((prev) =>
        prev.some((item) => item.id === message.id) ? prev : [...prev, message],
      );
      if (message.senderId !== user.id) socket.emit('chat:read', { threadId });
    });
    socket.on('chat:error', (payload: { message?: string }) => {
      setError(payload.message ?? 'Không thể gửi tin nhắn.');
    });
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [threadId, user]);

  async function send(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const body = draft.trim();
    if (!body || !threadId) return;
    setError(null);
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit('chat:send', { threadId, body });
      setDraft('');
      return;
    }
    try {
      await apiPost(`/chat/threads/${threadId}/messages`, { body });
    } catch {
      setError('Chưa kết nối được kênh chat. Vui lòng thử lại.');
      return;
    }
    setDraft('');
    await loadMessages();
  }

  const activeThread = threads.find((thread) => thread.id === threadId);

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-600">Nhắn tin · SCR-13</p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Tin nhắn theo xe</h1>

        {loading ? (
          <div className="mt-6 h-48 animate-pulse rounded-2xl border border-line bg-surface" />
        ) : !user ? (
          <p className="mt-6 text-sm text-ink-secondary">Vui lòng đăng nhập để xem tin nhắn.</p>
        ) : (
          <>
            <ul className="mt-5 flex flex-wrap gap-2" aria-label="Danh sách hội thoại">
              {threads.length === 0 ? (
                <li className="text-sm text-ink-secondary">Chưa có hội thoại nào.</li>
              ) : (
                threads.map((thread) => (
                  <li key={thread.id}>
                    <Link
                      to={`/chat/${thread.id}`}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                        thread.id === threadId
                          ? 'border-primary-600 bg-primary-600 text-white'
                          : 'border-line bg-surface text-ink-secondary hover:bg-subtle'
                      }`}
                    >
                      Xe {thread.listingId.slice(0, 8)} · {thread.status}
                      {thread.unreadCount > 0 && (
                        <span className="tabular rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white">
                          {thread.unreadCount}
                        </span>
                      )}
                    </Link>
                  </li>
                ))
              )}
            </ul>

            {threadId && (
              <section className="mt-5 rounded-2xl border border-line bg-surface p-4" aria-label="Hội thoại">
                <p className="text-xs text-ink-secondary">
                  {activeThread ? `Trạng thái hội thoại: ${activeThread.status}` : 'Hội thoại'}
                </p>
                <div data-lenis-prevent className="mt-3 max-h-96 space-y-2 overflow-y-auto pr-1">
                  {messages.length === 0 ? (
                    <p className="text-sm text-ink-secondary">Chưa có tin nhắn nào. Hãy bắt đầu trao đổi về xe này.</p>
                  ) : (
                    messages.map((message) => {
                      const own = message.senderId === user.id;
                      return (
                        <div key={message.id} className={`flex ${own ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                              own ? 'bg-primary-600 text-white' : 'bg-subtle text-ink'
                            }`}
                          >
                            <p>{message.body}</p>
                            <p className={`tabular mt-1 text-[10px] ${own ? 'text-white/70' : 'text-ink-muted'}`}>
                              {formatDateTime(message.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {error && (
                  <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {error}
                  </p>
                )}

                <form onSubmit={(e) => void send(e)} className="mt-4 flex gap-2">
                  <label className="sr-only" htmlFor="chat-body">Nội dung tin nhắn</label>
                  <input
                    id="chat-body"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    maxLength={1000}
                    placeholder="Nhập tin nhắn…"
                    disabled={activeThread?.status === 'CLOSED'}
                    className="min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink disabled:opacity-50"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || activeThread?.status === 'CLOSED'}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    <Send className="size-4" aria-hidden="true" />
                    Gửi
                  </button>
                </form>
                {activeThread?.status === 'CLOSED' && (
                  <p className="mt-2 text-xs text-ink-muted">Hội thoại đã đóng vì xe đã bán — chỉ xem lại được lịch sử.</p>
                )}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
