#!/bin/bash

# 初始化数据库
echo "Initializing database..."
python -c "from database import init_database; init_database()"

# 如果有数据源文件，导入数据
if [ -d "/app/data_source" ]; then
    echo "Importing data from source files..."
    python -c "
from database import import_from_json
import os
ssq_file = '/app/data_source/ssq_history.json'
dlt_file = '/app/data_source/dlt_history.json'
if os.path.exists(ssq_file):
    import_from_json('ssq', ssq_file)
if os.path.exists(dlt_file):
    import_from_json('dlt', dlt_file)
"
fi

# 启动 gunicorn 服务器
echo "Starting server on port 80..."
exec gunicorn --bind 0.0.0.0:80 --workers 2 --threads 4 --timeout 120 api_server:app
