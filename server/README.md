# 彩票数据服务器部署指南

## 📁 文件说明

```
server/
├── lottery_fetcher.py   # 数据抓取脚本（从中彩网获取数据）
├── api_server.py        # API服务器（供小程序调用）
├── README.md            # 本说明文档
└── data/                # 数据存储目录（自动创建）
    ├── ssq_history.json # 双色球历史数据
    └── dlt_history.json # 大乐透历史数据
```

## 🚀 快速开始

### 1. 安装依赖

```bash
pip install requests flask flask-cors
```

### 2. 初始化历史数据

首次运行时，需要抓取历史数据：

```bash
cd server
python lottery_fetcher.py init
```

这将从中彩网获取最近100期的双色球和大乐透数据。

### 3. 启动API服务器

```bash
python api_server.py
```

服务器将在 `http://0.0.0.0:5000` 启动。

### 4. 测试API

```bash
# 获取双色球历史数据
curl "http://localhost:5000/api/lottery/history?lotteryType=ssq&count=10"

# 获取大乐透最新数据
curl "http://localhost:5000/api/lottery/latest?lotteryType=dlt"

# 获取指定期号
curl "http://localhost:5000/api/lottery/draw?lotteryType=ssq&issue=2026013"
```

## ⏰ 配置定时任务

### Linux (使用 crontab)

```bash
# 编辑定时任务
crontab -e

# 添加以下内容（每天21:30自动更新数据）
30 21 * * * cd /path/to/server && python lottery_fetcher.py update >> /var/log/lottery_update.log 2>&1
```

### Windows (使用任务计划程序)

1. 打开"任务计划程序"
2. 创建基本任务
3. 设置触发器：每天 21:30
4. 操作：启动程序
   - 程序：`python`
   - 参数：`lottery_fetcher.py update`
   - 起始位置：`C:\path\to\server`

### 使用 systemd (Linux 推荐)

创建服务文件 `/etc/systemd/system/lottery-api.service`:

```ini
[Unit]
Description=Lottery API Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/server
ExecStart=/usr/bin/python3 api_server.py
Restart=always

[Install]
WantedBy=multi-user.target
```

启动服务：

```bash
sudo systemctl enable lottery-api
sudo systemctl start lottery-api
```

## 📡 API 接口文档

### 1. 获取历史数据

```
GET /api/lottery/history
```

参数：
- `lotteryType`: 彩票类型 (`ssq` 或 `dlt`)
- `count`: 获取期数（默认100）

响应示例：
```json
{
  "code": 0,
  "message": "成功",
  "data": [
    {
      "period": "2026013",
      "date": "2026-01-29",
      "redBalls": [4, 9, 12, 13, 16, 20],
      "blueBalls": [1],
      "sales": 380549690,
      "poolAmount": 2961315457,
      "prizeInfo": {...}
    }
  ]
}
```

### 2. 获取最新数据

```
GET /api/lottery/latest
```

参数：
- `lotteryType`: 彩票类型
- `lastPeriod`: 本地最新期号（可选，用于检查是否有新数据）

### 3. 获取指定期号

```
GET /api/lottery/draw
```

参数：
- `lotteryType`: 彩票类型
- `issue`: 期号

### 4. 获取统计数据

```
GET /api/lottery/statistics
```

参数：
- `lotteryType`: 彩票类型
- `periods`: 统计期数（默认30）

## 🔧 小程序端配置

### 1. 修改服务器地址

编辑 `services/lotteryApi.js`，将 `SERVER_BASE_URL` 改为你的服务器地址：

```javascript
const SERVER_BASE_URL = 'https://your-domain.com';
```

### 2. 配置小程序合法域名

在微信公众平台 -> 开发管理 -> 开发设置 -> 服务器域名中，添加你的服务器域名到 `request合法域名`。

### 3. 修改 app.js 使用真实数据

将 `app.js` 中的 `initMockData()` 替换为从服务器获取数据：

```javascript
const lotteryApi = require('./services/lotteryApi');

App({
  globalData: {
    // ... 其他配置
    historyData: {
      ssq: [],
      dlt: []
    }
  },

  onLaunch() {
    this.loadRealData();
  },

  // 从服务器加载真实数据
  async loadRealData() {
    try {
      const ssqData = await lotteryApi.fetchHistoryData('ssq', 100);
      const dltData = await lotteryApi.fetchHistoryData('dlt', 100);
      
      this.globalData.historyData.ssq = ssqData;
      this.globalData.historyData.dlt = dltData;
      
      console.log('数据加载成功');
    } catch (err) {
      console.error('数据加载失败:', err);
      // 失败时使用模拟数据
      this.initMockData();
    }
  }
});
```

## 🔒 安全建议

1. **使用 HTTPS**：生产环境务必使用 HTTPS
2. **添加访问限制**：可以添加 API Key 或 IP 白名单
3. **数据备份**：定期备份 `data/` 目录
4. **日志监控**：监控抓取和API访问日志

## ❓ 常见问题

### Q: 抓取数据失败？

A: 检查网络连接，中彩网可能有访问限制。可以尝试：
- 添加代理
- 调整请求间隔
- 更换 User-Agent

### Q: 期号计算不准确？

A: 期号计算是估算的，实际应该根据开奖日历。可以手动指定期号：
```bash
python lottery_fetcher.py fetch ssq 2026013
```

### Q: 小程序请求失败？

A: 检查：
1. 服务器是否正常运行
2. 域名是否已添加到小程序合法域名
3. 是否使用 HTTPS

## 📞 数据来源

数据来自中国福利彩票官方网站：https://www.zhcw.com/

**免责声明**：本项目仅供学习交流，请遵守相关法律法规。
