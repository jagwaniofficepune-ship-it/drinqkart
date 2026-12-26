// Dynamic, distinct, high-contrast store palettes (auto-cycles for any number of future shops)
const STORE_PALETTES = [
  { header: 'bg-[#1e1b4b]', subHeader: 'bg-[#151239]', cellBg: 'bg-[#eef2ff]/60 group-hover:bg-[#e0e7ff]/90', borderR: 'border-r-2 border-indigo-300', accent: 'text-indigo-200', dot: 'bg-indigo-400', progress: 'bg-indigo-600', name: 'Indigo' },
  { header: 'bg-[#064e3b]', subHeader: 'bg-[#04392b]', cellBg: 'bg-[#ecfdf5]/60 group-hover:bg-[#d1fae5]/90', borderR: 'border-r-2 border-emerald-300', accent: 'text-emerald-200', dot: 'bg-emerald-400', progress: 'bg-emerald-600', name: 'Emerald' },
  { header: 'bg-[#0f4c6c]', subHeader: 'bg-[#0a3850]', cellBg: 'bg-[#ecfeff]/60 group-hover:bg-[#cffafe]/90', borderR: 'border-r-2 border-cyan-300', accent: 'text-cyan-200', dot: 'bg-cyan-400', progress: 'bg-cyan-600', name: 'Cyan' },
  { header: 'bg-[#581c87]', subHeader: 'bg-[#431466]', cellBg: 'bg-[#faf5ff]/60 group-hover:bg-[#f3e8ff]/90', borderR: 'border-r-2 border-purple-300', accent: 'text-purple-200', dot: 'bg-purple-400', progress: 'bg-purple-600', name: 'Purple' },
  { header: 'bg-[#7c2d12]', subHeader: 'bg-[#5d210d]', cellBg: 'bg-[#fffbeb]/60 group-hover:bg-[#fef3c7]/90', borderR: 'border-r-2 border-amber-300', accent: 'text-amber-200', dot: 'bg-amber-400', progress: 'bg-amber-600', name: 'Amber' },
  { header: 'bg-[#831843]', subHeader: 'bg-[#631132]', cellBg: 'bg-[#fff1f2]/60 group-hover:bg-[#ffe4e6]/90', borderR: 'border-r-2 border-rose-300', accent: 'text-rose-200', dot: 'bg-rose-400', progress: 'bg-rose-600', name: 'Rose' },
  { header: 'bg-[#1e3a8a]', subHeader: 'bg-[#172b68]', cellBg: 'bg-[#eff6ff]/60 group-hover:bg-[#dbeafe]/90', borderR: 'border-r-2 border-blue-300', accent: 'text-blue-200', dot: 'bg-blue-400', progress: 'bg-blue-600', name: 'Blue' },
  { header: 'bg-[#134e4a]', subHeader: 'bg-[#0d3b37]', cellBg: 'bg-[#f0fdfa]/60 group-hover:bg-[#ccfbf1]/90', borderR: 'border-r-2 border-teal-300', accent: 'text-teal-200', dot: 'bg-teal-400', progress: 'bg-teal-600', name: 'Teal' },
  { header: 'bg-[#701a75]', subHeader: 'bg-[#541257]', cellBg: 'bg-[#fdf4ff]/60 group-hover:bg-[#fae8ff]/90', borderR: 'border-r-2 border-fuchsia-300', accent: 'text-fuchsia-200', dot: 'bg-fuchsia-400', progress: 'bg-fuchsia-600', name: 'Fuchsia' },
  { header: 'bg-[#312e81]', subHeader: 'bg-[#232062]', cellBg: 'bg-[#f5f3ff]/60 group-hover:bg-[#ede9fe]/90', borderR: 'border-r-2 border-violet-300', accent: 'text-violet-200', dot: 'bg-violet-400', progress: 'bg-violet-600', name: 'Violet' },
];

export const getShopPalette = (index) => STORE_PALETTES[index % STORE_PALETTES.length];
