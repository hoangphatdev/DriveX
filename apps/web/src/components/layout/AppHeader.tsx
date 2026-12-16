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
import { Link, NavLink, useNavigate } from 'react-router';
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

function navClass(isActive: boolean): string {
  return isActive
    ? 'whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-semibold text-ink transition hover:bg-black/[0.04] lg:px-3'
    : 'whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-ink-secondary transition hover:bg-black/[0.04] hover:text-ink lg:px-3';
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
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 rounded-2xl border border-black/[0.06] bg-white/70 px-3 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.04)] backdrop-blur-xl sm:px-4">
        <Link className="flex shrink-0 items-center gap-2.5 pl-1" to="/" aria-label="DriveX home">
          <span className="grid size-8 place-items-center rounded-lg bg-primary-600 text-white shadow-sm">
            <CarFront className="size-[18px]" aria-hidden="true" />
          </span>
          <span className="flex items-baseline gap-2 leading-none">
            <span className="text-[17px] font-bold tracking-tight text-ink">DriveX</span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted xl:inline">
              Verified marketplace
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 md:flex">
          <NavLink to="/" end className={({ isActive }) => navClass(isActive)}>
            Mua xe
          </NavLink>
          <NavLink to="/compare" className={({ isActive }) => navClass(isActive)}>
            So sánh xe
          </NavLink>
          {user && user.role !== 'ADMIN' && (
            <NavLink
              to="/chat"
              className={({ isActive }) =>
                `${navClass(isActive)} inline-flex items-center gap-1.5`
              }
            >
              Nhắn tin
              {unreadChat > 0 && (
                <span
                  aria-label={`${unreadChat} tin nhắn chưa đọc`}
                  className="tabular rounded-full bg-primary-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white"
                >
                  {unreadChat}
                </span>
              )}
            </NavLink>
          )}
          <NavLink to="/seller" className={({ isActive }) => navClass(isActive)}>
            Bán xe
          </NavLink>
          {user?.role === 'BUYER' ? (
            <NavLink
              to="/buyer"
              className={({ isActive }) =>
                `${navClass(isActive)} inline-flex items-center gap-1.5`
              }
            >
              Xe đã lưu
              {unreadAlerts > 0 && (
                <span
                  aria-label={`${unreadAlerts} thông báo giảm giá chưa đọc`}
                  className="tabular inline-flex items-center gap-1 rounded-full bg-primary-600 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white"
                >
                  <Bell className="size-2.5" aria-hidden="true" />
                  {unreadAlerts}
                </span>
              )}
            </NavLink>
          ) : (
            <span aria-disabled="true" className="hidden cursor-default whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-ink-muted/70 lg:inline-flex">
              Lịch lái thử
            </span>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          {loading ? (
            <span className="h-8 w-24 animate-pulse rounded-full bg-subtle" aria-hidden="true" />
          ) : user ? (
            <>
              <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-black/[0.06] bg-subtle/70 px-2.5 py-1 text-[11px] font-semibold text-ink-secondary xl:inline-flex">
                <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                {ROLE_LABELS[user.role]}
              </span>
              {user.role === 'BUYER' && (
                <Link
                  to="/buyer"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-2 text-sm font-medium text-ink-secondary transition hover:bg-black/[0.04] hover:text-ink md:hidden"
                  aria-label="Xe đã lưu"
                >
                  <Heart className="size-4" aria-hidden="true" />
                </Link>
              )}
              {user.role === 'ADMIN' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-ink-secondary transition hover:bg-black/[0.04] hover:text-ink"
                >
                  <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Quản trị</span>
                </Link>
              )}
              {isSellerRole(user.role) && (
                <>
                  <Link
                    to="/seller"
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-ink-secondary transition hover:bg-black/[0.04] hover:text-ink"
                  >
                    <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                    <span className="hidden lg:inline">Kênh bán</span>
                  </Link>
                  <Link
                    to={`/sellers/${user.id}`}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-ink-secondary transition hover:bg-black/[0.04] hover:text-ink"
                  >
                    <Store className="size-4 shrink-0" aria-hidden="true" />
                    <span className="hidden xl:inline">Cửa hàng</span>
                  </Link>
                </>
              )}
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-ink-secondary transition hover:bg-black/[0.04] hover:text-ink"
              >
                <UserRound className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline max-w-[120px] truncate">{user.fullName}</span>
              </Link>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-subtle"
              >
                <LogOut className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=register"
                className="hidden rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary transition hover:bg-black/[0.04] hover:text-ink sm:inline-flex"
              >
                Tạo tài khoản
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-ink/90"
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
