import { chromium } from "playwright";
import fetch from "node-fetch";
import dotenv from "dotenv";

// 載入環境變數
dotenv.config();

async function manualWMS() {
  console.log("手動模式：請在瀏覽器中手動登入 WMS 系統");
  console.log("登入完成後，按 Enter 鍵繼續...");
  
  const browser = await chromium.launch({ 
    headless: false,  // 顯示瀏覽器視窗
    slowMo: 1000      // 放慢操作速度
  });
  const page = await browser.newPage();
  
  try {
    // 導航到 WMS 登入頁面
    await page.goto("https://wms.rentrap.com/admin");
    await page.waitForLoadState("networkidle");
    
    console.log("瀏覽器已開啟，請手動登入...");
    console.log("登入完成後，請按 Enter 鍵繼續...");
    
    // 等待用戶按 Enter
    await new Promise(resolve => {
      process.stdin.once('data', () => resolve());
    });
    
    // 導航到進倉單頁面
    console.log("正在導航到進倉單列表...");
    await page.goto("https://wms.rentrap.com/admin/receipts");
    await page.waitForLoadState("networkidle");
    
    // 截圖保存當前頁面
    await page.screenshot({ path: 'manual-receipts-page.png' });
    console.log("已截圖保存為 manual-receipts-page.png");
    
    // 嘗試搜尋
    console.log("正在搜尋寶雅退貨...");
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
        await page.waitForSelector(selector, { timeout: 2000 });
        searchField = selector;
        console.log(`找到搜尋框: ${selector}`);
        break;
      } catch (e) {
        // 繼續嘗試下一個選擇器
      }
    }
    
    if (searchField) {
      await page.fill(searchField, "寶雅退貨");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(3000);
      
      // 再次截圖
      await page.screenshot({ path: 'manual-search-results.png' });
      console.log("已截圖保存搜尋結果為 manual-search-results.png");
      
      // 嘗試找到表格
      const tableSelectors = [
        "table.table-striped tbody tr",
        "table tbody tr",
        "tbody tr",
        ".table tbody tr",
        "tr"
      ];
      
      for (const selector of tableSelectors) {
        try {
          await page.waitForSelector(selector, { timeout: 2000 });
          console.log(`找到表格: ${selector}`);
          
          // 嘗試獲取第一行資料
          const firstRow = await page.textContent(`${selector}:first-child`);
          if (firstRow) {
            console.log(`第一行資料: ${firstRow}`);
          }
          break;
        } catch (e) {
          // 繼續嘗試下一個選擇器
        }
      }
    } else {
      console.log("未找到搜尋框");
    }
    
    console.log("手動測試完成，請檢查截圖檔案");
    
  } catch (error) {
    console.error(`錯誤: ${error.message}`);
  } finally {
    console.log("按 Enter 鍵關閉瀏覽器...");
    await new Promise(resolve => {
      process.stdin.once('data', () => resolve());
    });
    await browser.close();
  }
}

async function testSlackOnly() {
  console.log("測試 Slack Webhook...");
  
  try {
    const payload = {
      text: "🧪 手動測試：如果您看到此訊息表示 Slack 通知功能正常運作！",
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
    } else {
      const errorText = await response.text();
      console.log(`❌ Slack API 錯誤: ${errorText}`);
    }
  } catch (error) {
    console.error(`❌ 發送失敗: ${error.message}`);
  }
}

async function main() {
  const args = process.argv.slice(2);
  
  if (args.includes('--slack-only')) {
    await testSlackOnly();
  } else if (args.includes('--manual')) {
    await manualWMS();
  } else {
    console.log("使用方法:");
    console.log("  npm run manual-test -- --slack-only  # 只測試 Slack");
    console.log("  npm run manual-test -- --manual      # 手動測試 WMS");
  }
}

main().catch(console.error);

