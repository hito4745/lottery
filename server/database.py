#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
数据库模块
使用 SQLite 存储彩票数据
"""

import sqlite3
import json
import os
from datetime import datetime

# 数据库文件路径
# 优先使用环境变量指定的路径，否则使用默认路径
# 生产环境建议设置 LOTTERY_DB_PATH 环境变量，将数据库放在代码目录外
# 例如: export LOTTERY_DB_PATH=/root/lottery_data/lottery.db
if os.environ.get('LOTTERY_DB_PATH'):
    DB_PATH = os.environ.get('LOTTERY_DB_PATH')
else:
    DB_PATH = os.path.join(os.path.dirname(__file__), 'lottery.db')


def get_connection():
    """获取数据库连接"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # 返回字典格式
    return conn


def init_database():
    """初始化数据库表"""
    conn = get_connection()
    cursor = conn.cursor()
    
    # 创建双色球表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS ssq (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            period VARCHAR(20) UNIQUE NOT NULL,
            date VARCHAR(20) NOT NULL,
            red_balls VARCHAR(50) NOT NULL,
            blue_balls VARCHAR(20) NOT NULL,
            sales BIGINT DEFAULT 0,
            pool_amount BIGINT DEFAULT 0,
            week VARCHAR(10),
            prize_info TEXT,
            first_prize_address TEXT,
            deadline_date VARCHAR(50),
            fetch_time DATETIME DEFAULT CURRENT_TIMESTAMP,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 创建大乐透表
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS dlt (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            period VARCHAR(20) UNIQUE NOT NULL,
            date VARCHAR(20) NOT NULL,
            red_balls VARCHAR(50) NOT NULL,
            blue_balls VARCHAR(20) NOT NULL,
            sales BIGINT DEFAULT 0,
            pool_amount BIGINT DEFAULT 0,
            week VARCHAR(10),
            prize_info TEXT,
            first_prize_address TEXT,
            deadline_date VARCHAR(50),
            fetch_time DATETIME DEFAULT CURRENT_TIMESTAMP,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    # 创建索引
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_ssq_period ON ssq(period)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_ssq_date ON ssq(date)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_dlt_period ON dlt(period)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_dlt_date ON dlt(date)')
    
    conn.commit()
    conn.close()
    print("数据库初始化完成")


def insert_lottery_data(lottery_type, data):
    """
    插入彩票数据
    
    Args:
        lottery_type: 'ssq' 或 'dlt'
        data: 彩票数据字典
    
    Returns:
        bool: 是否插入成功
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    table = lottery_type
    
    try:
        cursor.execute(f'''
            INSERT OR REPLACE INTO {table} 
            (period, date, red_balls, blue_balls, sales, pool_amount, week, 
             prize_info, first_prize_address, deadline_date, fetch_time)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ''', (
            data.get('period'),
            data.get('date'),
            json.dumps(data.get('redBalls', [])),
            json.dumps(data.get('blueBalls', [])),
            data.get('sales', 0),
            data.get('poolAmount', 0),
            data.get('week', ''),
            json.dumps(data.get('prizeInfo', {})),
            data.get('firstPrizeAddress', ''),
            data.get('deadlineDate', ''),
            data.get('fetchTime', datetime.now().strftime('%Y-%m-%d %H:%M:%S'))
        ))
        
        conn.commit()
        return True
    except Exception as e:
        print(f"插入数据失败: {e}")
        return False
    finally:
        conn.close()


def batch_insert_lottery_data(lottery_type, data_list):
    """
    批量插入彩票数据
    
    Args:
        lottery_type: 'ssq' 或 'dlt'
        data_list: 彩票数据列表
    
    Returns:
        int: 成功插入的数量
    """
    success_count = 0
    for data in data_list:
        if insert_lottery_data(lottery_type, data):
            success_count += 1
    return success_count


def get_lottery_history(lottery_type, count=100, offset=0):
    """
    获取历史开奖数据
    
    Args:
        lottery_type: 'ssq' 或 'dlt'
        count: 获取数量
        offset: 偏移量
    
    Returns:
        list: 开奖数据列表
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    table = lottery_type
    
    cursor.execute(f'''
        SELECT * FROM {table} 
        ORDER BY period DESC 
        LIMIT ? OFFSET ?
    ''', (count, offset))
    
    rows = cursor.fetchall()
    conn.close()
    
    result = []
    for row in rows:
        result.append({
            'period': row['period'],
            'date': row['date'],
            'redBalls': json.loads(row['red_balls']),
            'blueBalls': json.loads(row['blue_balls']),
            'sales': row['sales'],
            'poolAmount': row['pool_amount'],
            'week': row['week'],
            'prizeInfo': json.loads(row['prize_info']) if row['prize_info'] else {},
            'firstPrizeAddress': row['first_prize_address'],
            'deadlineDate': row['deadline_date'],
            'fetchTime': row['fetch_time']
        })
    
    return result


def get_lottery_by_period(lottery_type, period):
    """
    根据期号获取开奖数据
    
    Args:
        lottery_type: 'ssq' 或 'dlt'
        period: 期号
    
    Returns:
        dict: 开奖数据
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    table = lottery_type
    
    cursor.execute(f'''
        SELECT * FROM {table} WHERE period = ?
    ''', (period,))
    
    row = cursor.fetchone()
    conn.close()
    
    if row:
        return {
            'period': row['period'],
            'date': row['date'],
            'redBalls': json.loads(row['red_balls']),
            'blueBalls': json.loads(row['blue_balls']),
            'sales': row['sales'],
            'poolAmount': row['pool_amount'],
            'week': row['week'],
            'prizeInfo': json.loads(row['prize_info']) if row['prize_info'] else {},
            'firstPrizeAddress': row['first_prize_address'],
            'deadlineDate': row['deadline_date'],
            'fetchTime': row['fetch_time']
        }
    return None


def get_latest_period(lottery_type):
    """
    获取最新期号
    
    Args:
        lottery_type: 'ssq' 或 'dlt'
    
    Returns:
        str: 最新期号
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    table = lottery_type
    
    cursor.execute(f'''
        SELECT period FROM {table} ORDER BY period DESC LIMIT 1
    ''')
    
    row = cursor.fetchone()
    conn.close()
    
    return row['period'] if row else None


def get_data_count(lottery_type):
    """
    获取数据总数
    
    Args:
        lottery_type: 'ssq' 或 'dlt'
    
    Returns:
        int: 数据总数
    """
    conn = get_connection()
    cursor = conn.cursor()
    
    table = lottery_type
    
    cursor.execute(f'SELECT COUNT(*) as count FROM {table}')
    
    row = cursor.fetchone()
    conn.close()
    
    return row['count'] if row else 0


def import_from_json(lottery_type, json_file):
    """
    从 JSON 文件导入数据
    
    Args:
        lottery_type: 'ssq' 或 'dlt'
        json_file: JSON 文件路径
    
    Returns:
        int: 导入的数据数量
    """
    if not os.path.exists(json_file):
        print(f"文件不存在: {json_file}")
        return 0
    
    with open(json_file, 'r', encoding='utf-8') as f:
        data_list = json.load(f)
    
    count = batch_insert_lottery_data(lottery_type, data_list)
    print(f"从 {json_file} 导入了 {count} 条数据")
    return count


if __name__ == '__main__':
    # 初始化数据库
    init_database()
    
    # 导入现有的 JSON 数据
    data_dir = os.path.dirname(__file__)
    
    ssq_file = os.path.join(data_dir, 'data', 'ssq_history.json')
    dlt_file = os.path.join(data_dir, 'data', 'dlt_history.json')
    
    # 也检查项目根目录
    if not os.path.exists(ssq_file):
        ssq_file = os.path.join(os.path.dirname(data_dir), 'data', 'ssq_history.json')
    if not os.path.exists(dlt_file):
        dlt_file = os.path.join(os.path.dirname(data_dir), 'data', 'dlt_history.json')
    
    if os.path.exists(ssq_file):
        import_from_json('ssq', ssq_file)
    
    if os.path.exists(dlt_file):
        import_from_json('dlt', dlt_file)
    
    # 显示统计
    print(f"\n数据库统计:")
    print(f"  双色球: {get_data_count('ssq')} 期")
    print(f"  大乐透: {get_data_count('dlt')} 期")
