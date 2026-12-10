import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = process.env.VERCEL
  ? '/tmp/uploads'
  : path.resolve(__dirname, '../../uploads');
export const SAMPLES_DIR = path.join(UPLOADS_DIR, 'samples');

interface SampleVisualSpec {
  filename: string;
  title: string;
  subtitle: string;
  accent: string;
  bg: string;
  iconSvg: string;
}

const SAMPLE_SPECS: SampleVisualSpec[] = [
  {
    filename: 'lost-headphones.svg',
    title: 'boAt Rockerz 450',
    subtitle: 'Matte Black • Left earcup scratch',
    accent: '#38BDF8',
    bg: '#0F172A',
    iconSvg: `<path d="M60 115v-20a50 50 0 0 1 100 0v20" fill="none" stroke="#E2E8F0" stroke-width="10" stroke-linecap="round"/>
      <rect x="44" y="108" width="24" height="42" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-width="3"/>
      <rect x="152" y="108" width="24" height="42" rx="10" fill="#1E293B" stroke="#38BDF8" stroke-width="3"/>
      <line x1="50" y1="122" x2="62" y2="132" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  {
    filename: 'found-headphones.svg',
    title: 'Black Wireless Headphones',
    subtitle: 'Found near Library Entrance',
    accent: '#38BDF8',
    bg: '#0B132B',
    iconSvg: `<path d="M62 115v-20a48 48 0 0 1 96 0v20" fill="none" stroke="#CBD5E1" stroke-width="10" stroke-linecap="round"/>
      <rect x="46" y="108" width="24" height="42" rx="10" fill="#0F172A" stroke="#38BDF8" stroke-width="3"/>
      <rect x="150" y="108" width="24" height="42" rx="10" fill="#0F172A" stroke="#38BDF8" stroke-width="3"/>
      <line x1="52" y1="122" x2="63" y2="131" stroke="#F59E0B" stroke-width="2.5" stroke-linecap="round"/>`,
  },
  {
    filename: 'lost-bottle-hydro.svg',
    title: 'Hydro Flask 1L',
    subtitle: 'Matte Black • Wide Mouth',
    accent: '#60A5FA',
    bg: '#0F172A',
    iconSvg: `<rect x="85" y="68" width="50" height="90" rx="12" fill="#1E293B" stroke="#60A5FA" stroke-width="3"/>
      <rect x="95" y="50" width="30" height="18" rx="4" fill="#334155"/>
      <circle cx="110" cy="115" r="10" fill="none" stroke="#94A3B8" stroke-width="2"/>`,
  },
  {
    filename: 'found-bottle-milton.svg',
    title: 'Black Steel Flask',
    subtitle: 'Narrow Cap • 750ml',
    accent: '#818CF8',
    bg: '#111827',
    iconSvg: `<rect x="88" y="72" width="44" height="86" rx="8" fill="#1F2937" stroke="#818CF8" stroke-width="3"/>
      <rect x="98" y="54" width="24" height="18" rx="3" fill="#4B5563"/>
      <line x1="88" y1="95" x2="132" y2="95" stroke="#818CF8" stroke-width="2"/>`,
  },
  {
    filename: 'lost-backpack.svg',
    title: 'Wildcraft Navy Backpack',
    subtitle: 'Red zipper pull • 28L',
    accent: '#3B82F6',
    bg: '#0F172A',
    iconSvg: `<rect x="72" y="64" width="76" height="94" rx="18" fill="#1E3A8A" stroke="#60A5FA" stroke-width="3"/>
      <rect x="84" y="106" width="52" height="36" rx="8" fill="#172554" stroke="#93C5FD" stroke-width="2"/>
      <line x1="96" y1="112" x2="124" y2="112" stroke="#EF4444" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    filename: 'found-backpack.svg',
    title: 'Navy Blue Backpack',
    subtitle: 'Found at Main Entrance',
    accent: '#3B82F6',
    bg: '#0B1226',
    iconSvg: `<rect x="74" y="66" width="72" height="92" rx="16" fill="#1E3A8A" stroke="#38BDF8" stroke-width="3"/>
      <rect x="86" y="108" width="48" height="34" rx="8" fill="#172554" stroke="#93C5FD" stroke-width="2"/>
      <line x1="98" y1="114" x2="122" y2="114" stroke="#EF4444" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    filename: 'calculator.svg',
    title: 'Casio fx-991EX',
    subtitle: 'ClassWiz Scientific Calculator',
    accent: '#22D3EE',
    bg: '#0F172A',
    iconSvg: `<rect x="76" y="54" width="68" height="106" rx="10" fill="#1E293B" stroke="#22D3EE" stroke-width="3"/>
      <rect x="86" y="66" width="48" height="24" rx="4" fill="#0F172A" stroke="#64748B" stroke-width="2"/>
      <g fill="#475569"><rect x="86" y="100" width="12" height="10" rx="2"/><rect x="104" y="100" width="12" height="10" rx="2"/><rect x="122" y="100" width="12" height="10" rx="2"/>
      <rect x="86" y="116" width="12" height="10" rx="2"/><rect x="104" y="116" width="12" height="10" rx="2"/><rect x="122" y="116" width="12" height="10" rx="2"/>
      <rect x="86" y="132" width="12" height="10" rx="2"/><rect x="104" y="132" width="12" height="10" rx="2"/><rect x="122" y="132" width="12" height="10" rx="2"/></g>`,
  },
  {
    filename: 'wallet.svg',
    title: 'Brown Leather Wallet',
    subtitle: 'Bifold • Sensitive Item',
    accent: '#F59E0B',
    bg: '#1C1917',
    iconSvg: `<rect x="64" y="76" width="92" height="64" rx="10" fill="#78350F" stroke="#F59E0B" stroke-width="3"/>
      <rect x="124" y="96" width="32" height="24" rx="4" fill="#92400E" stroke="#FBBF24" stroke-width="2"/>
      <circle cx="136" cy="108" r="3" fill="#FDE68A"/>`,
  },
  {
    filename: 'student-id.svg',
    title: 'Student ID Card',
    subtitle: 'Privacy Protected Preview',
    accent: '#38BDF8',
    bg: '#0F172A',
    iconSvg: `<rect x="56" y="74" width="108" height="68" rx="8" fill="#1E293B" stroke="#38BDF8" stroke-width="3"/>
      <circle cx="82" cy="104" r="12" fill="#334155" stroke="#94A3B8" stroke-width="2"/>
      <line x1="104" y1="96" x2="150" y2="96" stroke="#64748B" stroke-width="4" stroke-linecap="round"/>
      <line x1="104" y1="110" x2="140" y2="110" stroke="#475569" stroke-width="4" stroke-linecap="round"/>`,
  },
  {
    filename: 'phone.svg',
    title: 'Samsung Galaxy S23',
    subtitle: 'Phantom Black • Clear Case',
    accent: '#60A5FA',
    bg: '#0B1226',
    iconSvg: `<rect x="82" y="54" width="56" height="106" rx="10" fill="#0F172A" stroke="#60A5FA" stroke-width="3"/>
      <circle cx="96" cy="70" r="4" fill="#38BDF8"/><circle cx="96" cy="82" r="4" fill="#38BDF8"/><circle cx="96" cy="94" r="4" fill="#38BDF8"/>`,
  },
  {
    filename: 'airpods.svg',
    title: 'Apple AirPods Pro',
    subtitle: 'White Charging Case',
    accent: '#34D399',
    bg: '#0F172A',
    iconSvg: `<rect x="74" y="74" width="72" height="64" rx="22" fill="#F8FAFC" stroke="#34D399" stroke-width="3"/>
      <line x1="76" y1="98" x2="144" y2="98" stroke="#CBD5E1" stroke-width="2"/>
      <circle cx="110" cy="110" r="3" fill="#10B981"/>`,
  },
  {
    filename: 'watch.svg',
    title: 'Titan Analog Watch',
    subtitle: 'Silver Strap • Blue Dial',
    accent: '#38BDF8',
    bg: '#0F172A',
    iconSvg: `<rect x="96" y="48" width="28" height="24" rx="4" fill="#64748B"/>
      <rect x="96" y="142" width="28" height="24" rx="4" fill="#64748B"/>
      <circle cx="110" cy="107" r="34" fill="#1E3A8A" stroke="#CBD5E1" stroke-width="4"/>
      <line x1="110" y1="107" x2="110" y2="85" stroke="#F8FAFC" stroke-width="3" stroke-linecap="round"/>
      <line x1="110" y1="107" x2="126" y2="107" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    filename: 'keys.svg',
    title: 'Hostel & Bike Keyring',
    subtitle: 'Blue Carabiner • 2 Keys',
    accent: '#60A5FA',
    bg: '#0F172A',
    iconSvg: `<circle cx="110" cy="86" r="18" fill="none" stroke="#3B82F6" stroke-width="5"/>
      <line x1="102" y1="102" x2="90" y2="152" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
      <line x1="118" y1="102" x2="132" y2="150" stroke="#94A3B8" stroke-width="5" stroke-linecap="round"/>`,
  },
  {
    filename: 'textbook.svg',
    title: 'Algorithms Textbook',
    subtitle: 'CLRS 4th Ed • Sticky Notes',
    accent: '#818CF8',
    bg: '#0F172A',
    iconSvg: `<rect x="72" y="60" width="76" height="96" rx="6" fill="#312E81" stroke="#818CF8" stroke-width="3"/>
      <line x1="84" y1="60" x2="84" y2="156" stroke="#6366F1" stroke-width="3"/>
      <rect x="96" y="80" width="40" height="12" rx="2" fill="#C7D2FE"/>`,
  },
];

