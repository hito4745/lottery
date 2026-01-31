// app.js
App({
  globalData: {
    // 当前选择的彩票类型: 'ssq' 双色球, 'dlt' 大乐透
    currentLottery: 'ssq',
    
    // 后端API服务器地址
    // 开发环境使用本地地址，生产环境需要替换为实际服务器地址
    // 真机调试时，需要使用电脑的局域网IP（手机和电脑需在同一WiFi下）
    // 生产环境需要部署到有公网IP的服务器，并配置HTTPS
    apiBaseUrl: 'http://182.254.156.79:5000',
    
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
    
    // 历史开奖数据（从API加载）
    historyData: {
      ssq: [],
      dlt: []
    },
    
    // 数据加载状态
    dataLoaded: {
      ssq: false,
      dlt: false
    },
    
    // 数据加载中状态
    dataLoading: {
      ssq: false,
      dlt: false
    }
  },

  onLaunch() {
    console.log('App启动，开始加载数据...');
    // 从API加载数据
    this.loadAllData();
  },

  // 加载所有数据
  loadAllData() {
    this.fetchHistoryData('ssq');
    this.fetchHistoryData('dlt');
  },

  // 从API获取历史数据
  fetchHistoryData(type, callback) {
    const that = this;
    
    // 防止重复请求
    if (this.globalData.dataLoading[type]) {
      console.log(`${type} 数据正在加载中...`);
      return;
    }
    
    this.globalData.dataLoading[type] = true;
    
    wx.request({
      url: `${this.globalData.apiBaseUrl}/api/lottery/history`,
      method: 'GET',
      data: {
        lotteryType: type,
        count: 100
      },
      success(res) {
        console.log(`${type} API响应:`, res.statusCode);
        if (res.statusCode === 200 && res.data && res.data.code === 0) {
          that.globalData.historyData[type] = res.data.data || [];
          that.globalData.dataLoaded[type] = true;
          console.log(`${type} 数据加载成功，共 ${res.data.data.length} 期`);
          
          // 通知页面数据已更新
          that.notifyDataUpdate(type);
          
          if (callback) callback(true, res.data.data);
        } else {
          console.error(`${type} 数据加载失败:`, res.data ? res.data.message : '未知错误');
          if (callback) callback(false, null);
        }
      },
      fail(err) {
        console.error(`${type} API请求失败:`, err);
        if (callback) callback(false, null);
      },
      complete() {
        that.globalData.dataLoading[type] = false;
      }
    });
  },

  // 获取最新一期数据
  fetchLatestData(type, callback) {
    const that = this;
    
    wx.request({
      url: `${this.globalData.apiBaseUrl}/api/lottery/latest`,
      method: 'GET',
      data: {
        lotteryType: type
      },
      success(res) {
        if (res.statusCode === 200 && res.data && res.data.code === 0 && res.data.data) {
          if (callback) callback(true, res.data.data);
        } else {
          if (callback) callback(false, null);
        }
      },
      fail(err) {
        console.error(`获取${type}最新数据失败:`, err);
        if (callback) callback(false, null);
      }
    });
  },

  // 获取指定期号数据
  fetchDrawByPeriod(type, period, callback) {
    wx.request({
      url: `${this.globalData.apiBaseUrl}/api/lottery/draw`,
      method: 'GET',
      data: {
        lotteryType: type,
        issue: period
      },
      success(res) {
        if (res.statusCode === 200 && res.data && res.data.code === 0 && res.data.data) {
          if (callback) callback(true, res.data.data);
        } else {
          if (callback) callback(false, null);
        }
      },
      fail(err) {
        console.error(`获取${type}第${period}期数据失败:`, err);
        if (callback) callback(false, null);
      }
    });
  },

  // 获取统计数据
  fetchStatistics(type, periods, callback) {
    wx.request({
      url: `${this.globalData.apiBaseUrl}/api/lottery/statistics`,
      method: 'GET',
      data: {
        lotteryType: type,
        periods: periods || 30
      },
      success(res) {
        if (res.statusCode === 200 && res.data && res.data.code === 0 && res.data.data) {
          if (callback) callback(true, res.data.data);
        } else {
          if (callback) callback(false, null);
        }
      },
      fail(err) {
        console.error(`获取${type}统计数据失败:`, err);
        if (callback) callback(false, null);
      }
    });
  },

  // 通知页面数据已更新
  notifyDataUpdate(type) {
    // 获取当前页面栈
    const pages = getCurrentPages();
    if (pages.length > 0) {
      const currentPage = pages[pages.length - 1];
      // 如果页面有 onDataUpdate 方法，调用它
      if (currentPage.onDataUpdate) {
        currentPage.onDataUpdate(type);
      }
      // 如果页面有 initData 方法，调用它刷新数据
      if (currentPage.initData) {
        currentPage.initData();
      }
    }
  },

  // 刷新数据
  refreshData(type, callback) {
    if (type) {
      this.fetchHistoryData(type, callback);
    } else {
      this.loadAllData();
      if (callback) callback(true);
    }
  },

  // 获取当前彩票配置
  getCurrentConfig() {
    return this.globalData.lotteryConfig[this.globalData.currentLottery];
  },

  // 获取当前彩票历史数据
  getCurrentHistory() {
    return this.globalData.historyData[this.globalData.currentLottery];
  },

  // 获取指定类型的历史数据
  getHistoryData(type) {
    return this.globalData.historyData[type] || [];
  },

  // 检查数据是否已加载
  isDataLoaded(type) {
    return this.globalData.dataLoaded[type];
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
