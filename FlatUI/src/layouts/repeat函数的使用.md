# `repeat()` 函数详解

`repeat()` 是 grid 中定义轨道时的"批量生成器"，用来避免手写重复的轨道值。它只能用在 `grid-template-columns`、`grid-template-rows`，以及 `grid-template` 简写里，不能单独使用。

## 一、基本语法

```css
repeat(<重复次数>, <轨道模式>)
```

- **第一个参数**：重复次数，可以是整数、`auto-fill`、`auto-fit`。
- **第二个参数**：一个或多个轨道尺寸（用空格分隔），会被整体重复。

```css
/* 等价写法 */
grid-template-columns: 100px 100px 100px;
grid-template-columns: repeat(3, 100px);

/* 一次定义两列为一个模式，重复两次 → 共 4 列 */
grid-template-columns: repeat(2, 100px 1fr);
/* 结果：100px 1fr 100px 1fr */
```

---

## 二、轨道尺寸可以写什么

重复模式里支持所有合法的轨道值：

| 写法 | 说明 |
|---|---|
| `100px`、`5rem` | 固定长度 |
| `25%` | 百分比（相对容器内容宽度） |
| `1fr` | 弹性份数 |
| `minmax(100px, 1fr)` | 尺寸区间，最常用 |
| `min-content` / `max-content` | 内容自适应尺寸 |
| `auto` | 由内容或剩余空间决定 |
| `fit-content(200px)` | 内容不超过 200px 时的收缩尺寸 |
| `subgrid` | 继承父网格（子网格） |

```css
/* 三列等宽 */
grid-template-columns: repeat(3, 1fr);

/* 一列固定 + 一列弹性，重复两次 */
grid-template-columns: repeat(2, 200px 1fr);
```

---

## 三、`auto-fill` 与 `auto-fit`：自适应列数

这是 `repeat()` 最有用的部分：不写死次数，让浏览器按容器宽度自动算能放几列。

```css
grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
```

含义：每列最少 200px、最多占满弹性空间，能放几列放几列。

### 两者区别

| 关键字 | 行为 |
|---|---|
| `auto-fill` | 尽量多填空轨道，即使没有内容也会保留空列位 |
| `auto-fit` | 先按同样规则计算，然后**把空的重复轨道塌缩为 0 宽**，剩余空间分给已有项目 |

直观效果：项目较少时——
- `auto-fill`：项目挤在左侧，右侧留白（空轨道占位）
- `auto-fit`：项目被拉伸铺满整行

```css
/* 项目少时更容易铺满 */
grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
```

> 注意：`auto-fill` / `auto-fit` 必须配合**确定的轨道尺寸**才有意义，通常用 `minmax()`，直接写 `1fr` 会导致列数无法确定（1fr 会无限展开）。

---

## 四、和 `minmax()` 组合（实战核心）

```css
/* 卡片自适应网格：最小 240px，最大等分容器 */
.container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
}
```

这是响应式卡片列表最经典的写法，配合 `auto-fit` 还能让最后一行不留下大块空白：

```css
grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
```

---

## 五、不能"重复两次 repeat"——注意嵌套限制

`repeat()` **不能嵌套**，下面这种写法是无效的：

```css
/* ❌ 错误：repeat 内不能再放 repeat */
grid-template-columns: repeat(2, repeat(2, 1fr));
```

如果是"多个模式各自重复"，要么展开写，要么用不同精确次数分别处理：

```css
/* ✅ 正确：一次定义 4 列 */
grid-template-columns: repeat(4, 1fr);

/* ✅ 正确：固定 + 重复组合，不必套 repeat */
grid-template-columns: 200px repeat(3, 1fr) 100px;
```

---

## 六、一行里可以多次使用 repeat()

`grid-template-columns` 是"轨道列表"，可以在列表里混用多个 `repeat()` 和单个值：

```css
grid-template-columns: 120px repeat(2, 1fr) repeat(3, 80px);
/* = 120px 1fr 1fr 80px 80px 80px */
```

---

## 七、行方向同样适用

```css
/* 等高行，自动撑出隐式行 */
grid-auto-rows: repeat(3, 100px);
grid-template-rows: repeat(4, minmax(80px, auto));
```

配合 `grid-auto-rows: repeat(auto-fill, minmax(80px, auto))` 也常用于"瀑布式等高行"。

---

## 八、常见坑与要点

| 问题 | 说明 |
|---|---|
| `repeat(auto-fill, 1fr)` 无效感 | 1fr 无固定基准，列数无法确定；需 `minmax(长度, 1fr)` |
| 百分比在 `repeat` 中 | 百分比相对容器内容宽度，若加 `gap` 可能溢出，建议用 `fr` 或 `minmax` |
| `repeat()` 只能用在 grid 轨道 | 不能用于 `grid-auto-flow`、`gap` 等属性 |
| `auto-fit` 塌缩后项目被拉伸 | 若不想被拉伸，用 `auto-fill` 或给项目加 `max-width` |
| `repeat(0, ...)` 非法 | 次数必须是正整数或 `auto-fill` / `auto-fit` |

---

## 九、速查总结

```css
/* 固定等分 */
repeat(3, 1fr)

/* 固定 + 弹性混合 */
repeat(2, 150px 1fr)

/* 响应式卡片 */
repeat(auto-fill, minmax(240px, 1fr))

/* 尽可能铺满 */
repeat(auto-fit, minmax(240px, 1fr))

/* 混入单个轨道 */
100px repeat(3, 1fr) auto
```

一句话记忆：**`repeat(次数或自适应关键字, 轨道模式)`，模式内可含 `minmax`/`fr`/长度，不能嵌套，需配合 `minmax` 才能用 `auto-fill`/`auto-fit`。**

需要我把 `auto-fill` 与 `auto-fit` 的实际渲染差异用两个可直接运行的示例代码写出来吗？