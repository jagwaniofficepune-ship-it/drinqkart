import { useId, useMemo, useState } from 'react'

const ChecklistIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <linearGradient id={`${uid}-board`} x1="20" y1="16" x2="90" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFB04D" />
          <stop offset="50%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id={`${uid}-board-edge`} x1="20" y1="90" x2="90" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9A3412" />
          <stop offset="100%" stopColor="#7C2D12" />
        </linearGradient>
        <linearGradient id={`${uid}-paper`} x1="30" y1="26" x2="84" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={`${uid}-clip`} x1="42" y1="12" x2="72" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="45%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id={`${uid}-check`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
        <linearGradient id={`${uid}-pencil`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#7C2D12" floodOpacity="0.28" />
        </filter>
        <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.18" />
        </filter>
      </defs>
      <ellipse cx="57" cy="109" rx="34" ry="6" fill="#0F172A" opacity="0.14" />
      <g filter={`url(#${uid}-shadow)`}>
        <rect x="22" y="22" width="68" height="86" rx="14" fill={`url(#${uid}-board-edge)`} />
        <rect x="22" y="18" width="68" height="84" rx="14" fill={`url(#${uid}-board)`} />
        <rect x="23" y="19" width="66" height="82" rx="13" stroke="white" strokeOpacity="0.4" strokeWidth="1.5" />
      </g>
      <g filter={`url(#${uid}-soft)`}>
        <rect x="29" y="27" width="54" height="67" rx="7" fill={`url(#${uid}-paper)`} />
        <rect x="30" y="28" width="52" height="65" rx="6" stroke="white" strokeOpacity="0.8" strokeWidth="1" />
      </g>
      <g filter={`url(#${uid}-soft)`}>
        <rect x="40" y="11" width="32" height="19" rx="6" fill={`url(#${uid}-clip)`} />
        <rect x="41" y="12" width="30" height="17" rx="5" stroke="white" strokeOpacity="0.65" strokeWidth="1" />
        <rect x="49" y="16" width="14" height="4.5" rx="2.25" fill="#334155" />
      </g>
      {[
        { y: 40, delay: '0ms' },
        { y: 56, delay: '70ms' },
        { y: 72, delay: '140ms' },
      ].map((row, idx) => (
        <g key={idx}>
          <path
            d={`M35 ${row.y + 4} L39.5 ${row.y + 8.5} L48 ${row.y - 1}`}
            stroke={`url(#${uid}-check)`}
            strokeWidth="4.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="icon-transition"
            style={{
              transformOrigin: `41px ${row.y + 4}px`,
              transform: isHovered ? 'scale(1.18)' : 'scale(1)',
              transitionDelay: row.delay,
            }}
          />
          <rect x="54" y={row.y + 1.5} width="22" height="4.5" rx="2.25" fill="#CBD5E1" />
        </g>
      ))}
      <g className={`icon-transition ${isHovered ? 'pencil-active' : ''}`} filter={`url(#${uid}-soft)`}>
        <g transform="translate(86, 60) rotate(38)">
          <rect x="-5" y="-26" width="10" height="9" rx="3" fill="#F472B6" />
          <rect x="-5" y="-18" width="10" height="4.5" fill="#CBD5E1" />
          <rect x="-5" y="-13.5" width="10" height="30" fill={`url(#${uid}-pencil)`} />
          <rect x="-2" y="-13.5" width="3" height="30" fill="white" opacity="0.35" />
          <polygon points="-5,16.5 5,16.5 0,27" fill="#FDE68A" />
          <polygon points="-1.8,23.2 1.8,23.2 0,27" fill="#1E293B" />
        </g>
      </g>
    </svg>
  );
};

const HRIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <radialGradient id={`${uid}-skin`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FED7AA" />
          <stop offset="65%" stopColor="#E5A982" />
          <stop offset="100%" stopColor="#B87A56" />
        </radialGradient>
        <linearGradient id={`${uid}-hair`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3B3468" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
        <linearGradient id={`${uid}-white-shirt`} x1="20" y1="62" x2="60" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={`${uid}-teal-shirt`} x1="48" y1="58" x2="96" y2="106" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="55%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
        <radialGradient id={`${uid}-gold`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.22" />
        </filter>
      </defs>
      <ellipse cx="60" cy="107" rx="38" ry="6.5" fill="#0F172A" opacity="0.14" />
      <g
        className="icon-transition"
        style={{ transform: isHovered ? 'translateY(-4px) translateX(-2px)' : 'translateY(0)' }}
        filter={`url(#${uid}-shadow)`}
      >
        <path d="M22 96 C22 76, 34 68, 46 68 C58 68, 66 76, 66 96 C66 100, 62 102, 44 102 C26 102, 22 100, 22 96 Z" fill={`url(#${uid}-white-shirt)`} />
        <path d="M39 68 L45 81 L51 68" fill="#94A3B8" opacity="0.45" />
        <rect x="40" y="59" width="10" height="12" rx="5" fill={`url(#${uid}-skin)`} />
        <circle cx="45" cy="46" r="14.5" fill={`url(#${uid}-skin)`} />
        <path d="M30.5 45 C30.5 34, 37 29, 45 29 C53 29, 59.5 34, 59.5 45 C56 39, 51 37, 45 37 C39 37, 34 39, 30.5 45 Z" fill={`url(#${uid}-hair)`} />
        <circle cx="40.5" cy="46" r="1.7" fill="#1E1B4B" />
        <circle cx="49.5" cy="46" r="1.7" fill="#1E1B4B" />
        <path d="M41.5 51.5 Q45 54.5 48.5 51.5" stroke="#7C2D12" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </g>
      <g
        className="icon-transition"
        style={{ transform: isHovered ? 'translateY(-6px)' : 'translateY(0)' }}
        filter={`url(#${uid}-shadow)`}
      >
        <path d="M46 98 C46 74, 58 65, 73 65 C88 65, 99 74, 99 98 C99 103, 94 105, 73 105 C52 105, 46 103, 46 98 Z" fill={`url(#${uid}-teal-shirt)`} />
        <path d="M52 84 C55 73, 64 68, 73 68" stroke="white" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
        <rect x="67" y="54" width="12" height="14" rx="6" fill={`url(#${uid}-skin)`} />
        <circle cx="73" cy="40" r="15.5" fill={`url(#${uid}-skin)`} />
        <path d="M57.5 39 C57.5 27, 65 22, 73 22 C81 22, 88.5 27, 88.5 39 C85 33, 79 30.5, 73 30.5 C67 30.5, 61 33, 57.5 39 Z" fill={`url(#${uid}-hair)`} />
        <circle cx="68" cy="40" r="1.8" fill="#1E1B4B" />
        <circle cx="78" cy="40" r="1.8" fill="#1E1B4B" />
        <path d="M69 46 Q73 49.5 77 46" stroke="#7C2D12" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      </g>
      <g
        className="icon-transition"
        style={{ transformOrigin: '88px 92px', transform: isHovered ? 'scale(1.14) rotate(18deg)' : 'scale(1) rotate(0deg)' }}
        filter={`url(#${uid}-shadow)`}
      >
        <circle cx="88" cy="92" r="14.5" fill={`url(#${uid}-gold)`} />
        <circle cx="88" cy="92" r="13" stroke="#FEF9C3" strokeOpacity="0.7" strokeWidth="1.5" />
        <path d="M88 83.5 L90.6 88.8 L96.5 89.6 L92.2 93.8 L93.2 99.6 L88 96.8 L82.8 99.6 L83.8 93.8 L79.5 89.6 L85.4 88.8 Z" fill="#FFFFFF" />
      </g>
    </svg>
  );
};

const SnacksInventoryIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <linearGradient id={`${uid}-snack`} x1="40" y1="20" x2="72" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="40%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
        <radialGradient id={`${uid}-cookie`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="65%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </radialGradient>
        <linearGradient id={`${uid}-box-left`} x1="24" y1="68" x2="60" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E7C298" />
          <stop offset="100%" stopColor="#B88755" />
        </linearGradient>
        <linearGradient id={`${uid}-box-right`} x1="60" y1="68" x2="96" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B88755" />
          <stop offset="100%" stopColor="#85582C" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#451A03" floodOpacity="0.25" />
        </filter>
      </defs>
      <ellipse cx="60" cy="106" rx="37" ry="7" fill="#0F172A" opacity="0.14" />
      <polygon points="24,68 60,54 96,68 60,82" fill="#6B4423" />
      <g
        className="icon-transition"
        style={{ transform: isHovered ? 'translateY(-8px) rotate(-3deg)' : 'translateY(0)', transformOrigin: '54px 60px' }}
        filter={`url(#${uid}-shadow)`}
      >
        <path d="M40 22 L43 18 L46 22 L49 18 L52 22 L55 18 L58 22 L61 18 L64 22 L67 18 L70 22 L70 26 L40 26 Z" fill="#9F1239" />
        <path d="M40 24 L70 24 L73 74 L37 74 Z" fill={`url(#${uid}-snack)`} />
        <path d="M44 26 L51 26 L50 72 L43 72 Z" fill="white" opacity="0.22" />
        <circle cx="55" cy="48" r="11" fill="#FBBF24" />
        <circle cx="55" cy="48" r="9.5" stroke="#FEF08A" strokeWidth="1.2" />
        <path d="M49 49 Q52 44 55 48 T61 47" stroke="#FFFBEB" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      </g>
      <g
        className="icon-transition"
        style={{ transform: isHovered ? 'translateY(-10px) rotate(12deg)' : 'translateY(0)', transformOrigin: '80px 58px' }}
        filter={`url(#${uid}-shadow)`}
      >
        <circle cx="80" cy="58" r="14" fill={`url(#${uid}-cookie)`} />
        <circle cx="75" cy="54" r="2.2" fill="#451A03" />
        <circle cx="84" cy="53" r="2" fill="#451A03" />
        <circle cx="81" cy="61" r="2.4" fill="#451A03" />
        <circle cx="74" cy="63" r="1.8" fill="#451A03" />
        <circle cx="86" cy="63" r="1.6" fill="#451A03" />
      </g>
      <g filter={`url(#${uid}-shadow)`}>
        <polygon points="24,68 60,82 60,104 24,90" fill={`url(#${uid}-box-left)`} />
        <polygon points="60,82 96,68 96,90 60,104" fill={`url(#${uid}-box-right)`} />
        <polyline points="24,68 60,82 96,68" stroke="#FDE68A" strokeOpacity="0.6" strokeWidth="1.6" fill="none" />
        <g transform="skewY(21)">
          <rect x="29" y="65" width="18" height="11" rx="1.5" fill="#FFFBEB" />
          <rect x="31" y="67.5" width="1.8" height="6" fill="#1E293B" />
          <rect x="34" y="67.5" width="1" height="6" fill="#1E293B" />
          <rect x="36.5" y="67.5" width="2.2" height="6" fill="#1E293B" />
          <rect x="40" y="67.5" width="1.2" height="6" fill="#1E293B" />
          <rect x="42.5" y="67.5" width="2" height="6" fill="#1E293B" />
        </g>
      </g>
    </svg>
  );
};

const PettyCashIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <linearGradient id={`${uid}-note-back`} x1="24" y1="22" x2="92" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
        <linearGradient id={`${uid}-note-front`} x1="18" y1="36" x2="88" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="45%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#166534" />
        </linearGradient>
        <linearGradient id={`${uid}-coin-side`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="40%" stopColor="#FBBF24" />
          <stop offset="75%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <radialGradient id={`${uid}-coin-top`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="60%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="4.5" floodColor="#0F172A" floodOpacity="0.22" />
        </filter>
      </defs>
      <ellipse cx="60" cy="105" rx="40" ry="7" fill="#0F172A" opacity="0.14" />
      <g
        className="icon-transition"
        style={{ transformOrigin: '56px 50px', transform: isHovered ? 'rotate(11deg) translateY(-4px)' : 'rotate(6deg)' }}
        filter={`url(#${uid}-shadow)`}
      >
        <rect x="26" y="24" width="66" height="36" rx="5" fill={`url(#${uid}-note-back)`} />
        <rect x="30" y="28" width="58" height="28" rx="3" stroke="#DCFCE7" strokeOpacity="0.45" strokeWidth="1.5" />
      </g>
      <g
        className="icon-transition"
        style={{ transformOrigin: '52px 58px', transform: isHovered ? 'rotate(-14deg) translateY(-3px)' : 'rotate(-9deg)' }}
        filter={`url(#${uid}-shadow)`}
      >
        <rect x="18" y="38" width="68" height="38" rx="5.5" fill={`url(#${uid}-note-front)`} />
        <rect x="22" y="42" width="60" height="30" rx="3.5" stroke="#ECFDF5" strokeOpacity="0.65" strokeWidth="1.5" />
        <circle cx="52" cy="57" r="11" fill="#14532D" opacity="0.55" />
        <text x="52" y="63" textAnchor="middle" fill="#ECFDF5" fontSize="16" fontWeight="800" fontFamily="system-ui, sans-serif">
          ₹
        </text>
      </g>
      <g
        className="icon-transition"
        style={{ transform: isHovered ? 'translateY(-3px)' : 'translateY(0)' }}
        filter={`url(#${uid}-shadow)`}
      >
        {[86, 77, 68, 59, 50].map((cy, idx) => (
          <g key={idx}>
            <path d={`M64 ${cy} L64 ${cy + 9} A18 6.5 0 0 0 100 ${cy + 9} L100 ${cy} Z`} fill={`url(#${uid}-coin-side)`} />
            <ellipse cx="82" cy={cy} rx="18" ry="6.5" fill={`url(#${uid}-coin-top)`} />
            <ellipse cx="82" cy={cy} rx="14.5" ry="4.6" stroke="#FEF9C3" strokeOpacity="0.65" strokeWidth="1.2" />
          </g>
        ))}
      </g>
      <g
        className="icon-transition"
        style={{ transform: isHovered ? 'translateY(-5px) scale(1.06)' : 'translateY(0)', transformOrigin: '38px 94px' }}
        filter={`url(#${uid}-shadow)`}
      >
        <path d="M22 92 L22 99 A16 6 0 0 0 54 99 L54 92 Z" fill={`url(#${uid}-coin-side)`} />
        <ellipse cx="38" cy="92" rx="16" ry="6" fill={`url(#${uid}-coin-top)`} />
        <ellipse cx="38" cy="92" rx="12.5" ry="4" stroke="#FEF9C3" strokeOpacity="0.7" strokeWidth="1.2" />
      </g>
    </svg>
  );
};

const PurchaseSystemIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <linearGradient id={`${uid}-bag`} x1="26" y1="34" x2="94" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="35%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={`${uid}-handle`} x1="42" y1="14" x2="78" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <radialGradient id={`${uid}-gold`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </radialGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#1E3A8A" floodOpacity="0.28" />
        </filter>
      </defs>
      <ellipse cx="60" cy="107" rx="34" ry="6" fill="#0F172A" opacity="0.14" />
      <g className={isHovered ? 'bag-swing-active' : ''}>
        <path d="M44 42 L44 30 C44 19, 76 19, 76 30 L76 42" stroke={`url(#${uid}-handle)`} strokeWidth="6.5" strokeLinecap="round" fill="none" />
        <path d="M44 40 L44 30 C44 21, 76 21, 76 30 L76 40" stroke="white" strokeOpacity="0.6" strokeWidth="2" strokeLinecap="round" fill="none" />
        <g filter={`url(#${uid}-shadow)`}>
          <path d="M30 38 L90 38 L95 92 C95.6 98.5, 90.5 103, 84 103 L36 103 C29.5 103, 24.4 98.5, 25 92 Z" fill={`url(#${uid}-bag)`} />
          <path d="M31 39 L89 39 L93.5 91 C94 96.5, 89.5 101, 84 101 L36 101 C30.5 101, 26 96.5, 26.5 91 Z" stroke="white" strokeOpacity="0.35" strokeWidth="1.5" />
          <path d="M32 42 L56 42 L42 98 L28 94 Z" fill="white" opacity="0.12" />
          <circle cx="44" cy="46" r="3" fill="#1E1B4B" opacity="0.6" />
          <circle cx="76" cy="46" r="3" fill="#1E1B4B" opacity="0.6" />
        </g>
        <g
          className="icon-transition"
          style={{ transformOrigin: '60px 72px', transform: isHovered ? 'scale(1.14)' : 'scale(1)' }}
          filter={`url(#${uid}-shadow)`}
        >
          <circle cx="60" cy="72" r="18" fill={`url(#${uid}-gold)`} />
          <circle cx="60" cy="72" r="16.2" stroke="#FEF9C3" strokeOpacity="0.75" strokeWidth="1.6" />
          <path d="M52 72.5 L57.5 78 L69 66" stroke="#FFFFFF" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </svg>
  );
};

const MasterSettingsIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  const buildGearPath = (cx, cy, outerR, innerR, teeth) => {
    let d = '';
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i += 1) {
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.32;
      const a3 = a0 + step * 0.68;
      const a4 = a0 + step * 0.78;
      const p = (r, a) => `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
      d += `${i === 0 ? `M${p(innerR, a0)}` : `L${p(innerR, a0)}`}L${p(outerR, a1)}L${p(outerR, a2)}L${p(innerR, a3)}L${p(innerR, a4)}`;
    }
    return `${d}Z`;
  };
  const largeGear = useMemo(() => buildGearPath(50, 68, 34, 26, 8), []);
  const smallGear = useMemo(() => buildGearPath(84, 34, 19, 14, 8), []);
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <linearGradient id={`${uid}-silver`} x1="18" y1="36" x2="82" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="45%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id={`${uid}-gold`} x1="66" y1="16" x2="102" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#1E293B" floodOpacity="0.24" />
        </filter>
      </defs>
      <ellipse cx="52" cy="107" rx="32" ry="6" fill="#0F172A" opacity="0.14" />
      <g
        className="icon-transition"
        style={{ transformOrigin: '50px 68px', transform: isHovered ? 'rotate(90deg)' : 'rotate(0deg)', transitionDuration: '0.85s' }}
        filter={`url(#${uid}-shadow)`}
      >
        <path d={largeGear} fill={`url(#${uid}-silver)`} stroke="white" strokeOpacity="0.6" strokeWidth="1.2" />
        <circle cx="50" cy="68" r="19" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="50" cy="68" r="10" fill="#1E293B" />
      </g>
      <g
        className="icon-transition"
        style={{ transformOrigin: '84px 34px', transform: isHovered ? 'rotate(-135deg)' : 'rotate(0deg)', transitionDuration: '0.85s' }}
        filter={`url(#${uid}-shadow)`}
      >
        <path d={smallGear} fill={`url(#${uid}-gold)`} stroke="#FEF9C3" strokeOpacity="0.7" strokeWidth="1.1" />
        <circle cx="84" cy="34" r="10" fill="#FDE68A" opacity="0.5" />
        <circle cx="84" cy="34" r="5.5" fill="#1E293B" />
      </g>
    </svg>
  );
};

const WhatsappIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <linearGradient id={`${uid}-green`} x1="16" y1="24" x2="78" y2="78" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="45%" stopColor="#22C55E" />
          <stop offset="100%" stopColor="#15803D" />
        </linearGradient>
        <linearGradient id={`${uid}-blue`} x1="42" y1="52" x2="104" y2="102" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="45%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <radialGradient id={`${uid}-red`} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FCA5A5" />
          <stop offset="45%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </radialGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="7" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.22" />
        </filter>
      </defs>
      <ellipse cx="60" cy="107" rx="36" ry="6" fill="#0F172A" opacity="0.14" />
      <g className="icon-transition" style={{ transform: isHovered ? 'translateY(-4px) translateX(-2px)' : 'translateY(0)' }} filter={`url(#${uid}-shadow)`}>
        <path d="M22 46 C22 32, 34 24, 52 24 C70 24, 82 32, 82 46 C82 60, 70 68, 52 68 C47 68, 42 67.2, 38 65.8 L24 75 L28 60 C24 56, 22 51.5, 22 46 Z" fill={`url(#${uid}-green)`} />
        <circle cx="40" cy="46" r="3.6" fill="#FFFFFF" />
        <circle cx="52" cy="46" r="3.6" fill="#FFFFFF" />
        <circle cx="64" cy="46" r="3.6" fill="#FFFFFF" />
      </g>
      <g className="icon-transition" style={{ transform: isHovered ? 'translateY(-2px) translateX(3px)' : 'translateY(0)' }} filter={`url(#${uid}-shadow)`}>
        <path d="M98 73 C98 60, 87 53, 71 53 C55 53, 44 60, 44 73 C44 86, 55 93, 71 93 C75.5 93, 80 92.2, 83.5 91 L96 99 L92.5 85.5 C96 82, 98 78, 98 73 Z" fill={`url(#${uid}-blue)`} />
        <rect x="57" y="67" width="28" height="4.5" rx="2.25" fill="#FFFFFF" />
        <rect x="57" y="75.5" width="20" height="4.5" rx="2.25" fill="#FFFFFF" opacity="0.9" />
      </g>
      <g className={isHovered ? 'badge-bounce-active' : ''} filter={`url(#${uid}-shadow)`}>
        <circle cx="84" cy="26" r="12" fill={`url(#${uid}-red)`} />
        <text x="84" y="31" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="800" fontFamily="system-ui, sans-serif">
          3
        </text>
      </g>
    </svg>
  );
};

const SaleAnalyticsIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <linearGradient id={`${uid}-tile`} x1="16" y1="16" x2="104" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={`${uid}-b1`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={`${uid}-b2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id={`${uid}-b3`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id={`${uid}-b4`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#DB2777" />
        </linearGradient>
        <linearGradient id={`${uid}-arrow`} x1="24" y1="68" x2="94" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.18" />
        </filter>
      </defs>
      <g filter={`url(#${uid}-shadow)`}>
        <rect x="16" y="16" width="88" height="88" rx="20" fill={`url(#${uid}-tile)`} />
        <rect x="17" y="17" width="86" height="86" rx="19" stroke="white" strokeOpacity="0.9" strokeWidth="2" />
      </g>
      {[36, 52, 68, 84].map((y) => (
        <line key={y} x1="24" y1={y} x2="96" y2={y} stroke="#CBD5E1" strokeOpacity="0.55" strokeWidth="1" />
      ))}
      {[
        { x: 26, y: 72, h: 20, fill: `url(#${uid}-b1)`, delay: '0ms' },
        { x: 43, y: 62, h: 30, fill: `url(#${uid}-b2)`, delay: '60ms' },
        { x: 60, y: 50, h: 42, fill: `url(#${uid}-b3)`, delay: '120ms' },
        { x: 77, y: 38, h: 54, fill: `url(#${uid}-b4)`, delay: '180ms' },
      ].map((bar, idx) => (
        <g
          key={idx}
          className="icon-transition"
          style={{ transformOrigin: `${bar.x + 7}px 92px`, transform: isHovered ? 'scaleY(1.1)' : 'scaleY(1)', transitionDelay: bar.delay }}
        >
          <rect x={bar.x} y={bar.y} width="13.5" height={bar.h} rx="3.5" fill={bar.fill} />
        </g>
      ))}
      <g className="icon-transition" style={{ transform: isHovered ? 'translate(3px, -5px)' : 'translate(0, 0)' }}>
        <path d="M28 64 L48 52 L66 42 L88 26" stroke={`url(#${uid}-arrow)`} strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M77 25 L90 24.5 L86.5 36.5" stroke={`url(#${uid}-arrow)`} strokeWidth="4.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="28" cy="64" r="3.5" fill="#FFFBEB" stroke="#EA580C" strokeWidth="2" />
        <circle cx="48" cy="52" r="3.5" fill="#FFFBEB" stroke="#EA580C" strokeWidth="2" />
        <circle cx="66" cy="42" r="3.5" fill="#FFFBEB" stroke="#EA580C" strokeWidth="2" />
      </g>
    </svg>
  );
};

const StockReportsIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  const IsoBox = ({ tx, ty, scale = 1, barcode = false }) => (
    <g transform={`translate(${tx}, ${ty}) scale(${scale})`}>
      <polygon points="0,-16 20,-7 0,2 -20,-7" fill="#F3D5B5" />
      <polygon points="-20,-7 0,2 0,22 -20,13" fill="#D4A373" />
      <polygon points="0,2 20,-7 20,13 0,22" fill="#A97142" />
      <polygon points="-4,-14 4,-10.5 -10,-4 -14,-6" fill="#FFFBEB" opacity="0.55" />
      {barcode && (
        <g transform="translate(-15, 3) skewY(24)">
          <rect x="0" y="0" width="11" height="7" rx="1" fill="#FFFBEB" />
          <rect x="1.5" y="1.5" width="1.2" height="4" fill="#1E293B" />
          <rect x="3.5" y="1.5" width="1.8" height="4" fill="#1E293B" />
          <rect x="6.2" y="1.5" width="1" height="4" fill="#1E293B" />
          <rect x="8.2" y="1.5" width="1.4" height="4" fill="#1E293B" />
        </g>
      )}
    </g>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <linearGradient id={`${uid}-card`} x1="68" y1="16" x2="104" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="6" stdDeviation="4.5" floodColor="#451A03" floodOpacity="0.22" />
        </filter>
      </defs>
      <ellipse cx="58" cy="105" rx="39" ry="7" fill="#0F172A" opacity="0.14" />
      <g className="icon-transition" style={{ transform: isHovered ? 'translateY(2px)' : 'translateY(0)' }} filter={`url(#${uid}-shadow)`}>
        <IsoBox tx={43} ty={78} scale={1.1} barcode />
        <IsoBox tx={43} ty={51} scale={0.78} />
        <IsoBox tx={82} ty={84} scale={0.92} />
      </g>
      <g
        className="icon-transition"
        style={{ transformOrigin: '86px 36px', transform: isHovered ? 'translateY(-7px) rotate(6deg) scale(1.06)' : 'rotate(8deg)' }}
        filter={`url(#${uid}-shadow)`}
      >
        <rect x="68" y="16" width="32" height="38" rx="6" fill={`url(#${uid}-card)`} />
        <rect x="74" y="22" width="16" height="3" rx="1.5" fill="#94A3B8" />
        <rect x="74" y="27" width="10" height="2.5" rx="1.25" fill="#CBD5E1" />
        <rect x="74" y="40" width="4.5" height="9" rx="1.5" fill="#3B82F6" />
        <rect x="81" y="35" width="4.5" height="14" rx="1.5" fill="#10B981" />
        <rect x="88" y="31" width="4.5" height="18" rx="1.5" fill="#F59E0B" />
      </g>
    </svg>
  );
};

