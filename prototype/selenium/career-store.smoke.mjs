import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";
import { chromium } from "playwright";

// @AC-SAVE-001 @AC-SAVE-002
const baseUrl = "http://127.0.0.1:4174/selenium/career-store.html";
const server = spawn("npm", ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4174", "--strictPort"], { stdio: "ignore" });
const options = new chrome.Options().setChromeBinaryPath(chromium.executablePath()).addArguments("--headless=new", "--no-sandbox", "--disable-dev-shm-usage");
let driver;
try {
  driver = await new Builder().forBrowser("chrome").setChromeOptions(options).build();
  await driver.manage().setTimeouts({ pageLoad: 20_000, implicit: 0 });
  let loaded = false, lastError;
  for (let attempt = 0; attempt < 20 && !loaded; attempt += 1) {
    try { await driver.get(baseUrl + "?mode=upgrade"); loaded = true; }
    catch (error) { lastError = error; await new Promise(resolve => setTimeout(resolve, 500)); }
  }
  if (!loaded) throw lastError ?? new Error("Vite server did not become available");
  const output = await driver.wait(until.elementLocated(By.id("result")), 15_000);
  await driver.wait(async () => ["upgraded", "failed"].includes(await output.getAttribute("data-status")), 15_000);
  assert.equal(await output.getAttribute("data-status"), "upgraded", await output.getText());
  assert.equal(await output.getText(), "CAREER_DB_UPGRADE_OK");
  await driver.get(baseUrl + "?mode=write");
  const writeOutput = await driver.wait(until.elementLocated(By.id("result")), 15_000);
  await driver.wait(async () => ["saved", "failed"].includes(await writeOutput.getAttribute("data-status")), 15_000);
  assert.equal(await writeOutput.getAttribute("data-status"), "saved", await writeOutput.getText());
  assert.equal(await writeOutput.getText(), "CAREER_SAVE_WRITTEN");
  await driver.get(baseUrl + "?mode=verify");
  const verifyOutput = await driver.wait(until.elementLocated(By.id("result")), 15_000);
  await driver.wait(async () => ["verified", "failed"].includes(await verifyOutput.getAttribute("data-status")), 15_000);
  assert.equal(await verifyOutput.getAttribute("data-status"), "verified", await verifyOutput.getText());
  assert.equal(await verifyOutput.getText(), "CAREER_STORE_SELENIUM_OK");
  console.log("Selenium passed: v1→v2 database upgrade, career preservation, cross-navigation load, list and delete.");
} finally {
  if (driver) await driver.quit();
  server.kill("SIGTERM");
}
