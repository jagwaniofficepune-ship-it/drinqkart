import { useState } from 'react';

const stores = [
  { name: 'Balaji – Akole', region: 'Ahmednagar District', x: 256, y: 96, width: 112,
    note: 'Regional hub serving northern Maharashtra operations.' },
  { name: 'Vishal – Hinjawadi', region: 'Pune West', x: 182, y: 170, width: 132,
    note: 'IT corridor retail flagship with unified SOP compliance.' },
  { name: 'Madhura – Bavdhan', region: 'Pune West', x: 196, y: 208, width: 138,
    note: 'High-volume residential retail outlet in Bavdhan.' },
  { name: 'Friends – Wagholi', region: 'Pune East', x: 384, y: 182, width: 130,
    note: 'Eastern Pune anchor store supporting inventory staging.' },
  { name: 'KHARGHAR – Kharghar, Panvel', region: 'Navi Mumbai / Raigad', x: 132, y: 255, width: 126, label: 'KHARGHAR –', sub: 'Kharghar, Panvel',
    note: 'Premier Mumbai metropolitan retail flagship.' },
];

export default function StoreMap() {
  const [selected, setSelected] = useState(null);
  const toggle = store => setSelected(current => current === store ? null : store);

  return (
    <section className="map-stage" aria-label="Maharashtra Retail Store Network"
      onKeyDown={event => { if (event.key === 'Escape') setSelected(null); }}>
      <svg className="orbit-arcs" viewBox="0 0 240 360" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="arcFade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#c9a34e" stopOpacity="0.06"/>
            <stop offset="100%" stopColor="#c9a34e" stopOpacity="0.65"/>
          </linearGradient>
        </defs>
        <circle cx="215" cy="182" r="142" stroke="url(#arcFade)" strokeWidth="1.35"/>
        <circle cx="220" cy="195" r="112" stroke="url(#arcFade)" strokeWidth="1" strokeOpacity="0.7"/>
      </svg>
      <div className="map-card">
        <svg xmlns="http://www.w3.org/2000/svg" className="map-svg" viewBox="0 0 600 475" role="group" aria-label="Maharashtra store network map">
          <defs>
            <linearGradient id="stateFill" x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#ebe9e2"/>
              <stop offset="48%" stopColor="#f6f3ea"/>
              <stop offset="100%" stopColor="#efeae0"/>
            </linearGradient>
            <radialGradient id="pinGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#e3b647" stopOpacity="0.75"/>
              <stop offset="100%" stopColor="#e3b647" stopOpacity="0"/>
            </radialGradient>
            <filter id="pillShadow" x="-10%" y="-20%" width="120%" height="160%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#3c301c" floodOpacity="0.12"/>
            </filter>
            <linearGradient id="silhouetteFade" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stopColor="#697585" stopOpacity="0.22"/>
              <stop offset="100%" stopColor="#697585" stopOpacity="0"/>
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="600" height="475" rx="14" fill="#fbf9f3"/>
          <path id="maharashtra-outline" d="M96,155 L92,130 L126,116 L146,84 L172,78 L180,44 L208,34 L230,42 L244,78 L272,88 L302,102 L334,104 L356,90 L382,78 L404,90 L438,90 L470,84 L498,84 L526,98 L534,128 L524,154 L544,186 L558,214 L550,242 L524,254 L496,248 L470,232 L442,238 L420,258 L396,264 L376,256 L350,276 L334,302 L314,312 L284,308 L266,326 L246,346 L232,372 L212,386 L186,408 L164,432 L144,430 L135,402 L124,352 L114,298 L104,248 L96,210 Z" fill="url(#stateFill)" stroke="#9a9386" strokeWidth="1.3" strokeLinejoin="round"/>
          <g stroke="#d9d1c2" strokeWidth="0.9" fill="none" opacity="0.78">
            <path d="M126,116 Q180,152 246,110 Q320,148 396,96"/>
            <path d="M104,248 Q190,235 280,220 Q360,204 452,188 Q500,176 524,154"/>
            <path d="M124,352 Q185,305 246,274 Q312,240 376,256"/>
            <path d="M230,42 Q256,145 268,248 Q276,288 284,308"/>
            <path d="M356,90 Q350,180 334,302"/>
            <path d="M438,90 Q456,158 470,232"/>
            <path d="M180,44 Q210,130 176,232 Q156,315 164,432"/>
            <path d="M266,326 Q320,278 396,264"/>
            <path d="M244,78 Q318,162 420,258"/>
          </g>
          <g fill="none" stroke="#d8b058" strokeWidth="1.3" strokeOpacity="0.72">
            <path d="M132,272 Q158,150 256,112"/>
            <path d="M256,112 Q336,120 384,198"/>
            <path d="M132,272 Q154,220 198,224"/>
            <path d="M138,312 Q290,342 384,198"/>
          </g>
          <text x="414" y="149" textAnchor="middle" fill="#7b7468" fontFamily="Inter, sans-serif" fontSize="13.5" fontWeight="500" letterSpacing="4">MAHARASHTRA</text>
          {stores.map(store => (
            <g key={store.name} transform={`translate(${store.x} ${store.y})`}>
              <g className="map-pin-group" role="button" tabIndex={0}
                aria-label={store.name} aria-pressed={selected === store}
                onClick={() => toggle(store)}
                onKeyDown={event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    toggle(store);
                  }
                }}>
                <ellipse cy="30" rx="18" ry="6" fill="url(#pinGlow)" />
                <rect className="pin-pill" x="16" y={store.sub ? -3 : 0} width={store.width}
                  height={store.sub ? 39 : 26} rx="13" fill="#fcfaf4" stroke="#e0d3b6"
                  strokeWidth="1.1" filter="url(#pillShadow)" />
                <text className="pin-label-title" x="28" y={store.sub ? 13 : 17}>{store.label || store.name}</text>
                {store.sub && <text className="pin-label-sub" x="28" y="27">{store.sub}</text>}
                <path d="M0 0 C-8 0 -13 6 -13 13 C-13 22 0 31 0 31 C0 31 13 22 13 13 C13 6 8 0 0 0Z"
                  fill="#d9ab43" stroke="#fffdf7" strokeWidth="1.6" />
                <circle cy="12" r="4.5" fill="#fffdf7" />
              </g>
            </g>
          ))}
        </svg>
        {selected && (
          <div className="store-tooltip" role="status">
            <strong>{selected.name}</strong>
            <div>{selected.region}</div>
            {selected.note}
            <div><button onClick={() => setSelected(null)}>Close</button></div>
          </div>
        )}
      </div>
    </section>
  );
}
