import { state } from './state.js';
import { elements } from './dom.js';
import { getPageConfig } from './editor.js';
import { renderPageCanvas } from './page-renderer.js';
import { updatePageControls } from './viewer.js';
import { renderIcon } from './icons.js';
import { isWeChatBrowser } from './wechat-compat.js';
import {
    A4_HEIGHT_MM,
    A4_WIDTH_MM,
    buildColumnRanges,
    computeTrimScale,
    detectContentBounds,
    filterValidRanges
} from './split-utils.js';

const EXPORT_SCALE = 2;
const DETECT_SCALE = 0.5;
const DETECT_MAX_IMAGE_SIDE = 900;

let lastWechatBlobUrl = null;
let jspdfPromise = null;

/**
 * 按需动态加载 jsPDF，避免阻塞首屏交互
 * 加载失败时清空缓存，便于用户重试
 */
async function loadJsPdf() {
    if (!jspdfPromise) {
        jspdfPromise = import('jspdf')
            .then((mod) => mod.jsPDF)
            .catch((error) => {
                jspdfPromise = null;
                throw error;
            });
    }
    return jspdfPromise;
}

/**
 * 渲染用于导出的高清、方向已校正 Canvas
 * @param {number} pageIndex 页面索引 (1-based)
 * @returns {Promise<HTMLCanvasElement>}
 */
async function renderSourceCanvas(pageIndex) {
    const { canvas } = await renderPageCanvas(pageIndex, { scale: state.isPdf ? EXPORT_SCALE : 1 });
    return canvas;
}

/**
 * 渲染用于内容边界探测的缩略 Canvas（同样应用页面旋转与翻转）
 * @param {number} pageIndex 页面索引 (1-based)
 * @returns {Promise<{canvas: HTMLCanvasElement, fullWidth: number, fullHeight: number}>}
 */
async function renderDetectionCanvas(pageIndex) {
    if (state.isPdf) {
        const { canvas, width, height } = await renderPageCanvas(pageIndex, { scale: DETECT_SCALE });
        return {
            canvas,
            fullWidth: Math.max(1, Math.round(width * EXPORT_SCALE)),
            fullHeight: Math.max(1, Math.round(height * EXPORT_SCALE))
        };
    }

    const { canvas, width, height } = await renderPageCanvas(pageIndex, {
        scale: 1,
        maxWidth: DETECT_MAX_IMAGE_SIDE,
        maxHeight: DETECT_MAX_IMAGE_SIDE
    });
    return { canvas, fullWidth: width, fullHeight: height };
}

/**
 * 扫描全文档，计算每页每片的内容边界与统一缩放比例
 * 统一比例保证所有输出页字号一致，保留打印安全留白且只裁白边、不变形
 * @returns {Promise<null|{scale: number, pages: Object}>}
 */
async function buildTrimPlan() {
    const pages = {};
    let maxContentWidth = 0;
    let maxContentHeight = 0;

    for (let i = 1; i <= state.totalPages; i++) {
        const config = getPageConfig(i);
        const ranges = filterValidRanges(buildColumnRanges(config.splits, config.sealLine));
        const { canvas, fullWidth, fullHeight } = await renderDetectionCanvas(i);
        const width = canvas.width;
        const height = canvas.height;
        const data = canvas.getContext('2d').getImageData(0, 0, width, height).data;

        pages[i] = ranges.map(([start, end]) => {
            const bbox = detectContentBounds(data, width, height, start, end);
            if (bbox) {
                maxContentWidth = Math.max(maxContentWidth, (bbox.x1 - bbox.x0) * fullWidth);
                maxContentHeight = Math.max(maxContentHeight, (bbox.y1 - bbox.y0) * fullHeight);
            }
            return { start, end, bbox };
        });
    }

    const scale = computeTrimScale(maxContentWidth, maxContentHeight);
    if (!scale) return null;

    return { pages, scale };
}

