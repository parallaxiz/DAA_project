import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const publicDir = path.resolve('web/public');
const logoSvgPath = path.join(publicDir, 'logo.svg');

async function main() {
  console.log('Generating branded icons and social assets...');

  const svgBuffer = fs.readFileSync(logoSvgPath);

  // 1. apple-touch-icon.png (180x180)
  await sharp(svgBuffer)
    .resize(180, 180)
    .png()
    .toFile(path.join(publicDir, 'apple-touch-icon.png'));
  console.log('Created apple-touch-icon.png');

  // 2. favicon.ico (32x32 png saved as ico or standard png)
  await sharp(svgBuffer)
    .resize(32, 32)
    .png()
    .toFile(path.join(publicDir, 'favicon.ico'));
  console.log('Created favicon.ico');

  // 3. og-image.png (1200x630) with rich branding & typography
  const ogSvg = `
  <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0F1024" />
        <stop offset="100%" stop-color="#1A1B35" />
      </linearGradient>
      <linearGradient id="primaryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#9FA0FF" />
        <stop offset="100%" stop-color="#D5E8E6" />
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#bg)" />
    
    <!-- Accent Circles -->
    <circle cx="1050" cy="120" r="320" fill="#9FA0FF" opacity="0.08" />
    <circle cx="150" cy="550" r="260" fill="#FF7171" opacity="0.08" />

    <!-- S-Curve Route Graphic on right side -->
    <path d="M 750 480 C 850 480, 830 280, 950 280 C 1050 280, 1020 180, 1120 180"
          fill="none" stroke="url(#primaryGrad)" stroke-width="20" stroke-linecap="round" />
    <circle cx="750" cy="480" r="18" fill="#FFF3E3" stroke="#9FA0FF" stroke-width="6" />
    <circle cx="1120" cy="180" r="18" fill="#FFF3E3" stroke="#FF7171" stroke-width="6" />
    
    <!-- Big Logo Pin on right -->
    <g transform="translate(900, 180) scale(0.6)">
      <path d="M 256 120 C 215 120, 185 150, 185 192 C 185 242, 245 305, 256 316 C 267 305, 327 242, 327 192 C 327 150, 297 120, 256 120 Z"
            fill="#FF7171" />
      <circle cx="256" cy="192" r="26" fill="#FFF3E3" />
      <circle cx="256" cy="192" r="14" fill="#1F2040" />
    </g>

    <!-- Branding Text -->
    <text x="100" y="220" font-family="system-ui, sans-serif" font-weight="800" font-size="72" fill="#FFFFFF">
      Campus<tspan fill="#9FA0FF">Connect</tspan>
    </text>

    <text x="100" y="290" font-family="system-ui, sans-serif" font-weight="600" font-size="34" fill="#D5E8E6">
      Real-Time Carpool &amp; Transit Synchronizer
    </text>

    <text x="100" y="360" font-family="system-ui, sans-serif" font-weight="400" font-size="24" fill="#A2A5CA">
      Built for students &amp; faculty at VIT Pune with DAA algorithmic core:
    </text>
    
    <text x="100" y="415" font-family="system-ui, sans-serif" font-weight="500" font-size="20" fill="#9FA0FF">
      • O(n log n) Divide &amp; Conquer Clustering • Greedy Interval Sync • Fair Knapsack DP
    </text>
    <text x="100" y="455" font-family="system-ui, sans-serif" font-weight="500" font-size="20" fill="#9FA0FF">
      • Edmonds-Karp Campus Gate Flow • Exact TSP Held-Karp + 2-Opt Routing
    </text>

    <!-- Footer pill -->
    <rect x="100" y="520" width="340" height="44" rx="22" fill="#202244" />
    <text x="124" y="548" font-family="system-ui, sans-serif" font-weight="500" font-size="16" fill="#FFF3E3">
      📍 VIT Pune, Kondhwa (Bibwewadi)
    </text>
  </svg>
  `;

  await sharp(Buffer.from(ogSvg))
    .png()
    .toFile(path.join(publicDir, 'og-image.png'));
  console.log('Created og-image.png (1200x630)');

  console.log('Asset generation complete!');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
