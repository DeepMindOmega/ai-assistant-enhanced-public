#!/bin/bash

# 智能助理系统启动脚本

echo "正在启动智能助理对话系统..."

# 检查Node.js是否已安装
if ! command -v node &> /dev/null; then
    echo "错误: Node.js 未安装，请先安装Node.js"
    exit 1
fi

# 检查npm是否已安装
if ! command -v npm &> /dev/null; then
    echo "错误: npm 未安装，请先安装npm"
    exit 1
fi

# 安装依赖（如果尚未安装）
if [ ! -d "node_modules" ]; then
    echo "正在安装依赖..."
    npm install
    if [ $? -ne 0 ]; then
        echo "依赖安装失败"
        exit 1
    fi
fi

# 创建必要的目录
mkdir -p uploads
mkdir -p config
mkdir -p memory

echo "启动智能助理服务器..."

# 启动服务器
node backend/server.js

echo "服务器已关闭"