/**
 * 导出处理后的 PDF
 * 遍历每一页，根据切割线、密封线和页面方向裁剪，每页生成指定尺寸的 PDF 页面
 */
export async function exportPdf() {
    if (state.isExporting || (!state.pdfDoc && !state.fileData)) return;

    state.isExporting = true;
    updatePageControls();
    elements.exportBtn.disabled = true;
    elements.exportBtn.textContent = '生成中...';

    // 导出适配模式：'a4-fit'(等比留白) | 'a4-trim'(去白边等比放大)
    // | 'a4-fill'(拉伸填满) | 'wysiwyg'(原始裁剪尺寸)
    const fit = elements.exportFitSelect ? elements.exportFitSelect.value : 'a4-fit';

    try {
        // 并行按需加载 jsPDF，避免与首页渲染/去白边扫描串行等待
        const jsPdfPromise = loadJsPdf();

        // 延迟创建：首页尺寸需贴合第一片裁剪区域 (所见即所得)
        let doc = null;

        // 去白边模式需要先扫描全文，得到统一缩放比例
        const trimPlan = fit === 'a4-trim' ? await buildTrimPlan() : null;
        const useTrim = fit === 'a4-trim' && Boolean(trimPlan);

        // 遍历所有原始页面
        for (let i = 1; i <= state.totalPages; i++) {
            const config = getPageConfig(i);

            // 1. 根据密封线确定有效区域 [lo, hi]
            // 2. 保留区域内的切割线把页面分成 N 个切片并过滤极窄切片
            const ranges = filterValidRanges(buildColumnRanges(config.splits, config.sealLine));

            // 渲染高清 Canvas (2倍缩放以保证清晰度)，并应用页面方向设置
            const sourceCanvas = await renderSourceCanvas(i);

            // 去白边模式：每片使用探测到的内容边界；若某片为空白页则回退为整片等比留白，避免缺页
            const sliceJobs = useTrim
                ? (trimPlan.pages[i] || []).map(({ start, end, bbox }) => (bbox
                    ? {
                        sx: sourceCanvas.width * bbox.x0,
                        sy: sourceCanvas.height * bbox.y0,
                        sWidth: sourceCanvas.width * (bbox.x1 - bbox.x0),
                        sHeight: sourceCanvas.height * (bbox.y1 - bbox.y0),
                        mode: 'a4-trim'
                    }
                    : {
                        sx: sourceCanvas.width * start,
                        sy: 0,
                        sWidth: sourceCanvas.width * (end - start),
                        sHeight: sourceCanvas.height,
                        mode: 'a4-fit'
                    }))
                : ranges.map(([start, end]) => ({
                    sx: sourceCanvas.width * start,
                    sy: 0,
                    sWidth: sourceCanvas.width * (end - start),
                    sHeight: sourceCanvas.height,
                    mode: fit
                }));

            // 执行切割
            for (const job of sliceJobs) {
                const { sx, sy, sWidth, sHeight, mode } = job;

                // 忽略过小的切片
                if (sWidth <= 1 || sHeight <= 1) continue;

                // 创建切片 Canvas（先填充白底，防止透明 PNG 转 JPEG 后出现黑底）
                const sliceCanvas = document.createElement('canvas');
                sliceCanvas.width = Math.max(1, Math.round(sWidth));
                sliceCanvas.height = Math.max(1, Math.round(sHeight));
                const sliceCtx = sliceCanvas.getContext('2d');
                sliceCtx.fillStyle = '#ffffff';
                sliceCtx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
                sliceCtx.drawImage(sourceCanvas, sx, sy, sWidth, sHeight, 0, 0, sliceCanvas.width, sliceCanvas.height);

                const imgData = sliceCanvas.toDataURL('image/jpeg', 0.95);

                // 根据导出适配模式确定页面尺寸与图片绘制区域
                let pageWidth, pageHeight, orientation;
                let drawX, drawY, drawW, drawH;

                if (mode === 'a4-trim') {
                    // 去白边等比：所有切片使用统一比例，不变形，内容居中到 A4（带安全打印留白）
                    pageWidth = A4_WIDTH_MM; pageHeight = A4_HEIGHT_MM; orientation = 'portrait';
                    drawW = sWidth * trimPlan.scale;
                    drawH = sHeight * trimPlan.scale;
                    drawX = (A4_WIDTH_MM - drawW) / 2;
                    drawY = (A4_HEIGHT_MM - drawH) / 2;
                } else if (mode === 'wysiwyg') {
                    // 所见即所得：页面尺寸 = 裁剪区域，图片铺满整页（无白边、不变形）。
                    // 高度锁定 297mm，宽度按裁剪比例。标准 A3 对半切正好得到 210×297 的 A4。
                    pageHeight = A4_HEIGHT_MM;
                    pageWidth = pageHeight * (sWidth / sHeight);
                    orientation = pageWidth > pageHeight ? 'landscape' : 'portrait';
                    drawX = 0; drawY = 0; drawW = pageWidth; drawH = pageHeight;
                } else {
                    // 标准 A4 纵向 (210×297mm)
                    pageWidth = A4_WIDTH_MM; pageHeight = A4_HEIGHT_MM; orientation = 'portrait';
                    if (mode === 'a4-fill') {
                        // 拉伸填满：图片铺满整页，非 A4 比例时会拉伸变形
                        drawX = 0; drawY = 0; drawW = A4_WIDTH_MM; drawH = A4_HEIGHT_MM;
                    } else {
                        // 等比留白 (a4-fit)：保持裁剪比例缩放并居中，切偏时四周留白、不变形
                        const sliceAspect = sWidth / sHeight;
                        const a4Aspect = A4_WIDTH_MM / A4_HEIGHT_MM;
                        if (sliceAspect > a4Aspect) {
                            drawW = A4_WIDTH_MM; drawH = A4_WIDTH_MM / sliceAspect;
                        } else {
                            drawH = A4_HEIGHT_MM; drawW = A4_HEIGHT_MM * sliceAspect;
                        }
                        drawX = (A4_WIDTH_MM - drawW) / 2;
                        drawY = (A4_HEIGHT_MM - drawH) / 2;
                    }
                }

                if (!doc) {
                    const JsPDF = await jsPdfPromise;
                    doc = new JsPDF({ unit: 'mm', orientation, format: [pageWidth, pageHeight] });
                } else {
                    doc.addPage([pageWidth, pageHeight], orientation);
                }

                doc.addImage(imgData, 'JPEG', drawX, drawY, drawW, drawH);
            }
        }

        if (!doc) {
            alert('没有可导出的内容');
            return;
        }
        const outputFileName = `${state.fileName}(A4).pdf`;
        if (isWeChatBrowser() && elements.wechatExportModal && elements.wechatPreviewLink) {
            const blob = doc.output('blob');
            if (lastWechatBlobUrl) {
                URL.revokeObjectURL(lastWechatBlobUrl);
            }
            const url = URL.createObjectURL(blob);
            lastWechatBlobUrl = url;
            if (elements.wechatExportFileName) {
                elements.wechatExportFileName.textContent = outputFileName;
            }
            elements.wechatPreviewLink.href = url;
            elements.wechatPreviewLink.download = outputFileName;
            elements.wechatExportModal.classList.remove('hidden');
            try {
                doc.save(outputFileName);
            } catch {
                // 微信内置浏览器拦截直接下载时仍可通过弹窗引导用户预览/外链打开
            }
        } else {
            doc.save(outputFileName);
        }

    } catch (e) {
        console.error(e);
        alert('导出失败: ' + e.message);
    } finally {
        state.isExporting = false;
        updatePageControls();
        elements.exportBtn.innerHTML = `${renderIcon('save_alt')} <span>导出为 PDF (A4)</span>`;
    }
}
