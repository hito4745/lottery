const CACHE_PREFIX = 'lottery_';

const setCache = (key, data) => {
  try {
    wx.setStorageSync(`${CACHE_PREFIX}${key}`, data);
  } catch (err) {
    console.error('缓存设置失败:', err);
  }
};

const getCache = (key) => {
  try {
    return wx.getStorageSync(`${CACHE_PREFIX}${key}`);
  } catch (err) {
    console.error('缓存获取失败:', err);
    return null;
  }
};

export { setCache, getCache };