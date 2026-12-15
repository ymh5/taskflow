# TaskFlow

轻量全栈任务看板与备忘录应用，基于 **TypeScript + Node.js (Express) + Vite** 构建，用于系统演练现代企业级 Git/GitHub 开发与协作流程。

## 技术栈

- **语言**：TypeScript（前后端共享类型定义）
- **后端**：Node.js + Express 5 + 本地 JSON 持久化
- **前端**：Vite + 原生 TypeScript + 现代 CSS
- **工程化（后续阶段逐步接入）**：ESLint、Prettier、Vitest、Husky、Commitlint、GitHub Actions

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器（前端 5173 + 后端 API 3001）
npm run dev

# 3. 类型检查与生产构建
npm run typecheck
npm run build
npm start
```

## 目录结构

```text
├── src/
│   ├── shared/        # 前后端共享 TypeScript 类型
│   ├── server/        # Express API 与数据存储层
│   └── client/        # Vite 前端看板页面
├── .editorconfig      # 跨编辑器代码格式约定
├── .gitignore         # Git 忽略清单
└── tsconfig*.json     # TypeScript 编译配置
```

## 开源协议

[MIT](./LICENSE)
