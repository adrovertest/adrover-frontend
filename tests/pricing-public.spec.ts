import { expect, test } from "@playwright/test";

test("pricing uses plays and days without a cab selector and sends the estimate", async ({ page }) => {
  await page.route("**/api/inquiries", (route) => route.fulfill({ status: 200, json: { status: "accepted" } }));
  await page.goto("pricing/#planner");
  await expect(page.locator("#vehicle-count")).toHaveCount(0);
  await expect(page.locator("#planner")).not.toContainText(/number of cabs|choose 10|house ad|inclusive start date/i);
  await expect(page.locator("#total-plays")).toHaveText("7,000");
  await expect(page.locator("#total-cost")).toHaveText("₹2,100");
  await expect(page.locator(".pricing-page")).not.toContainText(/does not accept payments|preview files are not transferred/i);
  await expect(page.locator("#video-privacy")).toContainText("not sent with your enquiry");

  const plays = page.locator("#daily-play-count");
  await expect(plays).toHaveAttribute("step", "1000");
  await plays.focus();
  await plays.press("ArrowUp");
  await expect(plays).toHaveValue("2000");
  await plays.press("ArrowDown");
  await expect(plays).toHaveValue("1000");
  await plays.fill("999");
  await expect(page.locator("#pricing-error")).toContainText("at least 1,000");
  await expect(page.locator("#continue-enquiry")).toBeDisabled();
  await plays.fill("2500");
  await expect(plays).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#pricing-error")).toContainText("multiples of 1,000");
  await expect(page.locator("#total-cost")).toHaveText("—");
  await expect(page.locator("#continue-enquiry")).toBeDisabled();
  await plays.fill("2000");
  await page.locator("#campaign-days").fill("6");
  await expect(page.locator("#pricing-error")).toContainText("at least 7 days");
  await expect(page.locator("#continue-enquiry")).toBeDisabled();
  await page.locator("#campaign-days").fill("14");
  await expect(page.locator("#total-plays")).toHaveText("28,000");
  await expect(page.locator("#total-cost")).toHaveText("₹8,400");
  await page.locator("#continue-enquiry").click();
  await expect(page).toHaveURL(/contact\/\?vehicles=10&days=14&dailyPlays=2000&type=Cabs/);
  await expect(page.locator("#incoming-campaign")).toContainText("2,000 plays per day × 14 days = 28,000");
  await expect(page.locator("#incoming-campaign")).not.toContainText("Requested fleet");

  await page.locator("#contact-name").fill("Test Customer");
  await page.locator("#business-name").fill("Test Business");
  await page.locator("#work-email").fill("customer@example.com");
  await page.locator("#campaign-goal").selectOption({ label: "Introduce my business" });
  await page.locator("#campaign-message").fill("Please contact me.");
  const request = page.waitForRequest((request) => request.url().endsWith("/api/inquiries") && request.method() === "POST");
  await page.getByRole("button", { name: "Submit enquiry" }).click();
  const body = (await request).postDataJSON();
  expect(body.message).toContain("2,000 plays per day × 14 days = 28,000");
  expect(body.message).toContain("₹8,400");
  expect(body.message).toContain("Please contact me.");
  expect(body.message).not.toContain("Requested fleet");
  await expect(page.locator("#enquiry-status")).toHaveText("Enquiry sent successfully.");
});

test("enquiry reports notification failures and validation errors honestly", async ({ page }) => {
  let outcome = "saved_notification_failed";
  await page.route("**/api/inquiries", (route) => outcome === "invalid"
    ? route.fulfill({ status: 400, json: { errors: { phone: ["Enter a valid phone number."] } } })
    : route.fulfill({ json: { status: outcome } }));
  await page.goto("contact/");
  const fill = async () => {
    await page.getByLabel("Your name").fill("Test Customer");
    await page.getByLabel("Business name").fill("Test Business");
    await page.getByLabel("Work email").fill("customer@example.com");
    await page.getByLabel("Campaign objective").selectOption({ label: "Introduce my business" });
  };
  await fill();
  await page.getByRole("button", { name: "Submit enquiry" }).click();
  await expect(page.locator("#enquiry-status")).toContainText("saved, but the email notification");
  outcome = "simulated";
  await fill();
  await page.getByRole("button", { name: "Submit enquiry" }).click();
  await expect(page.locator("#enquiry-status")).toContainText("test mode. No email was sent");
  outcome = "invalid";
  await fill();
  await page.getByRole("button", { name: "Submit enquiry" }).click();
  await expect(page.locator(".enquiry-form .error").last()).toContainText("Enter a valid phone number.");
  await expect(page.getByLabel("Your name")).toHaveValue("Test Customer");
});
