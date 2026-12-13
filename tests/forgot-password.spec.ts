import { expect, test } from "@playwright/test";

test("client can request and complete password recovery", async ({ page }) => {
  const sends: string[] = [];
  const resets: unknown[] = [];
  await page.route("**/api/v1/auth/password-reset/check-email", async (route) => {
    await route.fulfill({ json: { success: true } });
  });
  await page.route("**/api/v1/auth/password-reset/send", async (route) => {
    sends.push(route.request().postDataJSON().email);
    await route.fulfill({ json: { success: true } });
  });
  await page.route("**/api/v1/auth/password-reset/complete", async (route) => {
    const body = route.request().postDataJSON();
    resets.push(body);
    if (body.code !== "123456") {
      await route.fulfill({ status: 400, json: { message: "Invalid or expired reset code." } });
    } else {
      await route.fulfill({ json: { success: true } });
    }
  });
  await page.goto("login.html");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email address").fill("user@example.com");
  await page.getByLabel("Email address").blur();
  await expect(page.getByRole("status")).toContainText("Account found");
  expect(sends).toHaveLength(0);
  await page.getByRole("button", { name: "Send reset code" }).click();
  await expect(page.getByRole("status")).toContainText("If an active account exists");
  await expect(page.getByLabel("Email address")).toHaveAttribute("readonly", "");
  await page.getByLabel("Reset code").fill("000000");
  await page.getByLabel("New password", { exact: true }).fill("StrongPass1!");
  await page.getByLabel("Confirm new password").fill("Different1!");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("alert")).toContainText("Passwords do not match");
  expect(resets).toHaveLength(0);
  await page.getByLabel("Confirm new password").fill("StrongPass1!");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("alert")).toContainText("Invalid or expired reset code");
  await page.getByRole("button", { name: "Resend code" }).click();
  await expect(page.getByLabel("Reset code")).toHaveValue("");
  await page.getByLabel("Reset code").fill("123456");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("heading", { name: "Password updated" })).toBeVisible();
  expect(sends).toEqual(["user@example.com", "user@example.com"]);
  expect(resets[1]).toEqual({ email: "user@example.com", code: "123456", newPassword: "StrongPass1!" });
  await page.getByRole("button", { name: "Back to sign in" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
});

test("only a current eligible email can request a reset code", async ({ page }) => {
  const sends: string[] = [];
  let releaseCheck: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => { releaseCheck = resolve; });
  await page.route("**/api/v1/auth/password-reset/check-email", async (route) => {
    const email = route.request().postDataJSON().email;
    if (email === "slow@example.com") await gate;
    if (email === "missing@example.com") {
      await route.fulfill({ status: 404, json: { success: false, message: "No active client account was found for this email." } });
    } else {
      await route.fulfill({ json: { success: true } });
    }
  });
  await page.route("**/api/v1/auth/password-reset/send", async (route) => {
    sends.push(route.request().postDataJSON().email);
    await route.fulfill({ json: { success: true } });
  });
  await page.goto("login.html");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  const email = page.getByLabel("Email address");
  await email.fill("missing@example.com");
  await email.blur();
  await expect(page.getByRole("alert")).toContainText("No active client account");
  await expect(page.getByRole("button", { name: "Send reset code" })).toHaveCount(0);
  expect(sends).toHaveLength(0);
  await email.fill("slow@example.com");
  await email.blur();
  await expect(page.getByText("Checking your email...")).toBeVisible();
  await email.fill("missing@example.com");
  releaseCheck?.();
  await expect(page.getByRole("button", { name: "Check email" })).toBeVisible();
  await email.blur();
  await expect(page.getByRole("alert")).toContainText("No active client account");
  await expect(page.getByRole("button", { name: "Send reset code" })).toHaveCount(0);
  expect(sends).toHaveLength(0);
});
