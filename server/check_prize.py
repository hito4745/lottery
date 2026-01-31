#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import sqlite3
import json
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'lottery.db')

conn = sqlite3.connect(DB_PATH)
conn.row_factory = sqlite3.Row

print("=== SSQ Prize Info Check ===")
rows = conn.execute('SELECT period, prize_info FROM ssq ORDER BY period DESC LIMIT 20').fetchall()
for i, row in enumerate(rows):
    raw = row['prize_info']
    if not raw:
        print(f"{i+1}. {row['period']}: No prize_info")
        continue
    
    try:
        prize = json.loads(raw)
        # Check if it's a list of dicts or something else
        if isinstance(prize, list) and len(prize) > 0:
            first_item = prize[0]
            if isinstance(first_item, dict):
                first_count = 0
                for p in prize:
                    if p.get('level') == 1:
                        first_count = p.get('count', 0)
                        break
                print(f"{i+1}. {row['period']}: {first_count} zhu (dict format)")
            else:
                print(f"{i+1}. {row['period']}: first item type: {type(first_item).__name__}, value: {str(first_item)[:50]}")
        elif isinstance(prize, dict):
            print(f"{i+1}. {row['period']}: dict format, keys: {list(prize.keys())[:5]}")
        else:
            print(f"{i+1}. {row['period']}: type: {type(prize).__name__}")
    except Exception as e:
        print(f"{i+1}. {row['period']}: Error: {e}, raw[:100]: {raw[:100]}")

conn.close()
