# 使用 Python 3.11 作为基础镜像
FROM python:3.11-slim

# 设置工作目录
WORKDIR /app

# 设置环境变量
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1
ENV LOTTERY_DB_PATH=/app/data/lottery.db

# 安装系统依赖
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# 复制 requirements.txt 并安装 Python 依赖
COPY server/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 复制服务器代码
COPY server/ .

# 创建数据目录
RUN mkdir -p /app/data

# 复制数据文件（如果存在）
COPY data/ /app/data_source/

# 设置启动脚本权限
RUN chmod +x /app/start.sh

# 暴露端口（微信云托管默认使用 80 端口）
EXPOSE 80

# 使用启动脚本
CMD ["/bin/bash", "/app/start.sh"]
