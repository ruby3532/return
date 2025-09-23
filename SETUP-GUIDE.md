# 🔧 設定指南

## 問題診斷

如果您看到 "轉換失敗: Load failed" 錯誤，請按照以下步驟檢查：

### 1. 檢查環境變數設定

確認 `.env` 檔案存在且包含正確的 WMS 登入資訊：

```bash
cat .env
```

應該看到：
```env
WMS_USER=your_actual_username
WMS_PASS=your_actual_password
```

### 2. 設定正確的 WMS 登入資訊

編輯 `.env` 檔案：

```bash
nano .env
```

將 `your-username` 和 `your-password` 替換為您的實際 WMS 帳號密碼：

```env
WMS_USER=ruby.lee@urmart.com
WMS_PASS=your_actual_password
```

### 3. 重新啟動伺服器

```bash
# 停止伺服器
pkill -f "node server.js"

# 重新啟動
npm run web
```

### 4. 測試連接

```bash
curl -X POST http://localhost:3000/api/convert \
  -H "Content-Type: application/json" \
  -d '{"receiptNumber":"測試單號"}'
```

## 常見問題解決

### 問題 1: "請先設定 WMS 登入資訊"
**解決方法**: 編輯 `.env` 檔案，填入正確的 WMS 帳號密碼

### 問題 2: "登入失敗，請檢查帳號密碼"
**解決方法**: 
1. 確認 WMS 帳號密碼正確
2. 手動登入 WMS 系統確認帳號可用
3. 檢查是否需要額外驗證（如 2FA）

### 問題 3: "找不到對應的進倉單"
**解決方法**:
1. 確認寶雅退貨單號正確
2. 檢查 WMS 系統中是否存在該單據
3. 確認單據狀態是否為已處理

### 問題 4: 伺服器無法啟動
**解決方法**:
1. 檢查端口 3000 是否被占用：`lsof -i :3000`
2. 修改 `server.js` 中的 PORT 設定
3. 重新安裝依賴：`npm install`

## 測試步驟

1. **檢查環境變數**:
   ```bash
   echo $WMS_USER
   echo $WMS_PASS
   ```

2. **測試 WMS 登入**:
   ```bash
   npm run manual-test -- --manual
   ```

3. **測試完整功能**:
   - 開啟 http://localhost:3000/web-interface.html
   - 輸入寶雅退貨單號
   - 點擊轉換按鈕

## 日誌查看

伺服器會在控制台顯示詳細日誌，包括：
- 登入狀態
- 搜尋過程
- 資料提取結果
- 錯誤訊息

## 聯絡支援

如果問題持續存在，請提供：
1. 錯誤訊息截圖
2. 伺服器控制台日誌
3. `.env` 檔案內容（隱藏密碼）
4. 使用的寶雅退貨單號
