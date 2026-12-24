import { describe, expect, it } from "vitest";
import { SIGNUP_HONEYPOT, isHoneypotFilled, signupLimitReached } from "./signup-guard";

describe("signup guard", () => {
  it("allows a few signups from one IP, then stops", () => {
    expect(signupLimitReached(0, 0)).toBe(false);
    expect(signupLimitReached(2, 2)).toBe(false);
    expect(signupLimitReached(3, 3)).toBe(true);
    expect(signupLimitReached(0, 10)).toBe(true);
  });

  it("spots a filled honeypot", () => {
    const fd = new FormData();
    expect(isHoneypotFilled(fd)).toBe(false);
    fd.set(SIGNUP_HONEYPOT, "   ");
    expect(isHoneypotFilled(fd)).toBe(false);
    fd.set(SIGNUP_HONEYPOT, "http://spam.example");
    expect(isHoneypotFilled(fd)).toBe(true);
  });
});