const BusinessOverviewIcon = ({ isHovered = false, size = 46 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" className="overflow-visible select-none">
      <defs>
        <linearGradient id={`${uid}-bezel`} x1="16" y1="22" x2="104" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="50%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id={`${uid}-stand`} x1="44" y1="84" x2="76" y2="104" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="55%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.26" />
        </filter>
      </defs>
      <ellipse cx="60" cy="107" rx="36" ry="5.5" fill="#0F172A" opacity="0.16" />
      <path d="M51 84 L69 84 L73 98 L47 98 Z" fill={`url(#${uid}-stand)`} />
      <rect x="38" y="96" width="44" height="6" rx="3" fill={`url(#${uid}-stand)`} />
      <g filter={`url(#${uid}-shadow)`}>
        <rect x="16" y="22" width="88" height="64" rx="11" fill={`url(#${uid}-bezel)`} />
        <rect x="21" y="27" width="78" height="54" rx="7" fill="#0B1120" />
      </g>
      <g className={isHovered ? 'screen-glow-active' : ''}>
        <rect x="27" y="33" width="16" height="4" rx="2" fill="#38BDF8" />
        <rect x="59" y="33" width="14" height="5" rx="2.5" fill="#F97316" />
        <rect x="76" y="33" width="16" height="5" rx="2.5" fill="#10B981" />
        <g className="icon-transition" style={{ transformOrigin: '41px 59px', transform: isHovered ? 'rotate(24deg) scale(1.06)' : 'rotate(0deg)' }}>
          <circle cx="41" cy="59" r="11" stroke="#EC4899" strokeWidth="5.5" strokeDasharray="24 46" />
          <circle cx="41" cy="59" r="11" stroke="#38BDF8" strokeWidth="5.5" strokeDasharray="22 48" strokeDashoffset="-24" />
          <circle cx="41" cy="59" r="11" stroke="#FBBF24" strokeWidth="5.5" strokeDasharray="23 47" strokeDashoffset="-46" />
        </g>
        {[
          { x: 61, y: 62, h: 12, color: '#38BDF8', delay: '0ms' },
          { x: 68.5, y: 56, h: 18, color: '#60A5FA', delay: '50ms' },
          { x: 76, y: 51, h: 23, color: '#818CF8', delay: '100ms' },
          { x: 83.5, y: 45, h: 29, color: '#34D399', delay: '150ms' },
        ].map((b, i) => (
          <rect
            key={i}
            x={b.x}
            y={b.y}
            width="5"
            height={b.h}
            rx="2"
            fill={b.color}
            className="icon-transition"
            style={{ transformOrigin: `${b.x + 2.5}px 74px`, transform: isHovered ? 'scaleY(1.14)' : 'scaleY(1)', transitionDelay: b.delay }}
          />
        ))}
        <path d="M60 58 L70 50 L78 53 L89 41" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
      </g>
    </svg>
  );
};
export const Inner3DIcon = ({ kind = 'dashboard-grid', size = 22 }) => {
  const uid = useId().replace(/:/g, '');

  const SharedDefs = (
    <defs>
      <linearGradient id={`${uid}-blue`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#93C5FD" />
        <stop offset="45%" stopColor="#3B82F6" />
        <stop offset="100%" stopColor="#1D4ED8" />
      </linearGradient>
      <linearGradient id={`${uid}-indigo`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#C4B5FD" />
        <stop offset="45%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#3730A3" />
      </linearGradient>
      <linearGradient id={`${uid}-emerald`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#6EE7B7" />
        <stop offset="45%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
      <linearGradient id={`${uid}-teal`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#5EEAD4" />
        <stop offset="50%" stopColor="#14B8A6" />
        <stop offset="100%" stopColor="#0F766E" />
      </linearGradient>
      <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="48%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id={`${uid}-orange`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FDBA74" />
        <stop offset="45%" stopColor="#F97316" />
        <stop offset="100%" stopColor="#C2410C" />
      </linearGradient>
      <linearGradient id={`${uid}-rose`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FDA4AF" />
        <stop offset="45%" stopColor="#F43F5E" />
        <stop offset="100%" stopColor="#BE123C" />
      </linearGradient>
      <linearGradient id={`${uid}-silver`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="55%" stopColor="#CBD5E1" />
        <stop offset="100%" stopColor="#64748B" />
      </linearGradient>
      <linearGradient id={`${uid}-paper`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E2E8F0" />
      </linearGradient>
      <radialGradient id={`${uid}-skin`} cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FED7AA" />
        <stop offset="65%" stopColor="#E5A982" />
        <stop offset="100%" stopColor="#B87A56" />
      </radialGradient>
      <filter id={`${uid}-sh`} x="-25%" y="-25%" width="150%" height="160%">
        <feDropShadow dx="0" dy="2" stdDeviation="1.4" floodColor="#0F172A" floodOpacity="0.22" />
      </filter>
    </defs>
  );

  const renderArtwork = () => {
    switch (kind) {
      // 4-Tile 3D Bento Dashboard Grid
      case 'dashboard-grid':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="4" y="4" width="12.5" height="12.5" rx="3.5" fill={`url(#${uid}-blue)`} />
            <rect x="19.5" y="4" width="12.5" height="12.5" rx="3.5" fill={`url(#${uid}-orange)`} />
            <rect x="4" y="19.5" width="12.5" height="12.5" rx="3.5" fill={`url(#${uid}-emerald)`} />
            <rect x="19.5" y="19.5" width="12.5" height="12.5" rx="3.5" fill={`url(#${uid}-indigo)`} />
            <rect x="5" y="5" width="10.5" height="3" rx="1.5" fill="white" opacity="0.38" />
            <rect x="20.5" y="5" width="10.5" height="3" rx="1.5" fill="white" opacity="0.38" />
            <rect x="5" y="20.5" width="10.5" height="3" rx="1.5" fill="white" opacity="0.38" />
            <rect x="20.5" y="20.5" width="10.5" height="3" rx="1.5" fill="white" opacity="0.38" />
          </g>
        );

      // Glossy Golden 3D Bell (Announcements / Alerts)
      case 'bell-gold':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <circle cx="18" cy="6.5" r="2.6" fill={`url(#${uid}-orange)`} />
            <path d="M18 7.5 C12.5 7.5 9.5 12 9.5 18.5 L6.5 24 L29.5 24 L26.5 18.5 C26.5 12 23.5 7.5 18 7.5 Z" fill={`url(#${uid}-gold)`} />
            <path d="M13 13 C14 10.5 16 9.5 17.5 9.5" stroke="white" strokeOpacity="0.65" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            <rect x="6" y="23.5" width="24" height="3.2" rx="1.6" fill="#D97706" />
            <circle cx="18" cy="28.5" r="3.4" fill="#92400E" />
            <circle cx="26.5" cy="9.5" r="4.5" fill={`url(#${uid}-rose)`} stroke="white" strokeWidth="1.2" />
          </g>
        );

      // Glossy Green Checkmark Orb (Quick Task / Approval)
      case 'quick-check':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <circle cx="18" cy="19" r="13.5" fill="#047857" />
            <circle cx="18" cy="17.2" r="13.5" fill={`url(#${uid}-emerald)`} />
            <path d="M10.5 11.5 C13 8.5 16 7.2 19 7.2" stroke="white" strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" fill="none" />
            <path d="M12.2 17.8 L16.2 21.8 L24.5 13" stroke="white" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="27.5" cy="8.5" r="5" fill={`url(#${uid}-gold)`} stroke="white" strokeWidth="1" />
            <path d="M27.8 5.6 L25.6 8.8 H27.4 L26.9 11.5 L29.4 8.2 H27.6 Z" fill="white" />
          </g>
        );

      // Layered 3D Master Blueprint Document (Master Work / Templates)
      case 'master-doc':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="9" y="6" width="20" height="25" rx="3.5" fill={`url(#${uid}-indigo)`} />
            <rect x="6" y="4" width="21" height="26" rx="3.5" fill={`url(#${uid}-paper)`} stroke="#CBD5E1" strokeWidth="0.8" />
            <rect x="6" y="4" width="21" height="7" rx="3" fill={`url(#${uid}-blue)`} />
            <rect x="9.5" y="14.5" width="13.5" height="2.4" rx="1.2" fill="#94A3B8" />
            <rect x="9.5" y="19.2" width="10" height="2.4" rx="1.2" fill="#CBD5E1" />
            <rect x="9.5" y="24" width="12" height="2.4" rx="1.2" fill="#CBD5E1" />
            <circle cx="26.5" cy="24.5" r="5.5" fill={`url(#${uid}-gold)`} stroke="white" strokeWidth="1.1" />
            <path d="M26.5 21.6 L27.3 23.3 L29.2 23.6 L27.8 24.9 L28.1 26.8 L26.5 25.9 L24.9 26.8 L25.2 24.9 L23.8 23.6 L25.7 23.3 Z" fill="white" />
          </g>
        );

      // 3D Assign Task Checklist
      case 'assign-list':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="5" y="5" width="26" height="27" rx="5" fill={`url(#${uid}-orange)`} />
            <rect x="7.5" y="8" width="21" height="21.5" rx="3" fill={`url(#${uid}-paper)`} />
            <rect x="12.5" y="3" width="11" height="5.5" rx="2.5" fill={`url(#${uid}-silver)`} />
            <path d="M10.5 14 L12.2 15.8 L15.5 12.2" stroke="#10B981" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="17.5" y="13" width="8.5" height="2.2" rx="1.1" fill="#94A3B8" />
            <path d="M10.5 20.5 L12.2 22.3 L15.5 18.7" stroke="#3B82F6" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="17.5" y="19.5" width="8.5" height="2.2" rx="1.1" fill="#CBD5E1" />
            <circle cx="12.8" cy="26" r="1.7" fill="#F59E0B" />
            <rect x="17.5" y="24.8" width="6.5" height="2.2" rx="1.1" fill="#CBD5E1" />
          </g>
        );

      // 3D Work Records Sheet
      case 'work-folder':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M4 10 C4 7.8 5.8 6 8 6 H14.5 L17.5 9.5 H28 C30.2 9.5 32 11.3 32 13.5 V28 C32 30.2 30.2 32 28 32 H8 C5.8 32 4 30.2 4 28 Z" fill={`url(#${uid}-emerald)`} />
            <rect x="8" y="12.5" width="20" height="14" rx="2" fill={`url(#${uid}-paper)`} />
            <rect x="4" y="16" width="28" height="15" rx="3.5" fill={`url(#${uid}-teal)`} />
            <rect x="5" y="17" width="26" height="2.5" rx="1.2" fill="white" opacity="0.32" />
            <rect x="11" y="22.5" width="14" height="2.6" rx="1.3" fill="white" opacity="0.8" />
          </g>
        );

      // 3D Delegation (Handoff Arrow + Tasks)
      case 'delegation':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="5" y="5" width="21" height="26" rx="4" fill={`url(#${uid}-paper)`} stroke="#CBD5E1" strokeWidth="1" />
            <rect x="8.5" y="10.5" width="11" height="2.5" rx="1.2" fill="#3B82F6" />
            <rect x="8.5" y="16" width="14" height="2.4" rx="1.2" fill="#94A3B8" />
            <rect x="8.5" y="21.5" width="9.5" height="2.4" rx="1.2" fill="#CBD5E1" />
            <circle cx="24.5" cy="22.5" r="8" fill={`url(#${uid}-indigo)`} stroke="white" strokeWidth="1.2" />
            <path d="M21 22.5 H27.5 M24.8 19.5 L28 22.5 L24.8 25.5" stroke="white" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      // 3D All Tasks Stack
      case 'all-tasks':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="10" y="3.5" width="20" height="24" rx="3.5" fill={`url(#${uid}-orange)`} opacity="0.9" />
            <rect x="7" y="6.5" width="20" height="24" rx="3.5" fill={`url(#${uid}-indigo)`} opacity="0.92" />
            <rect x="4.5" y="9.5" width="20.5" height="22.5" rx="3.5" fill={`url(#${uid}-paper)`} stroke="#CBD5E1" strokeWidth="0.9" />
            <path d="M8.5 16 L10.3 17.8 L13.5 14.3" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="15.5" y="15" width="6.5" height="2.3" rx="1.1" fill="#64748B" />
            <path d="M8.5 22.5 L10.3 24.3 L13.5 20.8" stroke="#6366F1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="15.5" y="21.5" width="6.5" height="2.3" rx="1.1" fill="#94A3B8" />
          </g>
        );

      // 3D Tear-Off Calendar (Red/Blue/Teal/Purple variants)
      case 'calendar':
      case 'calendar-day':
      case 'roster':
      case 'holiday': {
        const hdrGrad = kind === 'calendar-day' ? 'blue' : kind === 'roster' ? 'indigo' : kind === 'holiday' ? 'orange' : 'rose';
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="5" y="7" width="26" height="25" rx="5" fill="#CBD5E1" />
            <rect x="5" y="5.5" width="26" height="24.5" rx="5" fill={`url(#${uid}-paper)`} />
            <path d="M5 10.5 C5 7.7 7.2 5.5 10 5.5 H26 C28.8 5.5 31 7.7 31 10.5 V13.5 H5 Z" fill={`url(#${uid}-${hdrGrad})`} />
            <rect x="10.5" y="2.8" width="3.2" height="6" rx="1.6" fill={`url(#${uid}-silver)`} />
            <rect x="22.3" y="2.8" width="3.2" height="6" rx="1.6" fill={`url(#${uid}-silver)`} />
            {kind === 'holiday' ? (
              <g>
                <circle cx="18" cy="21.5" r="4.3" fill={`url(#${uid}-gold)`} />
                <circle cx="18" cy="21.5" r="5.6" stroke="#F59E0B" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="2 2" />
              </g>
            ) : (
              <g>
                <rect x="9.5" y="16.5" width="4.5" height="4" rx="1" fill="#CBD5E1" />
                <rect x="15.8" y="16.5" width="4.5" height="4" rx="1" fill={`url(#${uid}-${hdrGrad})`} />
                <rect x="22" y="16.5" width="4.5" height="4" rx="1" fill="#CBD5E1" />
                <rect x="9.5" y="22.2" width="4.5" height="4" rx="1" fill="#CBD5E1" />
                <rect x="15.8" y="22.2" width="4.5" height="4" rx="1" fill="#CBD5E1" />
                <rect x="22" y="22.2" width="4.5" height="4" rx="1" fill={`url(#${uid}-emerald)`} />
              </g>
            )}
          </g>
        );
      }

      // 3D Working Day Calendar with Green Check Badge
      case 'calendar-check':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="4" y="6" width="24" height="24" rx="4.5" fill={`url(#${uid}-paper)`} stroke="#CBD5E1" strokeWidth="0.9" />
            <path d="M4 10.5 C4 8 6 6 8.5 6 H23.5 C26 6 28 8 28 10.5 V13 H4 Z" fill={`url(#${uid}-teal)`} />
            <rect x="9" y="3.2" width="2.8" height="5.5" rx="1.4" fill={`url(#${uid}-silver)`} />
            <rect x="20" y="3.2" width="2.8" height="5.5" rx="1.4" fill={`url(#${uid}-silver)`} />
            <rect x="8.5" y="16.5" width="4" height="3.5" rx="1" fill="#CBD5E1" />
            <rect x="14" y="16.5" width="4" height="3.5" rx="1" fill="#CBD5E1" />
            <rect x="8.5" y="22" width="4" height="3.5" rx="1" fill="#CBD5E1" />
            <circle cx="25.5" cy="25.5" r="7" fill={`url(#${uid}-emerald)`} stroke="white" strokeWidth="1.2" />
            <path d="M22.3 25.6 L24.6 27.9 L29 23" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      // 3D Rising Bar Chart (MIS Report / Purchase Report / Stock Report)
      case 'mis-chart':
      case 'bar-chart-teal':
      case 'bar-chart-amber':
      case 'fin-report': {
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="4" y="4" width="28" height="28" rx="6.5" fill={`url(#${uid}-paper)`} stroke="#E2E8F0" strokeWidth="1" />
            <rect x="7.5" y="20" width="4.8" height="8" rx="1.6" fill={kind === 'bar-chart-amber' ? `url(#${uid}-orange)` : `url(#${uid}-blue)`} />
            <rect x="14" y="14.5" width="4.8" height="13.5" rx="1.6" fill={kind === 'fin-report' ? `url(#${uid}-emerald)` : `url(#${uid}-teal)`} />
            <rect x="20.5" y="11" width="4.8" height="17" rx="1.6" fill={kind === 'bar-chart-teal' ? `url(#${uid}-indigo)` : `url(#${uid}-gold)`} />
            <path d="M7.5 16.5 L15 11.5 L21 12.5 L27.5 7.5" stroke={kind === 'fin-report' ? '#059669' : '#EA580C'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="27.5" cy="7.5" r="2.2" fill={kind === 'fin-report' ? '#10B981' : '#F97316'} />
          </g>
        );
      }

      // 3D Security / Approval Shield
      case 'approval-shield':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M18 3.5 L30 8 V17.5 C30 24.8 24.6 30.1 18 32.5 C11.4 30.1 6 24.8 6 17.5 V8 Z" fill={`url(#${uid}-emerald)`} />
            <path d="M18 5.8 L27.5 9.4 V17 C27.5 22.8 23.2 27.3 18 29.4 C12.8 27.3 8.5 22.8 8.5 17 V9.4 Z" stroke="white" strokeOpacity="0.4" strokeWidth="1.2" fill="none" />
            <path d="M12.5 17.8 L16.2 21.5 L24 13.5" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      // 3D Settings Sliders / Equalizer
      case 'settings-sliders':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="4" y="4" width="28" height="28" rx="7" fill={`url(#${uid}-silver)`} />
            <rect x="9.5" y="8" width="3" height="20" rx="1.5" fill="#475569" />
            <rect x="16.5" y="8" width="3" height="20" rx="1.5" fill="#475569" />
            <rect x="23.5" y="8" width="3" height="20" rx="1.5" fill="#475569" />
            <circle cx="11" cy="13.5" r="3.8" fill={`url(#${uid}-blue)`} stroke="white" strokeWidth="1.1" />
            <circle cx="18" cy="22.5" r="3.8" fill={`url(#${uid}-orange)`} stroke="white" strokeWidth="1.1" />
            <circle cx="25" cy="15.5" r="3.8" fill={`url(#${uid}-emerald)`} stroke="white" strokeWidth="1.1" />
          </g>
        );

      // 3D Dual Employee Avatars
      case 'employees':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M5 29 C5 22.5 9.5 19.5 14 19.5 C18.5 19.5 22 22.5 22 29 Z" fill={`url(#${uid}-blue)`} />
            <circle cx="13.5" cy="13.5" r="5" fill={`url(#${uid}-skin)`} />
            <path d="M8.8 13 C8.8 9.2 11 7.8 13.5 7.8 C16 7.8 18.2 9.2 18.2 13 C16.5 11.2 11 11.2 8.8 13 Z" fill="#1E1B4B" />
            <path d="M13.5 30.5 C13.5 23 18 19.5 23 19.5 C28 19.5 31.5 23 31.5 30.5 Z" fill={`url(#${uid}-teal)`} />
            <circle cx="22.8" cy="12.5" r="5.3" fill={`url(#${uid}-skin)`} />
            <path d="M17.8 12 C17.8 8 20.1 6.5 22.8 6.5 C25.5 6.5 27.8 8 27.8 12 C26 10 19.8 10 17.8 12 Z" fill="#1E1B4B" />
          </g>
        );

      // 3D Graduation Cap (Employee Learning)
      case 'learning':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M10 17.5 V24 C10 26.8 13.6 28.5 18 28.5 C22.4 28.5 26 26.8 26 24 V17.5 Z" fill={`url(#${uid}-indigo)`} />
            <polygon points="18,6 33,13.5 18,21 3,13.5" fill={`url(#${uid}-blue)`} />
            <polygon points="18,7.2 30.5,13.5 18,16 5.5,13.5" fill="white" opacity="0.22" />
            <line x1="29" y1="15" x2="29" y2="25" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="29" cy="26" r="2.2" fill={`url(#${uid}-gold)`} />
          </g>
        );

      // 3D Glossy Clock (Attendance / Leave Management)
      case 'leave-clock':
      case 'attendance-clock': {
        const ring = kind === 'leave-clock' ? 'orange' : 'blue';
        return (
          <g filter={`url(#${uid}-sh)`}>
            <circle cx="18" cy="18" r="13.5" fill={`url(#${uid}-${ring})`} />
            <circle cx="18" cy="18" r="10.2" fill={`url(#${uid}-paper)`} />
            <path d="M18 11.5 V18 L22.8 20.8" stroke="#1E293B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="18" cy="18" r="1.8" fill={kind === 'leave-clock' ? '#EA580C' : '#2563EB'} />
          </g>
        );
      }

      // 3D Payroll / Cash Note & ₹ Coin
      case 'payroll':
      case 'cash-entry':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="4" y="8" width="24" height="16" rx="3.5" fill={`url(#${uid}-emerald)`} transform="rotate(-7 16 16)" />
            <rect x="6.5" y="10.5" width="19" height="11" rx="2" stroke="#ECFDF5" strokeOpacity="0.6" strokeWidth="1.2" fill="none" transform="rotate(-7 16 16)" />
            <text x="15" y="20.5" textAnchor="middle" fill="white" fontSize="11" fontWeight="900" fontFamily="system-ui, sans-serif">₹</text>
            <circle cx="25.5" cy="24.5" r="7" fill={`url(#${uid}-gold)`} stroke="white" strokeWidth="1.1" />
            <text x="25.5" y="28.2" textAnchor="middle" fill="#78350F" fontSize="9.5" fontWeight="900" fontFamily="system-ui, sans-serif">₹</text>
          </g>
        );

      // 3D Gold Coin Stack (Cash Tally Counter)
      case 'coin-stack':
        return (
          <g filter={`url(#${uid}-sh)`}>
            {[25, 20, 15, 10].map((cy, i) => (
              <g key={i}>
                <path d={`M7 ${cy} V${cy + 4.5} A11 4 0 0 0 29 ${cy + 4.5} V${cy} Z`} fill="#B45309" />
                <ellipse cx="18" cy={cy} rx="11" ry="4" fill={`url(#${uid}-gold)`} />
                <ellipse cx="18" cy={cy} rx="8.2" ry="2.5" stroke="#FEF9C3" strokeOpacity="0.7" strokeWidth="0.9" fill="none" />
              </g>
            ))}
          </g>
        );

      // 3D Bank Audit Building
      case 'bank-audit':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <polygon points="18,4 32,12 4,12" fill={`url(#${uid}-blue)`} />
            <rect x="6" y="12" width="24" height="2.8" rx="1" fill="#1E3A8A" />
            <rect x="8" y="14.8" width="4" height="11.5" rx="1" fill={`url(#${uid}-silver)`} />
            <rect x="16" y="14.8" width="4" height="11.5" rx="1" fill={`url(#${uid}-silver)`} />
            <rect x="24" y="14.8" width="4" height="11.5" rx="1" fill={`url(#${uid}-silver)`} />
            <rect x="4" y="26.5" width="28" height="4.2" rx="1.8" fill={`url(#${uid}-indigo)`} />
          </g>
        );

      // 3D Gold Trophy / Employee Score Medal
      case 'score-star':
      case 'trophy-gold':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M11 8 H25 V16 C25 20.5 22 23.5 18 23.5 C14 23.5 11 20.5 11 16 Z" fill={`url(#${uid}-gold)`} />
            <path d="M11 10 H7 C7 15 9.2 17 11 17" stroke="#D97706" strokeWidth="2.2" fill="none" />
            <path d="M25 10 H29 C29 15 26.8 17 25 17" stroke="#D97706" strokeWidth="2.2" fill="none" />
            <rect x="16" y="23.5" width="4" height="4.5" fill="#B45309" />
            <rect x="11.5" y="27.5" width="13" height="4" rx="1.8" fill={`url(#${uid}-orange)`} />
            <path d="M18 11.2 L19.2 13.7 L22 14.1 L20 16 L20.5 18.7 L18 17.4 L15.5 18.7 L16 16 L14 14.1 L16.8 13.7 Z" fill="white" />
          </g>
        );

      // 3D Form Entry Sheet + Pencil
      case 'form-entry':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="5" y="4.5" width="21" height="27" rx="4" fill={`url(#${uid}-paper)`} stroke="#CBD5E1" strokeWidth="0.9" />
            <rect x="8.5" y="9.5" width="13" height="2.4" rx="1.2" fill="#6366F1" />
            <rect x="8.5" y="14.5" width="10" height="2.2" rx="1.1" fill="#94A3B8" />
            <rect x="8.5" y="19.5" width="12" height="2.2" rx="1.1" fill="#CBD5E1" />
            <g transform="translate(26 20) rotate(36)">
              <rect x="-2.6" y="-9.5" width="5.2" height="16" rx="1.4" fill={`url(#${uid}-gold)`} />
              <rect x="-2.6" y="-11.5" width="5.2" height="3.2" rx="1.2" fill="#F472B6" />
              <polygon points="-2.6,6.5 2.6,6.5 0,11.5" fill="#1E293B" />
            </g>
          </g>
        );

      // 3D Isometric Kraft Box (Master Items / Stock In / Stock Out)
      case 'box-3d':
      case 'receiving-box':
      case 'box-in':
      case 'box-out':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <polygon points="18,4 31,10.5 18,17 5,10.5" fill="#F3D5B5" />
            <polygon points="5,10.5 18,17 18,31.5 5,25" fill="#D4A373" />
            <polygon points="18,17 31,10.5 31,25 18,31.5" fill="#A97142" />
            <polygon points="14.5,6 21.5,9.5 11.5,13.5 8.5,12" fill="#FFFBEB" opacity="0.6" />
            {(kind === 'receiving-box' || kind === 'box-in') && (
              <g>
                <circle cx="26.5" cy="24.5" r="6.8" fill={`url(#${uid}-emerald)`} stroke="white" strokeWidth="1.2" />
                <path d="M26.5 21 V27.5 M23.8 25 L26.5 27.8 L29.2 25" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
            {kind === 'box-out' && (
              <g>
                <circle cx="26.5" cy="24.5" r="6.8" fill={`url(#${uid}-rose)`} stroke="white" strokeWidth="1.2" />
                <path d="M26.5 28 V21.5 M23.8 24 L26.5 21.2 L29.2 24" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            )}
          </g>
        );

      // 3D Stacked Boxes Cluster (Current Stock)
      case 'stock-cubes':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <polygon points="12,14 21,18.5 12,23 3,18.5" fill="#F3D5B5" />
            <polygon points="3,18.5 12,23 12,32 3,27.5" fill="#D4A373" />
            <polygon points="12,23 21,18.5 21,27.5 12,32" fill="#A97142" />
            <polygon points="24,14 33,18.5 24,23 15,18.5" fill="#93C5FD" />
            <polygon points="15,18.5 24,23 24,32 15,27.5" fill="#3B82F6" />
            <polygon points="24,23 33,18.5 33,27.5 24,32" fill="#1D4ED8" />
            <polygon points="18,4 27,8.5 18,13 9,8.5" fill="#FEF08A" />
            <polygon points="9,8.5 18,13 18,22 9,17.5" fill="#F59E0B" />
            <polygon points="18,13 27,8.5 27,17.5 18,22" fill="#B45309" />
          </g>
        );

      // 3D Glossy Red Snack Pouch
      case 'snack-pack':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M9 6 L12 3.5 L15 6 L18 3.5 L21 6 L24 3.5 L27 6 L27 8.5 H9 Z" fill="#9F1239" />
            <path d="M9 7.5 H27 L28.5 28.5 H7.5 Z" fill={`url(#${uid}-rose)`} />
            <path d="M11 9 H14.5 L13.5 27 H10 Z" fill="white" opacity="0.24" />
            <circle cx="18" cy="18.5" r="5.5" fill={`url(#${uid}-gold)`} />
            <path d="M14.5 19 Q16.2 16 18 18.5 T21.5 18" stroke="white" strokeWidth="1.7" strokeLinecap="round" fill="none" />
          </g>
        );

      // 3D Cobalt Shopping Cart (Indent / Pipeline)
      case 'cart-blue':
      case 'pipeline':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M4 7 H8.5 L11.5 22 H27 L30.5 11 H10" fill={kind === 'pipeline' ? `url(#${uid}-teal)` : `url(#${uid}-blue)`} stroke={kind === 'pipeline' ? '#0F766E' : '#1D4ED8'} strokeWidth="1.6" strokeLinejoin="round" />
            <circle cx="13.5" cy="27.5" r="3" fill="#1E293B" />
            <circle cx="13.5" cy="27.5" r="1.2" fill="#CBD5E1" />
            <circle cx="25" cy="27.5" r="3" fill="#1E293B" />
            <circle cx="25" cy="27.5" r="1.2" fill="#CBD5E1" />
          </g>
        );

      // 3D Purchase Order / Invoice / Balance Sheet
      case 'po-invoice':
      case 'balance-sheet':
      case 'po-history':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M6 4.5 H26 V31 L22.5 28.5 L19 31 L16 28.5 L12.5 31 L9.5 28.5 L6 31 Z" fill={`url(#${uid}-paper)`} stroke="#CBD5E1" strokeWidth="0.9" />
            <rect x="6" y="4.5" width="20" height="6.5" rx="2" fill={kind === 'balance-sheet' ? `url(#${uid}-indigo)` : kind === 'po-history' ? `url(#${uid}-orange)` : `url(#${uid}-blue)`} />
            <rect x="9.5" y="14.5" width="13" height="2.2" rx="1.1" fill="#64748B" />
            <rect x="9.5" y="19" width="9" height="2.2" rx="1.1" fill="#94A3B8" />
            <rect x="9.5" y="23.5" width="11" height="2.2" rx="1.1" fill="#10B981" />
            {kind === 'po-history' && (
              <g>
                <circle cx="26.5" cy="24.5" r="6.5" fill={`url(#${uid}-blue)`} stroke="white" strokeWidth="1.2" />
                <path d="M26.5 21.5 V24.5 L28.8 26" stroke="white" strokeWidth="1.8" strokeLinecap="round" fill="none" />
              </g>
            )}
          </g>
        );

      // 3D Delivery Truck (Trader / Transporter)
      case 'trader-truck':
      case 'transporter':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="3" y="9" width="19.5" height="15" rx="3" fill={kind === 'transporter' ? `url(#${uid}-indigo)` : `url(#${uid}-orange)`} />
            <rect x="4" y="10" width="17.5" height="3" rx="1.5" fill="white" opacity="0.28" />
            <path d="M22.5 13.5 H28.5 L33 19 V24 H22.5 Z" fill={`url(#${uid}-blue)`} />
            <path d="M24.5 15.5 H28 L30.6 18.8 H24.5 Z" fill="#E0F2FE" />
            <circle cx="10.5" cy="25.8" r="3.8" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.1" />
            <circle cx="26.5" cy="25.8" r="3.8" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.1" />
          </g>
        );

      // 3D User Security Access Shield
      case 'user-shield':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M4 29 C4 22.5 8.5 19.5 14 19.5 C19.5 19.5 24 22.5 24 29 Z" fill={`url(#${uid}-blue)`} />
            <circle cx="14" cy="12" r="5.8" fill={`url(#${uid}-skin)`} />
            <path d="M8.5 11.5 C8.5 7 11 5.5 14 5.5 C17 5.5 19.5 7 19.5 11.5 C17.5 9.2 10.5 9.2 8.5 11.5 Z" fill="#1E1B4B" />
            <path d="M26 15 L33 17.5 V23 C33 27 30 30 26 31.5 C22 30 19 27 19 23 V17.5 Z" fill={`url(#${uid}-emerald)`} stroke="white" strokeWidth="1" />
            <path d="M23.2 23.2 L25.2 25.2 L29 21" stroke="white" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      // 3D Retail Storefront Awning (Shop / Shop Visit)
      case 'shop-store':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="6" y="13" width="24" height="17.5" rx="2.5" fill={`url(#${uid}-paper)`} stroke="#CBD5E1" strokeWidth="0.9" />
            <rect x="11" y="20" width="6.5" height="10.5" rx="1" fill={`url(#${uid}-blue)`} />
            <rect x="20" y="19.5" width="7" height="6" rx="1.2" fill="#BAE6FD" stroke="#38BDF8" strokeWidth="0.8" />
            <path d="M4 13 L7 5.5 H29 L32 13 C32 15.2 30.2 16.5 28 16.5 C25.8 16.5 24 15.2 24 13 C24 15.2 22.2 16.5 20 16.5 C17.8 16.5 16 15.2 16 13 C16 15.2 14.2 16.5 12 16.5 C9.8 16.5 8 15.2 8 13 C8 15.2 6.2 16.5 4 13 Z" fill={`url(#${uid}-rose)`} />
            <path d="M12.5 5.5 H18.5 L17 13 H10.5 Z" fill="white" opacity="0.72" />
            <path d="M23 5.5 H28 L30.2 13 H24.5 Z" fill="white" opacity="0.72" />
          </g>
        );

      // 3D POS Counter Terminal
      case 'counter-pos':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="5" y="5" width="26" height="18" rx="3.5" fill="#1E293B" />
            <rect x="7.5" y="7.5" width="21" height="13" rx="2" fill={`url(#${uid}-teal)`} />
            <rect x="10" y="10.5" width="10" height="2.4" rx="1.2" fill="white" opacity="0.9" />
            <rect x="10" y="15" width="14" height="2.4" rx="1.2" fill="white" opacity="0.55" />
            <rect x="14.5" y="23" width="7" height="4.5" fill={`url(#${uid}-silver)`} />
            <rect x="8.5" y="26.5" width="19" height="4.5" rx="2" fill={`url(#${uid}-silver)`} />
          </g>
        );

      // 3D Expense Receipt + Rose Coin
      case 'expense-bill':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="5" y="4" width="20" height="26" rx="3.5" fill={`url(#${uid}-paper)`} stroke="#CBD5E1" strokeWidth="0.9" />
            <rect x="8.5" y="8.5" width="13" height="2.5" rx="1.2" fill={`url(#${uid}-rose)`} />
            <rect x="8.5" y="14" width="10" height="2.2" rx="1.1" fill="#94A3B8" />
            <rect x="8.5" y="19" width="12" height="2.2" rx="1.1" fill="#CBD5E1" />
            <circle cx="25.5" cy="24.5" r="7" fill={`url(#${uid}-rose)`} stroke="white" strokeWidth="1.2" />
            <text x="25.5" y="28.2" textAnchor="middle" fill="white" fontSize="9.5" fontWeight="900" fontFamily="system-ui, sans-serif">₹</text>
          </g>
        );

      // 3D Gift Box with Gold Ribbon (Scheme Master / Gift Stock / Master Margin)
      case 'gift-box':
      case 'scheme-gift':
      case 'percent-medal':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="6" y="14" width="24" height="17" rx="3.5" fill={kind === 'scheme-gift' ? `url(#${uid}-indigo)` : kind === 'percent-medal' ? `url(#${uid}-teal)` : `url(#${uid}-rose)`} />
            <rect x="4" y="10" width="28" height="6.5" rx="2.5" fill={kind === 'scheme-gift' ? `url(#${uid}-blue)` : kind === 'percent-medal' ? `url(#${uid}-emerald)` : '#E11D48'} />
            <rect x="15.8" y="10" width="4.4" height="21" fill={`url(#${uid}-gold)`} />
            <ellipse cx="14" cy="7.5" rx="4.5" ry="3" fill={`url(#${uid}-gold)`} transform="rotate(-18 14 7.5)" />
            <ellipse cx="22" cy="7.5" rx="4.5" ry="3" fill={`url(#${uid}-gold)`} transform="rotate(18 22 7.5)" />
            <circle cx="18" cy="9.5" r="2.2" fill="#FEF08A" />
          </g>
        );

      // 3D Scheme Discussion / Feedback Card
      case 'scheme-chat':
      case 'feedback-star':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M4 9 C4 6.2 6.2 4 9 4 H27 C29.8 4 32 6.2 32 9 V22 C32 24.8 29.8 27 27 27 H15 L8 32 V27 H9 C6.2 27 4 24.8 4 22 Z" fill={kind === 'feedback-star' ? `url(#${uid}-orange)` : `url(#${uid}-indigo)`} />
            <path d="M6.5 9.2 C6.5 7.5 7.8 6.2 9.5 6.2 H26.5" stroke="white" strokeOpacity="0.4" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            {kind === 'feedback-star' ? (
              <path d="M18 9.2 L19.8 13 L24 13.6 L21 16.5 L21.7 20.6 L18 18.6 L14.3 20.6 L15 16.5 L12 13.6 L16.2 13 Z" fill={`url(#${uid}-gold)`} />
            ) : (
              <g>
                <circle cx="12" cy="15.5" r="2.2" fill="white" />
                <circle cx="18" cy="15.5" r="2.2" fill="white" />
                <circle cx="24" cy="15.5" r="2.2" fill="white" />
              </g>
            )}
          </g>
        );

      // 3D Help Center / Support Ticket
      case 'help-lifebuoy':
      case 'ticket-all':
      case 'ticket-followup':
      case 'ticket-done':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <circle cx="18" cy="18" r="13.5" fill={kind === 'ticket-done' ? `url(#${uid}-emerald)` : kind === 'ticket-followup' ? `url(#${uid}-orange)` : `url(#${uid}-blue)`} />
            <circle cx="18" cy="18" r="6" fill="white" opacity="0.22" />
            {kind === 'ticket-done' ? (
              <path d="M12.5 18.2 L16.2 22 L23.8 14" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            ) : kind === 'ticket-followup' ? (
              <path d="M18 11.5 V18 L22.5 20.5" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            ) : (
              <text x="18" y="23.5" textAnchor="middle" fill="white" fontSize="16" fontWeight="900" fontFamily="system-ui, sans-serif">?</text>
            )}
          </g>
        );

      // 3D Golden Document Folder
      case 'folder-docs':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M4 9 C4 6.8 5.8 5 8 5 H14 L17 8.5 H28 C30.2 8.5 32 10.3 32 12.5 V27.5 C32 29.7 30.2 31.5 28 31.5 H8 C5.8 31.5 4 29.7 4 27.5 Z" fill="#D97706" />
            <rect x="7" y="10.5" width="22" height="12" rx="2" fill={`url(#${uid}-paper)`} />
            <rect x="4" y="14" width="28" height="17" rx="3.5" fill={`url(#${uid}-gold)`} />
            <rect x="5" y="15.2" width="26" height="2.4" rx="1.2" fill="white" opacity="0.4" />
          </g>
        );

      // 3D Alert / Not Sold Document
      case 'alert-doc':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M18 4 L32 30 H4 Z" fill={`url(#${uid}-gold)`} stroke="#D97706" strokeWidth="1.2" strokeLinejoin="round" />
            <rect x="16.4" y="12.5" width="3.2" height="9.5" rx="1.6" fill="#78350F" />
            <circle cx="18" cy="25.5" r="2" fill="#78350F" />
          </g>
        );

      // 3D WhatsApp Inbox Bubble
      case 'wa-inbox':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M5 17 C5 10 10.8 5.5 18.5 5.5 C26.2 5.5 31.5 10 31.5 17 C31.5 24 26.2 28.5 18.5 28.5 C16.2 28.5 14 28 12.2 27.2 L5.5 31 L7.4 24.5 C5.8 22.4 5 19.8 5 17 Z" fill={`url(#${uid}-emerald)`} />
            <circle cx="13" cy="17" r="2.2" fill="white" />
            <circle cx="18.5" cy="17" r="2.2" fill="white" />
            <circle cx="24" cy="17" r="2.2" fill="white" />
            <circle cx="27.5" cy="8.5" r="4.5" fill={`url(#${uid}-rose)`} stroke="white" strokeWidth="1.1" />
          </g>
        );

      // 3D Megaphone (Broadcast Campaigns)
      case 'megaphone':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <path d="M7 16 L24 7 V27 L7 20 Z" fill={`url(#${uid}-orange)`} />
            <rect x="4" y="14.5" width="4.5" height="7" rx="2" fill={`url(#${uid}-rose)`} />
            <path d="M11 20.5 L13.5 28 H9.8 L8.5 20 Z" fill="#1E293B" />
            <ellipse cx="24.5" cy="17" rx="3.2" ry="10" fill={`url(#${uid}-gold)`} />
            <path d="M29.5 13 C31.5 15 31.5 19 29.5 21" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" fill="none" />
          </g>
        );

      // 3D Paper Plane (Delivery Reports)
      case 'send-plane':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <polygon points="32,5 3,16 14.5,20.5" fill={`url(#${uid}-blue)`} />
            <polygon points="32,5 14.5,20.5 19,31" fill={`url(#${uid}-indigo)`} />
            <polygon points="14.5,20.5 23,24 19,31" fill="#1E3A8A" />
          </g>
        );

      // 3D Robot Head (Bot Rules)
      case 'bot-3d':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <line x1="18" y1="3.5" x2="18" y2="8.5" stroke="#64748B" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="18" cy="4" r="2.2" fill={`url(#${uid}-gold)`} />
            <rect x="5.5" y="9" width="25" height="21" rx="6.5" fill={`url(#${uid}-silver)`} />
            <rect x="9" y="13.5" width="18" height="10.5" rx="3.5" fill="#0F172A" />
            <circle cx="14" cy="18.8" r="2.4" fill="#38BDF8" />
            <circle cx="22" cy="18.8" r="2.4" fill="#38BDF8" />
            <rect x="13.5" y="26.2" width="9" height="1.8" rx="0.9" fill="#475569" />
          </g>
        );

      // 3D Multi-color Donut Chart (Category Split)
      case 'donut-3d':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <circle cx="18" cy="18" r="10.5" fill="none" stroke={`url(#${uid}-rose)`} strokeWidth="7" strokeDasharray="22 48" transform="rotate(-90 18 18)" />
            <circle cx="18" cy="18" r="10.5" fill="none" stroke={`url(#${uid}-blue)`} strokeWidth="7" strokeDasharray="24 46" strokeDashoffset="-22" transform="rotate(-90 18 18)" />
            <circle cx="18" cy="18" r="10.5" fill="none" stroke={`url(#${uid}-emerald)`} strokeWidth="7" strokeDasharray="20 50" strokeDashoffset="-46" transform="rotate(-90 18 18)" />
          </g>
        );

      // 3D Trend Line Tile (Hourly Peak / Req Stock Report)
      case 'trend-line':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="4" y="4" width="28" height="28" rx="6.5" fill={`url(#${uid}-paper)`} stroke="#CBD5E1" strokeWidth="0.9" />
            <path d="M7.5 24.5 L14 18.5 L19.5 21 L27 11.5 L27 27.5 L7.5 27.5 Z" fill="#3B82F6" opacity="0.2" />
            <path d="M7.5 24.5 L14 18.5 L19.5 21 L27 11.5" stroke={`url(#${uid}-blue)`} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <circle cx="27" cy="11.5" r="2.8" fill={`url(#${uid}-emerald)`} stroke="white" strokeWidth="1" />
          </g>
        );

      // 3D Export Sheet (Green Excel/Download)
      case 'export-sheet':
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="6" y="4" width="22" height="27" rx="4" fill={`url(#${uid}-emerald)`} />
            <rect x="9.5" y="9" width="15" height="2.4" rx="1.2" fill="white" opacity="0.85" />
            <rect x="9.5" y="14" width="11" height="2.4" rx="1.2" fill="white" opacity="0.6" />
            <circle cx="25.5" cy="24.5" r="7" fill={`url(#${uid}-blue)`} stroke="white" strokeWidth="1.2" />
            <path d="M25.5 21 V27.5 M22.8 25 L25.5 27.8 L28.2 25" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );

      default:
        return (
          <g filter={`url(#${uid}-sh)`}>
            <rect x="5" y="5" width="26" height="26" rx="7" fill={`url(#${uid}-blue)`} />
            <circle cx="18" cy="18" r="5" fill="white" opacity="0.85" />
          </g>
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none" className="overflow-visible select-none shrink-0">
      {SharedDefs}
      {renderArtwork()}
    </svg>
  );
};
const artwork = {
  checklist: ChecklistIcon, hr: HRIcon, inventory: SnacksInventoryIcon,
  'petty-cash': PettyCashIcon, purchase: PurchaseSystemIcon,
  'master-setting': MasterSettingsIcon, whatsapp: WhatsappIcon,
  'business-overview': BusinessOverviewIcon, 'sale-analytics': SaleAnalyticsIcon,
  'stock-report': StockReportsIcon,
}

