<div align="center">
  <img src="public/favicon.png" alt="PaperSplit Logo" width="120" height="120">
  <h1>PaperSplit</h1>
</div>

**[English](#english) | [中文指南](#中文)**

<div id="english"></div>

## 📖 English

**PaperSplit** is a lightweight, privacy-focused web tool designed to split **A3 exam papers or documents into A4 format**. It runs entirely in your browser, ensuring your data remains private and secure.

### ✨ Key Features

*   **Smart Import**: Supports drag-and-drop for A3 PDFs or images (JPG/PNG).
*   **Page Orientation**: Rotate pages left/right in 90° steps, flip horizontally/vertically, or restore the original orientation. Use thumbnail checkboxes or Select All for batch adjustments. Preview, thumbnails, and exports share the same orientation; exporting keeps all pages.
*   **Visual Splitting**: Supports two- or three-column layouts, with draggable red splitter lines to adjust each cut position.
*   **Seal Line Removal**:
    *   Dedicated "Remove Seal Line" mode.
    *   **Smart Detection**: Odd pages default to left, even pages default to right.
    *   Adjustable seal area that is automatically cropped during export.
*   **Batch Application**:
    *   **Apply to Same Type**: One-click apply settings to all Odd or all Even pages.
    *   **Apply to All**: Apply current configuration to every page.
*   **HD Export**: Generates high-quality A4 PDF documents using `jsPDF`, with selectable page-fit modes (standard A4 with margins, auto-trim uniform scaling, stretch-to-fill, or original crop size).
*   **Responsive & WeChat Ready**: Works smoothly on PC, mobile, and WeChat's built-in browser — zero external font/CDN dependencies, locally bundled PDF.js legacy worker, and in-app export guidance.

### 🚀 Quick Start

#### 1. Install Dependencies
This project uses `npm` for dependency management.
```bash
npm install
```

#### 2. Start Development Server
```bash
npm run dev
```
Open the local URL shown in the terminal (usually `http://localhost:5173`).

#### 3. How to Use
1.  **Import**: Click "Select File" or drag your file into the workspace.
2.  **Adjust**:
    *   Correct the page orientation first if needed. With no pages checked, orientation tools affect the current page; check thumbnails to adjust multiple pages.
    *   Choose **two or three columns**, then move the **Red Lines** to set each cut position.
    *   Click "**Remove Seal Line**" to add a cut-off area if needed (draggable).
3.  **Batch**: Use "Same Type" or "All Pages" buttons to apply your settings to other pages.
4.  **Export**: Click "Export as PDF (A4)" to download your processed file.

---

<div id="中文"></div>

## 🇨🇳 中文指南

**PaperSplit** (原 PDF Edit) 是一个基于 Web 的轻量级工具，专为将 **A3 格式的试卷或文档拆分为 A4 格式**而设计。它完全在浏览器端运行，确保数据隐私安全。

### ✨ 核心功能

*   **智能导入**：支持拖拽上传 A3 PDF 文件或图片（JPG/PNG）。
*   **页面方向**：支持左转 / 右转 90°、水平 / 垂直翻转和恢复原始方向。可通过缩略图勾选或全选批量调整；预览、缩略图和导出方向一致，导出保留全部页面。
*   **可视化分割**：支持两栏 / 三栏版面，每条红色分割线均可拖动调整切割位置。
*   **密封线处理**：
    *   支持“去除密封线”模式。
    *   **智能识别**：奇数页默认在左侧，偶数页默认在右侧。
    *   可拖动调整密封线范围，导出时自动裁切该区域。
*   **批量应用**：
    *   **同类页**：一键应用当前配置到所有奇数页或所有偶数页。
    *   **所有页**：一键应用到文档所有页面。
*   **高清导出**：基于 `jsPDF` 生成高质量的 A4 PDF 文档，并可选择导出尺寸适配方式（标准A4等比留白 / 去白边等比放大 / 拉伸填满 / 原始裁剪尺寸）。
*   **响应式与微信兼容**：适配 PC、移动端及微信内置浏览器——零外链图标字体、本地打包 PDF.js legacy worker、防字体缩放并提供微信内导出引导。

### 🚀 快速开始

#### 1. 安装依赖
```bash
npm install
```

#### 2. 启动开发服务器
```bash
npm run dev
```
启动后，访问终端显示的本地地址（通常是 `http://localhost:5173`）。

#### 3. 使用流程
1.  **导入**：点击“选择文件”或直接拖拽文件到工作区。
2.  **调整**：
    *   先校正页面方向（可选）：未勾选时调整当前页；勾选左侧缩略图后可批量旋转或翻转。
    *   选择**两栏 / 三栏**，再移动红色**分割线**确定各栏分页界限。
    *   若有密封线需要去除，点击“去除密封线”，调整灰色虚线区域。
3.  **批量**：调整好一页后，点击“同类页”或“所有页”将配置应用到其他页面。
4.  **导出**：点击底部的“导出为 PDF (A4)”，文件将自动下载。

---

## �️ Tech Stack / 技术栈

*   **Core**: Native JavaScript (ES6 Modules)
*   **PDF Processing**: `pdfjs-dist` (Rendering), `jspdf` (Generation)
*   **Styling**: CSS3 (Flexbox/Grid), Inline SVG Icons, System Font Stack
*   **Build**: Vite

## �📂 Project Structure / 项目结构

```
/
├── index.html          # Entry HTML
├── style.css           # Global Styles
├── vite.config.js      # Vite Configuration
├── src/                # Source Code
│   ├── main.js         # Entry Point
│   ├── state.js        # State Management
│   ├── dom.js          # DOM Elements
│   ├── file-handler.js # File Upload & Processing
│   ├── page-renderer.js # Orientation & Canvas Rendering
│   ├── page-tools.js   # Page Selection & Transform Actions
│   ├── viewer.js       # Canvas & Thumbnail Rendering
│   ├── editor.js       # Split/Seal Line Logic
│   ├── split-utils.js  # Column Split/Slice & Auto-Trim Math
│   ├── icons.js        # Inline SVG Icon Helpers
│   ├── wechat-compat.js # WeChat Browser Detection & Compatibility
│   └── exporter.js     # PDF Export Logic
├── tests/              # Unit Tests
└── DEPLOY.md           # Deployment Guide
```

## 📄 License



MIT License

## 📅 Changelog / 更新日志

### 2026-12-22 (WeChat Built-in Browser Compatibility & Layout Fixes / 微信内置浏览器兼容与显示修复)
- **Zero External Fonts/CDNs**: Replaced Google Fonts and Material Icons external links with inline SVGs (`src/icons.js`) and a system font stack, preventing slow loads, blank screens, and raw English icon text inside WeChat. 移除 Google Fonts 与 Material Icons 外链，改为内联 SVG 图标（`src/icons.js`）与系统字体栈，解决微信内置浏览器加载慢、白屏及图标退化为英文原词的问题。
- **Bundled Legacy PDF.js Worker & HiDPI Preview**: Switched to `pdfjs-dist/legacy/build/pdf.mjs` with a locally bundled worker (no `unpkg.com` dependency), added build target `['es2020', 'chrome87', 'safari14']`, and enabled DPR-aware preview rendering (capped at 2x / 4096 px max side). 切换至 `pdfjs-dist/legacy` 并本地打包 worker（不再依赖 `unpkg.com`），构建目标设为 `['es2020', 'chrome87', 'safari14']`，预览画布支持按 `devicePixelRatio` 清晰渲染（上限 2x / 单边 4096px）。
- **Mobile & WeChat WebView Layout**: Fixed `.split-line.split` z-index stacking below the header and sticky footer, disabled WeChat font scaling via `WeixinJSBridge` and `-webkit-text-size-adjust`, added `-webkit-appearance: none` and mobile `16px` select text (prevents iOS auto-zoom), forced text presentation (`\2194\FE0E`) on drag handles, handled `touchcancel`, ignored mobile height-only resize jitter, added `safe-area-inset-bottom` with a compact single-row sticky footer (`108px` on `375px` mobile), and added desktop right-panel bottom spacing (`32px`). 修复分割线层级遮挡顶栏/底栏、禁用微信字体缩放、修复 iOS 下拉框双箭头与聚焦自动放大、拖拽手柄防 Emoji 化、补齐 `touchcancel`、忽略移动端仅高度变化导致的重绘闪烁、适配底部安全区并将移动端吸底栏紧凑化（`375px` 下高度 `108px`），同时补充桌面端右侧面板底部留白。
- **WeChat File Picker & Export Guidance**: Automatically removes the file input's `accept` attribute inside WeChat so the system file picker allows selecting PDFs (with JS MIME/extension fallback in `src/wechat-compat.js`), adds a dismissible WeChat notice banner, and adds an export preview/open-in-browser modal when exporting inside WeChat. 微信内自动移除文件输入框的 `accept` 属性以便拉起系统文件管理器选择 PDF（并由 `src/wechat-compat.js` 做 MIME/扩展名兜底校验），同时新增可关闭的微信提示条及导出预览/外部浏览器打开引导弹窗。
- **On-Demand Lazy Loading**: Dynamically loaded `pdfjs-dist` (when selecting a PDF) and `jspdf` (when exporting), cutting initial JS so upload buttons become interactive immediately on slow mobile/WeChat networks. 将 `pdfjs-dist`（选择 PDF 时）与 `jspdf`（点击导出时）改为按需动态加载，大幅缩减首屏 JS 体积，解决弱网环境下按钮已显示但暂无法点击的问题。

### 2026-12-17 (Page Orientation, Three-Column Support & Auto-Trim / 页面方向、三栏支持与去白边放大)
- **Page Orientation**: Added per-page 90° left/right rotation, horizontal/vertical flipping, reset, and thumbnail checkbox batch selection; preview, thumbnails, and export (including auto-trim boundary detection) share the exact same transformed coordinates. 新增单页与批量 90° 旋转、水平/垂直翻转与恢复原始方向，预览、缩略图及导出（含去白边边界检测）保持方向完全一致。
- **Multi-Column Splitting**: Added a column-count selector (two or three columns) with draggable, neighbor-clamped split lines and sliver filtering. 新增两栏 / 三栏选择，每条分割线可独立拖动且不会越过相邻分割线或产生极窄切片。
- **Auto-Trim Uniform Scaling**: Added an "标准 A4（去白边等比放大）" export mode that detects per-slice content bounds (handling transparent PNGs properly), preserves blank slices without dropping pages, keeps a 6 mm print-safe margin, and scales all pages uniformly without distortion. 新增“去白边等比放大”导出模式，兼容透明背景、保留空白页防止缺页并预留 6mm 打印安全边距，全文档统一比例缩放不变形。

### 2026-06-20 (Export Fit Modes / 导出尺寸适配)
- **Selectable Export Fit**: Added an "导出尺寸" selector with three modes — **Standard A4 (fit, with margins)** [default], **Standard A4 (stretch to fill)**, and **Original crop size (WYSIWYG)**. Dragging the split line off-center no longer forces non-A4 pages unless you choose WYSIWYG. 新增"导出尺寸"选择器：标准A4等比留白(默认)、标准A4拉伸填满、原始裁剪尺寸；切割线偏离中心也能稳定输出标准 A4。

### 2026-06-20 (Bug Fixes / 问题修复)
- **Render Race Fix**: `renderCurrentPage` now uses a render token to discard stale concurrent renders, and the window-resize handler is debounced (150ms) — no more duplicate canvases / overlapping guide lines when resizing or switching pages quickly. 修复窗口缩放、快速翻页时画布与辅助线重影的问题。
- **Unsupported File Handling**: File type is now validated *before* enabling controls; unknown formats show an alert and abort instead of leaving the UI half-enabled. `resetState` now also resets `isPdf`. 上传不支持的文件类型不再留下"半启用"状态。
- **Seal Line Symmetry**: Even-page default seal position corrected from `0.8` to `0.85`, symmetric with the odd-page `0.15`. 修正偶数页默认密封线位置，与奇数页对称。
- **Export Geometry**: Seal direction is now driven by `seal.type` (not its position relative to the split line), and the split point is clamped into the kept region — dragging a seal line across the split line can no longer leak the sealed area or produce inverted slices. 导出时密封方向由语义决定并钳制分割点，杜绝密封区外泄与反向切片。

### 2025-12-13 (Evening Update)
- **Bug Fix**: Fixed seal line drag jumping issue using delta-based calculation.
- **UX Improvement**: Auto-hide left thumbnail panel when no file is uploaded.
- **Config Adjustment**: Optimized default seal line position to 0.15/0.85 for better accuracy.

### 2025-12-13
- **Mobile Support**: Added touch event support for smooth split-line dragging on mobile devices.
- **UI Redesign**: Replaced split-line dots with an arrow handle (`↔`) for better visibility and usability.
- **Style Optimization**: Refactored `style.css` with cleaner structure and removed redundant code.
- **Branding**: Updated project icon and header logo.

