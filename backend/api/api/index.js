// Vercel Function entrypoint for the MineNet API.
//
// `npm run build` (nest build) compiles src/ to dist/ exactly as for local and
// Docker runs; this function loads that build once per instance and hands
// every request to the Nest (Express) app. vercel.json routes all paths here.
import { createApp } from '../dist/app.setup.js';

/** The Express handler, created on the first request of each instance. */
let handler;

export default async function minenetApi(req, res) {
  if (!handler) {
    const app = await createApp();
    await app.init();
    handler = app.getHttpAdapter().getInstance();
  }
  return handler(req, res);
}
