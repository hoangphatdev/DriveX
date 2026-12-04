import React, { useState } from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';
import {
  INITIAL_APPOINTMENTS,
  INITIAL_CARS,
  INITIAL_MASTER_DATA,
  INITIAL_SELLERS,
  INITIAL_USERS,
  INITIAL_WISHLIST,
} from './data/mockData';
import { Navbar } from './components/Navbar';
import {
  ReasonModal,
  SoldConfirmModal,
  TestDriveModal,
} from './components/Modals';
import { MarketplaceScreen } from './screens/MarketplaceScreen';
import { VehicleDetailScreen } from './screens/VehicleDetailScreen';
import { SellerStorefrontScreen } from './screens/SellerStorefrontScreen';
import { AuthProfileScreen } from './screens/AuthProfileScreen';
import { BuyerDashboardScreen } from './screens/BuyerDashboardScreen';
import { SellerDashboardScreen } from './screens/SellerDashboardScreen';
import { CarListingFormScreen } from './screens/CarListingFormScreen';
import { AdminModerationScreen } from './screens/AdminModerationScreen';
import { AdminMasterDataScreen } from './screens/AdminMasterDataScreen';

const DEFAULT_FILTERS = {
  keyword: '',
  make: '',
  model: '',
  minPrice: '',
  maxPrice: '',
  minYear: '',
  maxOdo: '',
  bodyType: '',
  province: '',
  transmissions: [],
  fuels: [],
};

