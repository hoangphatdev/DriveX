/**
 * Compact VND formatting for CarCard previews:
 * e.g. 685,000,000 -> "685 triệu ₫"
 *      1,150,000,000 -> "1,15 tỷ ₫"
 */
export function formatCompactVND(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return '0 ₫';
  if (amount >= 1_000_000_000) {
    const billions = amount / 1_000_000_000;
    const formatted = Number.isInteger(billions)
      ? billions.toString()
      : billions.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
    return `${formatted} tỷ ₫`;
  }
  const millions = Math.round(amount / 1_000_000);
  return `${millions.toLocaleString('vi-VN')} triệu ₫`;
}

/**
 * Full exact VND formatting for Vehicle Detail & On-Road Cost Estimator:
 * e.g. 685000000 -> "685.000.000 ₫"
 */
export function formatFullVND(amount) {
  if (!Number.isFinite(amount)) return '0 ₫';
  return `${Math.round(amount).toLocaleString('vi-VN')} ₫`;
}

export function formatOdo(odo) {
  if (!Number.isFinite(odo)) return '0 km';
  return `${odo.toLocaleString('vi-VN')} km`;
}

export function calculateOnRoadBreakdown(askingPrice, provinceFee) {
  const taxRate = provinceFee?.transferTaxRate ?? 0.02;
  const registrationTax = Math.round(askingPrice * taxRate);
  const licensePlateFee = provinceFee?.licensePlateFee ?? 1_000_000;
  const roadMaintenanceFee = provinceFee?.roadMaintenanceFee ?? 1_560_000;
  const inspectionFee = provinceFee?.inspectionFee ?? 340_000;
  const insuranceFee = provinceFee?.civilInsuranceFee ?? 480_700;
  const totalOnRoad =
    askingPrice +
    registrationTax +
    licensePlateFee +
    roadMaintenanceFee +
    inspectionFee +
    insuranceFee;

  return {
    askingPrice,
    taxRate,
    registrationTax,
    licensePlateFee,
    roadMaintenanceFee,
    inspectionFee,
    insuranceFee,
    totalOnRoad,
  };
}
