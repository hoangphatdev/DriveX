import React, { useState } from 'react';
import { CheckCircle2, Lock, User, Building2 } from 'lucide-react';

/**
 * SCR-04: Authentication (Login / Register) & Personal Profile (FT-01, US-01, US-02)
 */
export function AuthProfileScreen({
  activeRole,
  initialMode = 'login',
  currentUser,
  provinces,
  onLoginSuccess,
  onUpdateProfile,
  onNotify,
}) {
  const [tab, setTab] = useState(
    activeRole === 'guest' ? initialMode : 'profile'
  );

  // Auth form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [regRole, setRegRole] = useState('buyer');
  const [showroomName, setShowroomName] = useState('');
  const [showroomAddress, setShowroomAddress] = useState('');
  const [authError, setAuthError] = useState('');

  // Profile form state
  const [profName, setProfName] = useState(currentUser?.name || '');
  const [profPhone, setProfPhone] = useState(currentUser?.phone || '');
  const [profProvince, setProfProvince] = useState(
    currentUser?.province || 'Ho Chi Minh City'
  );
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [profileMsg, setProfileMsg] = useState('');

  if (activeRole === 'guest') {
    const handleAuthSubmit = (e) => {
      e.preventDefault();
      setAuthError('');

      if (!email.includes('@')) {
        setAuthError('Please enter a valid email address.');
        return;
      }
      if (password.length < 8) {
        setAuthError('Password must be at least 8 characters.');
        return;
      }
      if (tab === 'register') {
        if (!fullName.trim()) {
          setAuthError('Full name is required.');
          return;
        }
        if (phone.replace(/\s+/g, '').length < 9) {
          setAuthError('Please enter a valid Vietnam phone number.');
          return;
        }
        if (
          regRole === 'dealership' &&
          (!showroomName.trim() || !showroomAddress.trim())
        ) {
          setAuthError(
            'Showroom Name and Showroom Address are required for Dealership accounts.'
          );
          return;
        }
      }

      const targetRole =
        tab === 'login'
          ? 'buyer'
          : regRole === 'buyer'
            ? 'buyer'
            : 'seller';
      onLoginSuccess(targetRole);
      onNotify(
        tab === 'login'
          ? 'Signed in successfully as Registered Buyer.'
          : `Account created as ${
              regRole === 'dealership'
                ? 'Dealership / Showroom'
                : regRole === 'individual'
                  ? 'Individual Seller'
                  : 'Registered Buyer'
            }.`
      );
    };

    return (
      <div className="mx-auto max-w-md px-4 py-10">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6 flex rounded-lg bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setAuthError('');
              }}
              className={`flex-1 rounded-md py-2 text-sm font-semibold transition ${
                tab === 'login'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setAuthError('');
              }}
              className={`flex-1 rounded-md py-2 text-sm font-semibold transition ${
                tab === 'register'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-[#475569]'
              }`}
            >
              Create Account
            </button>
          </div>

          {authError && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            {tab === 'register' && (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
                    Account Role *
                  </label>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { id: 'buyer', label: 'Buyer — Browse & book test drives' },
                      {
                        id: 'individual',
                        label: 'Individual Seller — Sell my personal car',
                      },
                      {
                        id: 'dealership',
                        label: 'Dealership / Showroom — Manage multiple cars',
                      },
                    ].map((opt) => (
                      <label
                        key={opt.id}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                          regRole === opt.id
                            ? 'border-[#1E3A8A] bg-[#EFF6FF] text-[#1E3A8A]'
                            : 'border-[#E2E8F0] text-[#475569]'
                        }`}
                      >
                        <input
                          type="radio"
                          name="regRole"
                          checked={regRole === opt.id}
                          onChange={() => setRegRole(opt.id)}
                          className="accent-[#1E3A8A]"
                        />
                        {opt.label}
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Minh Tuan Nguyen"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#475569]">
                    Vietnam Phone Number *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0908 456 789"
                    className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                  />
                </div>

                {regRole === 'dealership' && (
                  <div className="space-y-3 rounded-lg border border-blue-200 bg-[#EFF6FF] p-3">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1E3A8A]">
                      <Building2 className="h-3.5 w-3.5" />
                      Required Dealership Details
                    </div>
                    <input
                      type="text"
                      value={showroomName}
                      onChange={(e) => setShowroomName(e.target.value)}
                      placeholder="Showroom Name *"
                      className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={showroomAddress}
                      onChange={(e) => setShowroomAddress(e.target.value)}
                      placeholder="Showroom Street Address & City *"
                      className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Email Address *
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@drivex.vn"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#475569]">
                Password (min. 8 characters) *
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-[#1E3A8A] py-2.5 text-sm font-semibold text-white hover:bg-[#172554]"
            >
              {tab === 'login' ? 'Sign In to DriveX' : 'Create DriveX Account'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleSaveProfile = (e) => {
    e.preventDefault();
    onUpdateProfile({
      name: profName,
      phone: profPhone,
      province: profProvince,
    });
    setProfileMsg('Profile details saved successfully.');
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    if (!currentPwd || newPwd.length < 8) {
      setProfileMsg(
        'Please confirm your current password and provide a new password (min 8 chars).'
      );
      return;
    }
    setCurrentPwd('');
    setNewPwd('');
    setProfileMsg('Password updated successfully.');
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1E3A8A]">
          <User className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Personal Profile & Security
          </h1>
          <p className="text-sm text-[#475569]">
            Role: <strong>{currentUser?.role}</strong> • {currentUser?.email}
          </p>
        </div>
      </div>

      {profileMsg && (
        <div className="mb-5 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {profileMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
        >
          <h2 className="text-base font-bold text-[#0F172A]">
            Contact Information
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Display Name
            </label>
            <input
              type="text"
              value={profName}
              onChange={(e) => setProfName(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Contact Phone
            </label>
            <input
              type="tel"
              value={profPhone}
              onChange={(e) => setProfPhone(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Province / City
            </label>
            <select
              value={profProvince}
              onChange={(e) => setProfProvince(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
            >
              {provinces
                .filter((p) => p.active)
                .map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name}
                  </option>
                ))}
            </select>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172554]"
          >
            Save Changes
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
            <Lock className="h-4 w-4 text-[#1E3A8A]" />
            Change Password
          </h2>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              Current Password *
            </label>
            <input
              type="password"
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#475569]">
              New Password (min. 8 chars) *
            </label>
            <input
              type="password"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-100"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
