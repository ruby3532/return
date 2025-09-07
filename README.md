# 寶雅退貨進倉單監控爬蟲

這是一個自動化爬蟲程式，用於監控 WMS 系統中的寶雅退貨進倉單，並在有新資料時發送 Slack 通知。

## 功能特色

- 🔍 自動登入 WMS 系統
- 📦 監控寶雅退貨進倉單
- 📱 即時 Slack 通知
- 📝 完整的日誌記錄
- ⚡ 錯誤處理與重試機制
- 🔄 支援定期執行

## 安裝步驟

### 1. 安裝依賴套件

```bash
npm install
```

### 2. 安裝 Playwright 瀏覽器

```bash
npx playwright install chromium
```

### 3. 設定環境變數

複製環境變數範例檔案：

```bash
cp env.example .env
```

編輯 `.env` 檔案，填入您的設定：

```env
# WMS 系統登入資訊
WMS_USER=your_username
WMS_PASS=your_password

# Slack Webhook URL
SLACK_WEBHOOK=https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK
```

### 4. 設定 Slack Webhook

1. 前往 [Slack API](https://api.slack.com/apps)
2. 建立新的 App 或選擇現有的 App
3. 啟用 "Incoming Webhooks"
4. 建立新的 Webhook 並複製 URL
5. 將 URL 貼到 `.env` 檔案中的 `SLACK_WEBHOOK`

## 使用方法

### 手動執行

```bash
npm start
```

### 開發模式（自動重啟）

```bash
npm run dev
```

### 測試模式

```bash
npm test
```

## 定期執行設定

### 使用 crontab（Linux/macOS）

編輯 crontab：

```bash
crontab -e
```

加入以下設定（每小時執行一次）：

```bash
0 * * * * cd /path/to/paya_call && npm start
```

### 使用 Windows 工作排程器

1. 開啟「工作排程器」
2. 建立基本工作
3. 設定觸發程序（建議每小時）
4. 設定動作：啟動程式 `node`，引數 `index.js`，開始於專案目錄

## 檔案說明

- `index.js` - 主程式檔案
- `package.json` - 專案設定與依賴
- `env.example` - 環境變數範例
- `.env` - 實際環境變數（請勿提交到版本控制）
- `last.json` - 儲存上次檢查的資料
- `crawler.log` - 執行日誌
- `README.md` - 說明文件

## 日誌記錄

程式會自動記錄執行日誌到 `crawler.log` 檔案，包含：

- 執行時間戳記
- 操作步驟
- 錯誤訊息
- Slack 通知狀態

## 錯誤處理

程式包含完整的錯誤處理機制：

- 網路連線錯誤
- 登入失敗
- 頁面載入超時
- Slack 通知失敗
- 檔案讀寫錯誤

所有錯誤都會記錄到日誌檔案，並嘗試發送通知到 Slack。

## 注意事項

1. 請確保 WMS 系統的登入資訊正確
2. Slack Webhook URL 必須有效
3. 建議在測試環境先驗證功能正常
4. 定期檢查日誌檔案以確保程式正常運行
5. 如果 WMS 系統頁面結構改變，可能需要更新爬蟲程式

## 疑難排解

### 常見問題

**Q: 程式無法登入 WMS 系統**
A: 檢查使用者名稱和密碼是否正確，確認網路連線正常

**Q: 找不到進倉單資料**
A: 可能是頁面結構改變，檢查 WMS 系統是否有更新

**Q: Slack 通知發送失敗**
A: 檢查 Webhook URL 是否正確，確認 Slack App 權限設定

**Q: 程式執行時出現超時錯誤**
A: 可能是網路連線較慢，可以增加超時時間設定

### 查看日誌

```bash
tail -f crawler.log
```

## 授權

MIT License
