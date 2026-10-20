/// <reference types="@cloudflare/workers-types" />

// Bindings available through `import { env } from "cloudflare:workers"`.
// `DB` matches the `d1` field in `.openai/hosting.json`.
declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
  }
}
