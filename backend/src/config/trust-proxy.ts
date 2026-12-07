import { isIP } from "node:net";

/**
 * Safe parsing of the TRUST_PROXY setting.
 *
 * Express only reports the real client IP (req.ip) when it is told how many
 * reverse proxies sit in front of it. The login rate limiter keys on req.ip, so:
 *  - trusting NO proxy behind a proxy makes every user share the proxy's IP
 *    (one global rate-limit bucket), and
 *  - trusting TOO MANY hops lets a client spoof X-Forwarded-For and dodge the limit.
 *
 * Therefore this module is deliberately strict:
 *  - unset / "" / "false" / "0"  -> false (Express default; behaviour unchanged)
 *  - a positive integer          -> exact number of proxy hops (capped at MAX_HOPS)
 *  - "true"                      -> REJECTED (would trust every hop)
 *  - a comma-separated list of "loopback", "linklocal", "uniquelocal", IP addresses
 *    or CIDR ranges -> passed through to Express. A /0 range is rejected.
 */

export type TrustProxySetting = false | number | string;

export type TrustProxyResult =
  | { ok: true; value: TrustProxySetting }
  | { ok: false; error: string };

export const MAX_TRUST_PROXY_HOPS = 10;

const NAMED_RANGES = new Set(["loopback", "linklocal", "uniquelocal"]);

const ok = (value: TrustProxySetting): TrustProxyResult => ({ ok: true, value });
const fail = (error: string): TrustProxyResult => ({ ok: false, error });

export function evaluateTrustProxy(raw: string | undefined): TrustProxyResult {
  const value = raw?.trim() ?? "";

  if (value === "" || value.toLowerCase() === "false") return ok(false);

  if (/^\d+$/.test(value)) {
    const hops = Number(value);
    if (hops === 0) return ok(false);
    if (hops > MAX_TRUST_PROXY_HOPS) {
      return fail(`hop count must be between 1 and ${MAX_TRUST_PROXY_HOPS}`);
    }
    return ok(hops);
  }

  if (value.toLowerCase() === "true") {
    return fail(
      "'true' would trust every proxy hop and let clients spoof X-Forwarded-For; use the exact number of proxies instead (for example 1)"
    );
  }

  const tokens = value.split(",").map((token) => token.trim());
  const normalized: string[] = [];

  for (const token of tokens) {
    if (token === "") return fail("the list contains an empty entry");

    if (NAMED_RANGES.has(token.toLowerCase())) {
      normalized.push(token.toLowerCase());
      continue;
    }

    const [address, prefix, ...extra] = token.split("/");
    const family = isIP(address ?? "");
    if (extra.length > 0 || family === 0) {
      return fail(
        `'${token}' is not a hop count, loopback/linklocal/uniquelocal, an IP address or a CIDR range`
      );
    }

    if (prefix !== undefined) {
      if (!/^\d+$/.test(prefix)) return fail(`'${token}' has an invalid CIDR prefix`);
      const length = Number(prefix);
      if (length > (family === 4 ? 32 : 128)) return fail(`'${token}' has an out-of-range CIDR prefix`);
      if (length === 0) return fail(`'${token}' would trust every address`);
    }

    normalized.push(token);
  }

  return ok(normalized.join(", "));
}

/** Throws a descriptive error for invalid values so the server fails fast at startup. */
export function parseTrustProxy(raw: string | undefined): TrustProxySetting {
  const result = evaluateTrustProxy(raw);
  if (!result.ok) throw new Error(`Invalid TRUST_PROXY: ${result.error}`);
  return result.value;
}
