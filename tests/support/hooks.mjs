// Node module hooks: map `cloudflare:workers` to a local stub so dist/server/index.js loads in tests.
const STUB = new URL("./cloudflare-workers-stub.mjs", import.meta.url).href;

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "cloudflare:workers") return { url: STUB, shortCircuit: true };
  return nextResolve(specifier, context);
}
