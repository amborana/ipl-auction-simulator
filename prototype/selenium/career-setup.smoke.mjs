import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { chromium } from "@playwright/test";

const baseUrl = "http://127.0.0.1:4174";
const server = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4174"], {
  stdio: "ignore",
});
const options = new chrome.Options()
  .setChromeBinaryPath(chromium.executablePath())
  .addArguments("--headless=new", "--no-sandbox", "--disable-dev-shm-usage");
let driver;

try {
  driver = await new Builder().forBrowser("chrome").setChromeOptions(options).build();
  await driver.manage().setTimeouts({ pageLoad: 20_000, implicit: 0 });
  let loaded = false;
  let lastError;
  for (let attempt = 0; attempt < 20 && !loaded; attempt += 1) {
    try {
      await driver.get(baseUrl);
      loaded = true;
    } catch (error) {
      lastError = error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  if (!loaded) throw lastError ?? new Error("Vite server did not become available");
  await driver.wait(until.titleIs("Franchise Manager · Career Mode"), 15_000);
  // @AC-CULT-001
  // @AC-LEAD-001
  // @AC-STAFF-001
  // @AC-DYN-001
  await driver.wait(async () => {
    const currentBody = await driver.findElement(By.css("body")).getText();
    return currentBody.includes("Choose your era");
  }, 15_000, "career setup screen should finish loading from IndexedDB");
  const body = await driver.findElement(By.css("body")).getText();
  assert.match(body, /Choose your era/, "career setup screen should render");
  assert.match(body, /Create career/i, "career creation action should be visible");
  assert.match(body, /Maximum pre-auction signings/, "configurable signing rules should be visible");
  const cultureSelect = await driver.findElement(By.css('select[aria-label="Franchise culture"]'));
  await cultureSelect.sendKeys("YOUTH_DEVELOPMENT");
  const governanceSelect = await driver.findElement(By.css('select[aria-label="Leadership and decision model"]'));
  await governanceSelect.sendKeys("BOARD_OVERSIGHT");
  await driver.findElement(By.xpath("//button[contains(., 'Create career')]")).click();
  await driver.wait(until.elementLocated(By.css('[data-testid="franchise-culture"]')), 20_000);
  await driver.wait(async () => (await driver.findElement(By.css('[data-testid="franchise-culture"]')).getText()).includes("Youth development"), 10_000);
  assert.match(await driver.findElement(By.css('[data-testid="franchise-culture"]')).getText(), /Youth development/);
  const governance = await driver.findElement(By.css('[data-testid="leadership-governance"]')).getText();
  assert.match(governance, /BOARD OVERSIGHT/);
  assert.match(governance, /DIRECTOR OF CRICKET/);
  const staffCandidate = await driver.findElement(By.css('select[aria-label="Staff candidate"]'));
  assert.ok(await staffCandidate.getAttribute("value") !== "");
  const staffingAuthority = await driver.findElement(By.css('select[aria-label="Staffing authority"]'));
  assert.equal(await staffingAuthority.getAttribute("value"), "BOARD");
  await driver.findElement(By.css('[data-testid="hire-staff"]')).click();
  await driver.wait(until.elementLocated(By.css('[data-testid="staff-contract"]')), 10_000);
  const contractText = await driver.findElement(By.css('[data-testid="staff-contract"]')).getText();
  assert.match(contractText, /Simulation .* Candidate 1/);
  assert.match(await driver.findElement(By.css('[data-testid="staff-budget"]')).getText(), /Committed: ₹/);
  await driver.executeScript("const s = document.querySelector('select[aria-label=\\"Staff candidate\\"]'); const option = Array.from(s.options).find((item) => item.text.includes('Performance analyst')); s.value = option.value; s.dispatchEvent(new Event('change', { bubbles: true }));");
  await driver.findElement(By.css('[data-testid="hire-staff"]')).click();
  await driver.wait(until.elementsLocated(By.css('[data-testid="staff-contract"]')), 10_000);
  await driver.wait(until.elementLocated(By.css('[data-testid="team-relationship"]')), 10_000);
  const moraleBeforeMeeting = parseFloat(await driver.findElement(By.css('[data-testid="team-morale"]')).getText());
  await driver.findElement(By.css('[data-testid="team-meeting"]')).click();
  await driver.wait(async () => parseFloat(await driver.findElement(By.css('[data-testid="team-morale"]')).getText()) > moraleBeforeMeeting, 5_000);
  const moraleAfterMeeting = parseFloat(await driver.findElement(By.css('[data-testid="team-morale"]')).getText());
  assert.ok(moraleAfterMeeting > moraleBeforeMeeting);
  const relationship = await driver.findElement(By.css('[data-testid="team-relationship"]'));
  await relationship.findElement(By.xpath(".//button[contains(., 'Mediate relationship')]")).click();
  await driver.wait(async () => (await relationship.getText()).includes("Mediated"), 5_000);
  await driver.wait(async () => (await driver.findElement(By.css(".save-state")).getText()).includes("Saved locally"), 10_000);
  await driver.navigate().refresh();
  await driver.wait(until.elementLocated(By.css('[data-testid="franchise-culture"]')), 20_000);
  assert.match(await driver.findElement(By.css('[data-testid="franchise-culture"]')).getText(), /Youth development/);
  const restoredGovernance = await driver.findElement(By.css('[data-testid="leadership-governance"]')).getText();
  assert.match(restoredGovernance, /BOARD OVERSIGHT/);
  assert.match(restoredGovernance, /DIRECTOR OF CRICKET/);
  const restoredStaffContracts = await driver.findElements(By.css('[data-testid="staff-contract"]'));
  assert.equal(restoredStaffContracts.length, 2);
  assert.match(await driver.findElement(By.css('[data-testid="staff-budget"]')).getText(), /Committed: ₹/);
  const restoredMorale = parseFloat(await driver.findElement(By.css('[data-testid="team-morale"]')).getText());
  assert.ok(restoredMorale > 0);
  const restoredRelationship = await driver.findElement(By.css('[data-testid="team-relationship"]'));
  assert.match(await restoredRelationship.getText(), /Mediated/);
  assert.equal(await restoredRelationship.findElement(By.xpath(".//button")).isEnabled(), false);
  console.log("Selenium passed: staff contracts, team meeting morale and relationship mediation survive local save/restore.");
} finally {
  if (driver) await driver.quit();
  server.kill("SIGTERM");
}
