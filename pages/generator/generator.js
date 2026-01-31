// pages/generator/generator.js
const app = getApp();

Page({
  data: {
    currentLottery: 'ssq',
    lotteryConfig: null,
    // 选号模式: 'manual' 手动, 'random' 机选
    mode: 'manual',
    // 已选号码
    selectedRed: [],
    selectedBlue: [],
    // 生成的号码组
    generatedNumbers: [],
    // 机选注数
    randomCount: 5,
    // 是否正在摇号动画
    isShaking: false,
    // 智能推荐
    recommendations: {
      hot: [],
      cold: [],
      overdue: []
    }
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
    
    // 计算推荐号码
    const recommendations = this.calculateRecommendations(history, config);
    
    this.setData({
      currentLottery,
      lotteryConfig: config,
      selectedRed: [],
      selectedBlue: [],
      generatedNumbers: [],
      recommendations
    });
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

  // 切换选号模式
  switchMode(e) {
    const mode = e.currentTarget.dataset.mode;
    this.setData({ 
      mode,
      selectedRed: [],
      selectedBlue: [],
      generatedNumbers: []
    });
  },

  // 选择红球
  selectRed(e) {
    if (this.data.mode !== 'manual') return;
    
    const num = parseInt(e.currentTarget.dataset.num);
    const { selectedRed, lotteryConfig } = this.data;
    
    let newSelected;
    if (selectedRed.includes(num)) {
      newSelected = selectedRed.filter(n => n !== num);
    } else {
      if (selectedRed.length >= lotteryConfig.redCount) {
        wx.showToast({
          title: `最多选${lotteryConfig.redCount}个${this.data.currentLottery === 'ssq' ? '红球' : '前区号码'}`,
          icon: 'none'
        });
        return;
      }
      newSelected = [...selectedRed, num].sort((a, b) => a - b);
    }
    
    this.setData({ selectedRed: newSelected });
    wx.vibrateShort({ type: 'light' });
  },

  // 选择蓝球
  selectBlue(e) {
    if (this.data.mode !== 'manual') return;
    
    const num = parseInt(e.currentTarget.dataset.num);
    const { selectedBlue, lotteryConfig } = this.data;
    
    let newSelected;
    if (selectedBlue.includes(num)) {
      newSelected = selectedBlue.filter(n => n !== num);
    } else {
      if (selectedBlue.length >= lotteryConfig.blueCount) {
        wx.showToast({
          title: `最多选${lotteryConfig.blueCount}个${this.data.currentLottery === 'ssq' ? '蓝球' : '后区号码'}`,
          icon: 'none'
        });
        return;
      }
      newSelected = [...selectedBlue, num].sort((a, b) => a - b);
    }
    
    this.setData({ selectedBlue: newSelected });
    wx.vibrateShort({ type: 'light' });
  },

  // 清空选择
  clearSelection() {
    this.setData({
      selectedRed: [],
      selectedBlue: []
    });
  },

  // 确认手动选号
  confirmManual() {
    const { selectedRed, selectedBlue, lotteryConfig, generatedNumbers } = this.data;
    
    if (selectedRed.length !== lotteryConfig.redCount) {
      wx.showToast({
        title: `请选择${lotteryConfig.redCount}个${this.data.currentLottery === 'ssq' ? '红球' : '前区号码'}`,
        icon: 'none'
      });
      return;
    }
    
    if (selectedBlue.length !== lotteryConfig.blueCount) {
      wx.showToast({
        title: `请选择${lotteryConfig.blueCount}个${this.data.currentLottery === 'ssq' ? '蓝球' : '后区号码'}`,
        icon: 'none'
      });
      return;
    }
    
    const newNumber = {
      id: Date.now(),
      redBalls: [...selectedRed],
      blueBalls: [...selectedBlue],
      type: 'manual'
    };
    
    this.setData({
      generatedNumbers: [newNumber, ...generatedNumbers],
      selectedRed: [],
      selectedBlue: []
    });
    
    wx.showToast({
      title: '已添加',
      icon: 'success'
    });
  },

  // 机选一注
  randomOne() {
    const { lotteryConfig, generatedNumbers } = this.data;
    
    this.setData({ isShaking: true });
    wx.vibrateShort({ type: 'medium' });
    
    setTimeout(() => {
      const redBalls = this.generateRandomBalls(lotteryConfig.redBalls, lotteryConfig.redCount);
      const blueBalls = this.generateRandomBalls(lotteryConfig.blueBalls, lotteryConfig.blueCount);
      
      const newNumber = {
        id: Date.now(),
        redBalls: redBalls.sort((a, b) => a - b),
        blueBalls: blueBalls.sort((a, b) => a - b),
        type: 'random'
      };
      
      this.setData({
        generatedNumbers: [newNumber, ...generatedNumbers],
        isShaking: false
      });
    }, 500);
  },

  // 机选多注
  randomMultiple() {
    const { lotteryConfig, randomCount, generatedNumbers } = this.data;
    
    this.setData({ isShaking: true });
    wx.vibrateShort({ type: 'medium' });
    
    setTimeout(() => {
      const newNumbers = [];
      for (let i = 0; i < randomCount; i++) {
        const redBalls = this.generateRandomBalls(lotteryConfig.redBalls, lotteryConfig.redCount);
        const blueBalls = this.generateRandomBalls(lotteryConfig.blueBalls, lotteryConfig.blueCount);
        
        newNumbers.push({
          id: Date.now() + i,
          redBalls: redBalls.sort((a, b) => a - b),
          blueBalls: blueBalls.sort((a, b) => a - b),
          type: 'random'
        });
      }
      
      this.setData({
        generatedNumbers: [...newNumbers, ...generatedNumbers],
        isShaking: false
      });
      
      wx.showToast({
        title: `已生成${randomCount}注`,
        icon: 'success'
      });
    }, 800);
  },

  // 修改机选注数
  changeRandomCount(e) {
    const count = parseInt(e.currentTarget.dataset.count);
    this.setData({ randomCount: count });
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

  // 删除号码
  deleteNumber(e) {
    const id = e.currentTarget.dataset.id;
    const { generatedNumbers } = this.data;
    
    this.setData({
      generatedNumbers: generatedNumbers.filter(item => item.id !== id)
    });
  },

  // 清空所有号码
  clearAll() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有已选号码吗？',
      success: (res) => {
        if (res.confirm) {
          this.setData({ generatedNumbers: [] });
        }
      }
    });
  },

  // 计算推荐号码
  calculateRecommendations(history, config) {
    const data = history.slice(0, 30);
    const redCount = {};
    const redLastAppear = {};
    
    // 初始化
    for (let i = 1; i <= config.redBalls; i++) {
      redCount[i] = 0;
      redLastAppear[i] = -1;
    }
    
    // 统计
    data.forEach((item, index) => {
      item.redBalls.forEach(num => {
        redCount[num]++;
        if (redLastAppear[num] === -1) {
          redLastAppear[num] = index;
        }
      });
    });
    
    // 排序
    const sorted = Object.entries(redCount).sort((a, b) => b[1] - a[1]);
    const hot = sorted.slice(0, 6).map(item => parseInt(item[0]));
    const cold = sorted.slice(-6).map(item => parseInt(item[0]));
    
    // 遗漏号码
    const overdueSorted = Object.entries(redLastAppear)
      .filter(item => item[1] === -1 || item[1] > 5)
      .sort((a, b) => {
        if (a[1] === -1) return -1;
        if (b[1] === -1) return 1;
        return b[1] - a[1];
      });
    const overdue = overdueSorted.slice(0, 6).map(item => parseInt(item[0]));
    
    return { hot, cold, overdue };
  },

  // 使用推荐号码
  useRecommendation(e) {
    const type = e.currentTarget.dataset.type;
    const { recommendations, lotteryConfig } = this.data;
    
    let nums = recommendations[type];
    if (nums.length > lotteryConfig.redCount) {
      nums = nums.slice(0, lotteryConfig.redCount);
    }
    
    this.setData({
      mode: 'manual',
      selectedRed: nums.sort((a, b) => a - b)
    });
    
    wx.showToast({
      title: '已填入推荐号码',
      icon: 'none'
    });
  },

  // 分享
  onShareAppMessage() {
    return {
      title: `${this.data.lotteryConfig.name}智能选号`,
      path: '/pages/generator/generator'
    };
  }
});
