import { run, sendSlack } from './index.js';
import dotenv from 'dotenv';

// 載入環境變數
dotenv.config();

async function testSlack() {
  console.log('測試 Slack 通知功能...');
  
  try {
    await sendSlack('🧪 這是一個測試訊息，如果您看到此訊息表示 Slack 通知功能正常運作！');
    console.log('✅ Slack 通知測試成功');
  } catch (error) {
    console.error('❌ Slack 通知測試失敗:', error.message);
  }
}

async function testCrawler() {
  console.log('測試爬蟲功能...');
  
  try {
    await run();
    console.log('✅ 爬蟲測試完成');
  } catch (error) {
    console.error('❌ 爬蟲測試失敗:', error.message);
  }
}

async function main() {
  console.log('開始執行測試...\n');
  
  // 檢查環境變數
  const required = ['WMS_USER', 'WMS_PASS', 'SLACK_WEBHOOK'];
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    console.error(`❌ 缺少必要的環境變數: ${missing.join(', ')}`);
    console.log('請先設定 .env 檔案');
    process.exit(1);
  }
  
  console.log('✅ 環境變數檢查通過\n');
  
  // 測試 Slack 通知
  await testSlack();
  console.log('');
  
  // 測試爬蟲（可選）
  const args = process.argv.slice(2);
  if (args.includes('--crawler')) {
    await testCrawler();
  } else {
    console.log('💡 提示：使用 --crawler 參數可以測試完整的爬蟲功能');
    console.log('   例如：npm test -- --crawler');
  }
  
  console.log('\n測試完成');
}

main().catch(console.error);

