import sharp from "sharp";
import { fileURLToPath } from "node:url";
import path from "node:path";

const outDir = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.join(outDir, "..", "src", "assets", "showcase", "house-price-prediction.jpg");

const svg = `
<svg width="1280" height="800" viewBox="0 0 1280 800" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fb923c"/>
      <stop offset="1" stop-color="#fcd34d"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="800" fill="url(#g)"/>
  <g opacity="0.14" stroke="#1c1205" stroke-width="2">
    <path d="M0 650 L420 500 L820 600 L1280 420"/>
    <path d="M0 720 L380 600 L860 690 L1280 540"/>
  </g>
  <text x="90" y="340" font-family="Arial, sans-serif" font-size="30" font-weight="600" letter-spacing="4" fill="#1c1205" opacity="0.72">MACHINE LEARNING</text>
  <text x="88" y="430" font-family="Arial, sans-serif" font-size="74" font-weight="700" fill="#1c1205">House Price</text>
  <text x="88" y="512" font-family="Arial, sans-serif" font-size="74" font-weight="700" fill="#1c1205">Prediction</text>
  <text x="90" y="572" font-family="Arial, sans-serif" font-size="26" fill="#1c1205" opacity="0.8">XGBoost regression, R\u00B2 of 0.90</text>
</svg>
`;

await sharp(Buffer.from(svg)).jpeg({ quality: 90 }).toFile(outPath);
console.log("wrote", outPath);
