import React, { useState, useEffect } from 'react';
import { Calculator, Info } from 'lucide-react';
import { calculateOnRoadBreakdown, formatFullVND } from '../utils/formatters';

export function OnRoadCalculator({ askingPrice, defaultProvince, provinces }) {
  const activeProvinces = provinces.filter((p) => p.active);
  const [selectedProvinceName, setSelectedProvinceName] = useState(
    defaultProvince || activeProvinces[0]?.name || 'Ho Chi Minh City'
  );

  useEffect(() => {
    if (defaultProvince) {
      setSelectedProvinceName(defaultProvince);
    }
  }, [defaultProvince]);

  const provinceConfig =
    activeProvinces.find((p) => p.name === selectedProvinceName) ||
    activeProvinces[0];

  const breakdown = calculateOnRoadBreakdown(askingPrice, provinceConfig);

  const rows = [
    { label: 'Vehicle Asking Price', value: breakdown.askingPrice },
    {
      label: `Transfer Registration Tax (${(breakdown.taxRate * 100).toFixed(1).replace(/\.0$/, '')}%)`,
      value: breakdown.registrationTax,
    },
    { label: 'Regional License Plate Fee', value: breakdown.licensePlateFee },
    { label: 'Road Maintenance Fee (1 year)', value: breakdown.roadMaintenanceFee },
    { label: 'Vehicle Inspection Fee', value: breakdown.inspectionFee },
    {
      label: 'Mandatory Civil Liability Insurance',
      value: breakdown.insuranceFee,
    },
  ];

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#1E3A8A]">
          <Calculator className="h-4 w-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-[#0F172A]">
            Vietnam On-Road Cost Estimator
          </h3>
          <p className="text-xs text-[#64748B]">
            Calculated dynamically from Admin fee schedule
          </p>
        </div>
      </div>

      <div className="mb-4">
        <label className="mb-1.5 block text-xs font-semibold text-[#475569]">
          Target Registration Province / City
        </label>
        <select
          value={selectedProvinceName}
          onChange={(e) => setSelectedProvinceName(e.target.value)}
          className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
        >
          {activeProvinces.map((p) => (
            <option key={p.id} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2.5 border-t border-[#E2E8F0] pt-3 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#475569]">{row.label}</span>
            <span className="text-xs font-semibold text-[#0F172A] tabular-nums">
              {formatFullVND(row.value)}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center justify-between rounded-lg bg-[#EFF6FF] px-3.5 py-3">
        <span className="text-xs font-bold uppercase tracking-wide text-[#1E3A8A]">
          Estimated Total On-Road
        </span>
        <span className="text-base font-extrabold text-[#1E3A8A] tabular-nums">
          {formatFullVND(breakdown.totalOnRoad)}
        </span>
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-[#64748B]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
        <span>
          Reference estimate only. Final transfer taxes and plate fees are determined by local Vietnamese registration authorities.
        </span>
      </p>
    </div>
  );
}
