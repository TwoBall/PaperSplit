import { state, resetState } from './state.js';
import { elements } from './dom.js';
import { renderThumbnails, renderCurrentPage, updatePageControls } from './viewer.js';
import { isSupportedFile } from './wechat-compat.js';

let pdfjsPromise = null;
let fileLoadToken = 0;

/**
 * 按需动态加载 PDF.js Legacy 内核与本地 Worker，避免阻塞首屏交互
 * 加载失败时清空缓存，便于用户重试
 */
async function loadPdfJs() {
    if (!pdfjsPromise) {
        pdfjsPromise = Promise.all([
            import('pdfjs-dist/legacy/build/pdf.mjs'),
            import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')
        ]).then(([pdfjsLib, workerMod]) => {
            const workerUrl = workerMod.default;
            pdfjsLib.GlobalWorkerOptions.workerSrc = typeof window !== 'undefined'
                ? new URL(workerUrl, window.location.href).href
                : workerUrl;
            return pdfjsLib;
        }).catch((error) => {
            pdfjsPromise = null;
            throw error;
        });
    }
    return pdfjsPromise;
}

function showCanvasLoading(message) {
    if (!elements.canvasWrapper) return;
    elements.canvasWrapper.innerHTML = '';
    elements.canvasWrapper.style.width = '';
    elements.canvasWrapper.style.height = '';
    const loadingEl = document.createElement('div');
    loadingEl.className = 'canvas-loading';
    loadingEl.textContent = message;
    elements.canvasWrapper.appendChild(loadingEl);
}

function restoreEmptyState() {
    if (elements.canvasWrapper && elements.emptyState) {
        elements.canvasWrapper.innerHTML = '';
        elements.canvasWrapper.style.width = '';
        elements.canvasWrapper.style.height = '';
        elements.emptyState.style.display = 'flex';
        elements.canvasWrapper.appendChild(elements.emptyState);
    }
    const leftPanel = document.querySelector('.left-panel');
    if (leftPanel) {
        leftPanel.style.display = 'none';
    }
    updatePageControls();
}

/**
 * 处理文件上传事件 (Change Event)
 * 支持 PDF 和 图片格式
 */
export async function handleFileUpload(e) {
    if (state.isExporting) return;
    const input = e && e.target;
    const file = input && input.files && input.files[0];
    if (!file) return;

    const { supported, isPdf } = isSupportedFile(file);
    if (!supported) {
        alert('不支持的文件格式，请上传 PDF 或图片文件');
        if (input && 'value' in input) input.value = '';
        return;
    }

    const myLoadToken = ++fileLoadToken;

    resetState();
    state.fileName = file.name.replace(/\.[^/.]+$/, "");
    state.isPdf = isPdf;

    elements.thumbnailsPanel.innerHTML = '';
    updatePageControls();
    elements.emptyState.style.display = 'none';

    // 显示缩略图面板（之前隐藏的）
    const leftPanel = document.querySelector('.left-panel');
    if (leftPanel) {
        leftPanel.style.display = 'flex';
    }

    // 重置 input 值，确保再次选择同名文件也能触发 change 事件
    if (input && 'value' in input) {
        input.value = '';
    }

    if (state.isPdf) {
        showCanvasLoading('正在解析 PDF，请稍候...');
        try {
            const [arrayBuffer, pdfjsLib] = await Promise.all([
                file.arrayBuffer(),
                loadPdfJs()
            ]);
            if (myLoadToken !== fileLoadToken) return;
            await loadPdf(arrayBuffer, pdfjsLib, myLoadToken);
        } catch (error) {
            if (myLoadToken !== fileLoadToken) return;
            console.error('Error reading PDF file:', error);
            resetState();
            restoreEmptyState();
            alert('读取 PDF 文件失败，请重试或在系统浏览器中打开');
        }
    } else {
        loadImage(file, myLoadToken);
    }
}

/**
 * 加载并解析 PDF 文件
 * @param {ArrayBuffer} arrayBuffer 文件二进制数据
 * @param {Object} pdfjsLib 动态加载的 PDF.js 实例
 * @param {number} myLoadToken 本次加载令牌
 */
async function loadPdf(arrayBuffer, pdfjsLib, myLoadToken) {
    try {
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        const pdfDoc = await loadingTask.promise;
        if (myLoadToken !== fileLoadToken) return;

        state.pdfDoc = pdfDoc;
        state.totalPages = state.pdfDoc.numPages;
        state.currentPage = 1;

        updatePageControls();
        renderThumbnails();
        renderCurrentPage();
    } catch (error) {
        if (myLoadToken !== fileLoadToken) return;
        console.error('Error loading PDF:', error);
        resetState();
        restoreEmptyState();
        alert('无法加载 PDF 文件');
    }
}

/**
 * 加载图片文件 (作为单页文档处理)
 * @param {File} file 图片文件对象
 * @param {number} myLoadToken 本次加载令牌
 */
function loadImage(file, myLoadToken) {
    const reader = new FileReader();
    reader.onload = (e) => {
        if (myLoadToken !== fileLoadToken) return;
        state.fileData = e.target.result;
        state.totalPages = 1;
        state.currentPage = 1;
        state.pdfDoc = null;

        updatePageControls();
        renderThumbnails();
        renderCurrentPage();
    };
    reader.onerror = () => {
        if (myLoadToken !== fileLoadToken) return;
        resetState();
        restoreEmptyState();
        alert('无法读取图片文件');
    };
    reader.readAsDataURL(file);
}
