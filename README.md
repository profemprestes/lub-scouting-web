# LUB 26/27 Scouting Web (`rumbo-basket`)

Aplicación web **mobile-first** de scouting colectivo, matchup pre-partido y análisis individual para la **Liga Uruguaya de Básquetbol (LUB 2026/2027 · FUBB / FIBA LiveStats)**, construida con **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **SVG inline nativos** y arquitectura de datos dual **CSV / PostgreSQL (Drizzle ORM)**.

- **App en vivo:** https://rumbo-basket.cloud.run

## Funcionalidades principales

- **Panorama y Posiciones (`/`)**: tabla de posiciones deportiva con nota de sanciones administrativas FUBB (`AGUADA: -2`, `LARRAÑAGA: -3`), `ORtg`, `DRtg`, `NetRtg`, `Pace`, racha `L5`, selector rápido de matchup y buscador instantáneo. Tarjetas compactas en móvil y tabla con primera columna fija en tablet/desktop.
- **Explorador de Jugadores (`/jugadores`)**: filtros por equipo, arquetipo táctico y muestra válida (`PJ ≥ 5 · MIN ≥ 75`), con ordenamiento por `EFF/PJ`, `PTS`, `PTS/40`, `REB`, `AST`, `TS%`, `3P%`, `Shot Making` y `On/Off ΔNet`.
- **Ficha de Equipo (`/equipos/[slug]`)**: KPI Strip con deltas `L5` y sparklines, claves tácticas en 30 segundos, Four Factors con splits contextuales (`L5`, `V/D`, `Local/Visita`, `Top/Bottom`), dos canchas FIBA de 5 zonas (ataque y defensa concedida) con pestañas en móvil y tablas numéricas, resultados recientes, quintetos, rotación y duplas de asistencia.
- **Matchup Pre-Partido (`/matchup/[equipoA]/[equipoB]`)**: duelo de Four Factors, ritmo esperado, cruce direccional de 5 zonas FIBA y 3 claves del partido.
- **Ficha Individual (`/jugadores/[slug]`)**: resumen ejecutivo, splits de tiro completos, Calidad de Tiro (`xFG%` / `xPPS` / `Shot Making`), impacto `On/Off` sin *garbage time*, 8 percentiles LUB, mapa de tiros interactivo con selector de partido, FODA completo, perfiles similares y *Game Log* partido a partido.
- **Panel Admin (`/admin`)**: protegido con cookie `HttpOnly` firmada (HMAC-SHA256) para revalidar caché y sincronizar partidos desde FIBA LiveStats (en modo `DATA_SOURCE=postgres`).
- **Impresión A4**: estilos `@media print` optimizados para exportar fichas desde el navegador.

## Cómo ejecutar en local (modo CSV, sin base de datos)

Requiere **Node.js 20.9+**.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abre http://localhost:3000.

## Scripts útiles

```bash
npm test       # Pruebas unitarias en Vitest con fixtures golden reales
npm run lint   # Verificación con ESLint
npm run build  # Build de producción (output: 'standalone')
npm start      # Inicia el servidor de producción
```

## Variables de entorno

Ver [`.env.example`](./.env.example):

- `DATA_SOURCE`: `csv` (por defecto) o `postgres`
- `CSV_DATA_DIR`: ruta a los 13 CSV de `salida_fubb/` (autodetectada si se omite)
- `DATABASE_URL`: cadena PostgreSQL (solo necesaria si `DATA_SOURCE=postgres`)
- `ADMIN_PASSWORD`: clave de acceso a `/admin` (**definir una clave segura en producción**)
- `SESSION_SECRET`: secreto para firmar cookies de sesión (**definir un valor largo y aleatorio en producción**)
- `FIBA_COMPETITION_ID`: ID de competición FIBA LiveStats (`48785`)

## Modo Producción con PostgreSQL (Drizzle ORM)

```bash
npx drizzle-kit push
```

## Notas de seguridad

Antes de usar `/admin` en producción con datos reales del cuerpo técnico, configura `ADMIN_PASSWORD` y `SESSION_SECRET` mediante variables de entorno del proveedor de hosting.
