#!/bin/bash

# 智能助理系统健康检查脚本

echo "=== 智能助理系统健康检查 ==="
echo "检查时间: $(date)"
echo ""

# 检查主服务进程
echo "1. 检查主服务进程..."
MAIN_PID=$(pgrep -f "backend/server.js")
if [ -n "$MAIN_PID" ]; then
    echo "   ✓ 主服务正在运行 (PID: $MAIN_PID)"
    MAIN_PORT=$(netstat -tlnp 2>/dev/null | grep $MAIN_PID | grep ":3000" | wc -l)
    if [ $MAIN_PORT -gt 0 ]; then
        echo "   ✓ HTTP端口 3000 正在监听"
    else
        echo "   ⚠ HTTP端口 3000 未监听"
    fi
    
    WS_PORT=$(netstat -tlnp 2>/dev/null | grep $MAIN_PID | grep ":8080" | wc -l)
    if [ $WS_PORT -gt 0 ]; then
        echo "   ✓ WebSocket端口 8080 正在监听"
    else
        echo "   ⚠ WebSocket端口 8080 未监听"
    fi
else
    echo "   ✗ 主服务未运行"
fi

echo ""

# 检查API可用性
echo "2. 检查API可用性..."
if curl -s http://localhost:3000/api/config > /dev/null 2>&1; then
    echo "   ✓ HTTP API 可用"
else
    echo "   ✗ HTTP API 不可用"
fi

if curl -s http://localhost:3000/api/memory/summary > /dev/null 2>&1; then
    echo "   ✓ 记忆系统API可用"
else
    echo "   ⚠ 记忆系统API不可用"
fi

echo ""

# 检查目录和文件
echo "3. 检查目录和文件..."
DIRECTORIES=("uploads" "config" "memory")
for dir in "${DIRECTORIES[@]}"; do
    if [ -d "$dir" ]; then
        echo "   ✓ $dir 目录存在"
    else
        echo "   ⚠ $dir 目录不存在"
    fi
done

echo ""

# 检查磁盘空间
echo "4. 检查磁盘空间..."
DISK_USAGE=$(df -h . | awk 'NR==2 {print $5}' | sed 's/%//')
if [ $DISK_USAGE -gt 80 ]; then
    echo "   ⚠ 磁盘使用率过高: ${DISK_USAGE}%"
else
    echo "   ✓ 磁盘使用率正常: ${DISK_USAGE}%"
fi

echo ""

# 检查内存使用
echo "5. 检查内存使用..."
if command -v free >/dev/null 2>&1; then
    MEM_USAGE=$(free | awk 'NR==2{printf "%.1f", $3*100/$2}')
    echo "   内存使用率: ${MEM_USAGE}%"
    if (( $(echo "$MEM_USAGE > 80" | bc -l) )); then
        echo "   ⚠ 内存使用率过高"
    else
        echo "   ✓ 内存使用率正常"
    fi
else
    echo "   无法获取内存信息"
fi

echo ""
echo "健康检查完成！"