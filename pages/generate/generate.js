// 候选号码生成页面逻辑
import api from '../../utils/api.js';
import storage from '../../utils/storage.js';
import { 
  showLoading, 
  hideLoading, 
  showError, 
  showSuccess, 
  showConfirm,
  copyToClipboard,
  formatDate,
  generateId
} from '../../utils/util.js';

Page({
  data: {
    loading: false,
    generating: false,
    
    // 彩票类型
    lotteryTypes: [],
    selectedType: '',
    
    // 生成设置
    generateCount: 5,
    generateMode: 'random', // 'random' | 'trend'
    trendOptions: [
      { key: 10, name: '近10期' },
      { key: 20, name: '近20期' },
      { key: 30, name: '近30期' },
      { key: 50, name: '近50期' }
    ],
    trendIndex: 0,
    
    // 生成结果
    generatedNumbers: [],
    
    // 收藏记录
    favoriteNumbers: []
  },

  onLoad() {
    this.loadLotteryTypes();
    this.loadFavoriteNumbers();
  },

  onShow() {
    this.loadFavoriteNumbers();
  },

  // 加载彩票类型
  async loadLotteryTypes() {
    this.setData({ loading: true });
    
    try {
      const result = await api.getLotteryTypes();
      if (result.success) {
        this.setData({ lotteryTypes: result.data });
      }
    } catch (error) {
      console.error('加载彩票类型失败:', error);
      showError('加载失败，请稍后重试');
    } finally {
      this.setData({ loading: false });
    }
  },

  // 加载收藏记录
  loadFavoriteNumbers() {
    const favorites = storage.getFavoriteNumbers();
    const processedFavorites = favorites.map(item => ({
      ...item,
      createdAt: formatDate(item.createdAt, 'MM-DD HH:mm')
    }));
    this.setData({ favoriteNumbers: processedFavorites });
  },

  // 选择彩票类型
  selectType(e) {
    const type = e.currentTarget.dataset.type;
    this.setData({ 
      selectedType: type,
      generatedNumbers: [] // 清空之前的结果
    });
  },

  // 改变生成数量
  changeCount(e) {
    const action = e.currentTarget.dataset.action;
    let { generateCount } = this.data;
    
    if (action === 'plus' && generateCount < 10) {
      generateCount++;
    } else if (action === 'minus' && generateCount > 1) {
      generateCount--;
    }
    
    this.setData({ generateCount });
  },

  // 选择生成模式
  selectMode(e) {
    const mode = e.currentTarget.dataset.mode;
    this.setData({ generateMode: mode });
  },

  // 趋势期数改变
  onTrendChange(e) {
    const index = e.detail.value;
    this.setData({ trendIndex: index });
  },

  // 生成候选号码
  async generateNumbers() {
    const { selectedType, generateCount, generateMode, trendIndex, trendOptions } = this.data;
    
    if (!selectedType) {
      showError('请先选择彩票类型');
      return;
    }

    this.setData({ generating: true });

    try {
      const results = [];
      
      for (let i = 0; i < generateCount; i++) {
        let numbers;
        
        if (generateMode === 'trend') {
          // 基于趋势分析生成
          numbers = await this.generateByTrend(selectedType, trendOptions[trendIndex].key);
        } else {
          // 完全随机生成
          numbers = api.generateNumbers(selectedType);
        }
        
        if (numbers) {
          results.push({
            id: generateId(),
            ...numbers,
            confidence: this.calculateConfidence(numbers, generateMode),
            generateTime: formatDate(new Date(), 'HH:mm:ss'),
            type: selectedType
          });
        }
      }
      
      this.setData({ generatedNumbers: results });
      
      if (results.length > 0) {
        showSuccess(`成功生成 ${results.length} 组号码`);
      } else {
        showError('生成失败，请重试');
      }
      
    } catch (error) {
      console.error('生成号码失败:', error);
      showError('生成失败，请稍后重试');
    } finally {
      this.setData({ generating: false });
    }
  },

  // 基于趋势分析生成号码
  async generateByTrend(type, periods) {
    try {
      // 获取历史数据
      const result = await api.getRecentResults(type, periods);
      if (!result.success || !result.data.length) {
        return api.generateNumbers(type); // 降级到随机生成
      }

      const historyData = result.data;
      
      // 分析号码出现频率
      const numberFreq = {};
      const blueFreq = {};
      
      historyData.forEach(item => {
        // 统计红球频率
        item.numbers.forEach(num => {
          numberFreq[num] = (numberFreq[num] || 0) + 1;
        });
        
        // 统计蓝球频率
        if (item.blueNumber) {
          blueFreq[item.blueNumber] = (blueFreq[item.blueNumber] || 0) + 1;
        }
        if (item.blueNumbers) {
          item.blueNumbers.forEach(num => {
            blueFreq[num] = (blueFreq[num] || 0) + 1;
          });
        }
      });

      // 基于频率权重生成号码
      return this.generateWeightedNumbers(type, numberFreq, blueFreq);
      
    } catch (error) {
      console.error('趋势分析生成失败:', error);
      return api.generateNumbers(type); // 降级到随机生成
    }
  },

  // 基于权重生成号码
  generateWeightedNumbers(type, numberFreq, blueFreq) {
    const configs = {
      ssq: { red: 6, redMax: 33, blue: 1, blueMax: 16 },
      dlt: { red: 5, redMax: 35, blue: 2, blueMax: 12 },
      fc3d: { numbers: 3, max: 9 },
      pl3: { numbers: 3, max: 9 },
      pl5: { numbers: 5, max: 9 }
    };

    const config = configs[type];
    if (!config) return null;

    if (type === 'ssq') {
      // 生成红球（考虑冷热号平衡）
      const redNumbers = this.selectWeightedNumbers(config.red, config.redMax, numberFreq, 0.3);
      
      // 生成蓝球
      const blueNumbers = Object.keys(blueFreq);
      const blueNumber = blueNumbers.length > 0 
        ? this.selectRandomFromWeighted(blueFreq)
        : (Math.floor(Math.random() * config.blueMax) + 1).toString().padStart(2, '0');
      
      return {
        numbers: redNumbers.map(n => n.toString().padStart(2, '0')),
        blueNumber
      };
    } else if (type === 'dlt') {
      const redNumbers = this.selectWeightedNumbers(config.red, config.redMax, numberFreq, 0.3);
      
      // 生成两个蓝球
      const blueNumbers = [];
      const blueKeys = Object.keys(blueFreq);
      
      if (blueKeys.length >= 2) {
        while (blueNumbers.length < 2) {
          const blue = this.selectRandomFromWeighted(blueFreq);
          if (!blueNumbers.includes(blue)) {
            blueNumbers.push(blue);
          }
        }
      } else {
        // 随机生成
        while (blueNumbers.length < 2) {
          const blue = (Math.floor(Math.random() * config.blueMax) + 1).toString().padStart(2, '0');
          if (!blueNumbers.includes(blue)) {
            blueNumbers.push(blue);
          }
        }
      }
      
      return {
        numbers: redNumbers.map(n => n.toString().padStart(2, '0')),
        blueNumbers: blueNumbers.sort()
      };
    } else {
      // 3D、排列三、排列五
      const numbers = [];
      for (let i = 0; i < config.numbers; i++) {
        numbers.push(Math.floor(Math.random() * (config.max + 1)));
      }
      return { numbers: numbers.map(n => n.toString()) };
    }
  },

  // 选择加权号码
  selectWeightedNumbers(count, max, freq, coldRatio = 0.3) {
    const numbers = [];
    const allNumbers = Array.from({ length: max }, (_, i) => i + 1);
    
    // 分离热号和冷号
    const avgFreq = Object.values(freq).reduce((a, b) => a + b, 0) / Object.keys(freq).length || 0;
    const hotNumbers = allNumbers.filter(n => (freq[n.toString().padStart(2, '0')] || 0) > avgFreq);
    const coldNumbers = allNumbers.filter(n => (freq[n.toString().padStart(2, '0')] || 0) <= avgFreq);
    
    // 按比例选择冷热号
    const coldCount = Math.floor(count * coldRatio);
    const hotCount = count - coldCount;
    
    // 选择冷号
    for (let i = 0; i < coldCount && coldNumbers.length > 0; i++) {
      const index = Math.floor(Math.random() * coldNumbers.length);
      numbers.push(coldNumbers.splice(index, 1)[0]);
    }
    
    // 选择热号
    const remainingNumbers = [...hotNumbers, ...coldNumbers];
    while (numbers.length < count && remainingNumbers.length > 0) {
      const index = Math.floor(Math.random() * remainingNumbers.length);
      const num = remainingNumbers.splice(index, 1)[0];
      if (!numbers.includes(num)) {
        numbers.push(num);
      }
    }
    
    return numbers.sort((a, b) => a - b);
  },

  // 从加权对象中随机选择
  selectRandomFromWeighted(weightedObj) {
    const items = Object.keys(weightedObj);
    const weights = Object.values(weightedObj);
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    
    let random = Math.random() * totalWeight;
    for (let i = 0; i < items.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return items[i];
      }
    }
    
    return items[items.length - 1];
  },

  // 计算推荐指数
  calculateConfidence(numbers, mode) {
    let baseConfidence = mode === 'trend' ? 75 : 60;
    
    // 添加一些随机性
    const variation = Math.floor(Math.random() * 20) - 10;
    return Math.max(30, Math.min(95, baseConfidence + variation));
  },

  // 保存单组号码
  saveNumbers(e) {
    const item = e.currentTarget.dataset.item;
    const id = storage.saveFavoriteNumbers(item);
    
    if (id) {
      showSuccess('已收藏');
      this.loadFavoriteNumbers();
    } else {
      showError('收藏失败');
    }
    
    // 阻止事件冒泡
    e.stopPropagation();
  },

  // 分享单组号码
  shareNumbers(e) {
    const item = e.currentTarget.dataset.item;
    const numbersText = this.formatNumbersForShare(item);
    
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
    
    // 阻止事件冒泡
    e.stopPropagation();
  },

  // 保存全部号码
  async saveAllNumbers() {
    const { generatedNumbers } = this.data;
    if (generatedNumbers.length === 0) return;

    const confirmed = await showConfirm('确定要收藏全部号码吗？');
    if (!confirmed) return;

    let successCount = 0;
    generatedNumbers.forEach(item => {
      const id = storage.saveFavoriteNumbers(item);
      if (id) successCount++;
    });

    if (successCount > 0) {
      showSuccess(`已收藏 ${successCount} 组号码`);
      this.loadFavoriteNumbers();
    } else {
      showError('收藏失败');
    }
  },

  // 分享全部号码
  shareAllNumbers() {
    const { generatedNumbers } = this.data;
    if (generatedNumbers.length === 0) return;

    const allNumbers = generatedNumbers.map((item, index) => 
      `第${index + 1}组：${this.formatNumbersForShare(item)}`
    ).join('\n');

    copyToClipboard(allNumbers);
  },

  // 复制全部号码
  copyAllNumbers() {
    const { generatedNumbers } = this.data;
    if (generatedNumbers.length === 0) return;

    const allNumbers = generatedNumbers.map((item, index) => 
      `第${index + 1}组：${this.formatNumbersForShare(item)}`
    ).join('\n');

    copyToClipboard(allNumbers);
  },

  // 清空结果
  async clearResults() {
    const confirmed = await showConfirm('确定要清空生成结果吗？');
    if (confirmed) {
      this.setData({ generatedNumbers: [] });
      showSuccess('已清空');
    }
  },

  // 清空收藏
  async clearFavorites() {
    const confirmed = await showConfirm('确定要清空所有收藏吗？');
    if (confirmed) {
      storage.clearFavoriteNumbers();
      this.loadFavoriteNumbers();
      showSuccess('已清空收藏');
    }
  },

  // 删除收藏
  removeFavorite(e) {
    const id = e.currentTarget.dataset.id;
    const success = storage.removeFavoriteNumbers(id);
    
    if (success) {
      showSuccess('已删除');
      this.loadFavoriteNumbers();
    } else {
      showError('删除失败');
    }
    
    // 阻止事件冒泡
    e.stopPropagation();
  },

  // 格式化号码用于分享
  formatNumbersForShare(item) {
    let text = item.numbers.join(' ');
    
    if (item.blueNumber) {
      text += ` + ${item.blueNumber}`;
    } else if (item.blueNumbers) {
      text += ` + ${item.blueNumbers.join(' ')}`;
    }
    
    return text;
  },

  // 分享功能
  onShareAppMessage() {
    const { generatedNumbers, selectedType } = this.data;
    
    if (generatedNumbers.length > 0) {
      const firstGroup = generatedNumbers[0];
      const numbersText = this.formatNumbersForShare(firstGroup);
      
      return {
        title: `我生成了一组候选号码：${numbersText}`,
        path: '/pages/generate/generate',
        imageUrl: '/images/share.png'
      };
    }
    
    return {
      title: '彩票号码生成器 - 智能生成候选号码',
      path: '/pages/generate/generate',
      imageUrl: '/images/share.png'
    };
  },

  // 分享到朋友圈
  onShareTimeline() {
    return {
      title: '彩票号码生成器 - 智能生成候选号码',
      imageUrl: '/images/share.png'
    };
  }
});