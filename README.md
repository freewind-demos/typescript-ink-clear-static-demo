# typescript-ink-clear-static-demo

## 简介

演示 Ink `<Static>` 的「只能追加、不能改删」特性，以及**如何把整块 Static 区域清掉**。

结论先说：**改 `items`、调 `instance.clear()` 都清不掉已输出的 Static**；可行做法是 **unmount → 从 instances 注销 → 清终端 → 重新 `render()`**。

## 快速开始

### 环境要求

- Node.js 18+
- pnpm

### 运行

```bash
pnpm install
pnpm start
```

## 操作

- `←` / `→`：在 Append / Reset-State / Clear-All 间切换
- `Enter`：执行当前按钮

默认 Static 两行：`Line #1`、`Line #2`

## 布局

```
[Static 区域 — 写入 stdout 后不可原地修改]
  [0] Line #1
  [1] Line #2

[动态区域 — 随 state 更新]
  state: [Line #1, Line #2]
  最近一次操作说明
  APPEND   RESET-STATE   CLEAR-ALL
```

## 预期行为

**append**

- `items` 多一项
- Static 区出现新行

**reset-state（失败示范）**

- `items` 变为 `[]`，下方 `state:` 已空
- 上方 Static 行**仍然留在终端**，不会消失

**clear-all（可行方案）**

- 卸载当前 Ink 实例并清屏
- 重新 mount 后 Static 区空白，可从零再 append

## 教程

### 为什么 Static 不能改？

Ink 的 `<Static>` 会把已渲染行追加写入 `stdout`，并在 Ink 实例里累积 `fullStaticOutput`。组件内部用 `index` 记住「已经输出过多少条」，之后只渲染新增部分。因此：

- 改数组元素 → 已输出行不变
- 删数组元素 → 已输出行不消失
- 把数组清空 → 只是不再追加，**不会擦掉旧行**

### 为什么 `instance.clear()` 也不行？

`render()` 返回的 `clear()` 只清动态区（log-update 覆盖的那一块），**不会重置 Static 累积区**。

### 正确清空方式

Static 绑定在 Ink 实例生命周期上。要整块清掉，需要：

1. `unmount()` 结束当前 Ink app
2. `cleanup()` 从 `instances` Map 移除实例（否则下次 `render()` 会复用旧实例，`fullStaticOutput` 仍在）
3. 向终端写清屏序列（Static 已写入 stdout，必须手动擦掉）
4. 再次 `render(<App />)` 挂载全新实例

关键代码在 `index.tsx` 的 `remountApp()`。

## 注意事项

- 本 demo 面向交互式 TTY；在非 TTY / CI 里表现可能不同
- `clear-all` 会重置整个界面（含动态区），不是只删 Static 某几行
- Ink 没有官方「只清 Static、保留动态区」的一行 API；若只要局部日志滚动，通常别用 Static，或拆成多段 session
