import { describe, expect, it } from "vitest";
import { clientIp, ipPolicy, UNKNOWN_IP, type IpPolicy } from "@/lib/client-ip";

const xff = (value: string) => new Headers({ "x-forwarded-for": value });
const hops = (n: number): IpPolicy => ({ kind: "hops", hops: n });

describe("clientIp with trusted proxy hops", () => {
  it("ignores entries the client put in front of the real address", () => {
    // The client sent "1.1.1.1, 2.2.2.2"; our one proxy appended the real peer.
    expect(clientIp(xff("1.1.1.1, 2.2.2.2, 203.0.113.7"), hops(1))).toBe("203.0.113.7");
    // Two proxies: the outer one appended the client, the inner one the outer proxy.
    expect(clientIp(xff("1.1.1.1, 203.0.113.7, 10.0.0.2"), hops(2))).toBe("203.0.113.7");
  });
  it("gives one client one address however it varies the forged part", () => {
    const seen = new Set(Array.from({ length: 50 }, (_, i) => clientIp(xff(`198.51.100.${i}, 203.0.113.7`), hops(1))));
    expect([...seen]).toEqual(["203.0.113.7"]);
  });
  it("trusts nothing with zero hops", () => {
    expect(clientIp(xff("203.0.113.7"), hops(0))).toBe(UNKNOWN_IP);
  });
  it("trusts nothing when the chain is shorter than the proxies we run", () => {
    expect(clientIp(xff("203.0.113.7"), hops(2))).toBe(UNKNOWN_IP);
    expect(clientIp(new Headers(), hops(1))).toBe(UNKNOWN_IP);
  });
  it("rejects values that are not IP addresses", () => {
    expect(clientIp(xff("203.0.113.7, not-an-ip"), hops(1))).toBe(UNKNOWN_IP);
    expect(clientIp(xff("203.0.113.7, "), hops(1))).toBe(UNKNOWN_IP);
    expect(clientIp(xff("999.1.1.1"), hops(1))).toBe(UNKNOWN_IP);
  });
  it("normalises ports, brackets and IPv4-mapped IPv6", () => {
    expect(clientIp(xff("203.0.113.7:4321"), hops(1))).toBe("203.0.113.7");
    expect(clientIp(xff("[2001:DB8::1]:443"), hops(1))).toBe("2001:db8::1");
    expect(clientIp(xff("::ffff:203.0.113.7"), hops(1))).toBe("203.0.113.7");
  });
});

describe("clientIp with a platform header", () => {
  const policy: IpPolicy = { kind: "header", name: "x-vercel-forwarded-for" };
  it("reads only that header and never falls back to X-Forwarded-For", () => {
    const headers = new Headers({ "x-forwarded-for": "1.1.1.1", "x-vercel-forwarded-for": "203.0.113.7" });
    expect(clientIp(headers, policy)).toBe("203.0.113.7");
    expect(clientIp(xff("1.1.1.1"), policy)).toBe(UNKNOWN_IP);
  });
  it("rejects a list where one address is expected", () => {
    expect(clientIp(new Headers({ "x-vercel-forwarded-for": "1.1.1.1, 203.0.113.7" }), policy)).toBe(UNKNOWN_IP);
  });
});

describe("ipPolicy", () => {
  it("trusts nothing by default and the platform header on Vercel", () => {
    expect(ipPolicy({})).toEqual({ kind: "hops", hops: 0 });
    expect(ipPolicy({ VERCEL: "1" })).toEqual({ kind: "header", name: "x-vercel-forwarded-for" });
  });
  it("lets explicit settings win", () => {
    expect(ipPolicy({ VERCEL: "1", TRUSTED_PROXY_HOPS: "2" })).toEqual({ kind: "hops", hops: 2 });
    expect(ipPolicy({ TRUSTED_IP_HEADER: "CF-Connecting-IP", TRUSTED_PROXY_HOPS: "2" })).toEqual({
      kind: "header",
      name: "cf-connecting-ip",
    });
  });
  it("throws on settings that would silently weaken the limit", () => {
    expect(() => ipPolicy({ TRUSTED_PROXY_HOPS: "-1" })).toThrow("TRUSTED_PROXY_HOPS");
    expect(() => ipPolicy({ TRUSTED_PROXY_HOPS: "one" })).toThrow("TRUSTED_PROXY_HOPS");
    expect(() => ipPolicy({ TRUSTED_IP_HEADER: "X-Forwarded-For" })).toThrow("TRUSTED_PROXY_HOPS");
  });
});
