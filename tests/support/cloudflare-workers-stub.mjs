// Stand-in for the `cloudflare:workers` module when the built worker runs under Node.
// Tests mutate `env` (for example `env.DB = fakeD1()`) before sending requests.
export const env = {};
