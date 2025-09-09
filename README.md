# MyChain 区块链浏览器

基于 React + TypeScript + CosmJS 构建的区块链浏览器，专为 Cosmos SDK 生态链设计。

## 功能特性

### 🔑 钱包管理
- 创建新钱包（生成24个单词助记词）
- 导入现有钱包（通过助记词）
- 多钱包管理
- 查看钱包余额
- 复制地址和助记词
- 钱包切换

### 💸 交易管理
- 发送代币转账
- 查看交易历史
- 交易状态追踪（成功/失败）
- 复制交易哈希

### 📊 区块链状态
- 实时区块链网络状态
- 当前区块高度显示
- 最新区块信息
- 区块历史列表
- 平均出块时间
- 网络连接状态
- 自动刷新（每10秒）

### 🔒 质押与验证
- 委托代币给验证者
- 解除委托（21天解锁期）
- 重新委托代币
- 验证者列表查看
- 质押奖励查看
- 验证者详细信息

### 🗳️ 治理系统
- 查看治理提案列表
- 提案详细信息查看
- 参与治理投票（赞成/反对/弃权/强烈反对）
- 投票结果可视化
- 我的投票记录

## 技术栈

- **前端框架**: React 19 + TypeScript
- **区块链交互**: CosmJS
- **样式**: 纯 CSS (响应式设计)
- **包管理**: Yarn
- **构建工具**: Create React App

## 快速开始

### 前置要求

确保你已经启动了 MyChain 区块链节点，并且以下服务正在运行：

- Tendermint 节点: `http://0.0.0.0:26657`
- 区块链 API: `http://0.0.0.0:1317`
- 代币水龙头: `http://0.0.0.0:4500`

### 安装依赖

```bash
yarn install
```

### 启动开发服务器

```bash
yarn start
```

应用将在 `http://localhost:3000` 启动。

### 构建生产版本

```bash
yarn build
```

### 运行测试

```bash
yarn test
```

## 配置

区块链连接配置位于 `src/utils/blockchain.ts` 文件中：

```typescript
export const BLOCKCHAIN_CONFIG = {
  rpc: 'http://0.0.0.0:26657',        // RPC 端点
  api: 'http://0.0.0.0:1317',         // REST API 端点
  faucet: 'http://0.0.0.0:4500',      // 水龙头端点
  chainId: 'mychain',                 // 链 ID
  prefix: 'cosmos',                   // 地址前缀
  denom: 'stake',                     // 原生代币名称
  gasPrice: '0.025stake'              // Gas 价格
};
```

根据你的区块链配置调整这些参数。

## 项目结构

```
src/
├── components/           # React 组件
│   ├── WalletManager.tsx      # 钱包管理
│   ├── TransactionManager.tsx # 交易管理
│   ├── BlockchainStatus.tsx   # 区块链状态
│   ├── StakingManager.tsx     # 质押管理
│   └── GovernanceManager.tsx  # 治理管理
├── contexts/            # React Context
│   └── WalletContext.tsx     # 钱包状态管理
├── utils/              # 工具函数
│   └── blockchain.ts         # 区块链交互工具
├── App.tsx             # 主应用组件
├── App.css             # 样式文件
└── index.tsx           # 入口文件
```

## 使用说明

### 1. 创建钱包

1. 打开应用后，点击"钱包管理"标签
2. 点击"创建钱包"按钮
3. 输入钱包名称
4. 系统会生成24个单词的助记词
5. **重要**：请安全保存助记词，它是恢复钱包的唯一方式

### 2. 发送交易

1. 确保已选择一个钱包
2. 切换到"交易管理"标签
3. 输入接收地址、金额和备注（可选）
4. 点击"发送代币"确认交易

### 3. 质押代币

1. 切换到"质押与验证"标签
2. 在委托表单中选择验证者和金额
3. 点击"委托"按钮确认

### 4. 参与治理

1. 切换到"治理"标签
2. 查看当前提案列表
3. 选择要投票的提案和投票选项
4. 点击"投票"按钮参与治理

## 安全注意事项

⚠️ **重要安全提醒**：

1. **助记词安全**：助记词是访问钱包的唯一凭证，请务必安全保存，不要分享给任何人
2. **测试环境**：此应用主要用于测试和开发环境，生产环境使用请谨慎
3. **本地存储**：钱包信息存储在浏览器本地存储中，清除浏览器数据会丢失钱包信息
4. **网络安全**：确保连接到可信任的区块链节点

## 开发说明

### 添加新功能

1. 在 `src/components/` 中创建新的组件
2. 在 `src/utils/blockchain.ts` 中添加相关的区块链交互函数
3. 更新 `App.tsx` 中的路由和导航

### 自定义样式

应用使用纯 CSS 编写样式，主要样式文件为 `src/App.css`。支持响应式设计，兼容移动设备。

### API 集成

当前版本使用模拟数据进行演示。要集成真实的区块链数据，需要：

1. 实现真实的 API 调用替换模拟数据
2. 根据你的链的实际模块调整消息类型
3. 配置正确的链 ID 和地址前缀

## 贡献指南

1. Fork 此项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 许可证

此项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 支持

如果你遇到问题或有建议，请：

1. 查看现有的 [Issues](../../issues)
2. 创建新的 Issue 描述你的问题
3. 提供详细的错误信息和复现步骤

## 致谢

- [CosmJS](https://github.com/cosmos/cosmjs) - Cosmos 生态系统的 JavaScript 客户端
- [Cosmos SDK](https://github.com/cosmos/cosmos-sdk) - 构建区块链应用的框架
- [React](https://reactjs.org/) - 用于构建用户界面的 JavaScript 库

---

**免责声明**：此应用仅供学习和测试使用。在生产环境中使用前，请进行充分的安全审计和测试。
