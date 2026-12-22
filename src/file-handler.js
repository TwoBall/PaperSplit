import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { state, resetState } from './state.js';
import { elements } from './dom.js';
import { renderThumbnails, renderCurrentPage, updatePageControls } from './viewer.js';
import { isSupportedFile } from './wechat-compat.js';

// 使用本地打包的 Legacy Worker，避免国内微信内置浏览器无法访问 unpkg CDN
pdfjsLib.GlobalWorkerOptions.workerSrc = typeof window !== 'undefined'
    ? new URL(pdfWorkerUrl, window.location.href).href
    : pdfWorkerUrl;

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
        try {
            const arrayBuffer = await file.arrayBuffer();
            await loadPdf(arrayBuffer);
        } catch (error) {
            console.error('Error reading PDF file:', error);
            resetState();
            restoreEmptyState();
            alert('读取 PDF 文件失败，请重试或在系统浏览器中打开');
        }
    } else {
        loadImage(file);
    }
}

/**
 * 加载并解析 PDF 文件
 * @param {ArrayBuffer} arrayBuffer 文件二进制数据
 */
async function loadPdf(arrayBuffer) {
    try {
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
        state.pdfDoc = await loadingTask.promise;
        state.totalPages = state.pdfDoc.numPages;
        state.currentPage = 1;

        updatePageControls();
        renderThumbnails();
        renderCurrentPage();
    } catch (error) {
        console.error('Error loading PDF:', error);
        resetState();
        restoreEmptyState();
        alert('无法加载 PDF 文件');
    }
}

/**
 * 加载图片文件 (作为单页文档处理)
 * @param {File} file 图片文件对象
 */
function loadImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
        state.fileData = e.target.result;
        state.totalPages = 1;
        state.currentPage = 1;
        state.pdfDoc = null;

        updatePageControls();
        renderThumbnails();
        renderCurrentPage();
    };
    reader.onerror = () => {
        resetState();
        restoreEmptyState();
        alert('无法读取图片文件');
    };
    reader.readAsDataURL(file);
}
