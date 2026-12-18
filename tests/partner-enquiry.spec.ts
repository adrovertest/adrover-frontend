import { expect, test, type Page } from "@playwright/test";

async function fillEnquiry(page: Page) {
  await page.locator('[name="fullName"]').fill("Driver Example");
  await page.locator('[name="phone"]').fill("9876543210");
  await page.locator('[name="email"]').fill("driver@example.com");
  await page.locator('[name="vehicleNumber"]').fill("TG09AB1234");
  await page.locator('[name="vehicleModel"]').fill("Swift");
  await page.locator('[name="message"]').fill("Please contact me.");
  await page.locator('[name="consent"]').check();
}

test("submits the required fields and license as multipart data", async ({ page }) => {
  await page.goto("partner.html");
  await fillEnquiry(page);
  await page.locator('[name="licenseFile"]').setInputFiles({
    name: "license.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("license contents"),
  });
  await page.route("**/api/v1/drivers/enquiry", async (route) => {
    const request = route.request();
    expect(request.method()).toBe("POST");
    expect(request.headers()["content-type"]).toContain("multipart/form-data; boundary=");
    const body = request.postData()!;
    for (const [name, value] of Object.entries({
      fullName: "Driver Example",
      phone: "9876543210",
      email: "driver@example.com",
      vehicleNumber: "TG09AB1234",
      vehicleModel: "Swift",
      city: "Hyderabad",
      message: "Please contact me.",
    })) {
      expect(body).toContain(`name="${name}"\r\n\r\n${value}`);
    }
    expect(body).toContain('name="licenseFile"; filename="license.pdf"');
    expect(body).toContain("license contents");
    await route.fulfill({ status: 200, json: { success: true } });
  });
  await page.getByRole("button", { name: /send enquiry/i }).click();
  await expect(page.getByRole("status")).toContainText("Enquiry sent successfully");
  await expect(page.locator('[name="fullName"]')).toHaveValue("");
});

test("requires all fields and rejects invalid licenses", async ({ page }) => {
  await page.goto("partner.html");
  for (const name of ["fullName", "phone", "email", "vehicleNumber", "vehicleModel", "city", "message", "licenseFile"]) {
    await expect(page.locator(`[name="${name}"]`)).toHaveAttribute("required", "");
  }
  await expect(page.locator('[name="message"]')).toHaveAttribute("maxlength", "2000");
  await fillEnquiry(page);
  const file = page.locator('[name="licenseFile"]');
  await file.setInputFiles({ name: "license.txt", mimeType: "text/plain", buffer: Buffer.from("invalid") });
  await page.getByRole("button", { name: /send enquiry/i }).click();
  await expect(page.getByRole("alert")).toContainText("Choose a PDF, JPG or PNG file");
  await file.setInputFiles({ name: "license.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
  await page.getByRole("button", { name: /send enquiry/i }).click();
  await expect(page.getByRole("alert")).toContainText("5 MB or smaller");
});

test("preserves the form when the server rejects an enquiry", async ({ page }) => {
  await page.goto("partner.html");
  await fillEnquiry(page);
  await page.locator('[name="licenseFile"]').setInputFiles({ name: "license.png", mimeType: "image/png", buffer: Buffer.from("image") });
  await page.route("**/api/v1/drivers/enquiry", (route) => route.fulfill({ status: 400, json: { message: "Invalid enquiry" } }));
  await page.getByRole("button", { name: /send enquiry/i }).click();
  await expect(page.getByRole("alert")).toHaveText("Invalid enquiry");
  await expect(page.locator('[name="fullName"]')).toHaveValue("Driver Example");
  await expect(page.locator('[name="licenseFile"]')).not.toHaveValue("");
});
