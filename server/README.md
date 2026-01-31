# 彩票数据后端服务

## 概述

本后端服务提供彩票开奖数据的抓取、存储和 API 接口，支持双色球（SSQ）和大乐透（DLT）。

## 架构

```
server/
├── database.py        # 数据库模块（SQLite）
├── lottery_fetcher.py # 数据爬虫
├── api_server.py      # API 服务器（Flask）
├── lottery.db         # SQLite 数据库文件
└── data/              # JSON 数据备份
    ├── ssq_history.json
    └── dlt_history.json
```

## 快速开始

### 1. 安装依赖

```bash
pip install flask flask-cors schedule requests
```

### 2. 初始化数据库

```bash
python server/database.py
```

这会创建 `lottery.db` 数据库并从 `data/` 目录导入现有的 JSON 数据。

### 3. 启动 API 服务器

```bash
python server/api_server.py
```

服务器将在 `http://localhost:5000` 启动。

## API 接口

### 获取历史数据

```
GET /api/lottery/history
```

参数：
- `lotteryType`: 彩票类型，`ssq`（双色球）或 `dlt`（大乐透）
- `count`: 获取期数，默认 100
- `offset`: 偏移量，默认 0

示例：
```bash
curl "http://localhost:5000/api/lottery/history?lotteryType=ssq&count=10"
```

### 获取最新数据

```
GET /api/lottery/latest
```

参数：
- `lotteryType`: 彩票类型
- `lastPeriod`: 本地最新期号（可选，用于检查是否有新数据）

### 获取指定期号

```
GET /api/lottery/draw
```

参数：
- `lotteryType`: 彩票类型
- `issue`: 期号

### 获取统计数据

```
GET /api/lottery/statistics
```

参数：
- `lotteryType`: 彩票类型
- `periods`: 统计期数，默认 30

### 手动更新数据

```
POST /api/lottery/refresh
```

Body（JSON）：
```json
{
  "lotteryType": "all"  // 或 "ssq" / "dlt"
}
```

### 健康检查

```
GET /health
```

## 定时任务

服务器启动后会自动运行定时任务：
- 每天 21:45 更新数据（开奖后）
- 每天 08:00 更新数据（确保数据最新）

## 数据格式

### 开奖数据结构

```json
{
  "period": "2026013",
  "date": "2026-01-29",
  "redBalls": [4, 9, 12, 13, 16, 20],
  "blueBalls": [1],
  "sales": 380549690,
  "poolAmount": 2961315457,
  "week": "周四",
  "prizeInfo": {},
  "firstPrizeAddress": "重庆1注，广东1注...",
  "deadlineDate": "2026年03月31日",
  "fetchTime": "2026-01-31 17:58:11"
}
```

## 手动抓取数据

如果需要手动抓取更多历史数据：

```bash
python server/lottery_fetcher.py
```

首次运行会抓取最近 100 期数据，之后只更新最近 10 期。

## 期号规则

### 双色球
- 格式：`YYYYNNN`，如 `2026013`
- 每年约 150 期
- 开奖日：周二、周四、周日

### 大乐透
- 格式：`YYNNN`，如 `26012`
- 每年约 150 期
- 开奖日：周一、周三、周六

**注意**：期号在年末会从 `25150` 跳转到 `26001`，不是连续递增。

## 生产部署

1. 使用 Gunicorn 或 uWSGI 替代 Flask 开发服务器
2. 配置 Nginx 反向代理
3. 设置 systemd 服务自动启动
4. 配置 HTTPS

示例 systemd 服务文件：

```ini
[Unit]
Description=Lottery API Server
After=network.target

[Service]
User=www-data
WorkingDirectory=/path/to/server
ExecStart=/usr/bin/python3 api_server.py
Restart=always

[Install]
WantedBy=multi-user.target
```

## 小程序配置

在 `app.js` 中配置 API 地址：

```javascript
globalData: {
  apiBaseUrl: 'http://localhost:5000',  // 开发环境
  // apiBaseUrl: 'https://your-server.com',  // 生产环境
}
```

**注意**：微信小程序需要在后台配置合法域名才能访问外部 API。