export default function App() {
  const [activeRole, setActiveRole] = useState('buyer');
  const [currentScreen, setCurrentScreen] = useState('SCR-01');
  const [screenParams, setScreenParams] = useState({});
  const [returnTarget, setReturnTarget] = useState(null);

  // Domain State
  const [users, setUsers] = useState(INITIAL_USERS);
  const [sellers] = useState(INITIAL_SELLERS);
  const [masterData, setMasterData] = useState(INITIAL_MASTER_DATA);
  const [cars, setCars] = useState(INITIAL_CARS);
  const [wishlist, setWishlist] = useState(INITIAL_WISHLIST);
  const [appointments, setAppointments] = useState(INITIAL_APPOINTMENTS);

  // Search & Filter State
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState('newest');

  // Modals & Notifications
  const [bookingCar, setBookingCar] = useState(null);
  const [soldConfirmCar, setSoldConfirmCar] = useState(null);
  const [reasonModalState, setReasonModalState] = useState(null);
  const [toast, setToast] = useState(null);

  const notify = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  };

  const currentUser =
    activeRole === 'buyer'
      ? users.buyer
      : activeRole === 'seller'
        ? users.seller
        : activeRole === 'admin'
          ? users.admin
          : null;

  const navigate = (screen, params = {}) => {
    setCurrentScreen(screen);
    setScreenParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchRole = (role) => {
    setActiveRole(role);
    setReturnTarget(null);
    if (role === 'guest' || role === 'buyer') {
      navigate('SCR-01');
    } else if (role === 'seller') {
      navigate('SCR-06');
    } else if (role === 'admin') {
      navigate('SCR-08');
    }
    notify(`Switched preview perspective to ${role.toUpperCase()}.`, 'info');
  };

  // Buyer Actions
  const handleToggleWishlist = (carId) => {
    if (activeRole === 'guest') {
      setReturnTarget({ screen: currentScreen, params: screenParams });
      notify('Please sign in or register as a Buyer to save vehicles.', 'info');
      navigate('SCR-04', { mode: 'login' });
      return;
    }
    setWishlist((prev) => {
      const exists = prev.includes(carId);
      notify(
        exists ? 'Removed vehicle from Wishlist.' : 'Saved vehicle to Wishlist.'
      );
      return exists ? prev.filter((id) => id !== carId) : [...prev, carId];
    });
  };

  const handleOpenBooking = (car) => {
    if (car.status === 'Sold') return;
    if (activeRole === 'guest') {
      setReturnTarget({
        screen: 'SCR-02',
        params: { carId: car.id },
      });
      notify(
        'Please sign in or register as a Buyer to book a test drive.',
        'info'
      );
      navigate('SCR-04', { mode: 'login' });
      return;
    }
    setBookingCar(car);
  };

  const handleSubmitBooking = (payload) => {
    const newApt = {
      id: `apt-${Date.now()}`,
      carId: payload.carId,
      buyerId: users.buyer.id,
      buyerName: users.buyer.name,
      buyerPhone: payload.buyerPhone,
      sellerId: payload.sellerId,
      date: payload.date,
      timeSlot: payload.timeSlot,
      note: payload.note,
      status: 'Pending',
      reason: '',
      createdAt: new Date().toISOString().split('T')[0],
    };
    setAppointments((prev) => [newApt, ...prev]);
    setBookingCar(null);
    notify(
      'Test-drive request submitted! Status is Pending seller confirmation.'
    );
  };

  const handleCancelAppointment = (aptId) => {
    setAppointments((prev) =>
      prev.map((a) =>
        a.id === aptId
          ? { ...a, status: 'Cancelled', reason: 'Cancelled by Buyer' }
          : a
      )
    );
    notify('Appointment cancelled.');
  };

  // Seller Actions
  const handleSaveCarListing = (carData) => {
    setCars((prev) => {
      const exists = prev.some((c) => c.id === carData.id);
      return exists
        ? prev.map((c) => (c.id === carData.id ? carData : c))
        : [carData, ...prev];
    });
    notify(
      carData.status === 'Draft'
        ? 'Listing saved as Draft.'
        : 'Listing submitted to Admin Moderation Queue (Pending Approval).'
    );
    navigate('SCR-06');
  };

  const handleChangeCarStatus = (carId, newStatus) => {
    setCars((prev) =>
      prev.map((c) => (c.id === carId ? { ...c, status: newStatus } : c))
    );
    notify(`Vehicle status updated to ${newStatus}.`);
  };

  const handleConfirmMarkSold = () => {
    if (!soldConfirmCar) return;
    const carId = soldConfirmCar.id;
    setCars((prev) =>
      prev.map((c) => (c.id === carId ? { ...c, status: 'Sold' } : c))
    );
    // US-06 Business Rule: Auto-cancel all Pending appointments when vehicle turns Sold
    setAppointments((prev) =>
      prev.map((a) =>
        a.carId === carId && a.status === 'Pending'
          ? {
              ...a,
              status: 'Cancelled',
              reason: 'Vehicle has been sold',
            }
          : a
      )
    );
    setSoldConfirmCar(null);
    notify(
      'Vehicle marked as Sold. Pending test-drive requests were automatically cancelled.'
    );
  };

  const handleConfirmAppointment = (aptId) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === aptId ? { ...a, status: 'Confirmed' } : a))
    );
    notify('Appointment confirmed.');
  };

  const handleCompleteAppointment = (aptId) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === aptId ? { ...a, status: 'Completed' } : a))
    );
    notify('Appointment marked as Completed.');
  };

  // Admin Moderation Actions
  const handleApproveCar = (carId) => {
    setCars((prev) =>
      prev.map((c) =>
        c.id === carId ? { ...c, status: 'Available', rejectionReason: '' } : c
      )
    );
    notify('Listing approved and published as Available on DriveX.');
  };

  // Admin Master Data Actions
  const handleAddMake = (name) => {
    setMasterData((prev) => ({
      ...prev,
      makes: [
        ...prev.makes,
        { id: `mk-${Date.now()}`, name, active: true },
      ],
    }));
    notify(`Added Make "${name}" to Master Data.`);
  };

  const handleToggleMake = (makeId) => {
    setMasterData((prev) => ({
      ...prev,
      makes: prev.makes.map((m) =>
        m.id === makeId ? { ...m, active: !m.active } : m
      ),
    }));
  };

  const handleAddModel = (makeId, name) => {
    setMasterData((prev) => ({
      ...prev,
      models: [
        ...prev.models,
        { id: `md-${Date.now()}`, makeId, name, active: true },
      ],
    }));
    notify(`Added Model "${name}" to Master Data.`);
  };

  const handleToggleModel = (modelId) => {
    setMasterData((prev) => ({
      ...prev,
      models: prev.models.map((m) =>
        m.id === modelId ? { ...m, active: !m.active } : m
      ),
    }));
  };

  const handleUpdateProvinceFee = (provinceId, field, value) => {
    setMasterData((prev) => ({
      ...prev,
      provinces: prev.provinces.map((p) =>
        p.id === provinceId ? { ...p, [field]: value } : p
      ),
    }));
  };

  const handleToggleProvince = (provinceId) => {
    setMasterData((prev) => ({
      ...prev,
      provinces: prev.provinces.map((p) =>
        p.id === provinceId ? { ...p, active: !p.active } : p
      ),
    }));
  };

  const pendingModerationCount = cars.filter(
    (c) => c.status === 'Pending Approval'
  ).length;
  const sellerPendingAppointmentsCount = appointments.filter(
    (a) => a.sellerId === users.seller.id && a.status === 'Pending'
  ).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <Navbar
        activeRole={activeRole}
        onSwitchRole={handleSwitchRole}
        currentScreen={currentScreen}
        onNavigate={navigate}
        wishlistCount={wishlist.length}
        pendingAppointmentsCount={sellerPendingAppointmentsCount}
        pendingModerationCount={pendingModerationCount}
        currentUser={currentUser}
      />

      {/* Toast Banner */}
      {toast && (
        <div className="fixed right-4 bottom-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#0F172A] px-4 py-3 text-xs font-medium text-white shadow-xl">
          {toast.type === 'info' ? (
            <Info className="h-4 w-4 shrink-0 text-sky-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Screen Router */}
      {currentScreen === 'SCR-01' && (
        <MarketplaceScreen
          cars={cars}
          sellers={sellers}
          masterData={masterData}
          filters={filters}
          onFilterChange={setFilters}
          onResetFilters={() => setFilters(DEFAULT_FILTERS)}
          sortBy={sortBy}
          onSortChange={setSortBy}
          wishlist={wishlist}
          onToggleWishlist={handleToggleWishlist}
          onSelectCar={(carId) => navigate('SCR-02', { carId })}
          onOpenStorefront={(sellerId) => navigate('SCR-03', { sellerId })}
        />
      )}

      {currentScreen === 'SCR-02' && (
        <VehicleDetailScreen
          car={cars.find((c) => c.id === screenParams.carId)}
          seller={sellers.find(
            (s) =>
              s.id ===
              cars.find((c) => c.id === screenParams.carId)?.sellerId
          )}
          provinces={masterData.provinces}
          isWishlisted={wishlist.includes(screenParams.carId)}
          onToggleWishlist={handleToggleWishlist}
          onBack={() => navigate('SCR-01')}
          onOpenBooking={handleOpenBooking}
          onOpenStorefront={(sellerId) => navigate('SCR-03', { sellerId })}
        />
      )}

      {currentScreen === 'SCR-03' && (
        <SellerStorefrontScreen
          seller={sellers.find((s) => s.id === screenParams.sellerId)}
          cars={cars}
          wishlist={wishlist}
          onToggleWishlist={handleToggleWishlist}
          onSelectCar={(carId) => navigate('SCR-02', { carId })}
          onBack={() => navigate('SCR-01')}
        />
      )}

      {currentScreen === 'SCR-04' && (
        <AuthProfileScreen
          activeRole={activeRole}
          initialMode={screenParams.mode || 'login'}
          currentUser={currentUser}
          provinces={masterData.provinces}
          onLoginSuccess={(newRole) => {
            setActiveRole(newRole);
            if (returnTarget) {
              navigate(returnTarget.screen, returnTarget.params);
              setReturnTarget(null);
            } else {
              navigate(newRole === 'seller' ? 'SCR-06' : 'SCR-01');
            }
          }}
          onUpdateProfile={(updated) => {
            const key =
              activeRole === 'seller'
                ? 'seller'
                : activeRole === 'admin'
                  ? 'admin'
                  : 'buyer';
            setUsers((prev) => ({
              ...prev,
              [key]: { ...prev[key], ...updated },
            }));
          }}
          onNotify={notify}
        />
      )}

      {currentScreen === 'SCR-05' && (
        <BuyerDashboardScreen
          initialTab={screenParams.tab || 'wishlist'}
          cars={cars}
          sellers={sellers}
          wishlist={wishlist}
          appointments={appointments}
          currentUserId={users.buyer.id}
          onToggleWishlist={handleToggleWishlist}
          onSelectCar={(carId) => navigate('SCR-02', { carId })}
          onOpenStorefront={(sellerId) => navigate('SCR-03', { sellerId })}
          onCancelAppointment={handleCancelAppointment}
        />
      )}

      {currentScreen === 'SCR-06' && (
        <SellerDashboardScreen
          seller={users.seller}
          cars={cars}
          appointments={appointments}
          onPostCar={() => navigate('SCR-07', { carId: null })}
          onEditCar={(carId) => navigate('SCR-07', { carId })}
          onOpenStorefront={(sellerId) => navigate('SCR-03', { sellerId })}
          onSelectCar={(carId) => navigate('SCR-02', { carId })}
          onChangeCarStatus={handleChangeCarStatus}
          onRequestMarkSold={(car) => setSoldConfirmCar(car)}
          onConfirmAppointment={handleConfirmAppointment}
          onRequestDeclineAppointment={(apt) =>
            setReasonModalState({
              mode: 'decline_apt',
              target: apt,
              title: 'Decline Test-Drive Request',
              subtitle: `Provide a brief reason for declining ${apt.buyerName}'s appointment.`,
              confirmLabel: 'Decline Appointment',
              placeholder: 'e.g. Vehicle is undergoing scheduled maintenance on this date.',
            })
          }
          onCompleteAppointment={handleCompleteAppointment}
        />
      )}

      {currentScreen === 'SCR-07' && (
        <CarListingFormScreen
          existingCar={
            screenParams.carId
              ? cars.find((c) => c.id === screenParams.carId)
              : null
          }
          masterData={masterData}
          sellerId={users.seller.id}
          onSaveCar={handleSaveCarListing}
          onCancel={() => navigate('SCR-06')}
        />
      )}

      {currentScreen === 'SCR-08' && (
        <AdminModerationScreen
          cars={cars}
          sellers={sellers}
          onApproveCar={handleApproveCar}
          onRequestRejectCar={(car) =>
            setReasonModalState({
              mode: 'reject_car',
              target: car,
              title: 'Reject Vehicle Listing',
              subtitle: `Provide actionable moderation feedback for "${car.title}".`,
              confirmLabel: 'Reject Listing',
              placeholder:
                'e.g. Missing clear ODO dashboard photo or inconsistent inspection year.',
            })
          }
          onOpenMasterData={() => navigate('SCR-09')}
        />
      )}

      {currentScreen === 'SCR-09' && (
        <AdminMasterDataScreen
          masterData={masterData}
          onAddMake={handleAddMake}
          onToggleMake={handleToggleMake}
          onAddModel={handleAddModel}
          onToggleModel={handleToggleModel}
          onUpdateProvinceFee={handleUpdateProvinceFee}
          onToggleProvince={handleToggleProvince}
          onBackToModeration={() => navigate('SCR-08')}
        />
      )}

      {/* Modals */}
      {bookingCar && (
        <TestDriveModal
          car={bookingCar}
          currentUser={users.buyer}
          existingAppointments={appointments}
          onClose={() => setBookingCar(null)}
          onSubmit={handleSubmitBooking}
        />
      )}

      {soldConfirmCar && (
        <SoldConfirmModal
          car={soldConfirmCar}
          pendingCount={
            appointments.filter(
              (a) => a.carId === soldConfirmCar.id && a.status === 'Pending'
            ).length
          }
          onClose={() => setSoldConfirmCar(null)}
          onConfirm={handleConfirmMarkSold}
        />
      )}

      {reasonModalState && (
        <ReasonModal
          title={reasonModalState.title}
          subtitle={reasonModalState.subtitle}
          confirmLabel={reasonModalState.confirmLabel}
          placeholder={reasonModalState.placeholder}
          onClose={() => setReasonModalState(null)}
          onConfirm={(reason) => {
            if (reasonModalState.mode === 'decline_apt') {
              setAppointments((prev) =>
                prev.map((a) =>
                  a.id === reasonModalState.target.id
                    ? { ...a, status: 'Declined', reason }
                    : a
                )
              );
              notify('Appointment declined with reason.');
            } else if (reasonModalState.mode === 'reject_car') {
              setCars((prev) =>
                prev.map((c) =>
                  c.id === reasonModalState.target.id
                    ? { ...c, status: 'Rejected', rejectionReason: reason }
                    : c
                )
              );
              notify('Listing rejected and feedback sent to Seller.');
            }
            setReasonModalState(null);
          }}
        />
      )}
    </div>
  );
}
