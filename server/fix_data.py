#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
修复数据库中格式不正确的数据
删除 prizeInfo 格式不正确的记录，然后重新抓取
"""

import sqlite3
import json
import os
from database import init_database, get_data_count
from lottery_fetcher import LotteryFetcher

# 数据库文件路径（与 database.py 保持一致）
if os.environ.get('LOTTERY_DB_PATH'):
    DB_PATH = os.environ.get('LOTTERY_DB_PATH')
else:
    DB_PATH = os.path.join(os.path.dirname(__file__), 'lottery.db')


def check_and_fix_data():
    """检查并修复数据"""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    
    # 检查双色球数据
    print("=== 检查双色球数据 ===")
    rows = conn.execute('SELECT id, period, prize_info FROM ssq ORDER BY period DESC').fetchall()
    
    bad_ids = []
    for row in rows:
        raw = row['prize_info']
        if not raw:
            bad_ids.append(row['id'])
            continue
        
        try:
            prize = json.loads(raw)
            # 检查是否是正确的格式（数组，且第一个元素是字典且有 level 字段）
            if isinstance(prize, list) and len(prize) > 0:
                first_item = prize[0]
                if isinstance(first_item, dict) and 'level' in first_item:
                    continue  # 格式正确
            # 格式不正确
            bad_ids.append(row['id'])
        except:
            bad_ids.append(row['id'])
    
    print(f"发现 {len(bad_ids)} 条格式不正确的双色球数据")
    
    if bad_ids:
        # 删除格式不正确的数据
        placeholders = ','.join(['?' for _ in bad_ids])
        conn.execute(f'DELETE FROM ssq WHERE id IN ({placeholders})', bad_ids)
        conn.commit()
        print(f"已删除 {len(bad_ids)} 条双色球数据")
    
    # 检查大乐透数据
    print("\n=== 检查大乐透数据 ===")
    rows = conn.execute('SELECT id, period, prize_info FROM dlt ORDER BY period DESC').fetchall()
    
    bad_ids = []
    for row in rows:
        raw = row['prize_info']
        if not raw:
            bad_ids.append(row['id'])
            continue
        
        try:
            prize = json.loads(raw)
            # 检查是否是正确的格式
            if isinstance(prize, list) and len(prize) > 0:
                first_item = prize[0]
                if isinstance(first_item, dict) and 'level' in first_item:
                    continue  # 格式正确
            # 格式不正确
            bad_ids.append(row['id'])
        except:
            bad_ids.append(row['id'])
    
    print(f"发现 {len(bad_ids)} 条格式不正确的大乐透数据")
    
    if bad_ids:
        # 删除格式不正确的数据
        placeholders = ','.join(['?' for _ in bad_ids])
        conn.execute(f'DELETE FROM dlt WHERE id IN ({placeholders})', bad_ids)
        conn.commit()
        print(f"已删除 {len(bad_ids)} 条大乐透数据")
    
    conn.close()
    
    # 显示当前数据量
    print(f"\n当前数据库:")
    print(f"  双色球: {get_data_count('ssq')} 期")
    print(f"  大乐透: {get_data_count('dlt')} 期")


def refetch_data():
    """重新抓取数据"""
    fetcher = LotteryFetcher()
    
    ssq_count = get_data_count('ssq')
    dlt_count = get_data_count('dlt')
    
    # 如果数据不足100期，重新抓取
    if ssq_count < 100:
        print(f"\n双色球数据不足100期，开始重新抓取...")
        fetcher.fetch_ssq_history(count=100)
    
    if dlt_count < 100:
        print(f"\n大乐透数据不足100期，开始重新抓取...")
        fetcher.fetch_dlt_history(count=100)
    
    print(f"\n最终数据库统计:")
    print(f"  双色球: {get_data_count('ssq')} 期")
    print(f"  大乐透: {get_data_count('dlt')} 期")


if __name__ == '__main__':
    init_database()
    check_and_fix_data()
    refetch_data()
