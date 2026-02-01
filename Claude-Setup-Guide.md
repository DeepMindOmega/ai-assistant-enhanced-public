# Claude API 配置指南

本指南介绍如何在智能助理系统中配置Anthropic Claude API。

## 获取Claude API密钥

1. 访问 [Anthropic Console](https://console.anthropic.com/)
2. 登录或注册账户
3. 导航到 "Settings" > "API Keys"
4. 创建一个新的API密钥
5. 复制密钥（以 `sk-ant-` 开头）

## Claude API 参数说明

### API端点
- **默认值**: `https://api.anthropic.com/v1/messages`
- **用途**: Claude API的主要端点

### 支持的模型
根据性能和能力排序：

1. **claude-3-5-sonnet-20241022** - 最新的Claude 3.5 Sonnet，平衡性能与成本
2. **claude-3-opus-20240229** - 高性能模型，适合复杂任务
3. **claude-3-sonnet-20240229** - 平衡性能与速度
4. **claude-3-haiku-20240307** - 快速、经济高效的模型

## 在智能助理中配置

1. 打开智能助理界面：[http://localhost:3000](http://localhost:3000)
2. 在侧边栏的"系统配置"部分找到Claude API配置项
3. 输入以下信息：
   - **API密钥**: 您从Anthropic获取的API密钥
   - **API端点**: 保持默认值或根据需要修改
   - **模型**: 选择要使用的Claude模型
4. 点击"保存配置"

## 优先级顺序

系统会按照以下顺序使用AI服务：
1. **Anthropic Claude API** (最高优先级) - 如果配置了有效的API密钥
2. **通用API** - 如果配置了通用API密钥和端点
3. **智谱MCP服务** - 如果启用了MCP服务

## 使用技巧

- **Claude的优势**:
  - 出色的推理能力
  - 优秀的长文本处理
  - 强大的编码能力
  - 高质量的对话体验

- **最佳实践**:
  - 对于复杂推理任务，使用Claude 3 Opus
  - 对于日常对话，Claude 3.5 Sonnet是一个很好的平衡
  - 对于快速简单任务，Claude 3 Haiku更经济

## 故障排除

如果遇到问题：

1. 检查API密钥是否正确
2. 确认API密钥未过期
3. 验证网络连接是否正常
4. 查看服务器日志 (`server.log`)
5. 确认所选模型名称拼写正确

## 计费信息

- Claude API采用按使用量付费模式
- 价格因模型而异
- 详情请参见 [Anthropic定价页面](https://www.anthropic.com/pricing)

## 安全提示

- 请妥善保管API密钥，不要分享给他人
- 定期轮换API密钥
- 监控API使用情况以避免意外费用