/**
 * Generates crisp, offline-safe SVG studio photos for each car listing angle
 * (Exterior Front 3/4, Exterior Side, Rear 3/4, Interior Cabin, Odometer & Steering).
 */
export function buildCarPhotos(make, model, year, bodyType, accentHex = '#1E3A8A', count = 5) {
  const angles = [
    { label: 'Exterior Front 3/4', bg1: '#E2E8F0', bg2: '#F8FAFC', view: 'front' },
    { label: 'Exterior Side Profile', bg1: '#CBD5E1', bg2: '#F1F5F9', view: 'side' },
    { label: 'Interior & Cockpit', bg1: '#1E293B', bg2: '#334155', view: 'interior', dark: true },
    { label: 'Odometer & Dashboard', bg1: '#0F172A', bg2: '#1E293B', view: 'odo', dark: true },
    { label: 'Rear & Trunk View', bg1: '#DBEAFE', bg2: '#EFF6FF', view: 'rear' },
    { label: 'Engine Bay & Inspection', bg1: '#E2E8F0', bg2: '#F1F5F9', view: 'engine' },
  ];

  const isSuv = ['SUV / Crossover', 'MPV', 'Pickup'].includes(bodyType);

  return angles.slice(0, count).map((angle, idx) => {
    const textColor = angle.dark ? '#F8FAFC' : '#0F172A';
    const subColor = angle.dark ? '#94A3B8' : '#475569';
    const pillBg = angle.dark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)';

    let graphic = '';
    if (angle.view === 'interior') {
      graphic = `
        <rect x="170" y="135" width="300" height="145" rx="22" fill="#0F172A" stroke="#475569" stroke-width="3"/>
        <circle cx="245" cy="205" r="44" fill="none" stroke="#94A3B8" stroke-width="8"/>
        <circle cx="245" cy="205" r="14" fill="#334155"/>
        <rect x="335" y="155" width="110" height="68" rx="10" fill="#1E3A8A" stroke="#60A5FA" stroke-width="2"/>
        <text x="390" y="195" text-anchor="middle" fill="#DBEAFE" font-family="Inter,sans-serif" font-size="13" font-weight="600">DriveX Cabin</text>
      `;
    } else if (angle.view === 'odo') {
      graphic = `
        <circle cx="245" cy="205" r="56" fill="#020617" stroke="#3B82F6" stroke-width="4"/>
        <circle cx="395" cy="205" r="56" fill="#020617" stroke="#3B82F6" stroke-width="4"/>
        <path d="M210 225 A45 45 0 1 1 280 225" fill="none" stroke="#38BDF8" stroke-width="5" stroke-linecap="round"/>
        <path d="M360 225 A45 45 0 1 1 430 225" fill="none" stroke="#10B981" stroke-width="5" stroke-linecap="round"/>
        <rect x="292" y="232" width="56" height="22" rx="6" fill="#1E293B"/>
        <text x="320" y="247" text-anchor="middle" fill="#F8FAFC" font-family="Inter,sans-serif" font-size="11" font-weight="700">ODO OK</text>
      `;
    } else {
      const roofY = isSuv ? 122 : 138;
      const bodyPath = isSuv
        ? `M125 225 L145 170 L215 122 L420 122 L495 168 L518 225 Z`
        : `M115 225 L145 175 L220 138 L395 138 L475 172 L525 225 Z`;
      const windowPath = isSuv
        ? `M225 132 L410 132 L468 168 L175 168 Z`
        : `M230 147 L388 147 L450 172 L175 172 Z`;
      graphic = `
        <ellipse cx="320" cy="264" rx="220" ry="16" fill="rgba(15,23,42,0.14)"/>
        <path d="${bodyPath}" fill="${accentHex}" stroke="#0F172A" stroke-opacity="0.18" stroke-width="2"/>
        <path d="${windowPath}" fill="#BAE6FD" fill-opacity="0.88" stroke="#0F172A" stroke-opacity="0.2" stroke-width="1.5"/>
        <rect x="132" y="195" width="38" height="14" rx="5" fill="#FEF08A"/>
        <rect x="480" y="192" width="30" height="12" rx="4" fill="#EF4444"/>
        <circle cx="205" cy="236" r="34" fill="#0F172A"/>
        <circle cx="205" cy="236" r="19" fill="#CBD5E1"/>
        <circle cx="205" cy="236" r="7" fill="#334155"/>
        <circle cx="438" cy="236" r="34" fill="#0F172A"/>
        <circle cx="438" cy="236" r="19" fill="#CBD5E1"/>
        <circle cx="438" cy="236" r="7" fill="#334155"/>
        <line x1="305" y1="${roofY + 42}" x2="305" y2="225" stroke="rgba(255,255,255,0.28)" stroke-width="2"/>
      `;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="640" height="360">
      <defs>
        <linearGradient id="bg${idx}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${angle.bg1}"/>
          <stop offset="100%" stop-color="${angle.bg2}"/>
        </linearGradient>
      </defs>
      <rect width="640" height="360" fill="url(#bg${idx})"/>
      <rect x="24" y="22" width="176" height="28" rx="14" fill="${pillBg}"/>
      <text x="112" y="40" text-anchor="middle" fill="${textColor}" font-family="Inter,sans-serif" font-size="12" font-weight="600">${angle.label}</text>
      ${graphic}
      <text x="320" y="314" text-anchor="middle" fill="${textColor}" font-family="Inter,sans-serif" font-size="18" font-weight="700">${year} ${make} ${model}</text>
      <text x="320" y="336" text-anchor="middle" fill="${subColor}" font-family="Inter,sans-serif" font-size="12" font-weight="500">${bodyType} • Verified DriveX Photo ${idx + 1}</text>
    </svg>`;

    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  });
}
