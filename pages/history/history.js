// pages/history/history.js
const app = getApp();

Page({
  data: {
    currentLottery: 'ssq',
    lotteryConfig: null,
    historyList: [],
    displayList: [],
    pageSize: 20,
    currentPage: 1,
    hasMore: true,
    loading: false,
    searchPeriod: '',
    filterType: 'all', // all, odd, even
    sortOrder: 'desc' // desc, asc
  },

  onLoad() {
    this.initData();
  },

  onShow() {
    // 检查彩票类型是否变化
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
      currentPage: 1,
      hasMore: true
    });
    
    this.loadMore();
  },

  // 切换彩票类型
  switchLottery(e) {
    const type = e.currentTarget.dataset.type;
    if (type !== this.data.currentLottery) {
      app.switchLottery(type);
      this.setData({
        displayList: [],
        searchPeriod: '',
        filterType: 'all'
      });
      this.initData();
      wx.vibrateShort({ type: 'light' });
    }
  },

  // 加载更多数据
  loadMore() {
    if (this.data.loading || !this.data.hasMore) return;
    
    this.setData({ loading: true });
    
    // 模拟加载延迟
    setTimeout(() => {
      const { historyList, displayList, pageSize, currentPage, filterType, sortOrder } = this.data;
      
      // 过滤数据
      let filteredList = this.filterData(historyList, filterType);
      
      // 排序
      if (sortOrder === 'asc') {
        filteredList = [...filteredList].reverse();
      }
      
      const start = (currentPage - 1) * pageSize;
      const end = start + pageSize;
      const newItems = filteredList.slice(start, end);
      
      this.setData({
        displayList: currentPage === 1 ? newItems : [...displayList, ...newItems],
        currentPage: currentPage + 1,
        hasMore: end < filteredList.length,
        loading: false
      });
    }, 300);
  },

  // 过滤数据
  filterData(list, filterType) {
    if (filterType === 'all') return list;
    
    return list.filter(item => {
      const sum = item.redBalls.reduce((a, b) => a + b, 0);
      if (filterType === 'odd') {
        return sum % 2 === 1; // 和值为奇数
      } else {
        return sum % 2 === 0; // 和值为偶数
      }
    });
  },

  // 搜索期号
  onSearchInput(e) {
    this.setData({ searchPeriod: e.detail.value });
  },

  // 执行搜索
  doSearch() {
    const { searchPeriod, historyList } = this.data;
    
    if (!searchPeriod) {
      this.setData({
        currentPage: 1,
        hasMore: true,
        displayList: []
      });
      this.loadMore();
      return;
    }
    
    const result = historyList.filter(item => 
      item.period.includes(searchPeriod)
    );
    
    this.setData({
      displayList: result,
      hasMore: false
    });
    
    if (result.length === 0) {
      wx.showToast({
        title: '未找到相关期号',
        icon: 'none'
      });
    }
  },

  // 清除搜索
  clearSearch() {
    this.setData({
      searchPeriod: '',
      currentPage: 1,
      hasMore: true,
      displayList: []
    });
    this.loadMore();
  },

  // 切换过滤类型
  switchFilter(e) {
    const type = e.currentTarget.dataset.type;
    if (type !== this.data.filterType) {
      this.setData({
        filterType: type,
        currentPage: 1,
        hasMore: true,
        displayList: []
      });
      this.loadMore();
    }
  },

  // 切换排序
  toggleSort() {
    const newOrder = this.data.sortOrder === 'desc' ? 'asc' : 'desc';
    this.setData({
      sortOrder: newOrder,
      currentPage: 1,
      hasMore: true,
      displayList: []
    });
    this.loadMore();
  },

  // 查看详情
  viewDetail(e) {
    const period = e.currentTarget.dataset.period;
    const item = this.data.historyList.find(i => i.period === period);
    
    if (item) {
      const redSum = item.redBalls.reduce((a, b) => a + b, 0);
      const blueSum = item.blueBalls.reduce((a, b) => a + b, 0);
      const oddCount = item.redBalls.filter(n => n % 2 === 1).length;
      const evenCount = item.redBalls.length - oddCount;
      
      wx.showModal({
        title: `第 ${period} 期详情`,
        content: `开奖日期：${item.date}\n红球和值：${redSum}\n蓝球和值：${blueSum}\n奇偶比：${oddCount}:${evenCount}\n销售额：${(item.sales / 100000000).toFixed(2)}亿`,
        showCancel: false,
        confirmText: '知道了'
      });
    }
  },

  // 分析号码
  analyzeNumber(e) {
    const num = e.currentTarget.dataset.num;
    const type = e.currentTarget.dataset.type;
    const { historyList, lotteryConfig } = this.data;
    
    // 统计该号码出现次数
    let count = 0;
    let lastAppear = -1;
    
    historyList.forEach((item, index) => {
      const balls = type === 'red' ? item.redBalls : item.blueBalls;
      if (balls.includes(num)) {
        count++;
        if (lastAppear === -1) lastAppear = index;
      }
    });
    
    const frequency = ((count / historyList.length) * 100).toFixed(1);
    const missCount = lastAppear === -1 ? '从未出现' : (lastAppear === 0 ? '上期出现' : `遗漏${lastAppear}期`);
    
    wx.showModal({
      title: `号码 ${num < 10 ? '0' + num : num} 分析`,
      content: `出现次数：${count}次\n出现频率：${frequency}%\n当前状态：${missCount}`,
      showCancel: false
    });
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({
      currentPage: 1,
      hasMore: true,
      displayList: []
    });
    this.loadMore();
    wx.stopPullDownRefresh();
  },

  // 触底加载
  onReachBottom() {
    this.loadMore();
  },

  // 分享
  onShareAppMessage() {
    return {
      title: `${this.data.lotteryConfig.name}历史开奖记录`,
      path: '/pages/history/history'
    };
  }
});
