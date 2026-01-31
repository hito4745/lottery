// app.js
App({
  globalData: {
    // 当前选择的彩票类型: 'ssq' 双色球, 'dlt' 大乐透
    currentLottery: 'ssq',
    
    // 彩票配置
    lotteryConfig: {
      ssq: {
        name: '双色球',
        shortName: 'SSQ',
        redBalls: 33,      // 红球范围 1-33
        redCount: 6,       // 选6个红球
        blueBalls: 16,     // 蓝球范围 1-16
        blueCount: 1,      // 选1个蓝球
        drawDays: [2, 4, 0], // 开奖日：周二、周四、周日
        primaryColor: '#E63946',
        secondaryColor: '#457B9D'
      },
      dlt: {
        name: '大乐透',
        shortName: 'DLT',
        redBalls: 35,      // 前区范围 1-35
        redCount: 5,       // 选5个前区号码
        blueBalls: 12,     // 后区范围 1-12
        blueCount: 2,      // 选2个后区号码
        drawDays: [1, 3, 6], // 开奖日：周一、周三、周六
        primaryColor: '#E63946',
        secondaryColor: '#2A9D8F'
      }
    },
    
    // 模拟历史开奖数据
    historyData: {
      ssq: [],
      dlt: []
    }
  },

  onLaunch() {
    // 初始化模拟数据
    this.initMockData();
  },

  // 初始化模拟开奖数据
  initMockData() {
    const ssqData = this.generateMockHistory('ssq', 100);
    const dltData = this.generateMockHistory('dlt', 100);
    
    this.globalData.historyData.ssq = ssqData;
    this.globalData.historyData.dlt = dltData;
  },

  // 生成模拟历史数据
  generateMockHistory(type, count) {
    const config = this.globalData.lotteryConfig[type];
    const data = [];
    const baseDate = new Date('2026-01-30');
    
    for (let i = 0; i < count; i++) {
      const date = new Date(baseDate);
      date.setDate(date.getDate() - i * 2);
      
      const redBalls = this.generateRandomBalls(config.redBalls, config.redCount);
      const blueBalls = this.generateRandomBalls(config.blueBalls, config.blueCount);
      
      const periodNum = this.formatPeriod(date, i);
      
      data.push({
        period: periodNum,
        date: this.formatDate(date),
        redBalls: redBalls.sort((a, b) => a - b),
        blueBalls: blueBalls.sort((a, b) => a - b),
        sales: Math.floor(Math.random() * 300000000) + 100000000,
        poolAmount: Math.floor(Math.random() * 1500000000) + 500000000,
        prizeInfo: {
          first: { count: Math.floor(Math.random() * 10) + 1, amount: Math.floor(Math.random() * 5000000) + 5000000 },
          second: { count: Math.floor(Math.random() * 100) + 10, amount: Math.floor(Math.random() * 200000) + 100000 }
        }
      });
    }
    
    return data;
  },

  // 生成随机号码
  generateRandomBalls(max, count) {
    const balls = [];
    while (balls.length < count) {
      const num = Math.floor(Math.random() * max) + 1;
      if (!balls.includes(num)) {
        balls.push(num);
      }
    }
    return balls;
  },

  // 格式化期号
  formatPeriod(date, index) {
    const year = date.getFullYear();
    const num = String(150 - index).padStart(3, '0');
    return `${year}${num}`;
  },

  // 格式化日期
  formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  // 获取当前彩票配置
  getCurrentConfig() {
    return this.globalData.lotteryConfig[this.globalData.currentLottery];
  },

  // 获取当前彩票历史数据
  getCurrentHistory() {
    return this.globalData.historyData[this.globalData.currentLottery];
  },

  // 切换彩票类型
  switchLottery(type) {
    if (this.globalData.lotteryConfig[type]) {
      this.globalData.currentLottery = type;
      return true;
    }
    return false;
  }
});
