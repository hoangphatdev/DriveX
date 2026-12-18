import {
  Bell,
  CarFront,
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Moon,
  Store,
  Sun,
  UserRound,
} from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import type { ChatThreadDto, UnreadAlertCountDto } from '@drivex/shared';
import { apiGet } from '../../lib/api-client';
import { useAuth } from '../../features/auth/auth-context';
import { useTheme } from '../../app/theme';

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
    ? 'whitespace-nowrap rounded-lg bg-white/10 px-2.5 py-2 text-sm font-semibold text-white transition lg:px-3'
    : 'whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white lg:px-3';
}

function actionNavClass(isActive: boolean): string {
  return isActive
    ? 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-white/15 px-2.5 py-2 text-sm font-semibold text-white transition'
    : 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white';
}

export function AppHeader(): ReactElement {
  const { user, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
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
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between gap-4 rounded-2xl border border-white/10 bg-primary-700 px-3 shadow-[0_1px_2px_rgba(15,23,42,0.16),0_8px_24px_rgba(15,23,42,0.24)] sm:px-4">
        <Link className="flex shrink-0 items-center gap-2.5 pl-1" to="/" aria-label="DriveX home">
          <span className="grid size-8 place-items-center rounded-lg bg-white text-primary-700 shadow-sm">
            <CarFront className="size-[18px]" aria-hidden="true" />
          </span>
          <span className="flex items-baseline gap-2 leading-none">
            <span className="text-[17px] font-bold tracking-tight text-white">DriveX</span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-primary-100 xl:inline">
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
                  className="tabular rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary-700"
                >
                  {unreadChat}
                </span>
              )}
            </NavLink>
          )}
          <NavLink to="/seller" className={({ isActive }) => navClass(isActive)}>
            Bán xe
          </NavLink>
          {user?.role === 'BUYER' && (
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
                  className="tabular inline-flex items-center gap-1 rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary-700"
                >
                  <Bell className="size-2.5" aria-hidden="true" />
                  {unreadAlerts}
                </span>
              )}
            </NavLink>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            title={theme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            {theme === 'dark' ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </button>
          {loading ? (
            <span className="h-8 w-24 animate-pulse rounded-full bg-white/20" aria-hidden="true" />
          ) : user ? (
            <>
              <span className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-slate-200 xl:inline-flex">
                <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                {ROLE_LABELS[user.role]}
              </span>
              {user.role === 'BUYER' && (
                <NavLink
                  to="/buyer"
                  className={({ isActive }) =>
                    `${actionNavClass(isActive)} md:hidden`
                  }
                  aria-label="Xe đã lưu"
                >
                  <Heart className="size-4" aria-hidden="true" />
                </NavLink>
              )}
              {user.role === 'ADMIN' && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) => actionNavClass(isActive)}
                >
                  <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Quản trị</span>
                </NavLink>
              )}
              {isSellerRole(user.role) && (
                <>
                  <NavLink
                    to="/seller"
                    className={({ isActive }) => actionNavClass(isActive)}
                  >
                    <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                    <span className="hidden lg:inline">Kênh bán</span>
                  </NavLink>
                  <NavLink
                    to={`/sellers/${user.id}`}
                    end
                    className={({ isActive }) => actionNavClass(isActive)}
                  >
                    <Store className="size-4 shrink-0" aria-hidden="true" />
                    <span className="hidden xl:inline">Cửa hàng</span>
                  </NavLink>
                </>
              )}
              <NavLink
                to="/profile"
                className={({ isActive }) => actionNavClass(isActive)}
              >
                <UserRound className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden xl:inline max-w-[120px] truncate">{user.fullName}</span>
              </NavLink>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <LogOut className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/auth?mode=register"
                className="hidden rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white sm:inline-flex"
              >
                Tạo tài khoản
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-primary-700 shadow-sm transition hover:bg-primary-50"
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
