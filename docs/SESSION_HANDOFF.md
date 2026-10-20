# Session handoff — LiteCore landing

## Instantánea — 2026-10-20

- Objetivo: sacar la landing de la copia antigua de LiteCore (`C:\Users\jorge\Documents\Codex\2026-05-28\hola-codex-soy-freddy-gusto-te\landing`) y convertirla en un proyecto propio en WSL.
- Se clonó con `git clone` a `~/projects/litecore-landing`, conservando el único commit (`e606ac2`, 2026-07-15, autor `Codex`). El contenido es idéntico al original: 0 archivos distintos ignorando fin de línea, y el original solo tenía cambios de fin de línea. El remoto `windows-original` apunta a la carpeta de origen, que no se modificó.
- Cambios de esta sesión: `README.md` nuevo (el de la plantilla pasó a `docs/VINEXT_STARTER_NOTES.md`), `AGENTS.md`, este handoff, `.node-version` (22) y `*.tsbuildinfo` en `.gitignore`. No se cambió código, dependencias ni esquema.
- `litecore-site.tar.gz` (compilación antigua de `dist/`, 69 archivos) se dejó fuera: se queda en la carpeta original y está en el respaldo `Protected_Backups_2026-08-27`.

## Verificaciones (2026-10-20, Node 22.23.3)

- `npm ci` → OK.
- `npm run build` → OK.
- `npm run lint` → FALLA: `react-hooks/set-state-in-effect` en `app/landing.tsx:47`.
- `npx tsc --noEmit` → FALLA: faltan los tipos de Cloudflare Workers.
- `npm test` → FALLA: la prueba es de la plantilla y quedó obsoleta (busca `app/_sites-preview/`); además no puede importar `cloudflare:` desde Node.
- `npm audit --omit=dev` → 1 crítica (`next` 16.2.6 → 16.4.2), 4 altas, 1 moderada.

## Siguiente paso

1. Decidir el destino de hosting (OpenAI Sites, como declara `.openai/hosting.json`, o la cuenta propia de Cloudflare) y si se crea un remoto privado en GitHub.
2. Corregir en una rama `fix/…`: el error de lint, los tipos de Workers, reemplazar la prueba obsoleta y actualizar `next` (cambio de dependencias: requiere autorización).
3. Antes de recibir contactos reales: límite de envíos y anti-spam en `/api/leads`, política de retención y texto de privacidad para el formulario.

## Al cerrar la próxima sesión

Reemplaza esta instantánea con el objetivo, los cambios, los comandos y resultados, los bloqueos y el siguiente paso concreto.
