// pages/index/index.js
const app = getApp();

Page({
  data: {
    currentLottery: 'ssq',
    lotteryConfig: null,
    latestDraw: null,
    recentDraws: [],
    nextDrawDate: '',
    nextDrawCountdown: '',
    features: [
      { id: 'history', name: '历史开奖', icon: '📊', desc: '查看往期开奖', color: '#E63946' },
      { id: 'trend', name: '走势分析', icon: '📈', desc: '号码走势图', color: '#457B9D' },
      { id: 'generator', name: '智能选号', icon: '🎯', desc: '随机生成号码', color: '#2A9D8F' },
      { id: 'statistics', name: '数据统计', icon: '📉', desc: '冷热号分析', color: '#F4A261' }
    ],
    hotNumbers: [],
    coldNumbers: [],
    animateBalls: false
  },

  onLoad() {
    this.initData();
  },

  onShow() {
    // 每次显示页面时刷新数据
    this.initData();
    this.startCountdown();
  },

  onHide() {
    this.stopCountdown();
  },

  onUnload() {
    this.stopCountdown();
  },

  // 初始化数据
  initData() {
    const currentLottery = app.globalData.currentLottery;
    const config = app.globalData.lotteryConfig[currentLottery];
    const history = app.globalData.historyData[currentLottery];
    
    // 获取最新开奖
    const latestDraw = history[0] || null;
    // 获取最近5期
    const recentDraws = history.slice(0, 5);
    
    // 计算冷热号
    const { hotNumbers, coldNumbers } = this.calculateHotCold(history.slice(0, 30), config);
    
    // 计算下期开奖日期
    const nextDrawDate = this.getNextDrawDate(config.drawDays);
    
    this.setData({
      currentLottery,
      lotteryConfig: config,
      latestDraw,
      recentDraws,
      hotNumbers,
      coldNumbers,
      nextDrawDate,
      animateBalls: true
    });

    // 动画结束后停止
    setTimeout(() => {
      this.setData({ animateBalls: false });
    }, 1000);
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

  // 计算冷热号
  calculateHotCold(history, config) {
    const redCount = {};
    const blueCount = {};
    
    // 初始化计数
    for (let i = 1; i <= config.redBalls; i++) {
      redCount[i] = 0;
    }
    for (let i = 1; i <= config.blueBalls; i++) {
      blueCount[i] = 0;
    }
    
    // 统计出现次数
    history.forEach(draw => {
      draw.redBalls.forEach(num => {
        redCount[num]++;
      });
      draw.blueBalls.forEach(num => {
        blueCount[num]++;
      });
    });
    
    // 排序获取热号和冷号
    const redSorted = Object.entries(redCount).sort((a, b) => b[1] - a[1]);
    const hotNumbers = redSorted.slice(0, 6).map(item => ({ num: parseInt(item[0]), count: item[1] }));
    const coldNumbers = redSorted.slice(-6).reverse().map(item => ({ num: parseInt(item[0]), count: item[1] }));
    
    return { hotNumbers, coldNumbers };
  },

  // 获取下期开奖日期
  getNextDrawDate(drawDays) {
    const now = new Date();
    const today = now.getDay();
    
    let daysUntilNext = 7;
    for (const day of drawDays) {
      let diff = day - today;
      if (diff <= 0) diff += 7;
      if (diff < daysUntilNext) {
        daysUntilNext = diff;
      }
    }
    
    // 如果今天是开奖日且还没到21:15，则今天开奖
    if (drawDays.includes(today)) {
      const drawTime = new Date(now);
      drawTime.setHours(21, 15, 0, 0);
      if (now < drawTime) {
        daysUntilNext = 0;
      }
    }
    
    const nextDate = new Date(now);
    nextDate.setDate(nextDate.getDate() + daysUntilNext);
    
    const weekDays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const month = nextDate.getMonth() + 1;
    const date = nextDate.getDate();
    const weekDay = weekDays[nextDate.getDay()];
    
    return `${month}月${date}日 ${weekDay} 21:15`;
  },

  // 开始倒计时
  startCountdown() {
    this.countdownTimer = setInterval(() => {
      this.updateCountdown();
    }, 1000);
    this.updateCountdown();
  },

  // 停止倒计时
  stopCountdown() {
    if (this.countdownTimer) {
      clearInterval(this.countdownTimer);
      this.countdownTimer = null;
    }
  },

  // 更新倒计时
  updateCountdown() {
    const config = this.data.lotteryConfig;
    if (!config) return;
    
    const now = new Date();
    const today = now.getDay();
    
    let daysUntilNext = 7;
    for (const day of config.drawDays) {
      let diff = day - today;
      if (diff < 0) diff += 7;
      if (diff === 0) {
        // 今天是开奖日，检查时间
        const drawTime = new Date(now);
        drawTime.setHours(21, 15, 0, 0);
        if (now < drawTime) {
          daysUntilNext = 0;
          break;
        }
      }
      if (diff > 0 && diff < daysUntilNext) {
        daysUntilNext = diff;
      }
    }
    
    const nextDraw = new Date(now);
    nextDraw.setDate(nextDraw.getDate() + daysUntilNext);
    nextDraw.setHours(21, 15, 0, 0);
    
    const diff = nextDraw - now;
    if (diff <= 0) {
      this.setData({ nextDrawCountdown: '开奖中...' });
      return;
    }
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    let countdown = '';
    if (days > 0) countdown += `${days}天 `;
    countdown += `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    
    this.setData({ nextDrawCountdown: countdown });
  },

  // 导航到功能页面
  navigateTo(e) {
    const id = e.currentTarget.dataset.id;
    const pages = {
      history: '/pages/history/history',
      trend: '/pages/trend/trend',
      generator: '/pages/generator/generator',
      statistics: '/pages/statistics/statistics'
    };
    
    if (pages[id]) {
      wx.switchTab({ url: pages[id] });
    }
  },

  // 查看开奖详情
  viewDrawDetail(e) {
    const period = e.currentTarget.dataset.period;
    wx.showModal({
      title: `第 ${period} 期详情`,
      content: '详情功能开发中...',
      showCancel: false
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.initData();
    wx.stopPullDownRefresh();
    wx.showToast({
      title: '已刷新',
      icon: 'success',
      duration: 1000
    });
  },

  // 分享
  onShareAppMessage() {
    return {
      title: '彩票助手 - 双色球大乐透开奖查询',
      path: '/pages/index/index'
    };
  }
});
