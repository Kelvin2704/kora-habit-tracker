const fs = require('fs');
const path = require('path');

const outDir = path.resolve(process.cwd(), process.argv[2] || 'dist');
const indexPath = path.join(outDir, 'index.html');

if (!fs.existsSync(indexPath)) {
  console.error(`[inject-pwa] index.html not found at ${indexPath}`);
  process.exit(1);
}

let html = fs.readFileSync(indexPath, 'utf8');

const pwaHeadTags = [
  '<meta name="theme-color" content="#0F766E" />',
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
  '<meta name="apple-mobile-web-app-title" content="Kora" />',
  '<link rel="manifest" href="/manifest.json" />',
  '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />',
].join('\n    ');

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `    ${pwaHeadTags}\n  </head>`);
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log(`[inject-pwa] Injected PWA manifest & iOS meta tags into ${indexPath}`);
} else {
  console.log(`[inject-pwa] PWA tags already present in ${indexPath}`);
}
