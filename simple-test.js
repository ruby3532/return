import { chromium } from "playwright";
import fetch from "node-fetch";
import dotenv from "dotenv";

// 載入環境變數
dotenv.config();

async function testSlackWebhook() {
  console.log("測試 Slack Webhook...");
  
  try {
    const payload = {
      text: "🧪 這是一個測試訊息，如果您看到此訊息表示 Slack 通知功能正常運作！",
      username: "寶雅退貨監控機器人",
      icon_emoji: ":package:"
    };
    
    const response = await fetch(process.env.SLACK_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    
    console.log(`回應狀態: ${response.status} ${response.statusText}`);
    
    if (response.ok) {
      console.log("✅ Slack 通知發送成功！");
      return true;
    } else {
      const errorText = await response.text();
      console.log(`❌ Slack API 錯誤: ${errorText}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ 發送失敗: ${error.message}`);
    return false;
  }
}

async function testWMSLogin() {
  console.log("測試 WMS 登入...");
  
  const browser = await chromium.launch({ headless: false }); // 設為 false 以便觀察
  const page = await browser.newPage();
  
  try {
    // 登入
    console.log("正在導航到登入頁面...");
    await page.goto("https://wms.rentrap.com/admin");
    await page.waitForLoadState("networkidle");
    
    console.log("填寫登入資訊...");
    await page.fill("input[type='text']", process.env.WMS_USER);
    await page.fill("input[type='password']", process.env.WMS_PASS);
    await page.click("input[type=submit]");
    await page.waitForLoadState("networkidle");
    
    // 檢查是否登入成功
    const currentUrl = page.url();
    console.log(`登入後 URL: ${currentUrl}`);
    
    if (currentUrl.includes('/sign_in') || currentUrl.includes('/login')) {
      console.log("❌ 登入失敗，仍在登入頁面");
      return false;
    } else {
      console.log("✅ 登入成功！");
      
      // 嘗試導航到進倉單頁面
      console.log("正在導航到進倉單列表...");
      await page.goto("https://wms.rentrap.com/admin/receipts");
      await page.waitForLoadState("networkidle");
      
      const receiptsUrl = page.url();
      console.log(`進倉單頁面 URL: ${receiptsUrl}`);
      
      if (receiptsUrl.includes('/sign_in') || receiptsUrl.includes('/login')) {
        console.log("❌ 被重定向回登入頁面");
        return false;
      } else {
        console.log("✅ 成功進入進倉單頁面！");
        
        // 截圖保存
        await page.screenshot({ path: 'wms-receipts-page.png' });
        console.log("已截圖保存為 wms-receipts-page.png");
        
        return true;
      }
    }
  } catch (error) {
    console.error(`❌ 測試過程中發生錯誤: ${error.message}`);
    return false;
  } finally {
    await browser.close();
  }
}

async function main() {
  console.log("開始測試...\n");
  
  // 檢查環境變數
  const required = ['WMS_USER', 'WMS_PASS', 'SLACK_WEBHOOK'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.error(`❌ 缺少必要的環境變數: ${missing.join(', ')}`);
    process.exit(1);
  }
  
  console.log("✅ 環境變數檢查通過\n");
  
  // 測試 Slack
  const slackSuccess = await testSlackWebhook();
  console.log("");
  
  // 測試 WMS 登入
  const wmsSuccess = await testWMSLogin();
  console.log("");
  
  // 總結
  console.log("=== 測試結果 ===");
  console.log(`Slack 通知: ${slackSuccess ? '✅ 成功' : '❌ 失敗'}`);
  console.log(`WMS 登入: ${wmsSuccess ? '✅ 成功' : '❌ 失敗'}`);
  
  if (slackSuccess && wmsSuccess) {
    console.log("\n🎉 所有測試通過！爬蟲應該可以正常運作。");
  } else {
    console.log("\n⚠️ 部分測試失敗，請檢查相關設定。");
  }
}

main().catch(console.error);

