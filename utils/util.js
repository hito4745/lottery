// 通用工具函数

// 格式化日期
export function formatDate(date, format = 'YYYY-MM-DD') {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hour = String(d.getHours()).padStart(2, '0');
  const minute = String(d.getMinutes()).padStart(2, '0');
  const second = String(d.getSeconds()).padStart(2, '0');

  return format
    .replace('YYYY', year)
    .replace('MM', month)
    .replace('DD', day)
    .replace('HH', hour)
    .replace('mm', minute)
    .replace('ss', second);
}

// 获取今天日期字符串
export function getTodayString() {
  return formatDate(new Date());
}

// 获取指定天数前的日期
export function getDateBefore(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return formatDate(date);
}

// 显示加载提示
export function showLoading(title = '加载中...') {
  wx.showLoading({
    title,
    mask: true
  });
}

// 隐藏加载提示
export function hideLoading() {
  wx.hideLoading();
}

// 显示成功提示
export function showSuccess(title = '操作成功') {
  wx.showToast({
    title,
    icon: 'success',
    duration: 2000
  });
}

// 显示错误提示
export function showError(title = '操作失败') {
  wx.showToast({
    title,
    icon: 'error',
    duration: 2000
  });
}

// 显示普通提示
export function showToast(title, duration = 2000) {
  wx.showToast({
    title,
    icon: 'none',
    duration
  });
}

// 显示确认对话框
export function showConfirm(content, title = '提示') {
  return new Promise((resolve) => {
    wx.showModal({
      title,
      content,
      success: (res) => {
        resolve(res.confirm);
      },
      fail: () => {
        resolve(false);
      }
    });
  });
}

// 防抖函数
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// 节流函数
export function throttle(func, limit) {
  let inThrottle;
  return function() {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// 检查网络状态
export function checkNetworkStatus() {
  return new Promise((resolve) => {
    wx.getNetworkType({
      success: (res) => {
        resolve(res.networkType !== 'none');
      },
      fail: () => {
        resolve(false);
      }
    });
  });
}

// 复制到剪贴板
export function copyToClipboard(text) {
  return new Promise((resolve) => {
    wx.setClipboardData({
      data: text,
      success: () => {
        showSuccess('已复制到剪贴板');
        resolve(true);
      },
      fail: () => {
        showError('复制失败');
        resolve(false);
      }
    });
  });
}

// 分享功能
export function shareContent(title, path, imageUrl) {
  return {
    title,
    path,
    imageUrl
  };
}

// 验证期号格式
export function validatePeriod(period, type) {
  if (!period) return false;
  
  // 基本格式验证：年份+期号
  const regex = /^(\d{4})(\d{3})$/;
  const match = period.match(regex);
  
  if (!match) return false;
  
  const year = parseInt(match[1]);
  const periodNum = parseInt(match[2]);
  const currentYear = new Date().getFullYear();
  
  // 年份验证
  if (year < 2000 || year > currentYear + 1) return false;
  
  // 期号验证（根据彩票类型）
  const maxPeriods = {
    ssq: 156, // 双色球每年约156期
    dlt: 156, // 大乐透每年约156期
    fc3d: 365, // 福彩3D每天一期
    pl3: 365, // 排列三每天一期
    pl5: 365  // 排列五每天一期
  };
  
  const maxPeriod = maxPeriods[type] || 365;
  return periodNum >= 1 && periodNum <= maxPeriod;
}

// 格式化奖金
export function formatPrize(prize) {
  if (!prize) return '0';
  
  const num = parseInt(prize);
  if (num >= 100000000) {
    return (num / 100000000).toFixed(1) + '亿';
  } else if (num >= 10000) {
    return (num / 10000).toFixed(1) + '万';
  } else {
    return num.toString();
  }
}

// 生成随机ID
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 深拷贝
export function deepClone(obj) {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map(item => deepClone(item));
  if (typeof obj === 'object') {
    const clonedObj = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key]);
      }
    }
    return clonedObj;
  }
}