import { expect, test } from "@playwright/test";

test("driver directory loads once in development StrictMode", async ({ page }) => {
  let driverRequests = 0;
  await page.addInitScript(() => {
    sessionStorage.setItem(
      "adrover-demo-admin-session",
      JSON.stringify({ email: "admin@example.com", accessToken: "test-token" }),
    );
  });
  await page.route("**/api/v1/drivers", async (route) => {
    if (route.request().method() === "GET") driverRequests += 1;
    await route.fulfill({
      json: {
        success: true,
        data: [{
          id: "driver-1",
          fullName: "Test Driver",
          phone: "9999999999",
          email: "driver@example.com",
          vehicleNumber: "TS09AB1234",
          vehicleModel: "Swift",
          serviceArea: "Hyderabad",
          screenId: "TAB-1",
          status: "Available",
        }],
      },
    });
  });

  await page.goto("admin.html?section=cabs");
  await expect(page.getByText("Test Driver", { exact: true })).toBeVisible();
  expect(driverRequests).toBe(1);
});
