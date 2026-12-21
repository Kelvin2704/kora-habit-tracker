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
  '<style id="kora-copy-guard-style">html,body,#root,#root *{-webkit-user-select:none!important;-moz-user-select:none!important;-ms-user-select:none!important;user-select:none!important;-webkit-touch-callout:none!important;-webkit-user-drag:none!important;}input,textarea,[contenteditable="true"],input *,textarea *,[contenteditable="true"] *{-webkit-user-select:text!important;-moz-user-select:text!important;-ms-user-select:text!important;user-select:text!important;-webkit-touch-callout:default!important;}@media print{body{display:none!important;}}</style>',
].join('\n    ');

if (!html.includes('rel="manifest"')) {
  html = html.replace('</head>', `    ${pwaHeadTags}\n  </head>`);
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log(`[inject-pwa] Injected PWA manifest & iOS meta tags into ${indexPath}`);
} else {
  console.log(`[inject-pwa] PWA tags already present in ${indexPath}`);
}
