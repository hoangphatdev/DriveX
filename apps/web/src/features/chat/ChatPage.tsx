import type {
  ChatMessageDto,
  ChatThreadDto,
  ListingDetailDto,
} from '@drivex/shared';
import { Check, CheckCheck, Car, MessageSquare, Send } from 'lucide-react';
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import { Link, useParams } from 'react-router';
import { io, type Socket } from 'socket.io-client';
import { AppHeader } from '../../components/layout/AppHeader';
import { apiGet, apiGetPaginated, apiPost } from '../../lib/api-client';
import { formatDateTime, formatVndCompact } from '../../lib/formatters';
import { useAuth } from '../auth/auth-context';

const MAX_BODY = 1000;
const VIETNAM_TZ = 'Asia/Ho_Chi_Minh';

function shortId(id: string): string {
  return id.slice(0, 8);
}

function relativeTime(value: string | null): string {
  if (!value) return 'Chưa có tin nhắn';
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return 'Vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return formatDateTime(value);
}

function dayKey(value: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: VIETNAM_TZ }).format(new Date(value));
}

function dayLabel(value: string): string {
  const date = new Date(value);
  const today = new Date();
  if (dayKey(value) === dayKey(today.toISOString())) return 'Hôm nay';
  const yesterday = new Date(today.getTime() - 86_400_000);
  if (dayKey(value) === dayKey(yesterday.toISOString())) return 'Hôm qua';
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VIETNAM_TZ,
    dateStyle: 'full',
  }).format(date);
}

function clockLabel(value: string): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: VIETNAM_TZ,
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function ThreadStatusBadge({ status }: { status: ChatThreadDto['status'] }): ReactElement {
  const active = status === 'ACTIVE';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${active
          ? 'border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          : 'border-line bg-subtle text-ink-secondary'
        }`}
    >
      <span
        className={`size-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-ink-muted'}`}
        aria-hidden="true"
      />
      {active ? 'Đang mở' : 'Đã đóng'}
    </span>
  );
}

