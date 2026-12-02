# LiteCore — landing comercial

Sitio público que presenta LiteCore y recoge contactos comerciales. Es un proyecto independiente del producto: el código de LiteCore/VetLite vive en `~/projects/verificacion-litecore-20260909`, y el brief de esta landing está en el `docs/LITECORE_LANDING_BRIEF.md` de ese repositorio.

## Qué hace

- Una página (`app/landing.tsx`) con el contenido comercial, un formulario de contacto y un aviso de preferencias de privacidad.
- `POST /api/leads` (`app/api/leads/route.ts`): guarda en la tabla `leads` de D1 el nombre, el negocio, el email, el teléfono opcional, el mensaje y el canal. Las reglas están en `app/api/leads/validate.ts`:
  - **Validación:** email con dominio, teléfono solo con dígitos y `+()-`, y canal limitado a `whatsapp`, `email` o `phone`.
  - **Anti-spam:** un campo trampa oculto (`website`) y un tiempo mínimo de llenado de 2 s. Un bot recibe `ok` y no se guarda nada.
  - **Límite de envíos:** como máximo 3 contactos por email y 30 en total cada 10 minutos; si se supera, responde `429`.
- `POST /api/events` (`app/api/events/route.ts`): guarda eventos de analítica (páginas, clics, tiempo) en `analytics_events`. El navegador solo los envía si el visitante acepta en el aviso de privacidad, y el servidor rechaza cualquier evento que no traiga `consent: "accepted"`.

## Capturas

Portada en **escritorio** (1280 × 800): navegación, propuesta de valor y la vista previa del producto.

![Portada de LiteCore en escritorio](docs/screenshots/landing-desktop.png)

La misma portada en el **teléfono** (390 × 844):

![Portada de LiteCore en el teléfono](docs/screenshots/landing-mobile.png)

La captura se toma con el aviso de medición ya aceptado, para que no tape el contenido.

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
| `tests/` | Pruebas de validación y de integración contra el Worker compilado (`tests/support/` simula `cloudflare:workers` y D1) |

## Requisitos

- WSL con Node 22 (fijado en `.node-version`; `package.json` exige `>=22.13.0`).
- No hace falta ningún `.env` para compilar. `vite.config.ts` simula los enlaces D1 en local.

## Comandos

```bash
npm ci          # instalar dependencias desde el lockfile
npm run dev     # servidor de desarrollo
npm run build   # compilar a dist/
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit (tipos de Workers en cloudflare-env.d.ts)
npm test            # compila y ejecuta tests/validate.test.mjs y tests/worker.test.mjs
```

En `npm run dev` la base D1 local empieza vacía: las migraciones de `drizzle/` no se aplican solas en local, así que `/api/leads` y `/api/events` responden `500` hasta crear las tablas. En producción las aplica la plataforma (el build las incluye en `dist/.openai/drizzle`).

## Estado de las verificaciones (2026-10-20)

| Comando | Resultado |
| --- | --- |
| `npm run lint` | OK |
| `npm run typecheck` | OK |
| `npm test` | OK: build y 13 pruebas (6 de validación y 7 de integración: página, lead válido, spam, inválido, JSON roto, `429`, consentimiento) |
| `npm audit --omit=dev` | 0 vulnerabilidades (`next` 16.4.2) |
| `npm audit` (incluye herramientas de desarrollo) | Quedan avisos en dependencias de desarrollo (`wrangler`, `drizzle-kit`, etc.) que solo se corrigen con cambios incompatibles; no se publican |
| Revisión en navegador (`npm run dev`) | Escritorio y móvil (375 px) sin desplazamiento horizontal. El aviso de privacidad se puede aceptar, rechazar y volver a abrir; rechazado, no sale ningún evento. El campo trampa queda oculto |

## Limitaciones conocidas

- Las pruebas usan un D1 falso en memoria; las consultas SQL reales contra D1 no se prueban automáticamente.
- El límite de envíos usa la tabla `leads` (sin guardar IP), así que no frena a quien cambie de email en cada envío por debajo del límite global.
- No hay política de retención para `leads` ni `analytics_events`: falta decidir cuánto tiempo se guardan y quién los borra.
- `vinext` sigue en 0.0.50; la versión actual es 1.x y actualizarla es un cambio mayor aparte.
- No hay remoto ni despliegue configurado desde este repositorio. El destino (OpenAI Sites o la cuenta propia de Cloudflare) está por decidir.

## Para continuar con una IA

Lee [AGENTS.md](AGENTS.md) y luego [docs/SESSION_HANDOFF.md](docs/SESSION_HANDOFF.md) para el estado más reciente.

## Cómo se desarrolló este proyecto

Flujo **asistido por IA con especificación previa**: las reglas duraderas están en
[`AGENTS.md`](AGENTS.md) y el estado de cada sesión en
[`docs/SESSION_HANDOFF.md`](docs/SESSION_HANDOFF.md).

**Mi rol:** definir las reglas de negocio de leads y analítica (anti-spam, límite de
envíos, consentimiento), revisar cada cambio y validar las pruebas antes de aprobarlos.
