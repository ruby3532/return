# 🔄 寶雅退貨單轉換工具

一個完整的網頁應用程式，用於自動化轉換寶雅退貨單為 Urmart 退貨單據。

## ✨ 功能特色

- 🖥️ **直覺的網頁介面** - 簡潔美觀的使用者介面
- 🤖 **自動化處理** - 自動登入 WMS、搜尋、提取資料
- 📊 **多格式輸出** - 支援 Excel 和 CSV 格式下載
- 🔄 **智能合併** - 自動合併相同 SKU 的數量
- ⚡ **即時預覽** - 轉換結果即時顯示

## 🚀 快速開始

### 1. 安裝依賴

```bash
npm install
```

### 2. 安裝瀏覽器

```bash
npm run install-browser
```

### 3. 設定環境變數

複製並編輯環境變數檔案：

```bash
cp env.example .env
```

編輯 `.env` 檔案，填入您的 WMS 登入資訊：

```env
WMS_USER=your_username
WMS_PASS=your_password
```

### 4. 啟動伺服器

```bash
npm run web
```

### 5. 開啟瀏覽器

訪問：http://localhost:3000/web-interface.html

## 📱 使用方式

1. **輸入退貨單號** - 在輸入框中輸入寶雅退貨單號
2. **點擊轉換按鈕** - 系統會自動處理轉換流程
3. **預覽結果** - 查看轉換後的資料預覽
4. **下載檔案** - 選擇 Excel 或 CSV 格式下載

## 🔧 技術架構

### 前端
- **HTML5** - 語義化標記
- **CSS3** - 響應式設計，漸層效果
- **JavaScript ES6+** - 現代化 JavaScript

### 後端
- **Node.js** - 伺服器運行環境
- **Express.js** - Web 框架
- **Playwright** - 瀏覽器自動化
- **XLSX** - Excel 檔案生成

### 功能模組
- **WMS 爬蟲** - 自動登入和資料提取
- **資料處理** - 智能合併相同 SKU
- **檔案生成** - 多格式輸出支援

## 📋 API 端點

### POST /api/convert
轉換寶雅退貨單為 Urmart 格式

**請求體：**
```json
{
  "receiptNumber": "寶雅退貨單號"
}
```

**回應：**
```json
{
  "success": true,
  "data": [
    {
      "sku": "商品SKU",
      "productName": "商品名稱",
      "quantity": 數量,
      "unitPrice": 單價,
      "subtotal": 小計
    }
  ]
}
```

### POST /api/download/excel
下載 Excel 檔案

### POST /api/download/csv
下載 CSV 檔案

### GET /api/health
健康檢查端點

## 🛠️ 開發指令

```bash
# 啟動網頁工具
npm run web

# 啟動原始爬蟲
npm start

# 測試功能
npm test

# 手動測試
npm run manual-test
```

## 📁 檔案結構

```
paya_call/
├── web-interface.html    # 網頁介面
├── server.js            # 後端伺服器
├── index.js             # 原始爬蟲程式
├── package.json         # 專案設定
├── .env                 # 環境變數
└── README-WEB-TOOL.md   # 本說明文件
```

## 🔍 疑難排解

### 常見問題

**Q: 轉換失敗，顯示登入錯誤**
A: 檢查 `.env` 檔案中的 WMS 帳號密碼是否正確

**Q: 找不到進倉單**
A: 確認寶雅退貨單號是否正確，或檢查 WMS 系統中是否存在該單據

**Q: 下載檔案失敗**
A: 檢查瀏覽器是否允許下載，或嘗試重新整理頁面

**Q: 伺服器無法啟動**
A: 確認端口 3000 未被占用，或修改 `server.js` 中的 PORT 設定

### 日誌查看

伺服器會在控制台輸出詳細的處理日誌，包括：
- 登入狀態
- 搜尋結果
- 資料提取過程
- 錯誤訊息

## 🎯 使用場景

1. **日常退貨處理** - 快速轉換寶雅退貨單
2. **批量處理** - 處理多筆退貨單據
3. **資料整理** - 自動合併相同商品
4. **報表生成** - 產生標準化退貨報表

## 🔒 安全注意事項

- 請妥善保管 WMS 登入資訊
- 不要將 `.env` 檔案提交到版本控制
- 建議在安全的網路環境中使用

## 📞 技術支援

如遇到問題，請檢查：
1. 環境變數設定
2. 網路連線狀態
3. WMS 系統可用性
4. 瀏覽器控制台錯誤訊息

## 🚀 未來規劃

- [ ] 批量處理多筆退貨單
- [ ] 歷史記錄功能
- [ ] 更詳細的錯誤處理
- [ ] 使用者認證系統
- [ ] 資料備份功能
