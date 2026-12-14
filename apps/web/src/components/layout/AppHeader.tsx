import {
  Bell,
  CarFront,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Store,
  UserRound,
} from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router';
import type { ChatThreadDto, UnreadAlertCountDto } from '@drivex/shared';
import { apiGet } from '../../lib/api-client';
import { useAuth } from '../../features/auth/auth-context';

const ROLE_LABELS = {
  BUYER: 'Người mua',
  INDIVIDUAL_SELLER: 'Người bán cá nhân',
  DEALER: 'Đại lý / Showroom',
  ADMIN: 'Quản trị viên',
} as const;

function isSellerRole(role: string | undefined): boolean {
  return role === 'INDIVIDUAL_SELLER' || role === 'DEALER';
}

export function AppHeader(): ReactElement {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [unreadChat, setUnreadChat] = useState(0);

  useEffect(() => {
    if (user?.role !== 'BUYER') {
      setUnreadAlerts(0);
      return;
    }
    let active = true;
    apiGet<UnreadAlertCountDto>('/notifications/unread-count')
      .then((result) => {
        if (active) setUnreadAlerts(result.count);
      })
      .catch(() => {
        if (active) setUnreadAlerts(0);
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!user || (user.role !== 'BUYER' && user.role !== 'INDIVIDUAL_SELLER' && user.role !== 'DEALER')) {
      setUnreadChat(0);
      return;
    }
    let active = true;
    apiGet<ChatThreadDto[]>('/chat/threads')
      .then((threads) => {
        if (active) setUnreadChat(threads.reduce((sum, thread) => sum + thread.unreadCount, 0));
      })
      .catch(() => {
        if (active) setUnreadChat(0);
      });
    return () => {
      active = false;
    };
  }, [user]);

  async function handleLogout(): Promise<void> {
    navigate('/');
    await logout();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link className="flex items-center gap-2.5" to="/" aria-label="DriveX home">
          <span className="grid size-9 place-items-center rounded-xl bg-primary-600 text-white shadow-sm">
            <CarFront className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-lg font-bold tracking-tight text-ink">DriveX</span>
            <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Verified marketplace
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 text-sm font-medium text-ink-secondary md:flex">
          <Link to="/" className="px-3 py-2 transition hover:text-primary-600">
            Mua xe
          </Link>
          <Link to="/compare" className="px-3 py-2 transition hover:text-primary-600">
            So sánh xe
          </Link>
          {user && user.role !== 'ADMIN' && (
            <Link to="/chat" className="inline-flex items-center gap-1.5 px-3 py-2 transition hover:text-primary-600">
              Nhắn tin
              {unreadChat > 0 && (
                <span aria-label={`${unreadChat} tin nhắn chưa đọc`} className="tabular rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-600">
                  {unreadChat}
                </span>
              )}
            </Link>
          )}
          <Link to="/seller" className="px-3 py-2 transition hover:text-primary-600">
            Bán xe
          </Link>
          {user?.role === 'BUYER' ? (
            <Link to="/buyer" className="inline-flex items-center gap-1.5 px-3 py-2 transition hover:text-primary-600">
              Xe đã lưu
              {unreadAlerts > 0 && (
                <span
                  aria-label={`${unreadAlerts} thông báo giảm giá chưa đọc`}
                  className="tabular inline-flex items-center gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-[11px] font-bold text-primary-600"
                >
                  <Bell className="size-3" aria-hidden="true" />
                  {unreadAlerts}
                </span>
              )}
            </Link>
          ) : (
            <span aria-disabled="true" className="cursor-default px-3 py-2 text-ink-muted">
              Lịch lái thử
            </span>
          )}
        </nav>

        <div className="flex items-center gap-2">
          {loading ? (
            <span className="h-8 w-24 animate-pulse rounded-full bg-subtle" aria-hidden="true" />
          ) : user ? (
            <>
              <span className="hidden items-center gap-1.5 rounded-full border border-primary-100 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-600 sm:inline-flex">
                <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                {ROLE_LABELS[user.role]}
              </span>
              {user.role === 'BUYER' && (
                <Link
                  to="/buyer"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle hover:text-ink"
                >
                  <Heart className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Xe đã lưu</span>
                </Link>
              )}
              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle hover:text-ink"
                >
                  <LayoutDashboard className="size-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Quản trị</span>
                </Link>
              )}
              {isSellerRole(user.role) && (
                <>
                  <Link
                    to="/seller"
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle hover:text-ink"
                  >
                    <LayoutDashboard className="size-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Kênh người bán</span>
                  </Link>
                  <Link
                    to={`/sellers/${user.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle hover:text-ink"
                  >
                    <Store className="size-4" aria-hidden="true" />
                    <span className="hidden lg:inline">Cửa hàng</span>
                  </Link>
                </>
              )}
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle hover:text-ink"
              >
                <UserRound className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">{user.fullName}</span>
                <span className="sm:hidden">Hồ sơ</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle hover:text-ink"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=register"
                className="hidden rounded-lg px-3 py-2 text-sm font-semibold text-ink-secondary transition hover:bg-subtle hover:text-ink sm:inline-flex"
              >
                Tạo tài khoản
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700"
              >
                <LogIn className="size-4" aria-hidden="true" />
                Đăng nhập
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
