#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
彩票数据API服务器
提供RESTful API供小程序调用
从数据库读取数据，支持定时更新
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import threading
import time
import schedule
from datetime import datetime

from database import (
    init_database, 
    get_lottery_history, 
    get_lottery_by_period,
    get_latest_period,
    get_data_count
)

app = Flask(__name__)
CORS(app)  # 允许跨域请求


def success_response(data, message="成功"):
    """成功响应"""
    return jsonify({
        'code': 0,
        'message': message,
        'data': data
    })


def error_response(message, code=1):
    """错误响应"""
    return jsonify({
        'code': code,
        'message': message,
        'data': None
    })


@app.route('/api/lottery/history', methods=['GET'])
def get_history():
    """
    获取历史开奖数据
    
    参数:
        lotteryType: 彩票类型 (ssq/dlt)
        count: 获取期数 (默认100)
        offset: 偏移量 (默认0)
    """
    lottery_type = request.args.get('lotteryType', 'ssq')
    count = int(request.args.get('count', 100))
    offset = int(request.args.get('offset', 0))
    
    if lottery_type not in ['ssq', 'dlt']:
        return error_response('无效的彩票类型')
    
    data = get_lottery_history(lottery_type, count, offset)
    
    if not data:
        return error_response('暂无数据')
    
    return success_response(data)


@app.route('/api/lottery/latest', methods=['GET'])
def get_latest():
    """
    获取最新开奖数据
    
    参数:
        lotteryType: 彩票类型 (ssq/dlt)
        lastPeriod: 本地最新期号 (可选，用于检查是否有新数据)
    """
    lottery_type = request.args.get('lotteryType', 'ssq')
    last_period = request.args.get('lastPeriod', '')
    
    if lottery_type not in ['ssq', 'dlt']:
        return error_response('无效的彩票类型')
    
    data = get_lottery_history(lottery_type, 1)
    
    if not data:
        return error_response('暂无数据')
    
    latest = data[0]
    
    # 如果提供了本地期号，检查是否有新数据
    if last_period:
        if latest['period'] == last_period:
            return success_response(None, '已是最新')
    
    return success_response(latest)


@app.route('/api/lottery/draw', methods=['GET'])
def get_draw():
    """
    获取指定期号的开奖数据
    
    参数:
        lotteryType: 彩票类型 (ssq/dlt)
        issue: 期号
    """
    lottery_type = request.args.get('lotteryType', 'ssq')
    issue = request.args.get('issue', '')
    
    if not issue:
        return error_response('请提供期号')
    
    if lottery_type not in ['ssq', 'dlt']:
        return error_response('无效的彩票类型')
    
    data = get_lottery_by_period(lottery_type, issue)
    
    if not data:
        return error_response('未找到该期数据')
    
    return success_response(data)


@app.route('/api/lottery/statistics', methods=['GET'])
def get_statistics():
    """
    获取号码统计数据
    
    参数:
        lotteryType: 彩票类型 (ssq/dlt)
        periods: 统计期数 (默认30)
    """
    lottery_type = request.args.get('lotteryType', 'ssq')
    periods = int(request.args.get('periods', 30))
    
    if lottery_type not in ['ssq', 'dlt']:
        return error_response('无效的彩票类型')
    
    data = get_lottery_history(lottery_type, periods)
    
    if not data:
        return error_response('暂无数据')
    
    # 统计红球出现次数
    red_count = {}
    blue_count = {}
    
    for item in data:
        for num in item['redBalls']:
            red_count[num] = red_count.get(num, 0) + 1
        for num in item['blueBalls']:
            blue_count[num] = blue_count.get(num, 0) + 1
    
    # 排序
    red_sorted = sorted(red_count.items(), key=lambda x: x[1], reverse=True)
    blue_sorted = sorted(blue_count.items(), key=lambda x: x[1], reverse=True)
    
    # 热号（出现最多的6个）
    hot_numbers = [{'num': k, 'count': v} for k, v in red_sorted[:6]]
    # 冷号（出现最少的6个）
    cold_numbers = [{'num': k, 'count': v} for k, v in red_sorted[-6:]]
    
    return success_response({
        'periods': len(data),
        'redCount': dict(red_count),
        'blueCount': dict(blue_count),
        'hotNumbers': hot_numbers,
        'coldNumbers': cold_numbers
    })


