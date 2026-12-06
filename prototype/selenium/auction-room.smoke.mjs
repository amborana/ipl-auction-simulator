import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Builder, By, until } from "selenium-webdriver";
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
  assert.equal(heading, "LIVE AUCTION ROOM");
  await driver.findElement(By.css("select[aria-label='Available player']")).sendKeys("Fictional Prospect · Unknown Nationality");
  await driver.findElement(By.xpath("//button[contains(., 'Nominate selected player')]")).click();
  await driver.wait(until.elementLocated(By.css("[role=alert]")), 5_000);
  assert.match(await driver.findElement(By.css("[role=alert]")).getText(), /UNKNOWN_NATIONALITY/);
  await driver.findElement(By.css("select[aria-label='Available player']")).sendKeys("Fictional Prospect · No Valuation");
  await driver.findElement(By.xpath("//button[contains(., 'Nominate selected player')]")).click();
  await driver.findElement(By.xpath("//button[contains(., 'Run rival bidding round')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'UNSOLD')]")), 10_000);
  await driver.findElement(By.css("select[aria-label='Available player']")).sendKeys("Fictional Batter 01");
  await driver.findElement(By.xpath("//button[contains(., 'Nominate selected player')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//button[contains(., 'Place bid')]")), 10_000);
  const firstBid = await driver.findElement(By.xpath("//button[contains(., 'Place bid')]")).getText();
  assert.match(firstBid, /Place bid/i);
  await driver.findElement(By.xpath("//button[contains(., 'Place bid')]")).click();
  await driver.findElement(By.xpath("//button[contains(., 'Run rival bidding round')]")).click();
  await driver.wait(until.elementLocated(By.xpath("//*[contains(., 'Rival round complete')]")), 10_000);
  const log = await driver.findElement(By.css(".auction-room")).getText();
  assert.match(log, /Bid and decision log/);
  assert.match(log, /Fictional Batter 01/);
  console.log("Selenium passed: career hand-off, auction launch, nomination, user bid and rival-agent round.");
} finally {
  if (driver) await driver.quit();
  server.kill("SIGTERM");
}