export function ChatPage(): ReactElement {
  const { id: threadId } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const [threads, setThreads] = useState<ChatThreadDto[]>([]);
  const [listings, setListings] = useState<Record<string, ListingDetailDto | null>>({});
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const loadThreads = useCallback(async () => {
    try {
      const data = await apiGet<ChatThreadDto[]>('/chat/threads');
      setThreads(data);
      const entries = await Promise.all(
        Array.from(new Set(data.map((thread) => thread.listingId))).map(async (listingId) => {
          const listing = await apiGet<ListingDetailDto>(`/listings/${listingId}`).catch(
            () => null,
          );
          return [listingId, listing] as const;
        }),
      );
      setListings(Object.fromEntries(entries));
    } catch {
      setThreads([]);
    }
  }, []);

  const loadMessages = useCallback(async () => {
    if (!threadId) return;
    setMessagesLoading(true);
    setError(null);
    try {
      const firstPage = await apiGetPaginated<ChatMessageDto>(
        `/chat/threads/${threadId}/messages?page=1&limit=50`,
      );
      const lastPage = Math.max(1, firstPage.meta.totalPages);
      const page =
        lastPage === 1
          ? firstPage
          : await apiGetPaginated<ChatMessageDto>(
            `/chat/threads/${threadId}/messages?page=${lastPage}&limit=50`,
          );
      setMessages(page.data);
    } catch {
      setMessages([]);
      setError('Không thể tải tin nhắn.');
    } finally {
      setMessagesLoading(false);
    }
  }, [threadId]);

  useEffect(() => {
    if (authLoading || !user) return;
    setLoading(true);
    setMessages([]);
    Promise.all([loadThreads(), loadMessages()]).finally(() => setLoading(false));
  }, [authLoading, user, loadThreads, loadMessages]);

  useEffect(() => {
    if (!threadId) return;
    setThreads((prev) =>
      prev.map((thread) => (thread.id === threadId ? { ...thread, unreadCount: 0 } : thread)),
    );
  }, [threadId]);

  useEffect(() => {
    if (!threadId || !user) return;
    const socket = io('/chat', { withCredentials: true, transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    socket.on('connect', () => {
      setConnected(true);
      socket.emit('chat:join', { threadId });
      socket.emit('chat:read', { threadId });
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('chat:message', (message: ChatMessageDto) => {
      if (message.threadId !== threadId) return;
      setMessages((prev) =>
        prev.some((item) => item.id === message.id) ? prev : [...prev, message],
      );
      setThreads((prev) =>
        prev.map((thread) =>
          thread.id === message.threadId
            ? { ...thread, lastMessageAt: message.createdAt }
            : thread,
        ),
      );
      if (message.senderId !== user.id) socket.emit('chat:read', { threadId });
    });
    socket.on('chat:read', (payload: { threadId?: string; readerId?: string }) => {
      if (payload.threadId !== threadId || payload.readerId === user.id) return;
      const readAt = new Date().toISOString();
      setMessages((prev) =>
        prev.map((message) =>
          message.senderId === user.id && !message.readAt ? { ...message, readAt } : message,
        ),
      );
    });
    socket.on('chat:error', (payload: { message?: string }) => {
      setError(payload.message ?? 'Không thể gửi tin nhắn.');
    });
    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [threadId, user]);

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  async function send(): Promise<void> {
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
  const activeListing = activeThread ? listings[activeThread.listingId] : undefined;

  const counterpartyLabel = useMemo(() => {
    if (!user || !activeThread) return 'Hội thoại';
    if (activeThread.buyerId === user.id) {
      return activeListing?.seller.name ?? 'Người bán';
    }
    if (activeThread.sellerId === user.id) {
      return `Người mua ${shortId(activeThread.buyerId)}`;
    }
    return 'Người mua & người bán';
  }, [user, activeThread, activeListing]);

  const isAdmin = user?.role === 'ADMIN';
  const readOnly = isAdmin || activeThread?.status === 'CLOSED';
  const counterClass =
    draft.length >= MAX_BODY
      ? 'text-rose-600 dark:text-rose-300'
      : draft.length > MAX_BODY * 0.9
        ? 'text-amber-600'
        : 'text-ink-muted';

  return (
    <div className="min-h-screen bg-canvas">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent-600 dark:text-sky-300">
          Nhắn tin
        </p>
        <h1 className="mt-1 text-2xl font-bold text-ink">Tin nhắn theo xe</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Trao đổi trực tiếp với người mua/người bán về từng chiếc xe trước khi đặt cọc.
        </p>

        {loading ? (
          <div className="mt-6 grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
            <div className="h-96 animate-pulse rounded-2xl border border-line bg-surface" />
            <div className="h-96 animate-pulse rounded-2xl border border-line bg-surface" />
          </div>
        ) : !user ? (
          <p className="mt-6 rounded-2xl border border-line bg-surface p-6 text-sm text-ink-secondary">
            Vui lòng đăng nhập để xem tin nhắn.
          </p>
        ) : (
          <div className="mt-6 grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
            <aside
              className="rounded-2xl border border-line bg-surface"
              aria-label="Danh sách hội thoại"
            >
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <h2 className="text-sm font-bold text-ink">Hội thoại</h2>
                <span className="tabular rounded-full bg-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-secondary">
                  {threads.length}
                </span>
              </div>
              {threads.length === 0 ? (
                <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
                  <MessageSquare className="size-8 text-ink-muted" aria-hidden="true" />
                  <p className="text-sm font-semibold text-ink">Chưa có hội thoại nào</p>
                  <p className="text-xs text-ink-secondary">
                    Vào một tin đăng xe và bấm “Nhắn tin” để bắt đầu trao đổi với người bán.
                  </p>
                  <Link
                    to="/"
                    className="mt-1 rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Xem xe đang bán
                  </Link>
                </div>
              ) : (
                <ul className="grid max-h-[420px] gap-1 overflow-y-auto p-2 lg:max-h-[560px]">
                  {threads.map((thread) => {
                    const listing = listings[thread.listingId];
                    const active = thread.id === threadId;
                    return (
                      <li key={thread.id}>
                        <Link
                          to={`/chat/${thread.id}`}
                          aria-current={active ? 'page' : undefined}
                          className={`flex gap-3 rounded-xl border p-2.5 transition ${active
                              ? 'border-primary-600 dark:border-primary-500 bg-primary-50'
                              : 'border-transparent hover:border-line hover:bg-subtle'
                            }`}
                        >
                          <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-subtle">
                            {listing?.primaryImageUrl ? (
                              <img
                                src={listing.primaryImageUrl}
                                alt=""
                                className="size-full object-cover"
                              />
                            ) : (
                              <Car className="size-6 text-ink-muted" aria-hidden="true" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="truncate text-sm font-semibold text-ink">
                                {listing?.title ?? `Tin đăng ${shortId(thread.listingId)}`}
                              </p>
                              {thread.unreadCount > 0 && (
                                <span className="tabular rounded-full bg-rose-600 px-1.5 text-[10px] font-bold leading-5 text-white">
                                  {thread.unreadCount}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-xs text-ink-secondary">
                              {listing ? formatVndCompact(listing.askingPrice) : 'Xe đang bán'}
                            </p>
                            <div className="mt-1 flex items-center justify-between gap-2">
                              <ThreadStatusBadge status={thread.status} />
                              <span className="shrink-0 text-[10px] text-ink-muted">
                                {relativeTime(thread.lastMessageAt)}
                              </span>
                            </div>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>

            <section
              className="flex min-h-[520px] flex-col overflow-hidden rounded-2xl border border-line bg-surface"
              aria-label="Hội thoại"
            >
              {!threadId ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
                  <MessageSquare className="size-10 text-ink-muted" aria-hidden="true" />
                  <p className="text-sm font-semibold text-ink">Chọn một hội thoại</p>
                  <p className="text-xs text-ink-secondary">
                    Chọn hội thoại ở danh sách bên cạnh để xem và trả lời tin nhắn.
                  </p>
                </div>
              ) : (
                <>
                  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-subtle">
                        {activeListing?.primaryImageUrl ? (
                          <img
                            src={activeListing.primaryImageUrl}
                            alt=""
                            className="size-full object-cover"
                          />
                        ) : (
                          <Car className="size-5 text-ink-muted" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        {activeThread ? (
                          <Link
                            to={`/listings/${activeThread.listingId}`}
                            className="block truncate text-sm font-bold text-ink hover:text-primary-600 dark:hover:text-primary-300"
                          >
                            {activeListing?.title ?? `Tin đăng ${shortId(activeThread.listingId)}`}
                          </Link>
                        ) : (
                          <p className="text-sm font-bold text-ink">Hội thoại</p>
                        )}
                        <p className="truncate text-xs text-ink-secondary">
                          {counterpartyLabel}
                          {activeListing ? ` · ${formatVndCompact(activeListing.askingPrice)}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {isAdmin && (
                        <span className="rounded-full border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                          Quản trị · chỉ đọc
                        </span>
                      )}
                      {activeThread ? (
                        <ThreadStatusBadge status={activeThread.status} />
                      ) : null}
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold ${connected ? 'text-emerald-600' : 'text-ink-muted'
                          }`}
                        title={connected ? 'Đang kết nối trực tiếp' : 'Đang kết nối lại…'}
                      >
                        <span
                          className={`size-1.5 rounded-full ${connected ? 'bg-emerald-500' : 'bg-ink-muted'
                            }`}
                          aria-hidden="true"
                        />
                        {connected ? 'Trực tuyến' : 'Đang kết nối…'}
                      </span>
                    </div>
                  </header>

                  <div
                    ref={listRef}
                    data-lenis-prevent
                    className="h-[380px] flex-1 space-y-1 overflow-y-auto bg-canvas/60 px-4 py-4 lg:h-[440px]"
                  >
                    {messagesLoading ? (
                      <div className="space-y-2">
                        <div className="h-10 w-2/3 animate-pulse rounded-2xl bg-subtle" />
                        <div className="ml-auto h-10 w-1/2 animate-pulse rounded-2xl bg-subtle" />
                        <div className="h-10 w-3/5 animate-pulse rounded-2xl bg-subtle" />
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
                        <MessageSquare className="size-8 text-ink-muted" aria-hidden="true" />
                        <p className="text-sm font-semibold text-ink">Chưa có tin nhắn</p>
                        <p className="text-xs text-ink-secondary">
                          Hãy bắt đầu trao đổi về chiếc xe này.
                        </p>
                      </div>
                    ) : (
                      messages.map((message, index) => {
                        const own = message.senderId === user.id;
                        const previous = messages[index - 1];
                        const showDay =
                          !previous || dayKey(previous.createdAt) !== dayKey(message.createdAt);
                        return (
                          <Fragment key={message.id}>
                            {showDay && (
                              <div className="flex items-center gap-3 py-3">
                                <span className="h-px flex-1 bg-line" aria-hidden="true" />
                                <span className="rounded-full border border-line bg-surface px-2.5 py-0.5 text-[10px] font-semibold text-ink-muted">
                                  {dayLabel(message.createdAt)}
                                </span>
                                <span className="h-px flex-1 bg-line" aria-hidden="true" />
                              </div>
                            )}
                            <div className={`flex gap-2 ${own ? 'justify-end' : 'justify-start'}`}>
                              {!own && (
                                <span
                                  className="mt-5 grid size-7 shrink-0 place-items-center rounded-full bg-primary-100 text-[11px] font-bold uppercase text-primary-600 dark:text-primary-300"
                                  aria-hidden="true"
                                >
                                  {counterpartyLabel.charAt(0)}
                                </span>
                              )}
                              <div className={`max-w-[78%] ${own ? 'items-end' : 'items-start'}`}>
                                <div
                                  className={`whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${own
                                      ? 'rounded-br-md bg-primary-600 text-white'
                                      : 'rounded-bl-md border border-line bg-subtle text-ink'
                                    }`}
                                >
                                  {message.body}
                                </div>
                                <div
                                  className={`mt-1 flex items-center gap-1 text-[10px] text-ink-muted ${own ? 'justify-end' : ''
                                    }`}
                                >
                                  <time className="tabular">{clockLabel(message.createdAt)}</time>
                                  {own &&
                                    (message.readAt ? (
                                      <>
                                        <CheckCheck
                                          className="size-3 text-emerald-600"
                                          aria-hidden="true"
                                        />
                                        <span>Đã xem</span>
                                      </>
                                    ) : (
                                      <>
                                        <Check className="size-3" aria-hidden="true" />
                                        <span>Đã gửi</span>
                                      </>
                                    ))}
                                </div>
                              </div>
                            </div>
                          </Fragment>
                        );
                      })
                    )}
                  </div>

                  {error && (
                    <p className="mx-4 mt-3 rounded-xl border border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                      {error}
                    </p>
                  )}

                  {readOnly ? (
                    <div className="border-t border-line bg-subtle px-4 py-4 text-center text-xs text-ink-secondary">
                      {activeThread?.status === 'CLOSED'
                        ? 'Hội thoại đã đóng vì xe đã bán — bạn vẫn xem lại được toàn bộ lịch sử.'
                        : 'Chế độ quản trị: hội thoại chỉ đọc để kiểm duyệt.'}
                    </div>
                  ) : (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void send();
                      }}
                      className="border-t border-line p-3"
                    >
                      <label className="sr-only" htmlFor="chat-body">
                        Nội dung tin nhắn
                      </label>
                      <div className="flex items-end gap-2 rounded-xl border border-line bg-canvas p-2 focus-within:border-primary-600">
                        <textarea
                          id="chat-body"
                          rows={2}
                          value={draft}
                          onChange={(event) => setDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.shiftKey) {
                              event.preventDefault();
                              void send();
                            }
                          }}
                          maxLength={MAX_BODY}
                          placeholder="Nhập tin nhắn… (Enter để gửi, Shift+Enter xuống dòng)"
                          className="max-h-32 min-h-10 flex-1 resize-none bg-transparent px-1 py-1 text-sm text-ink outline-none placeholder:text-ink-muted"
                        />
                        <button
                          type="submit"
                          disabled={!draft.trim()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-50"
                        >
                          <Send className="size-4" aria-hidden="true" />
                          Gửi
                        </button>
                      </div>
                      <div className="mt-1 flex items-center justify-between px-1">
                        <p className="text-[10px] text-ink-muted">
                          Tối đa {MAX_BODY} ký tự · không chia sẻ thông tin thanh toán trong chat.
                        </p>
                        <span className={`tabular text-[10px] font-semibold ${counterClass}`}>
                          {draft.length}/{MAX_BODY}
                        </span>
                      </div>
                    </form>
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
