#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
彩票数据抓取脚本
用于从中彩网获取双色球和大乐透开奖数据
可配置为定时任务每天自动运行

期号格式说明：
- 双色球（ssq）：完整年份 + 3位序号，如 2026013 表示2026年第13期，最大期数 2025150
- 大乐透（dlt）：年份后两位 + 3位序号，如 26012 表示2026年第12期，最大期数 25150
- 每年最大期数约为 150 期
"""

import requests
import json
import re
import os
import time
from datetime import datetime, timedelta

# 配置
DATA_DIR = './data'  # 数据存储目录
SSQ_DATA_FILE = os.path.join(DATA_DIR, 'ssq_history.json')
DLT_DATA_FILE = os.path.join(DATA_DIR, 'dlt_history.json')

# 每年最大期数
MAX_ISSUE_PER_YEAR = 150

# 请求头
HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/116.0',
    'Accept': '*/*',
    'Accept-Language': 'zh-CN,zh;q=0.8,zh-TW;q=0.7,zh-HK;q=0.5,en-US;q=0.3,en;q=0.2',
    'Accept-Encoding': 'gzip, deflate, br',
    'Connection': 'keep-alive',
    'Referer': 'https://www.zhcw.com/',
}

# 彩票配置
LOTTERY_CONFIG = {
    'ssq': {
        'lotteryId': '1',
        'name': '双色球',
        'data_file': SSQ_DATA_FILE,
        # 双色球期号格式：完整年份 + 3位序号，如 2026013
        'issue_format': 'full_year'  # 完整年份格式
    },
    'dlt': {
        'lotteryId': '281',
        'name': '大乐透',
        'data_file': DLT_DATA_FILE,
        # 大乐透期号格式：年份后两位 + 3位序号，如 26012
        'issue_format': 'short_year'  # 短年份格式
    }
}


def format_issue(lottery_type, year, issue_num):
    """
    根据彩票类型格式化期号
    
    Args:
        lottery_type: 彩票类型 'ssq' 或 'dlt'
        year: 年份（完整年份，如 2026）
        issue_num: 期号序号（1-150）
    
    Returns:
        str: 格式化后的期号
    """
    config = LOTTERY_CONFIG.get(lottery_type)
    if not config:
        raise ValueError(f"不支持的彩票类型: {lottery_type}")
    
    if config['issue_format'] == 'full_year':
        # 双色球：完整年份 + 3位序号，如 2026013
        return f"{year}{str(issue_num).zfill(3)}"
    else:
        # 大乐透：年份后两位 + 3位序号，如 26012
        year_short = str(year)[2:]
        return f"{year_short}{str(issue_num).zfill(3)}"


def parse_issue(lottery_type, issue):
    """
    解析期号，返回年份和期号序号
    
    Args:
        lottery_type: 彩票类型 'ssq' 或 'dlt'
        issue: 期号字符串
    
    Returns:
        tuple: (年份, 期号序号)
    """
    config = LOTTERY_CONFIG.get(lottery_type)
    if not config:
        raise ValueError(f"不支持的彩票类型: {lottery_type}")
    
    if config['issue_format'] == 'full_year':
        # 双色球：2026013 -> (2026, 13)
        year = int(issue[:4])
        issue_num = int(issue[4:])
    else:
        # 大乐透：26012 -> (2026, 12)
        year_short = int(issue[:2])
        # 假设 00-99 对应 2000-2099
        year = 2000 + year_short
        issue_num = int(issue[2:])
    
    return year, issue_num


def get_prev_issue(lottery_type, year, issue_num):
    """
    获取上一期的年份和期号
    
    Args:
        lottery_type: 彩票类型
        year: 当前年份
        issue_num: 当前期号序号
    
    Returns:
        tuple: (上一期年份, 上一期期号序号)
    """
    if issue_num > 1:
        return year, issue_num - 1
    else:
        # 跨年，回到上一年的最后一期
        return year - 1, MAX_ISSUE_PER_YEAR


def get_next_issue(lottery_type, year, issue_num):
    """
    获取下一期的年份和期号
    
    Args:
        lottery_type: 彩票类型
        year: 当前年份
        issue_num: 当前期号序号
    
    Returns:
        tuple: (下一期年份, 下一期期号序号)
    """
    if issue_num < MAX_ISSUE_PER_YEAR:
        return year, issue_num + 1
    else:
        # 跨年，进入下一年的第一期
        return year + 1, 1


def fetch_draw_data(lottery_type, issue):
    """
    获取指定期号的开奖数据
    
    Args:
        lottery_type: 彩票类型 'ssq' 或 'dlt'
        issue: 期号，双色球如 '2026013'，大乐透如 '26012'
    
    Returns:
        dict: 开奖数据
    """
    config = LOTTERY_CONFIG.get(lottery_type)
    if not config:
        raise ValueError(f"不支持的彩票类型: {lottery_type}")
    
    # 构建请求URL
    timestamp = int(time.time() * 1000)
    callback = f'jQuery_{timestamp}'
    
    url = 'https://jc.zhcw.com/port/client_json.php'
    params = {
        'callback': callback,
        'transactionType': '10001002',
        'lotteryId': config['lotteryId'],
        'issue': issue,
        'tt': str(time.time()),
        '_': str(timestamp)
    }
    
    try:
        response = requests.get(url, params=params, headers=HEADERS, timeout=10)
        response.raise_for_status()
        
        # 解析JSONP响应
        text = response.text
        # 提取JSON部分
        match = re.search(r'\((.*)\)', text, re.DOTALL)
        if match:
            json_str = match.group(1)
            data = json.loads(json_str)
            
            if data.get('resCode') == '000000':
                return parse_draw_data(data, lottery_type)
            else:
                # print(f"API返回错误: {data.get('message')}")
                return None
        else:
            print(f"无法解析响应: {text[:200]}")
            return None
            
    except requests.RequestException as e:
        print(f"请求失败: {e}")
        return None
    except json.JSONDecodeError as e:
        print(f"JSON解析失败: {e}")
        return None


def parse_draw_data(raw_data, lottery_type):
    """
    解析原始开奖数据
    
    Args:
        raw_data: 原始API响应数据
        lottery_type: 彩票类型
    
    Returns:
        dict: 格式化后的开奖数据
    """
    try:
        # 解析红球/前区号码
        front_nums = raw_data.get('frontWinningNum', '').strip()
        red_balls = [int(n) for n in front_nums.split(' ') if n]
        
        # 解析蓝球/后区号码
        back_nums = raw_data.get('backWinningNum', '').strip()
        blue_balls = [int(n) for n in back_nums.split(' ') if n]
        
        # 解析奖项详情
        prize_info = {}
        winner_details = raw_data.get('winnerDetails', [])
        if winner_details:
            for item in winner_details:
                level = item.get('awardLevel', '')
                prize_info[level] = {
                    'count': int(item.get('awardCount', 0) or 0),
                    'amount': int(item.get('awardMoney', 0) or 0)
                }
        
        # 安全转换数值（处理可能的浮点数字符串）
        def safe_int(value, default=0):
            if value is None:
                return default
            try:
                # 先转为 float 再转为 int，处理 "799554979.43" 这样的字符串
                return int(float(value))
            except (ValueError, TypeError):
                return default
        
        return {
            'period': raw_data.get('issue', ''),
            'date': raw_data.get('openTime', ''),
            'redBalls': sorted(red_balls),
            'blueBalls': sorted(blue_balls),
            'sales': safe_int(raw_data.get('saleMoney', 0)),
            'poolAmount': safe_int(raw_data.get('prizePoolMoney', 0)),
            'week': raw_data.get('week', ''),
            'prizeInfo': prize_info,
            'firstPrizeAddress': raw_data.get('firstPrizeAddress', ''),
            'deadlineDate': raw_data.get('deadlineAwardDate', ''),
            'fetchTime': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        }
    except Exception as e:
        print(f"解析数据失败: {e}")
        return None


def load_history_data(lottery_type):
    """
    加载本地历史数据
    
    Args:
        lottery_type: 彩票类型
    
    Returns:
        list: 历史数据列表
    """
    config = LOTTERY_CONFIG.get(lottery_type)
    if not config:
        return []
    
    data_file = config['data_file']
    
    if os.path.exists(data_file):
        try:
            with open(data_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as e:
            print(f"加载历史数据失败: {e}")
            return []
    return []


def save_history_data(lottery_type, data):
    """
    保存历史数据到本地
    
    Args:
        lottery_type: 彩票类型
        data: 数据列表
    """
    config = LOTTERY_CONFIG.get(lottery_type)
    if not config:
        return
    
    # 确保目录存在
    os.makedirs(DATA_DIR, exist_ok=True)
    
    data_file = config['data_file']
    
    try:
        with open(data_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        print(f"数据已保存到: {data_file}")
    except Exception as e:
        print(f"保存数据失败: {e}")


def get_latest_issue(lottery_type):
    """
    获取最新期号（估算）
    根据当前日期和开奖规则计算
    
    Args:
        lottery_type: 彩票类型
    
    Returns:
        str: 期号
    """
    today = datetime.now()
    year = today.year
    
    # 简单估算期号（实际应该根据开奖日历计算）
    # 双色球：每周二、四、日开奖，一年约150期
    # 大乐透：每周一、三、六开奖，一年约150期
    
    day_of_year = today.timetuple().tm_yday
    # 每周约3期，估算当前期号
    estimated_issue = (day_of_year // 7) * 3 + 1
    # 限制最大期号为150
    estimated_issue = min(estimated_issue, MAX_ISSUE_PER_YEAR)
    
    return format_issue(lottery_type, year, estimated_issue)


def fetch_recent_draws(lottery_type, count=10):
    """
    获取最近几期的开奖数据
    
    Args:
        lottery_type: 彩票类型
        count: 获取期数
    
    Returns:
        list: 开奖数据列表
    """
    results = []
    
    # 加载现有数据
    history = load_history_data(lottery_type)
    existing_periods = {item['period'] for item in history}
    
    # 获取最新期号并向前遍历
    latest_issue = get_latest_issue(lottery_type)
    print(f"开始获取 {LOTTERY_CONFIG[lottery_type]['name']} 数据，预估最新期号: {latest_issue}")
    
    # 解析最新期号
    year, issue_num = parse_issue(lottery_type, latest_issue)
    
    # 尝试获取最近的期数
    attempts = 0
    max_attempts = count + 30  # 多尝试一些，因为有些期号可能不存在
    
    while len(results) < count and attempts < max_attempts:
        attempts += 1
        
        # 格式化当前期号
        issue = format_issue(lottery_type, year, issue_num)
        
        # 跳过已存在的期号
        if issue in existing_periods:
            print(f"期号 {issue} 已存在，跳过")
            year, issue_num = get_prev_issue(lottery_type, year, issue_num)
            continue
        
        print(f"正在获取期号: {issue}")
        data = fetch_draw_data(lottery_type, issue)
        
        if data:
            results.append(data)
            print(f"成功: {issue} - 红球: {data['redBalls']}, 蓝球: {data['blueBalls']}")
        
        # 获取上一期
        year, issue_num = get_prev_issue(lottery_type, year, issue_num)
        
        # 避免请求过快
        time.sleep(0.5)
    
    return results


def update_all_data():
    """
    更新所有彩票数据
    """
    print("=" * 50)
    print(f"开始更新彩票数据 - {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 50)
    
    for lottery_type in ['ssq', 'dlt']:
        print(f"\n--- 更新 {LOTTERY_CONFIG[lottery_type]['name']} ---")
        
        # 加载现有数据
        history = load_history_data(lottery_type)
        print(f"现有数据: {len(history)} 期")
        
        # 获取新数据
        new_data = fetch_recent_draws(lottery_type, count=5)
        
        if new_data:
            # 合并数据（新数据在前）
            existing_periods = {item['period'] for item in history}
            for item in new_data:
                if item['period'] not in existing_periods:
                    history.insert(0, item)
            
            # 按期号排序（降序）
            history.sort(key=lambda x: x['period'], reverse=True)
            
            # 保存数据
            save_history_data(lottery_type, history)
            print(f"更新后数据: {len(history)} 期")
        else:
            print("没有新数据")
    
    print("\n" + "=" * 50)
    print("数据更新完成")
    print("=" * 50)


def init_history_data(lottery_type, start_issue=None, count=100):
    """
    初始化历史数据（首次运行时使用）
    从指定期号开始向前获取
    
    Args:
        lottery_type: 彩票类型
        start_issue: 起始期号（可选，默认从最新期号开始）
        count: 获取期数
    """
    print(f"初始化 {LOTTERY_CONFIG[lottery_type]['name']} 历史数据...")
    
    results = []
    
    # 确定起始期号
    if start_issue:
        year, issue_num = parse_issue(lottery_type, start_issue)
    else:
        # 使用估算的最新期号
        latest_issue = get_latest_issue(lottery_type)
        year, issue_num = parse_issue(lottery_type, latest_issue)
    
    print(f"从期号 {format_issue(lottery_type, year, issue_num)} 开始向前获取")
    
    attempts = 0
    max_attempts = count + 50  # 多尝试一些
    
    while len(results) < count and attempts < max_attempts:
        attempts += 1
        
        # 格式化当前期号
        issue = format_issue(lottery_type, year, issue_num)
        
        print(f"正在获取期号: {issue}")
        data = fetch_draw_data(lottery_type, issue)
        
        if data:
            results.append(data)
            print(f"成功: {issue}")
        
        # 获取上一期
        year, issue_num = get_prev_issue(lottery_type, year, issue_num)
        
        time.sleep(0.5)
    
    # 按期号排序（降序）
    results.sort(key=lambda x: x['period'], reverse=True)
    
    # 保存数据
    save_history_data(lottery_type, results)
    print(f"初始化完成，共获取 {len(results)} 期数据")


if __name__ == '__main__':
    import sys
    
    if len(sys.argv) > 1:
        command = sys.argv[1]
        
        if command == 'init':
            # 初始化所有历史数据
            # 可以指定起始期号：python lottery_fetcher.py init ssq 2026013
            if len(sys.argv) >= 4:
                lottery_type = sys.argv[2]
                start_issue = sys.argv[3]
                count = int(sys.argv[4]) if len(sys.argv) >= 5 else 100
                init_history_data(lottery_type, start_issue, count)
            else:
                # 默认初始化，使用当前已知的最新期号
                # 双色球最新期号：2026013
                # 大乐透最新期号：26012
                print("初始化双色球数据（从 2026013 开始）...")
                init_history_data('ssq', '2026013', 100)
                print("\n初始化大乐透数据（从 26012 开始）...")
                init_history_data('dlt', '26012', 100)
        
        elif command == 'update':
            # 更新最新数据
            update_all_data()
        
        elif command == 'fetch':
            # 获取指定期号
            if len(sys.argv) >= 4:
                lottery_type = sys.argv[2]
                issue = sys.argv[3]
                data = fetch_draw_data(lottery_type, issue)
                if data:
                    print(json.dumps(data, ensure_ascii=False, indent=2))
                else:
                    print(f"未能获取期号 {issue} 的数据")
            else:
                print("用法: python lottery_fetcher.py fetch <ssq|dlt> <期号>")
                print("示例:")
                print("  python lottery_fetcher.py fetch ssq 2026013")
                print("  python lottery_fetcher.py fetch dlt 26012")
        
        else:
            print("未知命令")
            print("用法:")
            print("  python lottery_fetcher.py init                        - 初始化历史数据（使用默认起始期号）")
            print("  python lottery_fetcher.py init <ssq|dlt> <期号> [数量] - 从指定期号初始化")
            print("  python lottery_fetcher.py update                      - 更新最新数据")
            print("  python lottery_fetcher.py fetch <ssq|dlt> <期号>      - 获取指定期号")
            print("")
            print("期号格式说明:")
            print("  双色球(ssq): 完整年份+3位序号，如 2026013, 2025150")
            print("  大乐透(dlt): 年份后两位+3位序号，如 26012, 25150")
    else:
        # 默认更新数据
        update_all_data()
