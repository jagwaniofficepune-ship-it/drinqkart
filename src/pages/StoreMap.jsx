import { useState } from 'react';
import mapArtwork from './maharashtra.svg';

const stores = [
  { name: 'Balaji – Akole', region: 'Ahmednagar District', x: 181, y: 145, width: 85,
    note: 'Regional hub serving northern Maharashtra operations.' },
  { name: 'Vishal – Hinjawadi', region: 'Pune West', x: 118, y: 203, width: 108,
    note: 'IT corridor retail flagship with unified SOP compliance.' },
  { name: 'Madhura – Bavdhan', region: 'Pune West', x: 129, y: 239, width: 116,
    note: 'High-volume residential retail outlet in Bavdhan.' },
  { name: 'Friends – Wagholi', region: 'Pune East', x: 247, y: 213, width: 106,
    note: 'Eastern Pune anchor store supporting inventory staging.' },
  { name: 'KHARGHAR – Kharghar, Panvel', region: 'Navi Mumbai / Raigad', x: 70, y: 285, width: 101, label: 'KHARGHAR –', sub: 'Kharghar, Panvel',
    note: 'Premier Mumbai metropolitan retail flagship.' },
  { name: 'Kunal – Ulwe, Panvel', region: 'Navi Mumbai / Raigad', x: 78, y: 318, width: 118 },
];

export default function StoreMap() {
  const [selected, setSelected] = useState(null);
  const toggle = store => setSelected(current => current === store ? null : store);

  return (
    <section className="map-stage" aria-label="Maharashtra Retail Store Network"
      onKeyDown={event => { if (event.key === 'Escape') setSelected(null); }}>
      <div className="map-card">
        <svg className="map-svg" viewBox="14 20 496 492" role="group" aria-label="Maharashtra store network map">
          <image href={mapArtwork} x="14" y="20" width="496" height="492" />
          <defs>
            <linearGradient id="pinGold" x2="0" y2="1">
              <stop stopColor="#c99d50" />
              <stop offset="1" stopColor="#99651c" />
            </linearGradient>
            <radialGradient id="pinGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#e3b647" stopOpacity="0.75"/>
              <stop offset="100%" stopColor="#e3b647" stopOpacity="0"/>
            </radialGradient>
            <filter id="pillShadow" x="-10%" y="-20%" width="120%" height="160%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#3c301c" floodOpacity="0.12"/>
            </filter>
          </defs>
          <text x="280" y="294" textAnchor="middle" fill="#7b7468" fontSize="11.5" letterSpacing="1.2">MAHARASHTRA</text>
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
                <ellipse cy="28" rx="14" ry="5" fill="url(#pinGlow)" />
                <rect className="pin-pill" x="0" y={store.sub ? -1 : 2} width={store.width}
                  height={store.sub ? 31 : 22} rx="5" fill="#fcfaf4" stroke="#e2bf80"
                  strokeWidth=".85" filter="url(#pillShadow)" />
                <text className="pin-label-title" x="15" y={store.sub ? 12 : 16}>{store.label || store.name}</text>
                {store.sub && <text className="pin-label-sub" x="15" y="24">{store.sub}</text>}
                <path d="M0 28 C-2 24 -10 15 -10 10 A10 10 0 1 1 10 10 C10 15 2 24 0 28Z"
                  fill="url(#pinGold)" stroke="#fffdf7" strokeWidth="1.6" />
                <circle cy="10" r="4.2" fill="#fffdf7" />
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
