import assert from "node:assert/strict";
import { chromium } from "@playwright/test";

// Public, signed-out smoke checks. No account or email submission required.
const origin = new URL(process.argv[2] || "http://localhost:5173").origin;
const browser = await chromium.launch();
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 940 } });
    const errors = [];
    page.on("pageerror", (err) => errors.push(err.message));
    const response = await page.goto(origin + "/admin/dashboard");
    assert.equal(response.status(), 200);
    await page.waitForSelector("input[name=email]", { timeout: 22000 });
    assert.equal(new URL(page.url()).pathname, "/admin");
    await page.getByRole("button", { name: "Sign in with Google" }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.match(
      await page.locator("h1").evaluate((el) => getComputedStyle(el).fontFamily),
      /Lilita One/,
    );
    await page.getByRole("button", { name: "Set up a password" }).click();
    await page.getByRole("button", { name: "Verify email" }).waitFor();
    await page.getByRole("button", { name: "Back to sign in" }).click();
    await page.getByRole("button", { name: "Forgot password?" }).click();
    await page.getByRole("button", { name: "Send recovery link" }).waitFor();
    await page.getByRole("button", { name: "Back to sign in" }).click();
    await page.locator("button.action:enabled").waitFor();
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    );
    assert.deepEqual(errors, []);
    console.log(width, "signed-out redirect, recovery and login ready");
    await page.close();
  }
} finally {
  await browser.close();
}
