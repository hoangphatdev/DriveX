import { Building2, CircleAlert, Loader2, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { useState, type FormEvent, type ReactElement } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';
import { AppHeader } from '../../components/layout/AppHeader';
import { useCatalogBootstrap } from '../catalog/use-catalog-bootstrap';
import { ApiError } from '../../lib/api-client';
import { useAuth, type RegisterInput } from './auth-context';

type Tab = 'login' | 'register';
type RegistrationRole = RegisterInput['role'];

const ROLE_OPTIONS: Array<{ id: RegistrationRole; label: string; hint: string }> = [
  { id: 'BUYER', label: 'Người mua', hint: 'Tìm xe và đặt lịch lái thử' },
  {
    id: 'INDIVIDUAL_SELLER',
    label: 'Người bán cá nhân',
    hint: 'Đăng bán xe của gia đình',
  },
  {
    id: 'DEALER',
    label: 'Đại lý / Showroom',
    hint: 'Quản lý nhiều xe và showroom',
  },
];

const inputClass =
  'w-full rounded-lg border border-line bg-surface px-3 py-2.5 text-sm text-ink outline-none transition focus:border-primary-600 focus:ring-2 focus:ring-primary-100';

const labelClass = 'mb-1.5 block text-xs font-semibold text-ink-secondary';

export function AuthPage(): ReactElement {
  const { user, loading, login, register } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { catalog } = useCatalogBootstrap();

  const [tab, setTab] = useState<Tab>(
    searchParams.get('mode') === 'register' ? 'register' : 'login',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<RegistrationRole>('BUYER');
  const [provinceId, setProvinceId] = useState('');
  const [showroomName, setShowroomName] = useState('');
  const [showroomAddress, setShowroomAddress] = useState('');
  const [bio, setBio] = useState('');

  if (loading) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas">
        <Loader2 className="size-6 animate-spin text-primary-600 dark:text-primary-300" aria-label="Đang tải" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/profile" replace />;
  }

  function switchTab(next: Tab): void {
    setTab(next);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);

    const normalizedPhone = phone.replace(/[\s.-]/g, '');

    if (tab === 'register') {
      if (role === 'DEALER' && (!showroomName.trim() || !showroomAddress.trim())) {
        setError({
          code: 'VALIDATION_ERROR',
          message: 'Vui lòng nhập tên và địa chỉ showroom cho tài khoản đại lý.',
        });
        return;
      }
    }

    setSubmitting(true);

    try {
      if (tab === 'login') {
        await login({ email, password });
      } else {
        await register({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: normalizedPhone,
          password,
          role,
          ...(provinceId ? { provinceId } : {}),
          ...(role === 'BUYER'
            ? {}
            : {
                seller: {
                  ...(role === 'DEALER'
                    ? {
                        sellerType: 'DEALERSHIP' as const,
                        showroomName: showroomName.trim(),
                        showroomAddress: showroomAddress.trim(),
                      }
                    : { sellerType: 'INDIVIDUAL' as const }),
                  ...(bio.trim() ? { bio: bio.trim() } : {}),
                },
              }),
        });
      }

      navigate('/profile', { replace: true });
    } catch (cause) {
      const apiError =
        cause instanceof ApiError
          ? { code: cause.code, message: cause.message }
          : {
              code: 'REQUEST_FAILED',
              message: 'Không thể kết nối máy chủ. Vui lòng thử lại.',
            };
      setError(apiError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <AppHeader />

      <main className="mx-auto w-full max-w-xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary-600 dark:text-primary-300">
              Tài khoản DriveX
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">
              {tab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản mới'}
            </h1>
            <p className="mt-1 text-sm leading-6 text-ink-secondary">
              {tab === 'login'
                ? 'Tiếp tục quản lý tin đăng, lịch lái thử và hồ sơ của bạn.'
                : 'Chọn vai trò phù hợp — bạn có thể đăng bán xe ngay sau khi tạo tài khoản.'}
            </p>
          </div>

          <div className="mb-6 flex rounded-lg bg-subtle p-1" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              onClick={() => switchTab('login')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition ${
                tab === 'login' ? 'bg-surface text-ink shadow-sm' : 'text-ink-secondary'
              }`}
            >
              <LogIn className="size-4" aria-hidden="true" />
              Đăng nhập
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              onClick={() => switchTab('register')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2 text-sm font-semibold transition ${
                tab === 'register' ? 'bg-surface text-ink shadow-sm' : 'text-ink-secondary'
              }`}
            >
              <UserPlus className="size-4" aria-hidden="true" />
              Đăng ký
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800"
            >
              <p className="flex items-start gap-2 font-medium">
                <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                {error.message}
              </p>
              <p className="mt-1 pl-6 font-mono text-[11px] text-red-700 dark:text-red-300/80">{error.code}</p>
            </div>
          )}

          <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
            {tab === 'register' && (
              <>
                <fieldset>
                  <legend className={labelClass}>Vai trò tài khoản *</legend>
                  <div className="grid gap-2">
                    {ROLE_OPTIONS.map((option) => (
                      <label
                        key={option.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm transition ${
                          role === option.id
                            ? 'border-primary-600 dark:border-primary-500 bg-primary-50'
                            : 'border-line text-ink-secondary hover:border-line-strong'
                        }`}
                      >
                        <input
                          type="radio"
                          name="role"
                          className="mt-1 accent-primary-600"
                          checked={role === option.id}
                          onChange={() => setRole(option.id)}
                        />
                        <span>
                          <span className="block font-semibold text-ink">{option.label}</span>
                          <span className="text-xs text-ink-secondary">{option.hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div>
                  <label className={labelClass} htmlFor="fullName">
                    Họ và tên *
                  </label>
                  <input
                    id="fullName"
                    name="name"
                    autoComplete="name"
                    className={inputClass}
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Nguyễn Minh Tuấn"
                    required
                    minLength={2}
                    maxLength={120}
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="phone">
                    Số điện thoại Việt Nam *
                  </label>
                  <input
                    id="phone"
                    name="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    className={inputClass}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="0908 456 789"
                    required
                  />
                  <p className="mt-1 text-[11px] text-ink-muted">
                    Định dạng 0xxxxxxxxx hoặc +84xxxxxxxxx.
                  </p>
                </div>

                {role === 'DEALER' && (
                  <div className="space-y-3 rounded-xl border border-primary-100 bg-primary-50 p-4">
                    <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-primary-700 dark:text-primary-200">
                      <Building2 className="size-4" aria-hidden="true" />
                      Thông tin showroom bắt buộc
                    </p>
                    <input
                      className={inputClass}
                      value={showroomName}
                      onChange={(event) => setShowroomName(event.target.value)}
                      placeholder="Tên showroom *"
                      maxLength={160}
                      required
                    />
                    <input
                      className={inputClass}
                      value={showroomAddress}
                      onChange={(event) => setShowroomAddress(event.target.value)}
                      placeholder="Địa chỉ showroom *"
                      maxLength={500}
                      required
                    />
                    <textarea
                      className={`${inputClass} min-h-20 resize-y`}
                      value={bio}
                      onChange={(event) => setBio(event.target.value)}
                      placeholder="Giới thiệu ngắn về showroom (không bắt buộc)"
                      maxLength={2000}
                    />
                  </div>
                )}

                {role === 'INDIVIDUAL_SELLER' && (
                  <div>
                    <label className={labelClass} htmlFor="bio">
                      Giới thiệu ngắn (không bắt buộc)
                    </label>
                    <textarea
                      id="bio"
                      className={`${inputClass} min-h-20 resize-y`}
                      value={bio}
                      onChange={(event) => setBio(event.target.value)}
                      maxLength={2000}
                    />
                  </div>
                )}

                <div>
                  <label className={labelClass} htmlFor="province">
                    Tỉnh / Thành phố
                  </label>
                  <select
                    id="province"
                    className={inputClass}
                    value={provinceId}
                    onChange={(event) => setProvinceId(event.target.value)}
                  >
                    <option value="">Chọn tỉnh thành</option>
                    {catalog?.provinces.map((province) => (
                      <option key={province.id} value={province.id}>
                        {province.name}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div>
              <label className={labelClass} htmlFor="email">
                Email *
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                className={inputClass}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ban@drivex.vn"
                required
                maxLength={255}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="password">
                Mật khẩu *
              </label>
              <input
                id="password"
                type="password"
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                className={inputClass}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={tab === 'register' ? 'Tối thiểu 8 ký tự' : 'Nhập mật khẩu'}
                required
                minLength={tab === 'register' ? 8 : 1}
                maxLength={72}
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : tab === 'login' ? (
                <LogIn className="size-4" aria-hidden="true" />
              ) : (
                <UserPlus className="size-4" aria-hidden="true" />
              )}
              {tab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
            </button>
          </form>

          <p className="mt-5 flex items-start gap-2 rounded-lg bg-subtle px-3 py-2.5 text-xs leading-5 text-ink-secondary">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
            Mật khẩu được băm bằng Argon2id và phiên đăng nhập dùng cookie HttpOnly.
          </p>
        </div>
      </main>
    </div>
  );
}
