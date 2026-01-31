// 开奖详情页面逻辑
import api from '../../utils/api.js';
import storage from '../../utils/storage.js';
import { 
  showLoading, 
  hideLoading, 
  showError, 
  showSuccess, 
  formatPrize, 
  copyToClipboard 
} from '../../utils/util.js';

Page({
  data: {
    loading: false,
    lotteryType: '',
    period: '',
    lotteryDetail: null,
    trendData: [],
    statistics: null,
    relatedResults: [],
    
    // 弹窗相关
    showNumberModal: false,
    selectedNumber: '',
    selectedNumberCount: 0,
    selectedNumberRate: 0,
    selectedNumberLastPeriod: ''
  },

  onLoad(options) {
    const { type, period } = options;
    if (type && period) {
      this.setData({ lotteryType: type, period });
      this.loadDetailData();
    } else {
      showError('参数错误');
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  onReady() {
    // 初始化图表
    this.initChart();
  },

  // 加载详情数据
  async loadDetailData() {
    this.setData({ loading: true });

    try {
      // 并行加载多个数据
      const [detailResult, trendResult, relatedResult] = await Promise.all([
        this.loadLotteryDetail(),
        this.loadTrendData(),
        this.loadRelatedResults()
      ]);

      if (detailResult) {
        this.generateStatistics();
        this.drawTrendChart();
      }
    } catch (error) {
      console.error('加载详情数据失败:', error);
      showError('加载失败，请稍后重试');
    } finally {
      this.setData({ loading: false });
    }
  },

  // 加载彩票详情
  async loadLotteryDetail() {
    try {
      const result = await api.getResultByPeriod(this.data.lotteryType, this.data.period);
      
      if (result.success && result.data) {
        const detail = {
          ...result.data,
          prizeText: formatPrize(result.data.prize),
          salesText: formatPrize(result.data.sales)
        };
        
        this.setData({ lotteryDetail: detail });
        return true;
      } else {
        showError('未找到该期开奖记录');
        return false;
      }
    } catch (error) {
      console.error('加载彩票详情失败:', error);
      return false;
    }
  },

  // 加载趋势数据
  async loadTrendData() {
    try {
      const result = await api.getRecentResults(this.data.lotteryType, 10);
      
      if (result.success) {
        this.setData({ trendData: result.data });
        return true;
      }
      return false;
    } catch (error) {
      console.error('加载趋势数据失败:', error);
      return false;
    }
  },

  // 加载相关结果
  async loadRelatedResults() {
    try {
      const result = await api.getRecentResults(this.data.lotteryType, 5);
      
      if (result.success) {
        // 过滤掉当前期号
        const filtered = result.data.filter(item => item.period !== this.data.period);
        this.setData({ relatedResults: filtered.slice(0, 3) });
        return true;
      }
      return false;
    } catch (error) {
      console.error('加载相关结果失败:', error);
      return false;
    }
  },

  // 生成统计数据
  generateStatistics() {
    const { trendData, lotteryType } = this.data;
    if (!trendData.length) return;

    const periodCount = trendData.length;
    let redStats = [];
    let blueStats = [];

    // 根据彩票类型设置号码范围
    const configs = {
      ssq: { redMax: 33, blueMax: 16 },
      dlt: { redMax: 35, blueMax: 12 },
      fc3d: { max: 9 },
      pl3: { max: 9 },
      pl5: { max: 9 }
    };

    const config = configs[lotteryType];
    if (!config) return;

    if (lotteryType === 'ssq' || lotteryType === 'dlt') {
      // 统计红球
      for (let i = 1; i <= config.redMax; i++) {
        const number = i.toString().padStart(2, '0');
        const count = trendData.reduce((acc, item) => {
          return acc + (item.numbers.includes(number) ? 1 : 0);
        }, 0);
        
        redStats.push({
          number,
          count,
          rate: ((count / periodCount) * 100).toFixed(1)
        });
      }

      // 统计蓝球
      for (let i = 1; i <= config.blueMax; i++) {
        const number = i.toString().padStart(2, '0');
        const count = trendData.reduce((acc, item) => {
          if (lotteryType === 'ssq') {
            return acc + (item.blueNumber === number ? 1 : 0);
          } else {
            return acc + (item.blueNumbers && item.blueNumbers.includes(number) ? 1 : 0);
          }
        }, 0);
        
        blueStats.push({
          number,
          count,
          rate: ((count / periodCount) * 100).toFixed(1)
        });
      }

      // 标记热号和冷号
      this.markHotColdNumbers(redStats);
      this.markHotColdNumbers(blueStats);
    }

    this.setData({
      statistics: {
        periodCount,
        redStats: redStats.length ? redStats : null,
        blueStats: blueStats.length ? blueStats : null
      }
    });
  },

  // 标记热号冷号
  markHotColdNumbers(stats) {
    const counts = stats.map(item => item.count);
    const avgCount = counts.reduce((a, b) => a + b, 0) / counts.length;
    const maxCount = Math.max(...counts);
    const minCount = Math.min(...counts);

    stats.forEach(item => {
      if (item.count >= avgCount * 1.2 || item.count === maxCount) {
        item.isHot = true;
      } else if (item.count <= avgCount * 0.8 || item.count === minCount) {
        item.isCold = true;
      }
    });
  },

  // 初始化图表
  initChart() {
    const ctx = wx.createCanvasContext('trendChart', this);
    this.chartContext = ctx;
  },

  // 绘制趋势图表
  drawTrendChart() {
    const { trendData } = this.data;
    if (!trendData.length || !this.chartContext) return;

    const ctx = this.chartContext;
    const canvasWidth = 690; // 画布宽度
    const canvasHeight = 400; // 画布高度
    const padding = 40;
    const chartWidth = canvasWidth - padding * 2;
    const chartHeight = canvasHeight - padding * 2;

    // 清空画布
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // 绘制背景
    ctx.setFillStyle('#f8f8f8');
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    // 绘制网格线
    ctx.setStrokeStyle('#e0e0e0');
    ctx.setLineWidth(1);
    
    // 垂直网格线
    for (let i = 0; i <= trendData.length; i++) {
      const x = padding + (i * chartWidth) / trendData.length;
      ctx.beginPath();
      ctx.moveTo(x, padding);
      ctx.lineTo(x, canvasHeight - padding);
      ctx.stroke();
    }

    // 水平网格线
    for (let i = 0; i <= 5; i++) {
      const y = padding + (i * chartHeight) / 5;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(canvasWidth - padding, y);
      ctx.stroke();
    }

    // 绘制数据点和连线
    if (trendData.length > 1) {
      ctx.setStrokeStyle('#1296db');
      ctx.setLineWidth(2);
      ctx.beginPath();

      trendData.forEach((item, index) => {
        const x = padding + ((index + 0.5) * chartWidth) / trendData.length;
        const y = padding + chartHeight * 0.5; // 简化处理，实际应根据数据计算

        if (index === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }

        // 绘制数据点
        ctx.setFillStyle('#1296db');
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, 2 * Math.PI);
        ctx.fill();
      });

      ctx.stroke();
    }

    // 绘制标签
    ctx.setFillStyle('#666666');
    ctx.setFontSize(20);
    trendData.forEach((item, index) => {
      const x = padding + ((index + 0.5) * chartWidth) / trendData.length;
      const text = item.period.slice(-3); // 显示期号后3位
      ctx.fillText(text, x - 15, canvasHeight - 10);
    });

    ctx.draw();
  },

  // 图表触摸事件
  onChartTouch(e) {
    // 处理图表交互
    console.log('图表触摸事件:', e);
  },

  // 缓存数据
  cacheData() {
    const { lotteryDetail } = this.data;
    if (!lotteryDetail) return;

    const success = storage.saveOfflineData(lotteryDetail);
    if (success) {
      showSuccess('已缓存到本地');
    } else {
      showError('缓存失败');
    }
  },

  // 分享数据
  shareData() {
    const { lotteryDetail } = this.data;
    if (!lotteryDetail) return;

    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  },

  // 复制号码
  copyNumbers() {
    const { lotteryDetail } = this.data;
    if (!lotteryDetail) return;

    let numbersText = lotteryDetail.numbers.join(' ');
    if (lotteryDetail.blueNumber) {
      numbersText += ` + ${lotteryDetail.blueNumber}`;
    } else if (lotteryDetail.blueNumbers) {
      numbersText += ` + ${lotteryDetail.blueNumbers.join(' ')}`;
    }

    copyToClipboard(numbersText);
  },

  // 显示号码详情
  showNumberDetail(e) {
    const { number, type } = e.currentTarget.dataset;
    const { statistics, trendData } = this.data;
    
    let stats, lastPeriod = '';
    if (type === 'red') {
      stats = statistics.redStats.find(item => item.number === number);
    } else {
      stats = statistics.blueStats.find(item => item.number === number);
    }

    // 查找最后出现的期号
    for (let i = 0; i < trendData.length; i++) {
      const item = trendData[i];
      let found = false;
      
      if (type === 'red' && item.numbers.includes(number)) {
        found = true;
      } else if (type === 'blue') {
        if (item.blueNumber === number || (item.blueNumbers && item.blueNumbers.includes(number))) {
          found = true;
        }
      }
      
      if (found) {
        lastPeriod = item.period;
        break;
      }
    }

    this.setData({
      showNumberModal: true,
      selectedNumber: number,
      selectedNumberCount: stats.count,
      selectedNumberRate: stats.rate,
      selectedNumberLastPeriod: lastPeriod || '未出现'
    });
  },

  // 隐藏号码详情弹窗
  hideNumberModal() {
    this.setData({ showNumberModal: false });
  },

  // 阻止弹窗关闭
  preventClose() {
    // 空函数，阻止事件冒泡
  },

  // 跳转到相关详情
  goToRelatedDetail(e) {
    const item = e.currentTarget.dataset.item;
    wx.redirectTo({
      url: `/pages/detail/detail?type=${item.type}&period=${item.period}`
    });
  },

  // 返回
  goBack() {
    wx.navigateBack();
  },

  // 分享功能
  onShareAppMessage() {
    const { lotteryDetail } = this.data;
    if (lotteryDetail) {
      const numbers = lotteryDetail.numbers.join(' ');
      const blueNumbers = lotteryDetail.blueNumber || 
        (lotteryDetail.blueNumbers && lotteryDetail.blueNumbers.join(' ')) || '';
      
      return {
        title: `${lotteryDetail.typeName} 第${lotteryDetail.period}期开奖：${numbers}${blueNumbers ? ' + ' + blueNumbers : ''}`,
        path: `/pages/detail/detail?type=${lotteryDetail.type}&period=${lotteryDetail.period}`,
        imageUrl: '/images/share.png'
      };
    }
    
    return {
      title: '彩票开奖详情 - 查看开奖结果和趋势分析',
      path: '/pages/detail/detail',
      imageUrl: '/images/share.png'
    };
  },

  // 分享到朋友圈
  onShareTimeline() {
    const { lotteryDetail } = this.data;
    return {
      title: lotteryDetail ? 
        `${lotteryDetail.typeName} 第${lotteryDetail.period}期开奖结果` : 
        '彩票开奖详情查询',
      imageUrl: '/images/share.png'
    };
  }
});