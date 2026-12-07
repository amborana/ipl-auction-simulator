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
  // @AC-DEV-001
  // @AC-VENUE-001
  await driver.wait(async () => {
    const currentBody = await driver.findElement(By.css("body")).getText();
    return currentBody.includes("Choose your era");
  }, 15_000, "career setup screen should finish loading from IndexedDB");
  const body = await driver.findElement(By.css("body")).getText();
  assert.match(body, /Choose your era/, "career setup screen should render");
  assert.match(body, /Create career/i, "career creation action should be visible");
  assert.match(body, /Maximum pre-auction signings/, "configurable signing rules should be visible");
  const venueSetup = await driver.findElement(By.css('[data-testid="venue-context-setup"]'));
  assert.match(await venueSetup.getText(), /neutral|broad/i);
  const venueSelect = await driver.findElement(By.css('select[aria-label="Simulation home venue"]'));
  await venueSelect.sendKeys("New Chandigarh");
  assert.match(await venueSelect.getAttribute("value"), /new-chandigarh/);
  const cultureSelect = await driver.findElement(By.css('select[aria-label="Franchise culture"]'));
  await cultureSelect.sendKeys("YOUTH_DEVELOPMENT");
  const governanceSelect = await driver.findElement(By.css('select[aria-label="Leadership and decision model"]'));
  await governanceSelect.sendKeys("BOARD_OVERSIGHT");
  await driver.findElement(By.xpath("//button[contains(., 'Create career')]")).click();
  await driver.wait(until.elementLocated(By.css('[data-testid="venue-context"]')), 20_000);
  const venueContextText = await driver.findElement(By.css('[data-testid="venue-context"]')).getText();
  assert.match(venueContextText, /New Chandigarh/);
  assert.match(venueContextText, /City-level identity only/);
  assert.match(venueContextText, /zero venue-specific observations/);
  await driver.wait(async () => (await driver.findElement(By.css(".save-state")).getText()).includes("Saved locally"), 10_000);
  await driver.navigate().refresh();
  await driver.wait(until.elementLocated(By.css('[data-testid="venue-context"]')), 20_000);
  assert.match(await driver.findElement(By.css('[data-testid="venue-context"]')).getText(), /New Chandigarh/);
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
  await driver.findElement(By.xpath("//select[@aria-label='Staff candidate']/option[contains(., 'Performance analyst')]")).click();
  await driver.findElement(By.css('[data-testid="hire-staff"]')).click();
  await driver.wait(until.elementsLocated(By.css('[data-testid="staff-contract"]')), 10_000);
  await driver.wait(until.elementLocated(By.css('[data-testid="team-relationship"]')), 10_000);
  const moraleBeforeMeeting = parseFloat(await driver.findElement(By.css('[data-testid="team-morale"]')).getText());
  await driver.findElement(By.css('[data-testid="team-meeting"]')).click();
  await driver.wait(async () => parseFloat(await driver.findElement(By.css('[data-testid="team-morale"]')).getText()) > moraleBeforeMeeting, 5_000);
  const moraleAfterMeeting = parseFloat(await driver.findElement(By.css('[data-testid="team-morale"]')).getText());
  assert.ok(moraleAfterMeeting > moraleBeforeMeeting);
  await driver.findElement(By.css('[data-testid="team-relationship"]'))
    .findElement(By.xpath(".//button[contains(., 'Mediate relationship')]")).click();
  await driver.wait(async () => (await driver.findElement(By.css('[data-testid="team-relationship"]')).getText()).includes("Mediated"), 5_000);
  await driver.findElement(By.css('input[placeholder="Enter a name"]')).sendKeys("Simulation Academy Batter");
  await driver.findElement(By.xpath("//button[contains(., 'Add custom player to market')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(@class, 'player-row') and contains(., 'Simulation Academy Batter')]")), 10_000);
  await driver.findElement(By.xpath("//button[contains(@class, 'player-row') and contains(., 'Simulation Academy Batter')]")).click();
  await driver.wait(async () => (await driver.findElement(By.css(".player-detail h3")).getText()) === "Simulation Academy Batter",
    5_000, "the custom player should become the selected market player");
  const offerSalary = await driver.findElement(By.css(".offer-form input"));
  await offerSalary.clear();
  await offerSalary.sendKeys("2000");
  assert.equal(await offerSalary.getAttribute("value"), "2000", "the intended offer amount should be entered");
  await driver.findElement(By.xpath("//button[contains(., 'Submit offer')]")).click();
  await driver.wait(async () => {
    const history = await driver.findElements(By.css(".offer-history"));
    const errors = await driver.findElements(By.css('[role="alert"]'));
    return history.length > 0 || errors.length > 0;
  }, 5_000, "offer submission should either appear in history or report a validation error");
  const submittedHistory = await driver.findElements(By.css(".offer-history"));
  assert.ok(submittedHistory.length > 0,
    "offer submission failed: " + (await driver.findElement(By.css("body")).getText()).slice(-2200));
  await driver.wait(async () => (await driver.findElement(By.css('[role="status"]')).getText()).includes("Offer submitted"),
    5_000, "the custom-player offer should be submitted");
  await driver.findElement(By.xpath("//button[contains(., 'Resolve player')]")).click();
  const offerStatus = By.css(".offer-history .offer-line b");
  await driver.wait(async () => {
    const statuses = await driver.findElements(offerStatus);
    return statuses.length > 0 && (await statuses[0].getText()) !== "PENDING";
  }, 10_000).catch(async () => {
    const statusNodes = await driver.findElements(offerStatus);
    const currentStatus = statusNodes.length ? await statusNodes[0].getText() : "NO_STATUS";
    throw new Error("player decision did not resolve; status=" + currentStatus + "; page=" +
      (await driver.findElement(By.css("body")).getText()).slice(-2600));
  });
  let resolvedStatus = await driver.findElement(offerStatus).getText();
  if (resolvedStatus === "COUNTERED") {
    await driver.findElement(By.css(".counter-box button")).click();
    await driver.wait(async () => (await driver.findElement(offerStatus).getText()) === "ACCEPTED", 10_000,
      "accepted counteroffer should update the signing ledger");
    resolvedStatus = await driver.findElement(offerStatus).getText();
  }
  assert.equal(resolvedStatus, "ACCEPTED", "custom player must be signed before development is available");
  await driver.wait(until.elementLocated(By.css('[data-testid="development-profile"]')), 10_000,
    "signed player should receive a development profile; visible page: " +
      (await driver.findElement(By.css("body")).getText()).slice(-1800));
  await driver.findElement(By.xpath("//select[@aria-label='Training coach']/option[contains(., 'Batting coach')]")).click();
  const battingBeforeTraining = parseFloat(await driver.findElement(By.css('[data-testid="development-batting"]')).getText());
  await driver.findElement(By.css('[data-testid="training-session"]')).click();
  await driver.wait(async () => parseFloat(await driver.findElement(By.css('[data-testid="development-batting"]')).getText()) > battingBeforeTraining, 5_000);
  const battingAfterTraining = parseFloat(await driver.findElement(By.css('[data-testid="development-batting"]')).getText());
  assert.ok(battingAfterTraining > battingBeforeTraining);
  assert.ok(parseFloat(await driver.findElement(By.css('[data-testid="development-fatigue"]')).getText()) > 0);
  assert.equal(await driver.findElement(By.css('[data-testid="development-sessions"]')).getText(), "4");
  await driver.wait(async () => (await driver.findElement(By.css(".save-state")).getText()).includes("Saved locally"), 10_000);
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
  assert.equal(parseFloat(await driver.findElement(By.css('[data-testid="development-batting"]')).getText()), battingAfterTraining);
  assert.equal(await driver.findElement(By.css('[data-testid="development-sessions"]')).getText(), "4");
  console.log("Selenium passed: staff, morale, mediation and coached player development survive local save/restore.");
} finally {
  if (driver) await driver.quit();
  server.kill("SIGTERM");
}
