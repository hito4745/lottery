Page({
  data: {
    isDemoMode: false
  },
  toggleDemoMode(e) {
    this.setData({ isDemoMode: e.detail.value });
    getApp().globalData.isDemoMode = e.detail.value;
    wx.showToast({ title: `演示模式${e.detail.value ? '开启' : '关闭'}` });
  }
});