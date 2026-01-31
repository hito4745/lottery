#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
彩票数据爬虫
从官方API抓取双色球和大乐透开奖数据，写入数据库
"""

import requests
import json
import time
import re
from datetime import datetime
from database import init_database, insert_lottery_data, get_latest_period, get_data_count


class LotteryFetcher:
    """彩票数据抓取器"""
    
    def __init__(self):
        self.headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Accept': 'application/json, text/javascript, */*; q=0.01',
            'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
            'Connection': 'keep-alive',
            'Referer': 'https://www.lottery.gov.cn/',
        }
        self.session = requests.Session()
        self.session.headers.update(self.headers)
    
    def fetch_ssq_history_batch(self, page_size=100, page_no=1):
        """
        批量抓取双色球历史数据
        使用中彩网官方API
        
        Args:
            page_size: 每页数量，最大100
            page_no: 页码
        
        Returns:
            list: 开奖数据列表
        """
        url = f'https://www.cwl.gov.cn/cwl_admin/front/cwlkj/search/kjxx/findDrawNotice?name=ssq&issueCount=&issueStart=&issueEnd=&dayStart=&dayEnd=&pageNo={page_no}&pageSize={page_size}&week=&systemType=PC'
        
        try:
            response = self.session.get(url, timeout=15)
            response.raise_for_status()
            data = response.json()
            
            if data.get('state') == 0 and data.get('result'):
                results = []
                for result in data['result']:
                    # 解析红球和蓝球
                    red_str = result.get('red', '')
                    blue_str = result.get('blue', '')
                    
                    red_balls = [int(x) for x in red_str.split(',') if x]
                    blue_balls = [int(x) for x in blue_str.split(',') if x]
                    
                    # 解析奖金信息
                    prize_info = []
                    prize_grades = result.get('prizegrades', [])
                    for grade in prize_grades:
                        type_money = grade.get('typemoney', '0') or '0'
                        type_money = type_money.replace(',', '') if type_money else '0'
                        prize_info.append({
                            'level': int(grade.get('type', 0) or 0),
                            'count': int(grade.get('typenum', 0) or 0),
                            'amount': int(type_money) if type_money else 0
                        })
                    
                    results.append({
                        'period': result.get('code'),
                        'date': result.get('date'),
                        'redBalls': red_balls,
                        'blueBalls': blue_balls,
                        'sales': int(result.get('sales', 0) or 0),
                        'poolAmount': int(result.get('poolmoney', 0) or 0),
                        'week': result.get('week', ''),
                        'prizeInfo': prize_info,
                        'firstPrizeAddress': result.get('content', ''),
                        'deadlineDate': result.get('fTime', ''),
                        'fetchTime': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                    })
                
                return results
        except Exception as e:
            print(f"批量抓取双色球失败: {e}")
        
        return []
    
    def fetch_ssq_detail(self, issue):
        """
        抓取双色球指定期号的详细数据
        使用中彩网官方API
        
        Args:
            issue: 期号，如 '2026013'
        
        Returns:
            dict: 开奖数据
        """
        # 中彩网官方API
        url = f'https://www.cwl.gov.cn/cwl_admin/front/cwlkj/search/kjxx/findDrawNotice?name=ssq&issueCount=&issueStart=&issueEnd=&dayStart=&dayEnd=&pageNo=1&pageSize=1&week=&systemType=PC&issue={issue}'
        
        try:
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            if data.get('state') == 0 and data.get('result'):
                result = data['result'][0]
                
                # 解析红球和蓝球
                red_str = result.get('red', '')
                blue_str = result.get('blue', '')
                
                red_balls = [int(x) for x in red_str.split(',') if x]
                blue_balls = [int(x) for x in blue_str.split(',') if x]
                
                # 解析奖金信息
                prize_info = []
                prize_grades = result.get('prizegrades', [])
                for grade in prize_grades:
                    type_money = grade.get('typemoney', '0') or '0'
                    type_money = type_money.replace(',', '') if type_money else '0'
                    prize_info.append({
                        'level': int(grade.get('type', 0) or 0),
                        'count': int(grade.get('typenum', 0) or 0),
                        'amount': int(type_money) if type_money else 0
                    })
                
                return {
                    'period': result.get('code'),
                    'date': result.get('date'),
                    'redBalls': red_balls,
                    'blueBalls': blue_balls,
                    'sales': int(result.get('sales', 0)),
                    'poolAmount': int(result.get('poolmoney', 0)),
                    'week': result.get('week', ''),
                    'prizeInfo': prize_info,
                    'firstPrizeAddress': result.get('content', ''),
                    'deadlineDate': result.get('fTime', ''),
                    'fetchTime': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                }
        except Exception as e:
            print(f"抓取双色球 {issue} 期失败: {e}")
        
        return None
    
    def fetch_dlt_history_batch(self, page_size=30, page_no=1):
        """
        批量抓取大乐透历史数据
        使用体彩网官方API (更稳定)
        
        Args:
            page_size: 每页数量，最大30
            page_no: 页码
        
        Returns:
            list: 开奖数据列表
        """
        url = f'https://webapi.sporttery.cn/gateway/lottery/getHistoryPageListV1.qry?gameNo=85&provinceId=0&pageSize={page_size}&isVerify=1&pageNo={page_no}'
        
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/116.0',
            'Accept': 'application/json, text/javascript, */*; q=0.01',
            'Accept-Language': 'zh-CN,zh;q=0.8,zh-TW;q=0.7,zh-HK;q=0.5,en-US;q=0.3,en;q=0.2',
            'Origin': 'https://static.sporttery.cn',
            'Referer': 'https://static.sporttery.cn/',
        }
        
        try:
            response = requests.get(url, headers=headers, timeout=15)
            response.raise_for_status()
            data = response.json()
            
            if data.get('success') and data.get('value', {}).get('list'):
                results = []
                for item in data['value']['list']:
                    # 解析开奖号码: "01 02 09 22 25 01 06" -> 前5个红球 + 后2个蓝球
                    draw_result = item.get('lotteryDrawResult', '')
                    numbers = [int(x) for x in draw_result.split() if x]
                    red_balls = numbers[:5] if len(numbers) >= 5 else numbers
                    blue_balls = numbers[5:7] if len(numbers) >= 7 else []
                    
                    # 解析奖金信息
                    prize_info = []
                    prize_list = item.get('prizeLevelList', [])
                    for prize in prize_list:
                        group = prize.get('group', '')
                        # group: 101=一等奖, 201=一等奖追加, 301=二等奖, 401=二等奖追加, ...
                        level = int(group[0]) if group else 0
                        is_add = group.endswith('01') and int(group) > 100 and int(group) % 200 == 1
                        
                        stake_amount = prize.get('stakeAmountFormat', '0') or '0'
                        stake_count = prize.get('stakeCount', '0') or '0'
                        
                        prize_info.append({
                            'level': level,
                            'group': group,
                            'prizeLevel': prize.get('prizeLevel', ''),
                            'count': int(stake_count.replace(',', '')) if isinstance(stake_count, str) else int(stake_count),
                            'amount': int(stake_amount.replace(',', '')) if isinstance(stake_amount, str) else int(stake_amount),
                            'isAdd': is_add
                        })
                    
                    # 解析销售额和奖池
                    sales = item.get('totalSaleAmount', '0') or '0'
                    if isinstance(sales, str):
                        sales = sales.replace(',', '')
                    
                    pool = item.get('poolBalanceAfterdraw', '0') or '0'
                    if isinstance(pool, str):
                        pool = pool.replace(',', '')
                    
                    results.append({
                        'period': item.get('lotteryDrawNum', ''),
                        'date': item.get('lotteryDrawTime', ''),
                        'redBalls': red_balls,
                        'blueBalls': blue_balls,
                        'sales': int(float(sales)) if sales else 0,
                        'poolAmount': int(float(pool)) if pool else 0,
                        'week': '',
                        'prizeInfo': prize_info,
                        'firstPrizeAddress': '',
                        'deadlineDate': item.get('lotteryPaidEndTime', ''),
                        'fetchTime': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                    })
                
                return results
        except Exception as e:
            print(f"批量抓取大乐透失败: {e}")
        
        return []
    
    def fetch_dlt_detail(self, issue):
        """
        抓取大乐透指定期号的详细数据
        使用体彩网官方API
        
        Args:
            issue: 期号，如 '26012'
        
        Returns:
            dict: 开奖数据
        """
        # 使用批量接口获取单期数据
        results = self.fetch_dlt_history_batch(page_size=1, page_no=1)
        if results:
            # 检查是否是请求的期号
            for result in results:
                if result.get('period') == issue:
                    return result
        
        # 如果批量接口没有返回指定期号，尝试旧接口
        url = f'https://www.lottery.gov.cn/api/lottery_kj_detail_new.jspx?_ltype=dlt&_term={issue}'
        
        try:
            response = self.session.get(url, timeout=10)
            response.raise_for_status()
            data = response.json()
            
            if data.get('resCode') == '000000':
                # 解析前区和后区号码
                front_str = data.get('frontWinningNum', '')
                back_str = data.get('backWinningNum', '')
                
                red_balls = [int(x) for x in front_str.split() if x]
                blue_balls = [int(x) for x in back_str.split() if x]
                
                # 解析奖金信息
                prize_info = []
                winner_details = data.get('winnerDetails', [])
                for i, detail in enumerate(winner_details):
                    level = int(detail.get('awardEtc', i + 1) or (i + 1))
                    base_winner = detail.get('baseBetWinner', {})
                    add_winner = detail.get('addToBetWinner', {})
                    
                    prize_item = {
                        'level': level,
                        'baseCount': int(base_winner.get('awardNum', 0) or 0) if base_winner else 0,
                        'baseAmount': int(base_winner.get('awardMoney', 0) or 0) if base_winner else 0,
                        'addCount': int(add_winner.get('awardNum', 0) or 0) if add_winner and isinstance(add_winner, dict) else 0,
                        'addAmount': int(add_winner.get('awardMoney', 0) or 0) if add_winner and isinstance(add_winner, dict) else 0
                    }
                    prize_info.append(prize_item)
                
                pool_money = data.get('prizePoolMoney', '0') or '0'
                if isinstance(pool_money, str):
                    pool_money = pool_money.replace(',', '')
                
                return {
                    'period': data.get('issue', issue),
                    'date': data.get('openTime', ''),
                    'redBalls': red_balls[:5],
                    'blueBalls': blue_balls[:2],
                    'sales': int(data.get('saleMoney', 0) or 0),
                    'poolAmount': int(float(pool_money)) if pool_money else 0,
                    'week': data.get('week', ''),
                    'prizeInfo': prize_info,
                    'firstPrizeAddress': data.get('firstPrizeAddress', ''),
                    'deadlineDate': data.get('deadlineAwardDate', ''),
                    'fetchTime': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
                }
        except Exception as e:
            print(f"抓取大乐透 {issue} 期失败: {e}")
        
        return None
    
    def generate_ssq_periods(self, count, start_year=None, start_issue=None):
        """
        生成双色球期号列表
        期号格式: YYYYNNN，如 2026012
        每年最多约150期，年末从 2025150 跳到 2026001
        
        根据用户提供的信息：期号范围是 25063 到 26012，25150 是 25 年的最大期数
        """
        if start_year is None:
            start_year = datetime.now().year
        if start_issue is None:
            # 根据当前日期估算期号
            # 双色球每周开奖3次（周二、周四、周日）
            # 1月31日大约是第12-13期
            day_of_year = datetime.now().timetuple().tm_yday
            start_issue = min(int(day_of_year / 2.5) + 1, 12)  # 1月底大约12期
        
        periods = []
        year = start_year
        issue = start_issue
        
        while len(periods) < count:
            period = f"{year}{str(issue).zfill(3)}"
            periods.append(period)
            
            issue -= 1
            if issue < 1:
                year -= 1
                issue = 150  # 上一年最后一期
        
        return periods
    
    def generate_dlt_periods(self, count, start_year=None, start_issue=None):
        """
        生成大乐透期号列表
        期号格式: YYNNN，如 26012
        每年最多约150期，年末从 25150 跳到 26001
        
        根据用户提供的信息：期号范围是 25063 到 26012，25150 是 25 年的最大期数
        """
        if start_year is None:
            start_year = datetime.now().year % 100
        if start_issue is None:
            # 根据当前日期估算期号
            # 大乐透每周开奖3次（周一、周三、周六）
            # 1月31日大约是第12期
            day_of_year = datetime.now().timetuple().tm_yday
            start_issue = min(int(day_of_year / 2.5) + 1, 12)  # 1月底大约12期
        
        periods = []
        year = start_year
        issue = start_issue
        
        while len(periods) < count:
            period = f"{str(year).zfill(2)}{str(issue).zfill(3)}"
            periods.append(period)
            
            issue -= 1
            if issue < 1:
                year -= 1
                issue = 150  # 上一年最后一期
        
        return periods
    
    def fetch_ssq_history(self, count=10):
        """
        抓取双色球历史数据并写入数据库
        使用批量接口，更高效
        """
        print(f"\n开始抓取双色球最近 {count} 期数据...")
        
        success_count = 0
        page_no = 1
        page_size = min(count, 100)  # 每页最多100条
        
        while success_count < count:
            print(f"正在获取第 {page_no} 页数据...")
            results = self.fetch_ssq_history_batch(page_size=page_size, page_no=page_no)
            
            if not results:
                print(f"第 {page_no} 页没有数据")
                break
            
            for data in results:
                if success_count >= count:
                    break
                
                period = data.get('period', '')
                if insert_lottery_data('ssq', data):
                    success_count += 1
                    print(f"成功: {period}")
                else:
                    print(f"写入失败或已存在: {period}")
            
            page_no += 1
            time.sleep(0.5)  # 避免请求过快
        
        print(f"双色球抓取完成，成功 {success_count} 期")
        return success_count
    
    def fetch_dlt_history(self, count=10):
        """
        抓取大乐透历史数据并写入数据库
        使用批量接口，更高效
        """
        print(f"\n开始抓取大乐透最近 {count} 期数据...")
        
        success_count = 0
        page_no = 1
        page_size = min(count, 30)  # 每页最多30条
        
        while success_count < count:
            print(f"正在获取第 {page_no} 页数据...")
            results = self.fetch_dlt_history_batch(page_size=page_size, page_no=page_no)
            
            if not results:
                print(f"第 {page_no} 页没有数据")
                break
            
            for data in results:
                if success_count >= count:
                    break
                
                period = data.get('period', '')
                if insert_lottery_data('dlt', data):
                    success_count += 1
                    print(f"成功: {period}")
                else:
                    print(f"写入失败或已存在: {period}")
            
            page_no += 1
            time.sleep(0.5)  # 避免请求过快
        
        print(f"大乐透抓取完成，成功 {success_count} 期")
        return success_count
    
    def update_latest(self):
        """更新最新数据"""
        print("\n更新最新数据...")
        self.fetch_ssq_history(count=5)
        self.fetch_dlt_history(count=5)
        print("更新完成")


def main():
    """主函数"""
    init_database()
    
    fetcher = LotteryFetcher()
    
    ssq_count = get_data_count('ssq')
    dlt_count = get_data_count('dlt')
    
    print(f"当前数据库:")
    print(f"  双色球: {ssq_count} 期")
    print(f"  大乐透: {dlt_count} 期")
    
    if ssq_count < 50:
        fetcher.fetch_ssq_history(count=100)
    else:
        fetcher.fetch_ssq_history(count=10)
    
    if dlt_count < 50:
        fetcher.fetch_dlt_history(count=100)
    else:
        fetcher.fetch_dlt_history(count=10)
    
    print(f"\n最终数据库统计:")
    print(f"  双色球: {get_data_count('ssq')} 期")
    print(f"  大乐透: {get_data_count('dlt')} 期")


if __name__ == '__main__':
    main()
