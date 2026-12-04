import React, { useState } from 'react';
import { X, Calendar, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { formatFullVND } from '../utils/formatters';

const TIME_SLOTS = ['09:00 - 10:30', '14:00 - 15:30', '16:00 - 17:30'];

/**
 * MODAL-01: Test-Drive Booking Modal (COMP-07)
 */
export function TestDriveModal({
  car,
  currentUser,
  existingAppointments,
  onClose,
  onSubmit,
}) {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [date, setDate] = useState(tomorrow);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  if (!car) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (car.status === 'Sold') {
      setError('This vehicle has been sold and cannot accept new bookings.');
      return;
    }
    if (!date || date < new Date().toISOString().split('T')[0]) {
      setError('Please select a valid future date.');
      return;
    }
    if (!phone.trim() || phone.replace(/\s+/g, '').length < 9) {
      setError('Please provide a valid Vietnam contact phone number.');
      return;
    }
    const isDuplicate = existingAppointments.some(
      (apt) =>
        apt.carId === car.id &&
        apt.buyerId === currentUser.id &&
        apt.date === date &&
        apt.timeSlot === timeSlot &&
        (apt.status === 'Pending' || apt.status === 'Confirmed')
    );
    if (isDuplicate) {
      setError(
        'You already have an active Pending or Confirmed booking for this vehicle at that date and time slot.'
      );
      return;
    }

    onSubmit({
      carId: car.id,
      sellerId: car.sellerId,
      date,
      timeSlot,
      buyerPhone: phone.trim(),
      note: note.trim(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
          <h3 className="text-lg font-bold text-[#0F172A]">
            Book Viewing & Test Drive
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selected Car Summary */}
        <div className="mb-4 flex items-center gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
          <img
            src={car.photos[0]}
            alt={car.title}
            className="h-14 w-20 rounded-md object-cover"
          />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold text-[#0F172A]">
              {car.title}
            </div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-sm font-bold text-[#1E3A8A] tabular-nums">
                {formatFullVND(car.price)}
              </span>
              <StatusBadge status={car.status} />
            </div>
          </div>
        </div>

        {car.status === 'Reserved' && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              This vehicle is currently marked <strong>Reserved</strong>. You can still submit a viewing request as a backup buyer in case the current hold expires.
            </span>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                <Calendar className="h-3.5 w-3.5" />
                Preferred Date *
              </label>
              <input
                type="date"
                value={date}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm tabular-nums focus:border-[#1E3A8A] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#475569]">
                <Clock className="h-3.5 w-3.5" />
                Time Slot *
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#1E3A8A] focus:outline-none"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
              Contact Phone Number (Vietnam) *
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0908 456 789"
              required
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
              Note to Seller (Optional)
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Would like to inspect service history and test drive..."
              className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-[#1E3A8A] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172554]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * MODAL-02: Mandatory Reason Modal (Decline Appointment / Reject Listing)
 */
export function ReasonModal({
  title,
  subtitle,
  confirmLabel,
  placeholder,
  onClose,
  onConfirm,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('A clear reason is required before submitting.');
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-[#0F172A]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#64748B] hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mb-4 text-xs text-[#475569]">{subtitle}</p>
        {error && (
          <div className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm focus:border-rose-600 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/**
 * MODAL-03: Mark Vehicle Sold Confirmation Modal
 */
export function SoldConfirmModal({
  car,
  pendingCount,
  onClose,
  onConfirm,
}) {
  if (!car) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
        <div className="mb-3 flex items-center gap-2.5 text-amber-600">
          <AlertTriangle className="h-5 w-5" />
          <h3 className="text-base font-bold text-[#0F172A]">
            Confirm Vehicle Sold
          </h3>
        </div>
        <p className="mb-3 text-sm text-[#475569]">
          You are about to mark <strong>{car.title}</strong> as{' '}
          <strong>Sold</strong>.
        </p>
        <ul className="mb-5 list-disc space-y-1.5 rounded-lg bg-[#F8FAFC] p-3 pl-7 text-xs text-[#475569]">
          <li>The listing will be removed from public marketplace search immediately.</li>
          <li>Technical specifications and pricing will be locked against edits.</li>
          <li>
            <strong>{pendingCount}</strong> pending test-drive appointment(s) will be{' '}
            <strong>automatically cancelled</strong> with reason{' '}
            <em>&ldquo;Vehicle has been sold&rdquo;</em>.
          </li>
        </ul>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#475569] hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Confirm Mark as Sold
          </button>
        </div>
      </div>
    </div>
  );
}
