/**
 * 彩票数据API服务
 * 用于从中彩网获取真实开奖数据
 */

// 你的服务器地址
// 本地开发时使用: http://localhost:5000
// 真机调试时使用: http://你的电脑IP:5000 (如 http://192.168.42.55:5000)
// 生产环境使用: https://your-server.com
const SERVER_BASE_URL = 'http://192.168.42.55:5000';

// 彩票类型配置
const LOTTERY_CONFIG = {
  ssq: {
    lotteryId: '1',      // 双色球ID
    name: '双色球'
  },
  dlt: {
    lotteryId: '281',    // 大乐透ID
    name: '大乐透'
  }
};

/**
 * 从你的服务器获取最新开奖数据
 * @param {string} type - 彩票类型 'ssq' 或 'dlt'
 * @param {string} issue - 期号，如 '2026013'
 */
const fetchLatestDraw = (type, issue) => {
  return new Promise((resolve, reject) => {
    const config = LOTTERY_CONFIG[type];
    if (!config) {
      reject(new Error('不支持的彩票类型'));
      return;
    }

    wx.request({
      url: `${SERVER_BASE_URL}/api/lottery/draw`,
      method: 'GET',
      data: {
        lotteryType: type,
        lotteryId: config.lotteryId,
        issue: issue
      },
      success(res) {
        if (res.statusCode === 200 && res.data.code === 0) {
          resolve(res.data.data);
        } else {
          reject(new Error(res.data.message || '获取数据失败'));
        }
      },
      fail(err) {
        reject(err);
      }
    });
  });
};

/**
 * 从你的服务器获取历史开奖数据
 * @param {string} type - 彩票类型
 * @param {number} count - 获取期数
 */
const fetchHistoryData = (type, count = 100) => {
  return new Promise((resolve, reject) => {
    const config = LOTTERY_CONFIG[type];
    if (!config) {
      reject(new Error('不支持的彩票类型'));
      return;
    }

    wx.request({
      url: `${SERVER_BASE_URL}/api/lottery/history`,
      method: 'GET',
      data: {
        lotteryType: type,
        lotteryId: config.lotteryId,
        count: count
      },
      success(res) {
        if (res.statusCode === 200 && res.data.code === 0) {
          resolve(res.data.data);
        } else {
          reject(new Error(res.data.message || '获取数据失败'));
        }
      },
      fail(err) {
        reject(err);
      }
    });
  });
};

/**
 * 解析中彩网API返回的数据格式
 * @param {object} rawData - 原始数据
 * @param {string} type - 彩票类型
 */
const parseDrawData = (rawData, type) => {
  if (type === 'ssq') {
    // 双色球数据解析
    const redBalls = rawData.frontWinningNum.split(' ').map(n => parseInt(n));
    const blueBalls = rawData.backWinningNum.split(' ').map(n => parseInt(n));
    
    return {
      period: rawData.issue,
      date: rawData.openTime,
      redBalls: redBalls,
      blueBalls: blueBalls,
      sales: parseInt(rawData.saleMoney) || 0,
      poolAmount: parseInt(rawData.prizePoolMoney) || 0,
      week: rawData.week,
      prizeInfo: parsePrizeInfo(rawData.winnerDetails),
      firstPrizeAddress: rawData.firstPrizeAddress,
      deadlineDate: rawData.deadlineAwardDate
    };
  } else if (type === 'dlt') {
    // 大乐透数据解析
    const redBalls = rawData.frontWinningNum.split(' ').map(n => parseInt(n));
    const blueBalls = rawData.backWinningNum.split(' ').map(n => parseInt(n));
    
    return {
      period: rawData.issue,
      date: rawData.openTime,
      redBalls: redBalls,
      blueBalls: blueBalls,
      sales: parseInt(rawData.saleMoney) || 0,
      poolAmount: parseInt(rawData.prizePoolMoney) || 0,
      week: rawData.week,
      prizeInfo: parsePrizeInfo(rawData.winnerDetails),
      firstPrizeAddress: rawData.firstPrizeAddress,
      deadlineDate: rawData.deadlineAwardDate
    };
  }
  return null;
};

/**
 * 解析奖项详情
 */
const parsePrizeInfo = (winnerDetails) => {
  if (!winnerDetails || !Array.isArray(winnerDetails)) {
    return {};
  }
  
  const prizeInfo = {};
  winnerDetails.forEach(item => {
    const level = item.awardLevel || item.level;
    prizeInfo[level] = {
      count: parseInt(item.awardCount || item.count) || 0,
      amount: parseInt(item.awardMoney || item.money) || 0
    };
  });
  
  return prizeInfo;
};

/**
 * 检查是否有新的开奖数据
 * @param {string} type - 彩票类型
 * @param {string} lastPeriod - 本地最新期号
 */
const checkNewDraw = (type, lastPeriod) => {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${SERVER_BASE_URL}/api/lottery/latest`,
      method: 'GET',
      data: {
        lotteryType: type,
        lastPeriod: lastPeriod
      },
      success(res) {
        if (res.statusCode === 200 && res.data.code === 0) {
          resolve(res.data.data);
        } else {
          resolve(null);
        }
      },
      fail(err) {
        resolve(null);
      }
    });
  });
};

module.exports = {
  SERVER_BASE_URL,
  LOTTERY_CONFIG,
  fetchLatestDraw,
  fetchHistoryData,
  parseDrawData,
  checkNewDraw
};