export function ensureSampleAssets(): void {
  if (!fs.existsSync(SAMPLES_DIR)) {
    fs.mkdirSync(SAMPLES_DIR, { recursive: true });
  }
  for (const spec of SAMPLE_SPECS) {
    const filePath = path.join(SAMPLES_DIR, spec.filename);
    if (!fs.existsSync(filePath)) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" width="440" height="440">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${spec.bg}"/>
      <stop offset="100%" stop-color="#060A17"/>
    </linearGradient>
  </defs>
  <rect width="220" height="220" rx="16" fill="url(#g)"/>
  <rect x="8" y="8" width="204" height="204" rx="12" fill="none" stroke="${spec.accent}" stroke-opacity="0.25" stroke-width="1.5"/>
  ${spec.iconSvg}
  <text x="110" y="182" text-anchor="middle" fill="#F8FAFC" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">${spec.title}</text>
  <text x="110" y="198" text-anchor="middle" fill="#94A3B8" font-family="Inter, Arial, sans-serif" font-size="9.5">${spec.subtitle}</text>
  <rect x="14" y="14" width="66" height="16" rx="4" fill="${spec.accent}" fill-opacity="0.15"/>
  <text x="47" y="25" text-anchor="middle" fill="${spec.accent}" font-family="monospace" font-size="8" font-weight="600">SAMPLE ASSET</text>
</svg>`;
      fs.writeFileSync(filePath, svg, 'utf-8');
    }
  }
}
