import React from 'react';

const LISTING_STYLES = {
  Available: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  Reserved: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
  Sold: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
  'Pending Approval': 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]',
  Rejected: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
  Draft: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]',
};

const APPOINTMENT_STYLES = {
  Pending: 'bg-[#DBEAFE] text-[#1E40AF] border-[#BFDBFE]',
  Confirmed: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  Declined: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
  Completed: 'bg-[#CCFBF1] text-[#115E59] border-[#99F6E4]',
  Cancelled: 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]',
};

const MASTER_STYLES = {
  Active: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
  Inactive: 'bg-[#F1F5F9] text-[#64748B] border-[#CBD5E1]',
};

export function StatusBadge({ status, type = 'listing', className = '' }) {
  const palette =
    type === 'appointment'
      ? APPOINTMENT_STYLES
      : type === 'master'
        ? MASTER_STYLES
        : LISTING_STYLES;

  const classes =
    palette[status] || 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold leading-4 whitespace-nowrap ${classes} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {status}
    </span>
  );
}