export function ModuleIcon({ id, active, size = 44 }) {
  const [hover, setHover] = useState(false)
  const Icon = artwork[id]
  return Icon && (
    <span aria-hidden="true" className="dk-icon" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <Icon size={size} isHovered={active || hover} />
    </span>
  )
}

const kinds = {
  "joining shop": "shop-store",
  "attendance": "calendar-day",
  "users management": "user-shield",
  "overview": "dashboard-grid",
  "procurement": "cart-blue",
  "verification": "approval-shield",
  "live chats": "wa-inbox",
  "broadcast campaign": "megaphone",
  "customer feedback": "feedback-star",
  "assigned complaints": "ticket-followup",
  "complaint resolution": "ticket-done",
  "help center": "ticket-all",
  "gift stock": "scheme-gift",
  "all documents": "folder-docs",
  "add document": "form-entry",
  "renewal tracker": "calendar-check",
  "shared history": "po-history",
  "masters & setup": "settings-sliders",
  "ims liquor": "mis-chart",
  "dashboard": "dashboard-grid",
  "announcements": "bell-gold",
  "quick task": "quick-check",
  "master work": "master-doc",
  "assign task": "assign-list",
  "work records": "work-folder",
  "delegation": "delegation",
  "all tasks": "all-tasks",
  "calendar": "calendar",
  "working day calendar": "calendar-check",
  "mis report": "mis-chart",
  "admin approval": "approval-shield",
  "settings": "settings-sliders",
  "employees": "employees",
  "employee learning": "learning",
  "leave management": "leave-clock",
  "holiday": "holiday",
  "daily attendance": "calendar-day",
  "monthly attendance": "bar-chart-teal",
  "payroll": "payroll",
  "roster": "roster",
  "admin advanced": "settings-sliders",
  "employee score": "score-star",
  "daily entry dashboard logs": "dashboard-grid",
  "form entry": "form-entry",
  "stock ledger": "bar-chart-amber",
  "master items": "box-3d",
  "required snacks": "snack-pack",
  "petty cash form entry": "cash-entry",
  "cash tally counter": "coin-stack",
  "bank audit": "bank-audit",
  "financial reports": "fin-report",
  "purchase report": "mis-chart",
  "indent": "cart-blue",
  "approval": "approval-shield",
  "po": "po-invoice",
  "po history": "po-history",
  "orders pipeline": "pipeline",
  "trader": "trader-truck",
  "transporter": "transporter",
  "receiving": "receiving-box",
  "user & system access": "user-shield",
  "shop": "shop-store",
  "counter": "counter-pos",
  "expenses": "expense-bill",
  "shop visit checklist": "assign-list",
  "scheme master": "scheme-gift",
  "live inbox": "wa-inbox",
  "broadcast campaigns": "megaphone",
  "automated alerts": "bell-gold",
  "store groups": "employees",
  "message templates": "master-doc",
  "delivery reports": "send-plane",
  "bot rules": "bot-3d",
  "scheme discussions": "scheme-chat",
  "feedback": "feedback-star",
  "trader invoices": "trader-truck",
  "shop visit": "shop-store",
  "all tickets": "ticket-all",
  "follow-up": "ticket-followup",
  "completed": "ticket-done",
  "stock in": "box-in",
  "stock out": "box-out",
  "current stock": "stock-cubes",
  "item master": "box-3d",
  "trader master": "trader-truck",
  "document manager": "folder-docs",
  "margin report": "fin-report",
  "master margin": "percent-medal",
  "sales dashboard": "mis-chart",
  "brand-wise sales": "score-star",
  "category split (imfl/cl/mml/beer)": "donut-3d",
  "hourly peak trends": "trend-line",
  "store leaderboard": "trophy-gold",
  "export reports": "export-sheet",
  "stock balance sheet": "balance-sheet",
  "valuation report": "fin-report",
  "brand wise sales": "trend-line",
  "stock balance report": "mis-chart",
  "stock report 2": "bar-chart-teal",
  "not sold stock": "alert-doc",
  "req stock report": "trend-line",
  "bio order dashboard": "dashboard-grid"
}

export function MenuIcon({ label, small }) {
  const kind = kinds[label?.toLowerCase()]
  return (
    <span aria-hidden="true" className={small ? 'dk-badge dk-small' : 'dk-badge'}>
      <Inner3DIcon kind={kind || "master-doc"} size={small ? 17 : 22} />
    </span>
  )
}
