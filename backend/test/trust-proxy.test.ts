import assert from "node:assert/strict";
import { test } from "node:test";
import {
  evaluateTrustProxy,
  MAX_TRUST_PROXY_HOPS,
  parseTrustProxy
} from "../src/config/trust-proxy.js";

test("unset, empty, 'false' and '0' keep the safe default (trust no proxy)", () => {
  for (const raw of [undefined, "", "   ", "false", "FALSE", "0"]) {
    assert.equal(parseTrustProxy(raw), false, `value: ${String(raw)}`);
  }
});

test("a positive integer is an exact hop count", () => {
  assert.equal(parseTrustProxy("1"), 1);
  assert.equal(parseTrustProxy(" 2 "), 2);
  assert.equal(parseTrustProxy(String(MAX_TRUST_PROXY_HOPS)), MAX_TRUST_PROXY_HOPS);
});

test("'true' is rejected because it would trust every hop", () => {
  const result = evaluateTrustProxy("true");
  assert.equal(result.ok, false);
  assert.throws(() => parseTrustProxy("TRUE"), /Invalid TRUST_PROXY/);
});

test("hop counts above the cap are rejected", () => {
  assert.equal(evaluateTrustProxy(String(MAX_TRUST_PROXY_HOPS + 1)).ok, false);
});

test("named ranges, IPs and CIDRs are accepted and normalized", () => {
  assert.equal(parseTrustProxy("LoopBack"), "loopback");
  assert.equal(parseTrustProxy("loopback, 10.0.0.0/8 ,2001:db8::/32"), "loopback, 10.0.0.0/8, 2001:db8::/32");
  assert.equal(parseTrustProxy("203.0.113.7"), "203.0.113.7");
});

test("malformed or over-broad values are rejected", () => {
  for (const raw of [
    "-1", "1.5", "abc", "loopback,,", "10.0.0.0/33", "2001:db8::/129", "10.0.0.0/x",
    "10.0.0.0/8/8", "0.0.0.0/0", "::/0", "*", "999.1.1.1"
  ]) {
    assert.equal(evaluateTrustProxy(raw).ok, false, `value should be rejected: ${raw}`);
  }
});
