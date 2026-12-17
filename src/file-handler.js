import * as pdfjsLib from 'pdfjs-dist';
import { version } from 'pdfjs-dist/package.json';
import { state, resetState } from './state.js';
import { elements } from './dom.js';
import { renderThumbnails, renderCurrentPage, updatePageControls } from './viewer.js';

// 设置 PDF.js Worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${version}/build/pdf.worker.min.mjs`;

/**
 * 处理文件上传事件 (Change Event)
 * 支持 PDF 和 图片格式
 */
export async function handleFileUpload(e) {
    if (state.isExporting) return;
    const file = e.target.files[0];
    if (!file) return;

    const isPdf = file.type === 'application/pdf';
    const isImage = file.type.startsWith('image/');
    if (!isPdf && !isImage) {
        alert('不支持的文件格式，请上传 PDF 或图片文件');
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

    if (state.isPdf) {
        const arrayBuffer = await file.arrayBuffer();
        loadPdf(arrayBuffer);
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
    reader.readAsDataURL(file);
}
