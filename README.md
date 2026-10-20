# LiteCore — landing comercial

Sitio público que presenta LiteCore y recoge contactos comerciales. Es un proyecto independiente del producto: el código de LiteCore/VetLite vive en `~/projects/verificacion-litecore-20260909`, y el brief de esta landing está en el `docs/LITECORE_LANDING_BRIEF.md` de ese repositorio.

## Qué hace

- Una página (`app/landing.tsx`) con el contenido comercial, un formulario de contacto y un aviso de preferencias de privacidad.
- `POST /api/leads` (`app/api/leads/route.ts`): guarda en la tabla `leads` de D1 el nombre, el negocio, el email, el teléfono opcional, el mensaje y el canal.
- `POST /api/events` (`app/api/events/route.ts`): guarda eventos de analítica (páginas, clics, tiempo) en `analytics_events`. El navegador solo los envía si el visitante acepta en el aviso de privacidad.

## Stack

- [vinext](https://github.com/cloudflare/vinext) 0.0.50: la API de Next.js 16 sobre Vite 8, compilada para Cloudflare Workers (`worker/index.ts`).
- React 19, Tailwind CSS 4.
- Base de datos D1 (SQLite) con Drizzle ORM. El esquema está en `db/schema.ts` y las migraciones en `drizzle/`.
- Hosting declarado en `.openai/hosting.json` (OpenAI Sites, enlace D1 `DB`). Venía de la plantilla "site-creator-vinext-starter"; sus notas originales están en [docs/VINEXT_STARTER_NOTES.md](docs/VINEXT_STARTER_NOTES.md).

## Carpetas

| Ruta | Contenido |
| --- | --- |
| `app/` | Página, layout, estilos y rutas de API |
| `db/`, `drizzle/` | Esquema Drizzle y migraciones SQL |
| `worker/` | Entrada del Worker de Cloudflare |
| `build/` | Plugin de Vite de la plantilla Sites |
| `examples/d1/` | Ejemplo de la plantilla; no lo usa la landing |
| `public/` | Favicon, imagen OG e iconos |
| `tests/` | Prueba de la plantilla (obsoleta; ver Limitaciones) |

## Requisitos

- WSL con Node 22 (fijado en `.node-version`; `package.json` exige `>=22.13.0`).
- No hace falta ningún `.env` para compilar. `vite.config.ts` simula los enlaces D1 en local.

## Comandos

```bash
npm ci          # instalar dependencias desde el lockfile
npm run dev     # servidor de desarrollo
npm run build   # compilar a dist/
npm run lint    # ESLint
npm test        # compila y ejecuta tests/rendered-html.test.mjs
```

Verificación de tipos (no es un script del proyecto): `npx tsc --noEmit`.

## Estado de las verificaciones (2026-10-20)

| Comando | Resultado |
| --- | --- |
| `npm ci` | OK (515 paquetes) |
| `npm run build` | OK |
| `npm run lint` | FALLA: 1 error `react-hooks/set-state-in-effect` en `app/landing.tsx:47` |
| `npx tsc --noEmit` | FALLA: faltan los tipos de Workers (`cloudflare:workers`, `Fetcher`, `D1Database`) |
| `npm test` | FALLA: las 2 pruebas son de la plantilla y buscan una pantalla de carga que ya no existe; además Node no puede importar `cloudflare:` |
| `npm audit --omit=dev` | 6 vulnerabilidades: 1 crítica (`next` 16.2.6, se corrige en 16.4.2), 4 altas, 1 moderada |

## Limitaciones conocidas

- La prueba de `tests/` es la de la plantilla y no prueba la landing actual.
- `next` tiene una vulnerabilidad crítica conocida. Actualizarlo es un cambio de dependencias que requiere revisión.
- `/api/leads` guarda datos personales sin límite de envíos, sin protección anti-spam y sin política de retención. El servidor tampoco exige el consentimiento de analítica: solo lo respeta el navegador.
- No hay remoto ni despliegue configurado desde este repositorio. El destino (OpenAI Sites o la cuenta propia de Cloudflare) está por decidir.

## Para continuar con una IA

Lee [AGENTS.md](AGENTS.md) y luego [docs/SESSION_HANDOFF.md](docs/SESSION_HANDOFF.md) para el estado más reciente.
