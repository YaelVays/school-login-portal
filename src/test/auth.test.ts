import { describe, it, expect } from "vitest";
import { decodeJWT } from "@/context/AuthContext";

// בונה טוקן בפורמט של השרת (רק החלק האמצעי חשוב לפענוח בצד הלקוח)
function makeToken(payload: Record<string, unknown>): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const base64 = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${base64}.signature`;
}

const future = Math.floor(Date.now() / 1000) + 3600;

describe("decodeJWT", () => {
  it("reads id, Hebrew name and role from .NET claims", () => {
    const token = makeToken({
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": "0",
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name": "מנהל מערכת",
      "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": "Admin",
      exp: future,
    });

    expect(decodeJWT(token)).toEqual({ id: "0", name: "מנהל מערכת", role: "admin", token });
  });

  it("rejects an expired token", () => {
    const token = makeToken({
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": "1",
      "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": "Student",
      exp: Math.floor(Date.now() / 1000) - 10,
    });

    expect(decodeJWT(token)).toBeNull();
  });

  it("rejects garbage and unknown roles", () => {
    expect(decodeJWT("not-a-token")).toBeNull();
    expect(
      decodeJWT(makeToken({
        "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": "1",
        role: "hacker",
        exp: future,
      })),
    ).toBeNull();
  });
});
