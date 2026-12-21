# Social Listening · Movilidad en Guatemala

Tablero interactivo de escucha social sobre el ecosistema de movilidad urbana en Guatemala (MetroRiel / FEGUA, AeroMetro, Transmetro / TuBus, corredores metropolitanos y conversación ciudadana), listo para publicación automática diaria vía **GitHub Pages** (y compatible con Vercel / Netlify).

## Actualización diaria

1. Actualiza el archivo de datos:
   `public/data/movilidad-guatemala.json`
2. Verifica la compilación local (opcional):
   ```bash
   npm run build
   ```
3. Sube los cambios a `main`:
   ```bash
   git add public/data/movilidad-guatemala.json
   git commit -m "data: corte diario movilidad guatemala YYYY-MM-DD"
   git push
   ```
   GitHub Actions compila y publica automáticamente el sitio actualizado en ~1 minuto.

## Scripts disponibles

- `npm run dev` — servidor local de desarrollo.
- `npm run build` — genera `dist/` con rutas relativas (`base: './'`).
- `npm run build:share` — genera un HTML standalone autocontenido en `share/movilidad-guatemala-social-listening.html`.
