import { chromium } from "playwright";
import fetch from "node-fetch";
import fs from "fs";
import dotenv from "dotenv";

// 載入環境變數
dotenv.config();

const LAST_FILE = "./last.json";
const LOG_FILE = "./crawler.log";

// 記錄日誌函數
function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}`;
  console.log(logMessage);
  
  // 寫入日誌檔案
  fs.appendFileSync(LOG_FILE, logMessage + "\n");
}

// 檢查必要的環境變數
function checkEnvVars() {
  const required = ['WMS_USER', 'WMS_PASS', 'SLACK_WEBHOOK'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`缺少必要的環境變數: ${missing.join(', ')}`);
  }
}

async function run() {
  try {
    log("開始執行爬蟲...");
    
    // 檢查環境變數
    checkEnvVars();
    
    const browser = await chromium.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();

    // 設定頁面超時
    page.setDefaultTimeout(30000);

    // 1. 登入
    log("正在登入 WMS 系統...");
    await page.goto("https://wms.rentrap.com/admin");
    await page.waitForLoadState("networkidle");
    
    // 等待登入表單出現，嘗試多種可能的選擇器
    const usernameSelectors = ["#username", "input[name='username']", "input[type='text']", "input[placeholder*='用戶']", "input[placeholder*='帳號']"];
    const passwordSelectors = ["#password", "input[name='password']", "input[type='password']"];
    
    let usernameField = null;
    let passwordField = null;
    
    for (const selector of usernameSelectors) {
      try {
        await page.waitForSelector(selector, { timeout: 5000 });
        usernameField = selector;
        log(`找到用戶名欄位: ${selector}`);
        break;
      } catch (e) {
        // 繼續嘗試下一個選擇器
      }
    }
    
    for (const selector of passwordSelectors) {
      try {
        await page.waitForSelector(selector, { timeout: 5000 });
        passwordField = selector;
        log(`找到密碼欄位: ${selector}`);
        break;
      } catch (e) {
        // 繼續嘗試下一個選擇器
      }
    }
    
    if (!usernameField || !passwordField) {
      // 如果找不到欄位，截圖並顯示頁面內容
      await page.screenshot({ path: 'login-page.png' });
      const pageContent = await page.content();
      log("無法找到登入欄位，頁面內容:");
      log(pageContent.substring(0, 1000)); // 只顯示前1000字元
      throw new Error("無法找到登入表單欄位");
    }
    
    await page.fill(usernameField, process.env.WMS_USER);
    await page.fill(passwordField, process.env.WMS_PASS);
    
    // 嘗試多種提交按鈕選擇器
    const submitSelectors = ["button[type=submit]", "input[type=submit]", "button:has-text('登入')", "button:has-text('Login')", ".btn-primary"];
    let submitted = false;
    
    for (const selector of submitSelectors) {
      try {
        await page.click(selector);
        submitted = true;
        log(`點擊提交按鈕: ${selector}`);
        break;
      } catch (e) {
        // 繼續嘗試下一個選擇器
      }
    }
    
    if (!submitted) {
      // 如果找不到按鈕，嘗試按 Enter 鍵
      await page.keyboard.press("Enter");
      log("使用 Enter 鍵提交表單");
    }
    
    await page.waitForLoadState("networkidle");

    // 2. 進到進倉單列表
    log("正在導航到進倉單列表...");
    await page.goto("https://wms.rentrap.com/admin/receipts");
    await page.waitForLoadState("networkidle");
    
    // 檢查是否被重定向到登入頁面
    const currentUrl = page.url();
    if (currentUrl.includes('/sign_in') || currentUrl.includes('/login')) {
      log("檢測到被重定向到登入頁面，重新登入...");
      await page.fill("input[type='text']", process.env.WMS_USER);
      await page.fill("input[type='password']", process.env.WMS_PASS);
      await page.click("input[type=submit]");
      await page.waitForLoadState("networkidle");
      
      // 重新導航到進倉單列表
      await page.goto("https://wms.rentrap.com/admin/receipts");
      await page.waitForLoadState("networkidle");
    }
    
    // 等待頁面載入並嘗試多種搜尋框選擇器
    const searchSelectors = [
      "input[type=search]", 
      "input[placeholder*='搜尋']", 
      "input[placeholder*='search']", 
      "input[name*='search']",
      ".search-input",
      "#search",
      "input[type='text']"
    ];
    
    let searchField = null;
    for (const selector of searchSelectors) {
      try {
        await page.waitForSelector(selector, { timeout: 5000 });
        searchField = selector;
        log(`找到搜尋框: ${selector}`);
        break;
      } catch (e) {
        // 繼續嘗試下一個選擇器
      }
    }
    
    if (!searchField) {
      // 如果找不到搜尋框，截圖並顯示頁面內容
      await page.screenshot({ path: 'receipts-page.png' });
      const pageContent = await page.content();
      log("無法找到搜尋框，頁面內容:");
      log(pageContent.substring(0, 1000));
      throw new Error("無法找到搜尋框");
    }
    
    // 搜尋寶雅退貨
    log("正在搜尋寶雅退貨進倉單...");
    await page.fill(searchField, "寶雅退貨");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(3000);
    
    // 再次檢查是否被重定向
    const afterSearchUrl = page.url();
    if (afterSearchUrl.includes('/sign_in') || afterSearchUrl.includes('/login')) {
      log("搜尋後被重定向到登入頁面，重新登入...");
      await page.fill("input[type='text']", process.env.WMS_USER);
      await page.fill("input[type='password']", process.env.WMS_PASS);
      await page.click("input[type=submit]");
      await page.waitForLoadState("networkidle");
      
      // 重新導航並搜尋
      await page.goto("https://wms.rentrap.com/admin/receipts");
      await page.waitForLoadState("networkidle");
      await page.fill(searchField, "寶雅退貨");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(3000);
    }

    // 3. 抓最新一筆進倉單名稱
    log("正在抓取最新進倉單資料...");
    
    // 等待表格載入，嘗試多種表格選擇器
    const tableSelectors = [
      "table.table-striped tbody tr",
      "table tbody tr",
      "tbody tr",
      ".table tbody tr",
      "tr",
      "[role='row']"
    ];
    
    let tableFound = false;
    for (const selector of tableSelectors) {
      try {
        await page.waitForSelector(selector, { timeout: 5000 });
        log(`找到表格: ${selector}`);
        tableFound = true;
        break;
      } catch (e) {
        // 繼續嘗試下一個選擇器
      }
    }
    
    if (!tableFound) {
      // 如果找不到表格，截圖並顯示頁面內容
      await page.screenshot({ path: 'search-results.png' });
      const pageContent = await page.content();
      log("無法找到表格，頁面內容:");
      log(pageContent.substring(0, 1000));
      throw new Error("無法找到進倉單表格");
    }
    
    // 嘗試多種方式抓取第一列的進倉單名稱
    const cellSelectors = [
      "table.table-striped tbody tr:first-child td:first-child",
      "table tbody tr:first-child td:first-child",
      "tbody tr:first-child td:first-child",
      "tr:first-child td:first-child",
      "tr:first-child th:first-child",
      "[role='row']:first-child [role='cell']:first-child"
    ];
    
    let latest = null;
    for (const selector of cellSelectors) {
      try {
        const text = await page.textContent(selector);
        if (text && text.trim() !== '') {
          latest = text.trim();
          log(`找到進倉單資料: ${latest}`);
          break;
        }
      } catch (e) {
        // 繼續嘗試下一個選擇器
      }
    }
    
    if (!latest) {
      // 如果還是找不到，嘗試獲取所有表格內容
      const allRows = await page.$$eval('tr', rows => 
        rows.map(row => row.textContent.trim()).filter(text => text.length > 0)
      );
      log("所有表格行內容:");
      allRows.forEach((row, index) => log(`第${index + 1}行: ${row}`));
      throw new Error("無法找到進倉單資料，可能頁面結構已改變");
    }
    
    log(`最新進倉單：${latest}`);

    await browser.close();

    // 4. 比對是否為新資料
    let lastData = null;
    if (fs.existsSync(LAST_FILE)) {
      try {
        lastData = JSON.parse(fs.readFileSync(LAST_FILE, "utf-8"));
      } catch (error) {
        log(`讀取上次資料時發生錯誤: ${error.message}`);
        lastData = null;
      }
    }

    if (!lastData || lastData.latest !== latest) {
      log("偵測到新進倉單，發送 Slack 通知...");
      await sendSlack(latest);

      // 儲存新資料
      const newData = { 
        latest, 
        timestamp: new Date().toISOString(),
        count: lastData ? (lastData.count || 0) + 1 : 1
      };
      fs.writeFileSync(LAST_FILE, JSON.stringify(newData, null, 2));
      log("已更新本地資料檔案");
    } else {
      log("沒有新資料");
    }
    
    log("爬蟲執行完成");
    
  } catch (error) {
    log(`執行過程中發生錯誤: ${error.message}`);
    console.error(error);
    
    // 發送錯誤通知到 Slack
    try {
      await sendSlack(`❌ 爬蟲執行錯誤: ${error.message}`, true);
    } catch (slackError) {
      log(`發送錯誤通知到 Slack 失敗: ${slackError.message}`);
    }
    
    process.exit(1);
  }
}

async function sendSlack(text, isError = false) {
  try {
    const emoji = isError ? "❌" : "📦";
    const payload = {
      text: `${emoji} ${text}`,
      username: "寶雅退貨監控機器人",
      icon_emoji: ":package:"
    };
    
    const response = await fetch(process.env.SLACK_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      throw new Error(`Slack API 回應錯誤: ${response.status} ${response.statusText}`);
    }
    
    log("Slack 通知發送成功");
  } catch (error) {
    log(`發送 Slack 通知失敗: ${error.message}`);
    // 不拋出錯誤，只記錄日誌，讓程式繼續執行
    console.warn(`⚠️ Slack 通知失敗，但程式繼續執行: ${error.message}`);
  }
}

// 如果直接執行此檔案，則運行爬蟲
if (import.meta.url === `file://${process.argv[1]}`) {
  run().catch(console.error);
}

export { run, sendSlack };
