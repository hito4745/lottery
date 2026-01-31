#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
彩票数据API服务器
提供RESTful API供小程序调用
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import json
import os

app = Flask(__name__)
CORS(app)  # 允许跨域请求

# 数据目录
DATA_DIR = './data'
SSQ_DATA_FILE = os.path.join(DATA_DIR, 'ssq_history.json')
DLT_DATA_FILE = os.path.join(DATA_DIR, 'dlt_history.json')


def load_data(lottery_type):
    """加载彩票数据"""
    if lottery_type == 'ssq':
        data_file = SSQ_DATA_FILE
    elif lottery_type == 'dlt':
        data_file = DLT_DATA_FILE
    else:
        return []
    
    if os.path.exists(data_file):
        try:
            with open(data_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"加载数据失败: {e}")
            return []
    return []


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
    """
    lottery_type = request.args.get('lotteryType', 'ssq')
    count = int(request.args.get('count', 100))
    
    data = load_data(lottery_type)
    
    if not data:
        return error_response('暂无数据')
    
    # 返回指定期数
    return success_response(data[:count])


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
    
    data = load_data(lottery_type)
    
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
    
    data = load_data(lottery_type)
    
    # 查找指定期号
    for item in data:
        if item['period'] == issue:
            return success_response(item)
    
    return error_response('未找到该期数据')


@app.route('/api/lottery/range', methods=['GET'])
def get_range():
    """
    获取指定范围的开奖数据
    
    参数:
        lotteryType: 彩票类型 (ssq/dlt)
        startPeriod: 起始期号
        endPeriod: 结束期号
    """
    lottery_type = request.args.get('lotteryType', 'ssq')
    start_period = request.args.get('startPeriod', '')
    end_period = request.args.get('endPeriod', '')
    
    data = load_data(lottery_type)
    
    if not data:
        return error_response('暂无数据')
    
    # 筛选范围内的数据
    result = []
    for item in data:
        period = item['period']
        if start_period and period < start_period:
            continue
        if end_period and period > end_period:
            continue
        result.append(item)
    
    return success_response(result)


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
    
    data = load_data(lottery_type)
    
    if not data:
        return error_response('暂无数据')
    
    # 取指定期数进行统计
    data = data[:periods]
    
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
        'periods': periods,
        'redCount': dict(red_count),
        'blueCount': dict(blue_count),
        'hotNumbers': hot_numbers,
        'coldNumbers': cold_numbers
    })


@app.route('/health', methods=['GET'])
def health_check():
    """健康检查"""
    return success_response({'status': 'ok'})


if __name__ == '__main__':
    # 确保数据目录存在
    os.makedirs(DATA_DIR, exist_ok=True)
    
    print("=" * 50)
    print("彩票数据API服务器")
    print("=" * 50)
    print("\n可用接口:")
    print("  GET /api/lottery/history   - 获取历史数据")
    print("  GET /api/lottery/latest    - 获取最新数据")
    print("  GET /api/lottery/draw      - 获取指定期号")
    print("  GET /api/lottery/range     - 获取范围数据")
    print("  GET /api/lottery/statistics - 获取统计数据")
    print("  GET /health                - 健康检查")
    print("\n")
    
    # 启动服务器
    app.run(host='0.0.0.0', port=5000, debug=True)
