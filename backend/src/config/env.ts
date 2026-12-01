import "dotenv/config";
import { z } from "zod";
import { evaluateTrustProxy } from "./trust-proxy.js";

const optionalUrl = z.preprocess(
  (value) => value === "" ? undefined : value,
  z.string().url().optional()
);

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
  FRONTEND_ORIGIN: z.string().url().default("http://localhost:5173"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  DATABASE_URL: optionalUrl,
  DIRECT_URL: optionalUrl,
  // Number of reverse proxies in front of the API (see trust-proxy.ts). Unset = trust none.
  TRUST_PROXY: z.string().trim().optional().refine(
    (value) => evaluateTrustProxy(value).ok,
    { message: "must be an exact proxy hop count (e.g. 1) or a list of IPs/CIDRs; 'true' is not allowed" }
  )
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  console.error(`Invalid environment configuration: ${details}`);
  throw new Error("Backend environment validation failed");
}

export const env = Object.freeze(parsed.data);
