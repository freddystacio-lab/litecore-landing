# Instrucciones para agentes — LiteCore landing

- Lee `README.md` antes de cambiar el proyecto y consulta `docs/SESSION_HANDOFF.md` para el estado más reciente.
- Trabaja desde la raíz Git de este proyecto en WSL (`~/projects/litecore-landing`), nunca desde `/mnt/c`.
- Stack documentado: vinext + Cloudflare Workers + D1/Drizzle, a partir de la plantilla OpenAI Sites. No migres a Vite+/Void (`vite-void-stack`) ni cambies de plataforma de hosting sin una decisión aprobada por el usuario.
- La tabla `leads` guarda datos personales (nombre, email, teléfono). No uses datos reales en pruebas ni ejemplos, y no los envíes a modelos o servicios externos.
- Cambiar dependencias (incluida la actualización de `next`), el esquema de `db/` o las migraciones de `drizzle/` requiere un propietario explícito y `tool-adoption-audit` para dependencias nuevas.
- Verificación antes de entregar: `npm run lint`, `npm run typecheck` y `npm test` (este compila). Registra en el handoff los resultados reales, incluidos los fallos conocidos; un fallo omitido no es un PASS.
- Las reglas de `/api/leads` y `/api/events` viven en `app/api/leads/validate.ts` y están cubiertas por `tests/`. Cualquier cambio en esas rutas debe mantener o ampliar esas pruebas.
- Commits con la identidad Git configurada y sin trailers de coautoría de IA. Push, creación de repositorios remotos y despliegues requieren autorización explícita del usuario cada vez.
