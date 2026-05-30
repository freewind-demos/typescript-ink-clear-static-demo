import { Box, Static, Text, render, useInput } from "ink";
import process from "node:process";
import { type FC, useState } from "react";

// 三种可切换的操作按钮
const buttons = ["append", "reset-state", "clear-all"] as const;
type Button = (typeof buttons)[number];

// 每个按钮在未执行前的说明文案
const buttonHints: Record<Button, string> = {
  append: "append → 向 Static 追加一行（正常追加行为）",
  "reset-state": "reset-state → 只清空 items state，Static 已输出不会消失",
  "clear-all": "clear-all → 卸载 Ink + 清屏 + 重新 mount，Static 可被清掉",
};

// 传给 App 的 props：真正清空 Static 时由外部 remount 负责
type AppProps = {
  onClearAll: () => void;
};

const App: FC<AppProps> = ({ onClearAll }) => {
  // Static 绑定的条目列表
  const [items, setItems] = useState(["Line #1", "Line #2"]);
  // 当前选中的按钮索引
  const [selected, setSelected] = useState(0);
  // 下一条 append 的序号
  const [seq, setSeq] = useState(3);
  // 最近一次操作的结果说明
  const [lastResult, setLastResult] = useState<string | null>(null);

  const description = lastResult ?? buttonHints[buttons[selected]!];

  useInput((_, key) => {
    if (key.leftArrow) {
      setLastResult(null);
      setSelected((i) => (i + buttons.length - 1) % buttons.length);
      return;
    }
    if (key.rightArrow) {
      setLastResult(null);
      setSelected((i) => (i + 1) % buttons.length);
      return;
    }
    if (!key.return) return;

    const action: Button = buttons[selected]!;
    if (action === "append") {
      const label = `Line #${seq}`;
      setItems((prev) => [...prev, label]);
      setSeq((n) => n + 1);
      setLastResult(`已 append → Static 新增 "${label}"`);
      return;
    }
    if (action === "reset-state") {
      setItems([]);
      setLastResult("已 reset-state → items=[]，但上方 Static 行仍保留");
      return;
    }
    setLastResult("正在 clear-all → 卸载 Ink、清屏并重新 mount…");
    onClearAll();
  });

  return (
    <>
      <Static items={items}>
        {(label, index) => (
          <Box key={index} marginLeft={1}>
            <Text color="green">
              [{index}] {label}
            </Text>
          </Box>
        )}
      </Static>

      <Box flexDirection="column" marginTop={1} paddingX={1}>
        <Text dimColor>state: [{items.join(", ")}]</Text>
        <Text color="yellow">{description}</Text>
        <Box marginTop={1}>
          {buttons.map((btn, i) => (
            <Box key={btn} marginRight={2}>
              <Text inverse={i === selected} color={i === selected ? "cyan" : undefined}>
                {btn.toUpperCase()}
              </Text>
            </Box>
          ))}
        </Box>
        <Box marginTop={1}>
          <Text dimColor>←/→ 切换，Enter 执行。对比上方 Static 区与下方 state 行。</Text>
        </Box>
      </Box>
    </>
  );
};

// 用 ESC 清屏：Static 内容已写入 stdout，必须手动擦掉旧像素
const clearTerminal = () => {
  process.stdout.write("\x1Bc");
};

// 保存当前 Ink 实例引用，便于 remount
let inkInstance: ReturnType<typeof render> | undefined;

// 真正清空 Static：Ink 内部 fullStaticOutput 只在新建 Ink 实例时归零
const remountApp = () => {
  inkInstance?.unmount();
  inkInstance?.cleanup();
  clearTerminal();
  inkInstance = render(<App onClearAll={remountApp} />);
};

remountApp();
