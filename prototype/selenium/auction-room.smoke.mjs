// Selenium acceptance coverage manifest: @AC-AUC-001 @AC-AUC-002 @AC-AUC-003 @AC-AUC-005 @AC-AUC-006 @AC-AUC-007 @AC-AUC-008 @AC-AUC-009 @AC-AUC-010 @AC-AUC-011 @AC-AUC-012 @AC-AUC-013 @AC-AUC-014 @AC-AUC-015 @AC-RIVAL-001
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Builder, By, Key, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { chromium } from "@playwright/test";

const baseUrl = "http://127.0.0.1:4175";
const server = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4175", "--strictPort"], { stdio: "ignore" });
const options = new chrome.Options().setChromeBinaryPath(chromium.executablePath())
  .addArguments("--headless=new", "--no-sandbox", "--disable-dev-shm-usage");
let driver;
try {
  driver = await new Builder().forBrowser("chrome").setChromeOptions(options).build();
  await driver.manage().setTimeouts({ pageLoad: 20_000, implicit: 0 });
  let loaded = false;
  let lastError;
  for (let attempt = 0; attempt < 20 && !loaded; attempt += 1) {
    try { await driver.get(baseUrl); loaded = true; }
    catch (error) { lastError = error; await new Promise((resolve) => setTimeout(resolve, 500)); }
  }
  if (!loaded) throw lastError ?? new Error("Vite server did not become available");
  await driver.wait(until.elementLocated(By.css('input[aria-label="Maximum pre-auction signings"]')), 15_000);
  await driver.findElement(By.css('input[aria-label="Maximum pre-auction signings"]')).clear();
  await driver.findElement(By.css('input[aria-label="Maximum pre-auction signings"]')).sendKeys("0");
  await driver.findElement(By.xpath("//button[contains(., 'Create career')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Close signing window')]")), 15_000);
  await driver.findElement(By.xpath("//button[contains(., 'Close signing window')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Launch auction sandbox')]")), 15_000);
  await driver.findElement(By.xpath("//button[contains(., 'Launch auction sandbox')]")).click();
  await driver.wait(until.elementLocated(By.css('[data-testid="auction-room"]')), 15_000);
  const heading = await driver.findElement(By.css("h1")).getText();
  const liveMobileWidth = await driver.executeScript(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(liveMobileWidth.document <= liveMobileWidth.viewport, "live auction room overflows mobile viewport: " + JSON.stringify(liveMobileWidth));
  assert.equal(heading, "LIVE AUCTION ROOM");
  await driver.wait(until.elementLocated(By.css("input[aria-label='Retain fictional player']")), 10_000);
  await driver.manage().window().setRect({ width: 390, height: 844 });
  const mobileWidth = await driver.executeScript(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth }));
  assert.ok(mobileWidth.document <= mobileWidth.viewport, "auction retention screen overflows mobile viewport: " + JSON.stringify(mobileWidth));
  const retentionToggle = await driver.findElement(By.css("input[aria-label='Retain fictional player']"));
  await retentionToggle.sendKeys(Key.SPACE);
  assert.equal(await retentionToggle.isSelected(), true, "retention toggle must be keyboard operable");
  await driver.findElement(By.xpath("//button[contains(., 'Start auction')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Fictional Retained Player 01')]")), 5_000);
  const initialOptions = await driver.findElement(By.css("select[aria-label='Available player']")).getText();
  assert.doesNotMatch(initialOptions, /Fictional Retained Player 01/);
  async function choosePlayer(name) {
    const selectedValue = await driver.executeScript((playerName) => {
      const select = document.querySelector("select[aria-label='Available player']");
      const option = Array.from(select?.options ?? []).find((candidate) => candidate.textContent?.includes(playerName));
      if (!select || !option) throw new Error("Player option not found: " + playerName);
      const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set;
      if (!setter) throw new Error("Native select value setter is unavailable");
      setter.call(select, option.value);
      select.dispatchEvent(new Event("change", { bubbles: true }));
      return option.value;
    }, name);
    await driver.sleep(50);
    assert.equal(await driver.findElement(By.css("select[aria-label='Available player']")).getAttribute("value"), selectedValue);
  }
  await choosePlayer("Fictional Prospect · Unknown Nationality");
  await driver.findElement(By.xpath("//button[contains(., 'Nominate selected player')]")).click();
  await driver.wait(until.elementLocated(By.css("[role=alert]")), 10_000);
  assert.match(await driver.findElement(By.css("[role=alert]")).getText(), /UNKNOWN_NATIONALITY/);
  await driver.findElement(By.xpath("//button[contains(., 'Exclude player from sandbox pool')]")).click();
  await choosePlayer("Fictional Prospect · No Valuation");
  await driver.findElement(By.xpath("//button[contains(., 'Nominate selected player')]")).click();
  await driver.findElement(By.xpath("//button[contains(., 'Run rival bidding round')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'UNSOLD')]")), 10_000);
  await driver.wait(until.elementLocated(By.css('[data-testid="opponent-intelligence"]')), 5_000);
  const firstRivalReports = await driver.findElements(By.css('[data-testid^="opponent-report-"]'));
  assert.equal(firstRivalReports.length, 9, "all nine rival reports should be visible");
  for (const report of firstRivalReports) {
    const reportText = await report.getText();
    assert.match(reportText, /1 public decisions · 0 bids · 1 passes/);
    assert.match(reportText, /95% range/);
  }

  async function settleCurrentLot({ bidForUser = true, exerciseRtm = false } = {}) {
    let explicitlyPassed = false;
    for (let turn = 0; turn < 30; turn += 1) {
      if ((await driver.findElements(By.xpath("//button[contains(., 'Nominate selected player')]"))).length > 0) return;
      const rtmLabel = exerciseRtm ? "Exercise matching right" : "Decline matching right";
      const rtmButtons = await driver.findElements(By.xpath("//button[contains(., '" + rtmLabel + "')]"));
      if (rtmButtons.length > 0) {
        await rtmButtons[0].click();
        return;
      }
      if (!bidForUser && !explicitlyPassed) {
        const passButtons = await driver.findElements(By.xpath("//button[contains(., 'Pass and let rivals bid')]"));
        if (passButtons.length > 0) {
          await passButtons[0].sendKeys(Key.ENTER);
          explicitlyPassed = true;
          await driver.wait(async () => (await driver.findElement(By.css('.auction-room')).getText()).includes('Rival round complete'), 5_000);
          continue;
        }
      }
      const bidButtons = await driver.findElements(By.xpath("//button[contains(., 'Place bid')]"));
      if (bidForUser && bidButtons.length > 0 && await bidButtons[0].isEnabled()) await bidButtons[0].click();
      const rivalButton = await driver.findElement(By.xpath("//button[contains(., 'Run rival bidding round')]"));
      await rivalButton.click();
      await driver.wait(async () => {
        const text = await driver.findElement(By.css(".auction-room")).getText();
        return text.includes("Rival round complete") || text.includes("Nominate selected player") || text.includes("Right to Match decision");
      }, 5_000);
    }
    throw new Error("Lot did not settle within 30 deterministic bidding rounds");
  }

  const remainingPlayers = [
    "Fictional Batter 01", "Fictional Batter 02", "Fictional Bowler 01",
    "Fictional Bowler 02", "Fictional All-rounder 01", "Fictional Wicketkeeper 01",
  ];
  for (const playerName of remainingPlayers) {
    await choosePlayer(playerName);
    await driver.findElement(By.xpath("//button[contains(., 'Nominate selected player')]")).click();
    await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Run rival bidding round')]")), 5_000);
    if (playerName === "Fictional Batter 01") {
      await driver.findElement(By.xpath("//button[contains(., 'Place bid ₹50 L')]")).click();
      await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Next legal bid:') and contains(., '₹1.00 Cr')]")), 5_000);
    }
    await settleCurrentLot({ bidForUser: playerName !== "Fictional Batter 01", exerciseRtm: true });
  }
  const availableSelect = await driver.findElement(By.css("select[aria-label='Available player']")).getText();
  if (!(await driver.findElements(By.xpath("//button[contains(., 'Complete auction')]"))).length) {
    throw new Error("Auction did not consume every pool entry. Remaining select options: " + availableSelect + "\\n" + (await driver.findElement(By.css(".auction-room")).getText()));
  }
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Complete auction')]")), 10_000);
  await driver.findElement(By.xpath("//button[contains(., 'Complete auction')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'AUCTION COMPLETE')]")), 10_000);
  await driver.findElement(By.xpath("//button[contains(., 'Verify deterministic replay')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Deterministic replay verified')]")), 5_000);
  const log = await driver.findElement(By.css(".auction-room")).getText();
  assert.match(log, /Bid and decision log/);
  assert.match(log, /Fictional Batter 01/);
  assert.match(log, /Final squads/);
  assert.match(log, /Fictional Retained Player 01/);
  assert.match(log, /Matching right exercised/);
  assert.match(log, /You passed this round/);
  const rivalDecisionLog = await driver.findElement(By.xpath("//h2[contains(., 'Bid and decision log')]/following-sibling::ul")).getText();
  for (const rival of ["Delhi Capitals", "Gujarat Titans", "Kolkata Knight Riders", "Lucknow Super Giants", "Mumbai Indians", "Punjab Kings", "Rajasthan Royals", "Royal Challengers Bengaluru", "Sunrisers Hyderabad"]) {
    assert.ok(rivalDecisionLog.includes(rival), "missing rival decision for " + rival);
  }
  assert.match(log, /Deterministic replay verified/);
  await driver.findElement(By.xpath("//button[contains(., 'Back to career')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Launch auction sandbox')]")), 10_000);
  await driver.findElement(By.xpath("//button[contains(., 'Launch auction sandbox')]")).click();
  await driver.wait(until.elementLocated(By.css('[data-testid="auction-room"]')), 10_000);
  await driver.findElement(By.xpath("//button[contains(., 'Start auction')]")).click();
  await choosePlayer("Fictional Prospect · No Valuation");
  await driver.findElement(By.xpath("//button[contains(., 'Nominate selected player')]")).click();
  await driver.findElement(By.xpath("//button[contains(., 'Run rival bidding round')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'UNSOLD')]")), 5_000);
  await driver.findElement(By.xpath("//button[contains(., 'Re-enter accelerated lot')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Fictional Prospect · No Valuation') and contains(., 'Lot attempt 2')]")), 5_000);
  await driver.findElement(By.xpath("//button[contains(., 'Save auction')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Auction saved locally')]")), 5_000);
  await driver.findElement(By.xpath("//button[contains(., 'Back to career')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Launch auction sandbox')]")), 10_000);
  await driver.findElement(By.xpath("//button[contains(., 'Launch auction sandbox')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Resume saved auction')]")), 10_000);
  await driver.findElement(By.xpath("//button[contains(., 'Resume saved auction')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Fictional Prospect · No Valuation') and contains(., 'Lot attempt 2')]")), 5_000);
  const restoredRivalReports = await driver.findElements(By.css('[data-testid^="opponent-report-"]'));
  assert.equal(restoredRivalReports.length, 9, "all public rival reports should be rebuilt after restore");
  const restoredReportTexts = await Promise.all(restoredRivalReports.map((report) => report.getText()));
  assert.ok(restoredReportTexts.every((text) => /[1-9] public decisions/.test(text)),
    "public rival evidence should survive auction save/restore");
  await driver.findElement(By.xpath("//button[contains(., 'Withdraw lot')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'WITHDRAWN')]")), 5_000);
  await driver.findElement(By.xpath("//button[contains(., 'Re-enter accelerated lot')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Lot attempt 3')]")), 5_000);
  await settleCurrentLot({ bidForUser: false, exerciseRtm: false });
  await choosePlayer("Fictional Batter 01");
  await driver.findElement(By.xpath("//button[contains(., 'Nominate selected player')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Run rival bidding round')]")), 5_000);
  await settleCurrentLot({ bidForUser: false, exerciseRtm: false });
  const declineLog = await driver.findElement(By.css(".auction-room")).getText();
  assert.match(declineLog, /WITHDRAWN/);
  assert.match(declineLog, /Attempt 2/);
  assert.match(declineLog, /Matching right declined/);
  await driver.findElement(By.xpath("//button[contains(., 'Save auction')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Auction saved locally')]")), 5_000);
  await driver.findElement(By.xpath("//button[contains(., 'Back to career')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Launch auction sandbox')]")), 10_000);
  await driver.findElement(By.xpath("//button[contains(., 'Launch auction sandbox')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Resume saved auction')]")), 10_000);
  const deletion = await driver.executeAsyncScript(function (done) {
    const request = indexedDB.open("ipl-franchise-manager", 2);
    request.onerror = () => done({ ok: false, message: request.error?.message });
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction("auctions", "readwrite");
      const store = transaction.objectStore("auctions");
      const keysRequest = store.getAllKeys();
      keysRequest.onsuccess = () => keysRequest.result.forEach((key) => store.delete(key));
      transaction.oncomplete = () => { db.close(); done({ ok: true }); };
      transaction.onerror = () => { db.close(); done({ ok: false, message: transaction.error?.message }); };
    };
  });
  assert.equal(deletion.ok, true, "could not remove the test snapshot before recovery check");
  await driver.findElement(By.xpath("//button[contains(., 'Resume saved auction')]")).click();
  await driver.wait(until.elementLocated(By.css("[role=alert]")), 5_000);
  assert.match(await driver.findElement(By.css("[role=alert]")).getText(), /RESUME_FAILED.*No saved auction was found/);
  await driver.executeScript(() => Object.defineProperty(window, "indexedDB", { configurable: true, value: undefined }));
  await driver.findElement(By.xpath("//button[contains(., 'Start auction')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Local autosave failed')]")), 5_000);
  await driver.findElement(By.xpath("//button[contains(., 'Save auction')]")).click();
  await driver.wait(async () => (await driver.findElement(By.css("[role=alert]")).getText()).includes("SAVE_FAILED"), 5_000);

  console.log("Selenium passed: auction lifecycle, nine rival decisions, keyboard/mobile controls, RTM, accelerated lots, missing-snapshot recovery and IndexedDB failure handling.");

} finally {
  if (driver) await driver.quit();
  server.kill("SIGTERM");
}
