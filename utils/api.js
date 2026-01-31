// 彩票API工具类
class LotteryAPI {
  constructor() {
    this.baseUrl = 'https://api.lottery.com'; // 示例API地址
    this.mockData = this.getMockData();
  }

  // 获取模拟数据
  getMockData() {
    return {
      lotteryTypes: [
        { id: 'ssq', name: '双色球', code: 'SSQ' },
        { id: 'dlt', name: '大乐透', code: 'DLT' },
        { id: 'fc3d', name: '福彩3D', code: 'FC3D' },
        { id: 'pl3', name: '排列三', code: 'PL3' },
        { id: 'pl5', name: '排列五', code: 'PL5' }
      ],
      recentResults: [
        {
          id: '2024001',
          type: 'ssq',
          typeName: '双色球',
          period: '2024001',
          date: '2024-01-02',
          numbers: ['03', '07', '12', '25', '28', '33'],
          blueNumber: '16',
          prize: '5000000'
        },
        {
          id: '2024002',
          type: 'dlt',
          typeName: '大乐透',
          period: '2024002',
          date: '2024-01-03',
          numbers: ['05', '15', '22', '28', '35'],
          blueNumbers: ['03', '08'],
          prize: '8000000'
        }
      ]
    };
  }

  // 获取彩票类型列表
  async getLotteryTypes() {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          success: true,
          data: this.mockData.lotteryTypes
        });
      }, 300);
    });
  }

  // 获取最新开奖结果
  async getRecentResults(type = '', limit = 10) {
    return new Promise((resolve) => {
      setTimeout(() => {
        let results = this.mockData.recentResults;
        if (type) {
          results = results.filter(item => item.type === type);
        }
        resolve({
          success: true,
          data: results.slice(0, limit)
        });
      }, 500);
    });
  }

  // 根据期号查询
  async getResultByPeriod(type, period) {
    return new Promise((resolve) => {
      setTimeout(() => {
        const result = this.mockData.recentResults.find(
          item => item.type === type && item.period === period
        );
        resolve({
          success: !!result,
          data: result || null
        });
      }, 400);
    });
  }

  // 根据日期范围查询
  async getResultsByDateRange(type, startDate, endDate) {
    return new Promise((resolve) => {
      setTimeout(() => {
        let results = this.mockData.recentResults.filter(item => {
          if (type && item.type !== type) return false;
          return item.date >= startDate && item.date <= endDate;
        });
        resolve({
          success: true,
          data: results
        });
      }, 600);
    });
  }

  // 生成候选号码（娱乐功能）
  generateNumbers(type) {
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
      const redNumbers = this.generateUniqueNumbers(config.red, config.redMax);
      const blueNumber = Math.floor(Math.random() * config.blueMax) + 1;
      return {
        numbers: redNumbers.map(n => n.toString().padStart(2, '0')),
        blueNumber: blueNumber.toString().padStart(2, '0')
      };
    } else if (type === 'dlt') {
      const redNumbers = this.generateUniqueNumbers(config.red, config.redMax);
      const blueNumbers = this.generateUniqueNumbers(config.blue, config.blueMax);
      return {
        numbers: redNumbers.map(n => n.toString().padStart(2, '0')),
        blueNumbers: blueNumbers.map(n => n.toString().padStart(2, '0'))
      };
    } else {
      const numbers = [];
      for (let i = 0; i < config.numbers; i++) {
        numbers.push(Math.floor(Math.random() * (config.max + 1)));
      }
      return { numbers: numbers.map(n => n.toString()) };
    }
  }

  // 生成不重复的随机数
  generateUniqueNumbers(count, max) {
    const numbers = [];
    while (numbers.length < count) {
      const num = Math.floor(Math.random() * max) + 1;
      if (!numbers.includes(num)) {
        numbers.push(num);
      }
    }
    return numbers.sort((a, b) => a - b);
  }
}

// 导出单例
export default new LotteryAPI();