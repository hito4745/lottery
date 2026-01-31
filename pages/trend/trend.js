// pages/trend/trend.js
const app = getApp();

Page({
  data: {
    currentLottery: 'ssq',
    lotteryConfig: null,
    historyList: [],
    trendData: [],
    displayCount: 30,
    countOptions: [20, 30, 50, 100],
    activeTab: 'red', // red, blue
    showMissing: true, // 显示遗漏值
    redBallMax: 33,
    blueBallMax: 16
  },

  onLoad() {
    this.initData();
  },

  onShow() {
    if (this.data.currentLottery !== app.globalData.currentLottery) {
      this.initData();
    }
  },

  // 初始化数据
  initData() {
    const currentLottery = app.globalData.currentLottery;
    const config = app.globalData.lotteryConfig[currentLottery];
    const history = app.globalData.historyData[currentLottery];
    
    this.setData({
      currentLottery,
      lotteryConfig: config,
      historyList: history,
      redBallMax: config.redBalls,
      blueBallMax: config.blueBalls
    });
    
    this.calculateTrend();
  },

  // 切换彩票类型
  switchLottery(e) {
    const type = e.currentTarget.dataset.type;
    if (type !== this.data.currentLottery) {
      app.switchLottery(type);
      this.initData();
      wx.vibrateShort({ type: 'light' });
    }
  },

  // 切换红蓝球
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab;
    if (tab !== this.data.activeTab) {
      this.setData({ activeTab: tab });
    }
  },

  // 切换期数
  changeCount(e) {
    const count = parseInt(e.currentTarget.dataset.count);
    this.setData({ displayCount: count });
    this.calculateTrend();
  },

  // 切换遗漏显示
  toggleMissing() {
    this.setData({ showMissing: !this.data.showMissing });
  },

  // 计算走势数据
  calculateTrend() {
    const { historyList, displayCount, lotteryConfig } = this.data;
    const data = historyList.slice(0, displayCount);
    
    // 计算每个号码的遗漏值
    const redMissing = {};
    const blueMissing = {};
    
    // 初始化遗漏计数
    for (let i = 1; i <= lotteryConfig.redBalls; i++) {
      redMissing[i] = 0;
    }
    for (let i = 1; i <= lotteryConfig.blueBalls; i++) {
      blueMissing[i] = 0;
    }
    
    // 计算走势数据
    const trendData = data.map((item, index) => {
      const redResult = [];
      const blueResult = [];
      
      // 处理红球
      for (let i = 1; i <= lotteryConfig.redBalls; i++) {
        if (item.redBalls.includes(i)) {
          redResult.push({ num: i, hit: true, missing: 0 });
          redMissing[i] = 0;
        } else {
          redMissing[i]++;
          redResult.push({ num: i, hit: false, missing: redMissing[i] });
        }
      }
      
      // 处理蓝球
      for (let i = 1; i <= lotteryConfig.blueBalls; i++) {
        if (item.blueBalls.includes(i)) {
          blueResult.push({ num: i, hit: true, missing: 0 });
          blueMissing[i] = 0;
        } else {
          blueMissing[i]++;
          blueResult.push({ num: i, hit: false, missing: blueMissing[i] });
        }
      }
      
      return {
        period: item.period,
        date: item.date,
        redBalls: item.redBalls,
        blueBalls: item.blueBalls,
        redTrend: redResult,
        blueTrend: blueResult
      };
    });
    
    this.setData({ trendData });
  },

  // 获取号码统计
  getNumberStats(num, type) {
    const { historyList, displayCount } = this.data;
    const data = historyList.slice(0, displayCount);
    
    let count = 0;
    let lastAppear = -1;
    let maxMissing = 0;
    let currentMissing = 0;
    
    data.forEach((item, index) => {
      const balls = type === 'red' ? item.redBalls : item.blueBalls;
      if (balls.includes(num)) {
        count++;
        if (lastAppear === -1) lastAppear = index;
        if (currentMissing > maxMissing) maxMissing = currentMissing;
        currentMissing = 0;
      } else {
        currentMissing++;
      }
    });
    
    if (currentMissing > maxMissing) maxMissing = currentMissing;
    
    return {
      count,
      frequency: ((count / displayCount) * 100).toFixed(1),
      currentMissing: lastAppear === -1 ? displayCount : lastAppear,
      maxMissing
    };
  },

  // 点击号码查看统计
  showNumberStats(e) {
    const num = parseInt(e.currentTarget.dataset.num);
    const type = e.currentTarget.dataset.type;
    const stats = this.getNumberStats(num, type);
    
    wx.showModal({
      title: `号码 ${num < 10 ? '0' + num : num} 统计`,
      content: `出现次数：${stats.count}次\n出现频率：${stats.frequency}%\n当前遗漏：${stats.currentMissing}期\n最大遗漏：${stats.maxMissing}期`,
      showCancel: false
    });
  },

  // 分享
  onShareAppMessage() {
    return {
      title: `${this.data.lotteryConfig.name}走势分析`,
      path: '/pages/trend/trend'
    };
  }
});
