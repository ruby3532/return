import express from 'express';
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import XLSX from 'xlsx';

// 載入環境變數
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// 中間件
app.use(express.json());
app.use(express.static('.'));

// 全域變數
let browser = null;

// 初始化瀏覽器
async function initBrowser() {
  if (!browser || !browser.isConnected()) {
    if (browser) {
      await browser.close();
    }
    browser = await chromium.launch({ 
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
  }
  return browser;
}

// WMS 爬蟲功能
async function crawlWMSData(receiptNumber) {
  const browser = await initBrowser();
  const page = await browser.newPage();
  
  try {
    console.log(`開始爬取寶雅退貨單號: ${receiptNumber}`);
    
    // 1. 登入 WMS
    await page.goto("https://wms.rentrap.com/admin");
    await page.waitForLoadState("networkidle");
    
    // 填寫登入資訊
    await page.fill("input[type='text']", process.env.WMS_USER);
    await page.fill("input[type='password']", process.env.WMS_PASS);
    await page.click("input[type=submit]");
    await page.waitForLoadState("networkidle");
    
    // 檢查是否登入成功
    const currentUrl = page.url();
    if (currentUrl.includes('/sign_in') || currentUrl.includes('/login')) {
      throw new Error('登入失敗，請檢查帳號密碼');
    }
    
    // 2. 導航到進倉單列表
    await page.goto("https://wms.rentrap.com/admin/receipts");
    await page.waitForLoadState("networkidle");
    
    // 3. 搜尋退貨單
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
        break;
      } catch (e) {
        // 繼續嘗試下一個選擇器
      }
    }
    
    if (!searchField) {
      throw new Error('找不到搜尋框');
    }
    
    await page.fill(searchField, receiptNumber);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(3000);
    
    // 4. 點擊第一個搜尋結果
    const resultSelectors = [
      "table.table-striped tbody tr:first-child",
      "table tbody tr:first-child",
      "tbody tr:first-child",
      "tr:first-child"
    ];
    
    let resultFound = false;
    for (const selector of resultSelectors) {
      try {
        await page.waitForSelector(selector, { timeout: 5000 });
        await page.click(selector);
        resultFound = true;
        break;
      } catch (e) {
        // 繼續嘗試下一個選擇器
      }
    }
    
    if (!resultFound) {
      throw new Error('找不到對應的進倉單');
    }
    
    await page.waitForLoadState("networkidle");
    
    // 5. 提取進倉單資料
    const data = await page.evaluate(() => {
      const items = [];
      
      // 嘗試多種表格選擇器
      const tableSelectors = [
        "table.table-striped tbody tr",
        "table tbody tr",
        "tbody tr",
        ".table tbody tr",
        "tr"
      ];
      
      let rows = [];
      for (const selector of tableSelectors) {
        const elements = document.querySelectorAll(selector);
        if (elements.length > 0) {
          rows = Array.from(elements);
          break;
        }
      }
      
      rows.forEach((row, index) => {
        // 跳過標題行
        if (index === 0) return;
        
        const cells = row.querySelectorAll('td, th');
        if (cells.length >= 4) {
          const sku = cells[0]?.textContent?.trim() || '';
          const productName = cells[1]?.textContent?.trim() || '';
          const quantity = parseInt(cells[2]?.textContent?.trim()) || 0;
          const unitPrice = parseFloat(cells[3]?.textContent?.replace(/[^0-9.-]/g, '')) || 0;
          
          if (sku && productName && quantity > 0) {
            items.push({
              sku,
              productName,
              quantity,
              unitPrice,
              subtotal: quantity * unitPrice
            });
          }
        }
      });
      
      return items;
    });
    
    console.log(`成功提取 ${data.length} 筆商品資料`);
    return data;
    
  } catch (error) {
    console.error('爬取資料時發生錯誤:', error);
    throw error;
  } finally {
    await page.close();
  }
}

// 整理資料（合併相同 SKU）
function processData(rawData) {
  const mergedData = {};
  
  rawData.forEach(item => {
    const key = item.sku;
    if (mergedData[key]) {
      mergedData[key].quantity += item.quantity;
      mergedData[key].subtotal += item.subtotal;
    } else {
      mergedData[key] = { ...item };
    }
  });
  
  return Object.values(mergedData);
}

// 生成 Excel 檔案
function generateExcel(data) {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Urmart退貨單");
  
  return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}

// 生成 CSV 檔案
function generateCSV(data) {
  const headers = ['SKU', '商品名稱', '數量', '單價', '小計'];
  const csvContent = [
    headers.join(','),
    ...data.map(item => [
      item.sku,
      `"${item.productName}"`,
      item.quantity,
      item.unitPrice,
      item.subtotal
    ].join(','))
  ].join('\n');
  
  return Buffer.from(csvContent, 'utf-8');
}

// API 路由
app.post('/api/convert', async (req, res) => {
  try {
    const { receiptNumber } = req.body;
    
    if (!receiptNumber) {
      return res.status(400).json({
        success: false,
        error: '請提供寶雅退貨單號'
      });
    }
    
    // 檢查環境變數
    if (!process.env.WMS_USER || !process.env.WMS_PASS || 
        process.env.WMS_USER === 'your-username' || 
        process.env.WMS_PASS === 'your-password') {
      return res.status(500).json({
        success: false,
        error: '請先設定 WMS 登入資訊。請編輯 .env 檔案，填入正確的 WMS_USER 和 WMS_PASS。'
      });
    }
    
    console.log(`收到轉換請求: ${receiptNumber}`);
    
    // 爬取 WMS 資料
    const rawData = await crawlWMSData(receiptNumber);
    
    if (rawData.length === 0) {
      return res.json({
        success: false,
        error: '未找到對應的進倉單資料'
      });
    }
    
    // 整理資料
    const processedData = processData(rawData);
    
    res.json({
      success: true,
      data: processedData,
      message: `成功轉換 ${processedData.length} 筆商品資料`
    });
    
  } catch (error) {
    console.error('轉換錯誤:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/api/download/excel', (req, res) => {
  try {
    const { data } = req.body;
    
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: '無效的資料格式' });
    }
    
    const excelBuffer = generateExcel(data);
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="urmart_return_receipt.xlsx"');
    res.send(excelBuffer);
    
  } catch (error) {
    console.error('Excel 生成錯誤:', error);
    res.status(500).json({ error: 'Excel 檔案生成失敗' });
  }
});

app.post('/api/download/csv', (req, res) => {
  try {
    const { data } = req.body;
    
    if (!data || !Array.isArray(data)) {
      return res.status(400).json({ error: '無效的資料格式' });
    }
    
    const csvBuffer = generateCSV(data);
    
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="urmart_return_receipt.csv"');
    res.send(csvBuffer);
    
  } catch (error) {
    console.error('CSV 生成錯誤:', error);
    res.status(500).json({ error: 'CSV 檔案生成失敗' });
  }
});

// 健康檢查
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// 啟動伺服器
app.listen(PORT, () => {
  console.log(`🚀 伺服器已啟動在 http://localhost:${PORT}`);
  console.log(`📱 開啟瀏覽器訪問 http://localhost:${PORT}/web-interface.html`);
});

// 優雅關閉
process.on('SIGINT', async () => {
  console.log('\n正在關閉伺服器...');
  if (browser) {
    await browser.close();
  }
  process.exit(0);
});

export default app;
