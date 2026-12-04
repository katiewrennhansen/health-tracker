import OpenAI from "openai";
import { config } from "../config.ts";

/**
 * The one OpenAI client for the server. The SDK retries connection errors, rate limits and server
 * errors itself (twice by default); the timeout keeps a slow reply from holding up a request.
 */
export const openai = new OpenAI({
  apiKey: config.OPENAI_API_KEY,
  timeout: 20_000,
});
