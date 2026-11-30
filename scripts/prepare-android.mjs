import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const androidAssetsDir = path.join(root, 'android', 'app', 'src', 'main', 'assets');
const androidDrawableDir = path.join(root, 'android', 'app', 'src', 'main', 'res', 'drawable');
const iconSrc = path.join(root, 'public', 'pwa-512x512.png');

if (!fs.existsSync(distDir)) {
  console.error('Missing dist/ directory. Run "npm run build" first.');
  process.exit(1);
}

fs.rmSync(androidAssetsDir, { recursive: true, force: true });
fs.mkdirSync(androidAssetsDir, { recursive: true });
fs.cpSync(distDir, androidAssetsDir, { recursive: true, force: true });

if (fs.existsSync(iconSrc)) {
  fs.mkdirSync(androidDrawableDir, { recursive: true });
  fs.copyFileSync(iconSrc, path.join(androidDrawableDir, 'ic_launcher.png'));
}

console.log('Synced dist/ and launcher icon into android/app/src/main/.');
