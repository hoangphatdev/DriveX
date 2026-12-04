import React from 'react';
import {
  Car,
  Heart,
  Calendar,
  LayoutDashboard,
  ShieldCheck,
  User,
  LogIn,
  PlusCircle,
  Store,
  Database,
  Eye,
} from 'lucide-react';

const DEMO_ROLES = [
  { id: 'guest', label: 'Guest' },
  { id: 'buyer', label: 'Registered Buyer' },
  { id: 'seller', label: 'Seller / Dealer' },
  { id: 'admin', label: 'Platform Admin' },
];

export function Navbar({
  activeRole,
  onSwitchRole,
  currentScreen,
  onNavigate,
  wishlistCount,
  pendingAppointmentsCount,
  pendingModerationCount,
  currentUser,
}) {
  const isBuyerOrGuest = activeRole === 'guest' || activeRole === 'buyer';

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur">
      {/* Prototype Demo Role Switcher Bar */}
      <div className="border-b border-[#E2E8F0] bg-[#0F172A] text-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Eye className="h-3.5 w-3.5 text-sky-400" />
            <span className="font-medium">Prototype Role Switcher:</span>
            <span className="hidden text-slate-400 sm:inline">
              Quickly preview workflows across DriveX MVP actors
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {DEMO_ROLES.map((r) => {
              const active = activeRole === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onSwitchRole(r.id)}
                  className={`rounded-full px-2.5 py-0.5 font-medium transition ${
                    active
                      ? 'bg-[#1D4ED8] text-white shadow-sm'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Navigation Header (COMP-01) */}
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('SCR-01')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1E3A8A] text-white shadow-sm">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-lg font-extrabold tracking-tight text-[#0F172A] leading-none">
                Drive<span className="text-[#1E3A8A]">X</span>
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                Vietnam Used Cars
              </span>
            </div>
          </button>

          <nav className="hidden items-center gap-1 md:flex">
            <button
              type="button"
              onClick={() => onNavigate('SCR-01')}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                currentScreen === 'SCR-01' || currentScreen === 'SCR-02'
                  ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                  : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
              }`}
            >
              Browse Cars
            </button>

            {activeRole === 'buyer' && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('SCR-05', { tab: 'wishlist' })}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    currentScreen === 'SCR-05'
                      ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  <Heart className="h-4 w-4" />
                  Saved & Appointments
                  {wishlistCount > 0 && (
                    <span className="rounded-full bg-[#1E3A8A] px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                      {wishlistCount}
                    </span>
                  )}
                </button>
              </>
            )}

            {activeRole === 'seller' && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('SCR-06')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    currentScreen === 'SCR-06'
                      ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Seller Dashboard
                  {pendingAppointmentsCount > 0 && (
                    <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                      {pendingAppointmentsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('SCR-07', { carId: null })}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    currentScreen === 'SCR-07'
                      ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  <PlusCircle className="h-4 w-4" />
                  Post a Car
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('SCR-03', { sellerId: currentUser.id })}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    currentScreen === 'SCR-03'
                      ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  <Store className="h-4 w-4" />
                  My Storefront
                </button>
              </>
            )}

            {activeRole === 'admin' && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('SCR-08')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    currentScreen === 'SCR-08'
                      ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  Moderation Queue
                  {pendingModerationCount > 0 && (
                    <span className="rounded-full bg-[#1E3A8A] px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                      {pendingModerationCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('SCR-09')}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                    currentScreen === 'SCR-09'
                      ? 'bg-[#EFF6FF] text-[#1E3A8A]'
                      : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                  }`}
                >
                  <Database className="h-4 w-4" />
                  Master Data & Fees
                </button>
              </>
            )}
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {activeRole === 'guest' ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('SCR-04', { mode: 'login' })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] transition hover:bg-slate-50"
              >
                <LogIn className="h-4 w-4 text-[#475569]" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => onNavigate('SCR-04', { mode: 'register' })}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#172554]"
              >
                Register
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              {isBuyerOrGuest && (
                <button
                  type="button"
                  onClick={() => onNavigate('SCR-05', { tab: 'appointments' })}
                  className="hidden items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#475569] transition hover:bg-slate-50 sm:inline-flex md:hidden"
                >
                  <Calendar className="h-4 w-4" />
                  Dashboard
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('SCR-04', { mode: 'profile' })}
                className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-left transition hover:bg-slate-50"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#EFF6FF] text-[#1E3A8A]">
                  <User className="h-4 w-4" />
                </div>
                <div className="hidden sm:block">
                  <div className="text-xs font-semibold text-[#0F172A] leading-tight">
                    {currentUser?.showroomName || currentUser?.name}
                  </div>
                  <div className="text-[11px] font-medium text-[#475569] leading-tight">
                    {currentUser?.role}
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Secondary Nav */}
      <div className="flex items-center gap-2 overflow-x-auto border-t border-[#E2E8F0] bg-slate-50 px-4 py-2 md:hidden">
        <button
          type="button"
          onClick={() => onNavigate('SCR-01')}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
            currentScreen === 'SCR-01' ? 'bg-[#1E3A8A] text-white' : 'bg-white text-[#475569] border border-[#E2E8F0]'
          }`}
        >
          Browse Cars
        </button>
        {activeRole === 'buyer' && (
          <button
            type="button"
            onClick={() => onNavigate('SCR-05', { tab: 'wishlist' })}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
              currentScreen === 'SCR-05' ? 'bg-[#1E3A8A] text-white' : 'bg-white text-[#475569] border border-[#E2E8F0]'
            }`}
          >
            Saved & Appointments ({wishlistCount})
          </button>
        )}
        {activeRole === 'seller' && (
          <>
            <button
              type="button"
              onClick={() => onNavigate('SCR-06')}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                currentScreen === 'SCR-06' ? 'bg-[#1E3A8A] text-white' : 'bg-white text-[#475569] border border-[#E2E8F0]'
              }`}
            >
              Seller Dashboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('SCR-07', { carId: null })}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                currentScreen === 'SCR-07' ? 'bg-[#1E3A8A] text-white' : 'bg-white text-[#475569] border border-[#E2E8F0]'
              }`}
            >
              + Post Car
            </button>
          </>
        )}
        {activeRole === 'admin' && (
          <>
            <button
              type="button"
              onClick={() => onNavigate('SCR-08')}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                currentScreen === 'SCR-08' ? 'bg-[#1E3A8A] text-white' : 'bg-white text-[#475569] border border-[#E2E8F0]'
              }`}
            >
              Moderation ({pendingModerationCount})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('SCR-09')}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                currentScreen === 'SCR-09' ? 'bg-[#1E3A8A] text-white' : 'bg-white text-[#475569] border border-[#E2E8F0]'
              }`}
            >
              Master Data & Fees
            </button>
          </>
        )}
      </div>
    </header>
  );
}