@app.route('/api/lottery/refresh', methods=['POST'])
def refresh_data():
    """
    手动触发数据更新
    """
    try:
        from lottery_fetcher import LotteryFetcher
        
        lottery_type = request.json.get('lotteryType', 'all') if request.json else 'all'
        
        fetcher = LotteryFetcher()
        
        result = {'ssq': 0, 'dlt': 0}
        
        if lottery_type == 'all' or lottery_type == 'ssq':
            result['ssq'] = fetcher.fetch_ssq_history(count=10)
        
        if lottery_type == 'all' or lottery_type == 'dlt':
            result['dlt'] = fetcher.fetch_dlt_history(count=10)
        
        return success_response(result, '数据更新成功')
    except Exception as e:
        return error_response(f'数据更新失败: {str(e)}')


@app.route('/health', methods=['GET'])
def health_check():
    """健康检查"""
    ssq_count = get_data_count('ssq')
    dlt_count = get_data_count('dlt')
    ssq_latest = get_latest_period('ssq')
    dlt_latest = get_latest_period('dlt')
    
    return success_response({
        'status': 'ok',
        'ssq': {
            'count': ssq_count,
            'latest_period': ssq_latest
        },
        'dlt': {
            'count': dlt_count,
            'latest_period': dlt_latest
        },
        'timestamp': datetime.now().isoformat()
    })


def update_lottery_data():
    """定时更新彩票数据"""
    print(f"\n[{datetime.now()}] 开始定时更新数据...")
    try:
        from lottery_fetcher import LotteryFetcher
        fetcher = LotteryFetcher()
        
        # 更新最近10期数据
        ssq_count = fetcher.fetch_ssq_history(count=10)
        dlt_count = fetcher.fetch_dlt_history(count=10)
        
        print(f"[{datetime.now()}] 数据更新完成: 双色球 {ssq_count} 期, 大乐透 {dlt_count} 期")
    except Exception as e:
        print(f"[{datetime.now()}] 数据更新失败: {e}")


def run_scheduler():
    """运行定时任务调度器"""
    # 双色球开奖时间：周二、周四、周日 21:15
    # 大乐透开奖时间：周一、周三、周六 21:10
    # 设置在开奖后30分钟更新数据
    
    # 每天 21:45 更新数据（覆盖所有开奖日）
    schedule.every().day.at("21:45").do(update_lottery_data)
    
    # 每天早上 8:00 也更新一次，确保数据最新
    schedule.every().day.at("08:00").do(update_lottery_data)
    
    print("定时任务已启动:")
    print("  - 每天 21:45 更新数据")
    print("  - 每天 08:00 更新数据")
    
    while True:
        schedule.run_pending()
        time.sleep(60)  # 每分钟检查一次


if __name__ == '__main__':
    # 初始化数据库
    init_database()
    
    print("=" * 50)
    print("彩票数据API服务器")
    print("=" * 50)
    
    # 显示数据库状态
    ssq_count = get_data_count('ssq')
    dlt_count = get_data_count('dlt')
    print(f"\n数据库状态:")
    print(f"  双色球: {ssq_count} 期")
    print(f"  大乐透: {dlt_count} 期")
    
    print("\n可用接口:")
    print("  GET  /api/lottery/history    - 获取历史数据")
    print("  GET  /api/lottery/latest     - 获取最新数据")
    print("  GET  /api/lottery/draw       - 获取指定期号")
    print("  GET  /api/lottery/statistics - 获取统计数据")
    print("  POST /api/lottery/refresh    - 手动更新数据")
    print("  GET  /health                 - 健康检查")
    print("\n")
    
    # 启动定时任务线程
    scheduler_thread = threading.Thread(target=run_scheduler, daemon=True)
    scheduler_thread.start()
    
    # 启动服务器
    app.run(host='0.0.0.0', port=5000, debug=True, use_reloader=False)
