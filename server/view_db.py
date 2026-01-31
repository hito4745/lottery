#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
查看数据库内容
"""

import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'lottery.db')

def view_database():
    """查看数据库内容"""
    if not os.path.exists(DB_PATH):
        print(f"数据库文件不存在: {DB_PATH}")
        return
    
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    
    # 查看表结构
    print("=" * 50)
    print("数据库表")
    print("=" * 50)
    tables = conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
    for t in tables:
        print(f"  - {t[0]}")
    
    # 查看双色球数据统计
    print("\n" + "=" * 50)
    print("双色球数据")
    print("=" * 50)
    ssq_count = conn.execute('SELECT COUNT(*) FROM ssq').fetchone()[0]
    print(f"总期数: {ssq_count}")
    
    if ssq_count > 0:
        # 最新5期
        print("\n最新5期:")
        rows = conn.execute('SELECT * FROM ssq ORDER BY period DESC LIMIT 2').fetchall()
        for row in rows:
            print(f"  期号: {row['period']}, 日期: {row['date'][:10] if row['date'] else ''}, 红球: {row['red_balls']}, 蓝球: {row['blue_balls']}, 销售额: {row['sales']:,}")
        
        # 最早5期
        print("\n最早5期:")
        rows = conn.execute('SELECT period, date, red_balls, blue_balls, sales FROM ssq ORDER BY period ASC LIMIT 5').fetchall()
        for row in rows:
            print(f"  期号: {row['period']}, 日期: {row['date'][:10] if row['date'] else ''}, 红球: {row['red_balls']}, 蓝球: {row['blue_balls']}, 销售额: {row['sales']:,}")
    
    # 查看大乐透数据统计
    print("\n" + "=" * 50)
    print("大乐透数据")
    print("=" * 50)
    dlt_count = conn.execute('SELECT COUNT(*) FROM dlt').fetchone()[0]
    print(f"总期数: {dlt_count}")
    
    if dlt_count > 0:
        # 最新5期
        print("\n最新5期:")
        rows = conn.execute('SELECT period, date, red_balls, blue_balls, sales FROM dlt ORDER BY period DESC LIMIT 5').fetchall()
        for row in rows:
            print(f"  期号: {row['period']}, 日期: {row['date'][:10] if row['date'] else ''}, 红球: {row['red_balls']}, 蓝球: {row['blue_balls']}, 销售额: {row['sales']:,}")
        
        # 最早5期
        print("\n最早5期:")
        rows = conn.execute('SELECT period, date, red_balls, blue_balls, sales FROM dlt ORDER BY period ASC LIMIT 5').fetchall()
        for row in rows:
            print(f"  期号: {row['period']}, 日期: {row['date'][:10] if row['date'] else ''}, 红球: {row['red_balls']}, 蓝球: {row['blue_balls']}, 销售额: {row['sales']:,}")
    
    conn.close()
    
    print("\n" + "=" * 50)
    print(f"数据库文件位置: {DB_PATH}")
    print("=" * 50)


if __name__ == '__main__':
    view_database()
