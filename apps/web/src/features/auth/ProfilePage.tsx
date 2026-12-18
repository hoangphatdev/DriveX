import {
  BadgeCheck,
  CircleAlert,
  KeyRound,
  Loader2,
  MapPin,
  Save,
  Store,
  UserRound,
} from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactElement } from 'react';
import { Link, Navigate } from 'react-router';
import type { CurrentUserDto } from '@drivex/shared';
import { AppHeader } from '../../components/layout/AppHeader';
import { useCatalogBootstrap } from '../catalog/use-catalog-bootstrap';
import { ApiError, apiPatch } from '../../lib/api-client';
import { useAuth } from './auth-context';

const inputClass =
  'w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition focus:border-primary-600 focus:ring-2 focus:ring-primary-100';
const labelClass = 'mb-1.5 block text-xs font-semibold text-ink-secondary';

const ROLE_LABELS = {
  BUYER: 'Người mua',
  INDIVIDUAL_SELLER: 'Người bán cá nhân',
  DEALER: 'Đại lý / Showroom',
  ADMIN: 'Quản trị viên',
} as const;

interface Feedback {
  tone: 'success' | 'error';
  message: string;
}

function toFeedback(cause: unknown): Feedback {
  if (cause instanceof ApiError) {
    return { tone: 'error', message: `${cause.message} (${cause.code})` };
  }

  return { tone: 'error', message: 'Không thể kết nối máy chủ. Vui lòng thử lại.' };
}

export function ProfilePage(): ReactElement {
  const { user, loading, refreshUser } = useAuth();
  const { catalog } = useCatalogBootstrap();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [provinceId, setProvinceId] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<Feedback | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<Feedback | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }

    setFullName(user.fullName);
    setPhone(user.phone);
    setProvinceId(user.province?.id ?? '');
  }, [user]);

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas">
        <Loader2 className="size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSavingProfile(true);
    setProfileFeedback(null);

    try {
      await apiPatch<CurrentUserDto>('/me', {
        fullName: fullName.trim(),
        phone: phone.replace(/[\s.-]/g, ''),
        ...(provinceId ? { provinceId } : {}),
      });
      await refreshUser();
      setProfileFeedback({ tone: 'success', message: 'Đã cập nhật hồ sơ cá nhân.' });
    } catch (cause) {
      setProfileFeedback(toFeedback(cause));
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setPasswordFeedback(null);

    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ tone: 'error', message: 'Mật khẩu xác nhận không khớp.' });
      return;
    }

    setSavingPassword(true);

    try {
      await apiPatch('/me/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({
        tone: 'success',
        message: 'Đã đổi mật khẩu. Các phiên đăng nhập khác đã bị thu hồi.',
      });
    } catch (cause) {
      setPasswordFeedback(toFeedback(cause));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <header className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-600 dark:text-primary-300">
                <UserRound className="size-7" aria-hidden="true" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-ink">{user.fullName}</h1>
                  <span className="rounded-full bg-primary-50 px-3 py-0.5 text-xs font-semibold text-primary-600 dark:text-primary-300">
                    {ROLE_LABELS[user.role]}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-ink-secondary">{user.email}</p>
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <BadgeCheck className="size-3.5 text-emerald-600" aria-hidden="true" />
                    Tài khoản đang hoạt động
                  </span>
                  {user.province && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-accent-600 dark:text-sky-300" aria-hidden="true" />
                      {user.province.name}
                    </span>
                  )}
                  {user.sellerProfile && (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                      <Store className="size-3.5 text-accent-600 dark:text-sky-300" aria-hidden="true" />
                      {user.sellerProfile.showroomName ??
                        user.sellerProfile.storefrontSlug}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {user.sellerProfile && (
              <Link
                to={`/sellers/${user.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary-100 bg-primary-50 px-4 py-2.5 text-sm font-semibold text-primary-600 dark:text-primary-300 transition hover:bg-primary-100"
              >
                <Store className="size-4" aria-hidden="true" />
                Xem cửa hàng công khai
              </Link>
            )}
          </div>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <UserRound className="size-5 text-primary-600 dark:text-primary-300" aria-hidden="true" />
              Hồ sơ cá nhân
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Cập nhật tên hiển thị, số điện thoại và tỉnh thành.
            </p>

            {profileFeedback && (
              <p
                role="status"
                className={`mt-4 flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm ${
                  profileFeedback.tone === 'success'
                    ? 'border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                    : 'border border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {profileFeedback.tone === 'error' ? (
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <BadgeCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                )}
                {profileFeedback.message}
              </p>
            )}

            <form className="mt-4 space-y-4" onSubmit={(event) => void handleProfileSubmit(event)}>
              <div>
                <label className={labelClass} htmlFor="profile-name">
                  Họ và tên
                </label>
                <input
                  id="profile-name"
                  className={inputClass}
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="profile-phone">
                  Số điện thoại
                </label>
                <input
                  id="profile-phone"
                  className={inputClass}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  inputMode="tel"
                  required
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="profile-province">
                  Tỉnh / Thành phố
                </label>
                <select
                  id="profile-province"
                  className={inputClass}
                  value={provinceId}
                  onChange={(event) => setProvinceId(event.target.value)}
                >
                  <option value="">Chưa chọn</option>
                  {catalog?.provinces.map((province) => (
                    <option key={province.id} value={province.id}>
                      {province.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-60"
              >
                {savingProfile ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                Lưu thay đổi
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
              <KeyRound className="size-5 text-primary-600 dark:text-primary-300" aria-hidden="true" />
              Đổi mật khẩu
            </h2>
            <p className="mt-1 text-sm text-ink-secondary">
              Cần xác nhận mật khẩu hiện tại. Mật khẩu mới tối thiểu 8 ký tự.
            </p>

            {passwordFeedback && (
              <p
                role="status"
                className={`mt-4 flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm ${
                  passwordFeedback.tone === 'success'
                    ? 'border border-emerald-200 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                    : 'border border-red-200 bg-red-50 text-red-800'
                }`}
              >
                {passwordFeedback.tone === 'error' ? (
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <BadgeCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                )}
                {passwordFeedback.message}
              </p>
            )}

            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => void handlePasswordSubmit(event)}
            >
              <div>
                <label className={labelClass} htmlFor="current-password">
                  Mật khẩu hiện tại
                </label>
                <input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  className={inputClass}
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="new-password">
                  Mật khẩu mới
                </label>
                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  className={inputClass}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="confirm-password">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  className={inputClass}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  minLength={8}
                  maxLength={72}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary-100 bg-primary-50 px-4 py-2.5 text-sm font-semibold text-primary-600 dark:text-primary-300 transition hover:bg-primary-100 disabled:opacity-60"
              >
                {savingPassword ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <KeyRound className="size-4" aria-hidden="true" />
                )}
                Cập nhật mật khẩu
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
