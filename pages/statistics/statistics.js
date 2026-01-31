// pages/statistics/statistics.js
const app = getApp();

Page({
  data: {
    currentLottery: 'ssq',
    lotteryConfig: null,
    historyList: [],
    analysisCount: 50,
    countOptions: [30, 50, 100],
    
    // 统计数据
    oddEvenStats: { odd: 0, even: 0, ratio: '' },
    bigSmallStats: { big: 0, small: 0, ratio: '' },
    sumStats: { min: 0, max: 0, avg: 0, distribution: [] },
    zoneStats: [],
    frequencyStats: { red: [], blue: [] },
    consecutiveStats: { hasConsecutive: 0, noConsecutive: 0 },
    spanStats: { min: 0, max: 0, avg: 0 }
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
      historyList: history
    });
    
    this.calculateAllStats();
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

  // 切换分析期数
  changeCount(e) {
    const count = parseInt(e.currentTarget.dataset.count);
    this.setData({ analysisCount: count });
    this.calculateAllStats();
  },

  // 计算所有统计数据
  calculateAllStats() {
    const { historyList, analysisCount, lotteryConfig } = this.data;
    const data = historyList.slice(0, analysisCount);
    
    // 奇偶分析
    const oddEvenStats = this.calculateOddEven(data);
    
    // 大小分析
    const bigSmallStats = this.calculateBigSmall(data, lotteryConfig);
    
    // 和值分析
    const sumStats = this.calculateSum(data);
    
    // 区间分析
    const zoneStats = this.calculateZone(data, lotteryConfig);
    
    // 号码频率
    const frequencyStats = this.calculateFrequency(data, lotteryConfig);
    
    // 连号分析
    const consecutiveStats = this.calculateConsecutive(data);
    
    // 跨度分析
    const spanStats = this.calculateSpan(data);
    
    this.setData({
      oddEvenStats,
      bigSmallStats,
      sumStats,
      zoneStats,
      frequencyStats,
      consecutiveStats,
      spanStats
    });
  },

  // 奇偶分析
  calculateOddEven(data) {
    let oddTotal = 0;
    let evenTotal = 0;
    
    data.forEach(item => {
      item.redBalls.forEach(num => {
        if (num % 2 === 1) oddTotal++;
        else evenTotal++;
      });
    });
    
    const total = oddTotal + evenTotal;
    return {
      odd: oddTotal,
      even: evenTotal,
      oddPercent: ((oddTotal / total) * 100).toFixed(1),
      evenPercent: ((evenTotal / total) * 100).toFixed(1),
      ratio: `${Math.round(oddTotal / data.length)}:${Math.round(evenTotal / data.length)}`
    };
  },

  // 大小分析
  calculateBigSmall(data, config) {
    const mid = Math.ceil(config.redBalls / 2);
    let bigTotal = 0;
    let smallTotal = 0;
    
    data.forEach(item => {
      item.redBalls.forEach(num => {
        if (num > mid) bigTotal++;
        else smallTotal++;
      });
    });
    
    const total = bigTotal + smallTotal;
    return {
      big: bigTotal,
      small: smallTotal,
      bigPercent: ((bigTotal / total) * 100).toFixed(1),
      smallPercent: ((smallTotal / total) * 100).toFixed(1),
      ratio: `${Math.round(smallTotal / data.length)}:${Math.round(bigTotal / data.length)}`,
      midValue: mid
    };
  },

  // 和值分析
  calculateSum(data) {
    const sums = data.map(item => item.redBalls.reduce((a, b) => a + b, 0));
    const min = Math.min(...sums);
    const max = Math.max(...sums);
    const avg = Math.round(sums.reduce((a, b) => a + b, 0) / sums.length);
    
    // 和值分布
    const ranges = [
      { label: '≤80', min: 0, max: 80 },
      { label: '81-100', min: 81, max: 100 },
      { label: '101-120', min: 101, max: 120 },
      { label: '121-140', min: 121, max: 140 },
      { label: '>140', min: 141, max: 999 }
    ];
    
    const distribution = ranges.map(range => {
      const count = sums.filter(s => s >= range.min && s <= range.max).length;
      return {
        label: range.label,
        count,
        percent: ((count / sums.length) * 100).toFixed(1)
      };
    });
    
    return { min, max, avg, distribution };
  },

  // 区间分析
  calculateZone(data, config) {
    const zoneSize = Math.ceil(config.redBalls / 3);
    const zones = [
      { label: '一区', min: 1, max: zoneSize, count: 0 },
      { label: '二区', min: zoneSize + 1, max: zoneSize * 2, count: 0 },
      { label: '三区', min: zoneSize * 2 + 1, max: config.redBalls, count: 0 }
    ];
    
    data.forEach(item => {
      item.redBalls.forEach(num => {
        for (let zone of zones) {
          if (num >= zone.min && num <= zone.max) {
            zone.count++;
            break;
          }
        }
      });
    });
    
    const total = zones.reduce((a, b) => a + b.count, 0);
    return zones.map(zone => ({
      ...zone,
      percent: ((zone.count / total) * 100).toFixed(1),
      range: `${zone.min}-${zone.max}`
    }));
  },

  // 号码频率统计
  calculateFrequency(data, config) {
    const redCount = {};
    const blueCount = {};
    
    for (let i = 1; i <= config.redBalls; i++) redCount[i] = 0;
    for (let i = 1; i <= config.blueBalls; i++) blueCount[i] = 0;
    
    data.forEach(item => {
      item.redBalls.forEach(num => redCount[num]++);
      item.blueBalls.forEach(num => blueCount[num]++);
    });
    
    const redSorted = Object.entries(redCount)
      .map(([num, count]) => ({ num: parseInt(num), count, percent: ((count / data.length) * 100).toFixed(1) }))
      .sort((a, b) => b.count - a.count);
    
    const blueSorted = Object.entries(blueCount)
      .map(([num, count]) => ({ num: parseInt(num), count, percent: ((count / data.length) * 100).toFixed(1) }))
      .sort((a, b) => b.count - a.count);
    
    return {
      red: redSorted.slice(0, 10),
      blue: blueSorted.slice(0, 6)
    };
  },

  // 连号分析
  calculateConsecutive(data) {
    let hasConsecutive = 0;
    let noConsecutive = 0;
    
    data.forEach(item => {
      const sorted = [...item.redBalls].sort((a, b) => a - b);
      let found = false;
      for (let i = 0; i < sorted.length - 1; i++) {
        if (sorted[i + 1] - sorted[i] === 1) {
          found = true;
          break;
        }
      }
      if (found) hasConsecutive++;
      else noConsecutive++;
    });
    
    return {
      hasConsecutive,
      noConsecutive,
      hasPercent: ((hasConsecutive / data.length) * 100).toFixed(1),
      noPercent: ((noConsecutive / data.length) * 100).toFixed(1)
    };
  },

  // 跨度分析
  calculateSpan(data) {
    const spans = data.map(item => {
      const sorted = [...item.redBalls].sort((a, b) => a - b);
      return sorted[sorted.length - 1] - sorted[0];
    });
    
    return {
      min: Math.min(...spans),
      max: Math.max(...spans),
      avg: Math.round(spans.reduce((a, b) => a + b, 0) / spans.length)
    };
  },

  // 分享
  onShareAppMessage() {
    return {
      title: `${this.data.lotteryConfig.name}数据统计分析`,
      path: '/pages/statistics/statistics'
    };
  }
});
