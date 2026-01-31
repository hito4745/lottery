const BASE_URL = 'https://api.example.com';

const request = (url, method, data) => {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}${url}`,
      method,
      data,
      success(res) {
        if (res.data.code === 0) {
          resolve(res.data.data);
        } else {
          reject(res.data.message);
        }
      },
      fail(err) {
        reject(err);
      }
    });
  });
};

export const getLotteries = () => request('/api/lotteries', 'GET');
export const getHistory = (lotteryId, startDate, endDate) => request(`/api/lotteries/${lotteryId}/history?startDate=${startDate}&endDate=${endDate}`, 'GET');
export const getTrend = (lotteryId, periods) => request(`/api/lotteries/${lotteryId}/trend?periods=${periods}`, 'GET');
export const getPredict = (lotteryId, periods) => request(`/api/lotteries/${lotteryId}/predict?periods=${periods}`, 'GET');