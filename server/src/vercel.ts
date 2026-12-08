import { createApp } from "./app.ts";

/**
 * The server's entry point on Vercel, which runs the exported Express app as a Vercel Function
 * (set as the `server` service's `entrypoint` in vercel.json). Local dev and `npm start` use
 * index.ts instead, which listens on a port.
 */
export default createApp();
