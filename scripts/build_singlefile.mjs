import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist-share');
const listeningPath = path.resolve('public', 'data', 'movilidad-guatemala.json');
const faviconPath = path.resolve('public', 'favicon.png');
const outPath = path.resolve('share', 'movilidad-guatemala-social-listening.html');

const cssFiles = fs.readdirSync(path.join(distDir, 'assets')).filter((f) => f.endsWith('.css'));
const css = cssFiles.map((f) => fs.readFileSync(path.join(distDir, 'assets', f), 'utf8')).join('\n');
const js = fs.readFileSync(path.join(distDir, 'assets', 'bundle.js'), 'utf8');
const listeningRaw = fs.existsSync(listeningPath)
  ? fs.readFileSync(listeningPath, 'utf8').replace(/<\/script>/gi, '<\\/script>')
  : 'null';
const safeJs = js.replace(/<\/script>/gi, '<\\/script>');
const faviconTag = fs.existsSync(faviconPath)
  ? `<link rel="icon" type="image/png" href="data:image/png;base64,${fs.readFileSync(faviconPath).toString('base64')}" />`
  : '';

const html = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Social Listening · Movilidad en Guatemala | Brum</title>
    ${faviconTag}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;500;600;700;800&display=swap"
      rel="stylesheet"
    />
    <style>${css}</style>
  </head>
  <body class="antialiased">
    <div id="root"></div>
    <script>window.__LISTENING_DATA__ = ${listeningRaw};</script>
    <script>${safeJs}</script>
  </body>
</html>
`;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
const sizeMb = (Buffer.byteLength(html, 'utf8') / (1024 * 1024)).toFixed(2);
console.log(`Archivo listo para compartir: ${outPath} (${sizeMb} MB)`);
