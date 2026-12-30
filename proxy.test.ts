import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

const planCookie = async (url: string) => (await proxy(new NextRequest(url, { headers: { host: new URL(url).host } }))).cookies.get("signupPlan")?.value;

describe("the plan picked on the pricing page", () => {
  it("is remembered from /register, on the main and the app host", async () => {
    expect(await planCookie("https://casho.store/register?plan=growth&cycle=yearly")).toBe("growth.yearly");
    expect(await planCookie("https://app.casho.store/register?plan=scale")).toBe("scale.monthly");
  });

  it("is ignored elsewhere", async () => {
    expect(await planCookie("https://casho.store/register")).toBeUndefined();
    expect(await planCookie("https://casho.store/register?plan=%3Cscript%3E")).toBeUndefined();
    expect(await planCookie("https://app.casho.store/change-plan?plan=growth")).toBeUndefined();
    expect(await planCookie("https://mystore.casho.store/register?plan=growth")).toBeUndefined();
  });
});
