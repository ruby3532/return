import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';

const execAsync = promisify(exec);

// 設定檔
const CONFIG = {
  // 執行間隔（毫秒）
  interval: 60 * 60 * 1000, // 1小時
  // 最大重試次數
  maxRetries: 3,
  // 重試間隔（毫秒）
  retryInterval: 5 * 60 * 1000, // 5分鐘
};

class Scheduler {
  constructor() {
    this.isRunning = false;
    this.retryCount = 0;
    this.intervalId = null;
  }

  async runCrawler() {
    try {
      console.log(`[${new Date().toISOString()}] 開始執行爬蟲...`);
      
      const { stdout, stderr } = await execAsync('node index.js');
      
      if (stdout) {
        console.log('爬蟲輸出:', stdout);
      }
      
      if (stderr) {
        console.error('爬蟲錯誤:', stderr);
      }
      
      // 執行成功，重置重試計數
      this.retryCount = 0;
      console.log(`[${new Date().toISOString()}] 爬蟲執行完成`);
      
    } catch (error) {
      console.error(`[${new Date().toISOString()}] 爬蟲執行失敗:`, error.message);
      
      // 增加重試計數
      this.retryCount++;
      
      if (this.retryCount < CONFIG.maxRetries) {
        console.log(`[${new Date().toISOString()}] ${CONFIG.retryInterval / 1000}秒後重試 (${this.retryCount}/${CONFIG.maxRetries})`);
        setTimeout(() => this.runCrawler(), CONFIG.retryInterval);
      } else {
        console.error(`[${new Date().toISOString()}] 達到最大重試次數，停止重試`);
        this.retryCount = 0; // 重置計數，等待下次排程
      }
    }
  }

  start() {
    if (this.isRunning) {
      console.log('排程器已在運行中');
      return;
    }

    console.log(`[${new Date().toISOString()}] 啟動排程器，執行間隔: ${CONFIG.interval / 1000 / 60}分鐘`);
    
    this.isRunning = true;
    
    // 立即執行一次
    this.runCrawler();
    
    // 設定定期執行
    this.intervalId = setInterval(() => {
      this.runCrawler();
    }, CONFIG.interval);
  }

  stop() {
    if (!this.isRunning) {
      console.log('排程器未在運行');
      return;
    }

    console.log(`[${new Date().toISOString()}] 停止排程器`);
    
    this.isRunning = false;
    
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  // 優雅關閉
  gracefulShutdown() {
    console.log(`[${new Date().toISOString()}] 收到關閉信號，正在停止排程器...`);
    this.stop();
    process.exit(0);
  }
}

// 建立排程器實例
const scheduler = new Scheduler();

// 處理程序信號
process.on('SIGINT', () => scheduler.gracefulShutdown());
process.on('SIGTERM', () => scheduler.gracefulShutdown());

// 處理未捕獲的異常
process.on('uncaughtException', (error) => {
  console.error(`[${new Date().toISOString()}] 未捕獲的異常:`, error);
  scheduler.stop();
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error(`[${new Date().toISOString()}] 未處理的 Promise 拒絕:`, reason);
  scheduler.stop();
  process.exit(1);
});

// 啟動排程器
scheduler.start();

// 保持程序運行
console.log('排程器已啟動，按 Ctrl+C 停止');

export default Scheduler;

