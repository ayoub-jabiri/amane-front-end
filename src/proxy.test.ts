import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";

const request = (path: string, cookie?: string) =>
  new NextRequest("http://admin.test" + path, { headers: cookie ? { cookie } : {} });
const SESSION = "amane_admin_session=7%7Ctoken";

describe("proxy: admin protection", () => {
  it("sends visitors without the session cookie to /admin/login", () => {
    for (const path of ["/admin", "/admin/incidents", "/admin/flags?x=1", "/admin/centers"]) {
      const res = proxy(request(path));
      expect(res.status).toBe(307);
      expect(new URL(res.headers.get("location")!).pathname).toBe("/admin/login");
      expect(new URL(res.headers.get("location")!).search).toBe("");
    }
  });

  it("lets anonymous visitors reach the login page, never indexed or cached", () => {
    const res = proxy(request("/admin/login"));
    expect(res.status).toBe(200);
    expect(res.headers.get("x-middleware-next")).toBe("1");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("lets a signed-in admin through and skips the login page", () => {
    expect(proxy(request("/admin/incidents", SESSION)).headers.get("x-middleware-next")).toBe("1");
    const res = proxy(request("/admin/login", SESSION));
    expect(new URL(res.headers.get("location")!).pathname).toBe("/admin");
  });

  it("does not touch the public, locale-prefixed site (and sets no admin cookie there)", () => {
    const res = proxy(request("/fr/map", SESSION));
    expect(res.headers.get("x-middleware-next")).toBe("1");
    expect(res.headers.get("X-Robots-Tag")).toBeNull();
    expect(new URL(proxy(request("/map")).headers.get("location")!).pathname).toMatch(/^\/(ar|fr|en|ary|zgh)\/map$/);
  });

  it("does not treat lookalike paths as admin", () => {
    const res = proxy(request("/administrator"));
    expect(res.headers.get("location")).not.toContain("/admin/login");
  });
});
