import { elements } from './dom.js';
import { state } from './state.js';
import { handleFileUpload } from './file-handler.js';
import { changePage, renderCurrentPage } from './viewer.js';
import { toggleSealLine, applySplitToType, applySplitToAll, setColumnCount } from './editor.js';
import { exportPdf } from './exporter.js';
import { selectAllPages, transformPages } from './page-tools.js';
import { configureFileInputForBrowser, disableWeChatFontScaling, isWeChatBrowser, shouldRerenderOnResize } from './wechat-compat.js';

/**
 * 初始化所有事件监听器
 */
function initEventListeners() {
    elements.uploadBtn.addEventListener('click', () => elements.fileInput.click());
    if (elements.changeFileBtn) {
        elements.changeFileBtn.addEventListener('click', () => elements.fileInput.click());
    }
    elements.fileInput.addEventListener('change', handleFileUpload);

    elements.prevPageBtn.addEventListener('click', () => changePage(state.currentPage - 1));
    elements.nextPageBtn.addEventListener('click', () => changePage(state.currentPage + 1));
    elements.selectAllPagesBtn.addEventListener('click', () => selectAllPages(true));
    elements.clearPageSelectionBtn.addEventListener('click', () => selectAllPages(false));
    elements.rotateLeftBtn.addEventListener('click', () => transformPages('rotate-left'));
    elements.rotateRightBtn.addEventListener('click', () => transformPages('rotate-right'));
    elements.flipHorizontalBtn.addEventListener('click', () => transformPages('flip-horizontal'));
    elements.flipVerticalBtn.addEventListener('click', () => transformPages('flip-vertical'));
    elements.resetPageTransformBtn.addEventListener('click', () => transformPages('reset'));

    if (elements.columnCountSelect) {
        elements.columnCountSelect.addEventListener('change', (e) => setColumnCount(e.target.value));
    }
    elements.toggleSealLineBtn.addEventListener('click', toggleSealLine);
    elements.applyToTypeBtn.addEventListener('click', () => applySplitToType());
    elements.applyToAllBtn.addEventListener('click', () => applySplitToAll());
    elements.exportBtn.addEventListener('click', exportPdf);

    // 微信内置浏览器适配：移除 accept 以允许选 PDF、禁止字体缩放、显示引导提示条与导出弹窗关闭逻辑
    configureFileInputForBrowser(elements.fileInput);
    disableWeChatFontScaling();
    if (isWeChatBrowser() && elements.wechatBanner) {
        elements.wechatBanner.classList.remove('hidden');
    }
    if (elements.closeWechatBannerBtn && elements.wechatBanner) {
        elements.closeWechatBannerBtn.addEventListener('click', () => {
            elements.wechatBanner.classList.add('hidden');
        });
    }
    if (elements.closeWechatExportModalBtn && elements.wechatExportModal) {
        elements.closeWechatExportModalBtn.addEventListener('click', () => {
            elements.wechatExportModal.classList.add('hidden');
        });
    }
    if (elements.wechatExportModal) {
        elements.wechatExportModal.addEventListener('click', (e) => {
            if (e.target === elements.wechatExportModal) {
                elements.wechatExportModal.classList.add('hidden');
            }
        });
    }

    window.addEventListener('resize', handleResize);

    // 拖拽事件支持
    const dropZone = elements.canvasContainer;

    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    dropZone.addEventListener('dragenter', highlight, false);
    dropZone.addEventListener('dragover', highlight, false);
    dropZone.addEventListener('dragleave', unhighlight, false);
    dropZone.addEventListener('drop', handleDrop, false);
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function highlight(e) {
    elements.dragOverlay.classList.remove('hidden');
}

function unhighlight(e) {
    if (e.target === elements.dragOverlay) {
        elements.dragOverlay.classList.add('hidden');
    }
}

function handleDrop(e) {
    unhighlight(e);
    elements.dragOverlay.classList.add('hidden');

    const dt = e.dataTransfer;
    const files = dt.files;

    if (files.length > 0) {
        handleFileUpload({ target: { files: files } });
    }
}

/**
 * 处理窗口调整事件，重新渲染当前页面以适应新尺寸
 * 使用防抖，避免拖动窗口时高频触发并发渲染
 */
let resizeTimer = null;
let lastWidth = window.innerWidth;
let lastHeight = window.innerHeight;

function handleResize() {
    const nextWidth = window.innerWidth;
    const nextHeight = window.innerHeight;
    const shouldRerender = shouldRerenderOnResize(lastWidth, lastHeight, nextWidth, nextHeight);
    lastWidth = nextWidth;
    lastHeight = nextHeight;

    if (!shouldRerender) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
        if (state.pdfDoc || state.fileData) {
            renderCurrentPage();
        }
    }, 150);
}

// 启动程序
initEventListeners();
