// 本地存储管理工具
class StorageManager {
  constructor() {
    this.keys = {
      OFFLINE_DATA: 'offline_lottery_data',
      USER_SETTINGS: 'user_settings',
      FAVORITE_NUMBERS: 'favorite_numbers',
      SEARCH_HISTORY: 'search_history'
    };
  }

  // 保存离线数据
  saveOfflineData(data) {
    try {
      const existingData = this.getOfflineData();
      const newData = Array.isArray(data) ? data : [data];
      
      // 合并数据，避免重复
      const mergedData = [...existingData];
      newData.forEach(item => {
        const exists = mergedData.find(existing => 
          existing.type === item.type && existing.period === item.period
        );
        if (!exists) {
          mergedData.push({
            ...item,
            cachedAt: new Date().toISOString()
          });
        }
      });

      wx.setStorageSync(this.keys.OFFLINE_DATA, mergedData);
      return true;
    } catch (error) {
      console.error('保存离线数据失败:', error);
      return false;
    }
  }

  // 获取离线数据
  getOfflineData() {
    try {
      return wx.getStorageSync(this.keys.OFFLINE_DATA) || [];
    } catch (error) {
      console.error('获取离线数据失败:', error);
      return [];
    }
  }

  // 删除指定离线数据
  removeOfflineData(type, period) {
    try {
      const data = this.getOfflineData();
      const filteredData = data.filter(item => 
        !(item.type === type && item.period === period)
      );
      wx.setStorageSync(this.keys.OFFLINE_DATA, filteredData);
      return true;
    } catch (error) {
      console.error('删除离线数据失败:', error);
      return false;
    }
  }

  // 清空所有离线数据
  clearOfflineData() {
    try {
      wx.removeStorageSync(this.keys.OFFLINE_DATA);
      return true;
    } catch (error) {
      console.error('清空离线数据失败:', error);
      return false;
    }
  }

  // 获取缓存大小信息
  getCacheInfo() {
    try {
      const data = this.getOfflineData();
      const sizeInBytes = JSON.stringify(data).length;
      const sizeInKB = (sizeInBytes / 1024).toFixed(2);
      
      return {
        count: data.length,
        sizeInBytes,
        sizeInKB: `${sizeInKB}KB`
      };
    } catch (error) {
      console.error('获取缓存信息失败:', error);
      return { count: 0, sizeInBytes: 0, sizeInKB: '0KB' };
    }
  }

  // 保存用户设置
  saveUserSettings(settings) {
    try {
      const existingSettings = this.getUserSettings();
      const newSettings = { ...existingSettings, ...settings };
      wx.setStorageSync(this.keys.USER_SETTINGS, newSettings);
      return true;
    } catch (error) {
      console.error('保存用户设置失败:', error);
      return false;
    }
  }

  // 获取用户设置
  getUserSettings() {
    try {
      return wx.getStorageSync(this.keys.USER_SETTINGS) || {
        autoCache: true,
        defaultLotteryType: 'ssq',
        theme: 'light'
      };
    } catch (error) {
      console.error('获取用户设置失败:', error);
      return {
        autoCache: true,
        defaultLotteryType: 'ssq',
        theme: 'light'
      };
    }
  }

  // 保存收藏号码
  saveFavoriteNumbers(numbers) {
    try {
      const favorites = this.getFavoriteNumbers();
      const newFavorite = {
        id: Date.now().toString(),
        numbers,
        createdAt: new Date().toISOString()
      };
      favorites.push(newFavorite);
      wx.setStorageSync(this.keys.FAVORITE_NUMBERS, favorites);
      return newFavorite.id;
    } catch (error) {
      console.error('保存收藏号码失败:', error);
      return null;
    }
  }

  // 获取收藏号码
  getFavoriteNumbers() {
    try {
      return wx.getStorageSync(this.keys.FAVORITE_NUMBERS) || [];
    } catch (error) {
      console.error('获取收藏号码失败:', error);
      return [];
    }
  }

  // 删除收藏号码
  removeFavoriteNumbers(id) {
    try {
      const favorites = this.getFavoriteNumbers();
      const filteredFavorites = favorites.filter(item => item.id !== id);
      wx.setStorageSync(this.keys.FAVORITE_NUMBERS, filteredFavorites);
      return true;
    } catch (error) {
      console.error('删除收藏号码失败:', error);
      return false;
    }
  }

  // 保存搜索历史
  saveSearchHistory(searchTerm) {
    try {
      const history = this.getSearchHistory();
      // 移除重复项
      const filteredHistory = history.filter(item => item !== searchTerm);
      // 添加到开头
      filteredHistory.unshift(searchTerm);
      // 限制历史记录数量
      const limitedHistory = filteredHistory.slice(0, 10);
      wx.setStorageSync(this.keys.SEARCH_HISTORY, limitedHistory);
      return true;
    } catch (error) {
      console.error('保存搜索历史失败:', error);
      return false;
    }
  }

  // 获取搜索历史
  getSearchHistory() {
    try {
      return wx.getStorageSync(this.keys.SEARCH_HISTORY) || [];
    } catch (error) {
      console.error('获取搜索历史失败:', error);
      return [];
    }
  }

  // 清空搜索历史
  clearSearchHistory() {
    try {
      wx.removeStorageSync(this.keys.SEARCH_HISTORY);
      return true;
    } catch (error) {
      console.error('清空搜索历史失败:', error);
      return false;
    }
  }
}

// 导出单例
export default new StorageManager();