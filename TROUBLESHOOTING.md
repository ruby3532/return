# 疑難排解指南

## 目前發現的問題

### 1. Slack Webhook 問題 ❌

**錯誤訊息**: `no_team`

**原因**: Slack Webhook URL 無效或已過期

**解決方法**:
1. 前往 [Slack API](https://api.slack.com/apps)
2. 選擇您的 App 或建立新的 App
3. 在左側選單中點擊 "Incoming Webhooks"
4. 確保 "Activate Incoming Webhooks" 已開啟
5. 點擊 "Add New Webhook to Workspace"
6. 選擇要發送訊息的頻道
7. 複製新的 Webhook URL
8. 更新 `.env` 檔案中的 `SLACK_WEBHOOK` 值

### 2. WMS 登入問題 ❌

**錯誤訊息**: 登入後仍在登入頁面

**可能原因**:
- 帳號密碼不正確
- 帳號被鎖定或停用
- 需要額外的驗證步驟（如 2FA）
- 頁面結構已改變

**解決方法**:
1. 手動登入 WMS 系統確認帳號密碼正確
2. 檢查是否需要額外驗證
3. 聯繫系統管理員確認帳號狀態

## 測試步驟

### 步驟 1: 修復 Slack Webhook
```bash
# 1. 建立新的 Slack Webhook
# 2. 更新 .env 檔案
# 3. 測試 Slack 通知
npm run simple-test
```

### 步驟 2: 修復 WMS 登入
```bash
# 1. 確認帳號密碼正確
# 2. 手動登入測試
# 3. 更新 .env 檔案
# 4. 測試 WMS 登入
npm run simple-test
```

### 步驟 3: 完整測試
```bash
# 當上述問題都解決後，執行完整測試
npm test -- --crawler
```

## 替代方案

如果 WMS 系統登入持續有問題，可以考慮：

1. **手動測試模式**: 修改程式讓它不自動登入，而是等待您手動登入
2. **API 方式**: 如果 WMS 系統有 API，使用 API 而不是網頁爬蟲
3. **定期手動檢查**: 設定提醒定期手動檢查進倉單

## 聯絡資訊

如果問題持續存在，請：
1. 檢查 WMS 系統是否有更新
2. 確認 Slack 工作區設定
3. 聯繫相關技術支援

## 成功指標

當所有問題解決後，您應該看到：
```
=== 測試結果 ===
Slack 通知: ✅ 成功
WMS 登入: ✅ 成功

🎉 所有測試通過！爬蟲應該可以正常運作。
```

