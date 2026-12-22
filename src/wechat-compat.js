const PDF_EXT_RE = /\.pdf$/i;
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif|bmp)$/i;

/**
 * 判断当前是否为微信内置浏览器
 * @param {string} [ua]
 * @returns {boolean}
 */
export function isWeChatBrowser(ua = typeof navigator !== 'undefined' ? navigator.userAgent : '') {
    return /MicroMessenger/i.test(String(ua || ''));
}

/**
 * 判断文件是否为受支持的 PDF 或图片
 * Android 微信 WebView 中 file.type 可能为空或 application/octet-stream，因此同时按扩展名兜底
 * @param {{ type?: string, name?: string } | null | undefined} file
 * @returns {{ supported: boolean, isPdf: boolean, isImage: boolean }}
 */
export function isSupportedFile(file) {
    if (!file) {
        return { supported: false, isPdf: false, isImage: false };
    }
    const type = String(file.type || '').toLowerCase();
    const name = String(file.name || '');

    const isPdf = type === 'application/pdf' || PDF_EXT_RE.test(name);
    const isImage = type.startsWith('image/') || IMAGE_EXT_RE.test(name);
    return { supported: isPdf || isImage, isPdf, isImage };
}

/**
 * 判断窗口尺寸变化是否需要重绘当前页 Canvas
 * 移动端（含微信）上下滚动时地址栏/底栏收起会触发仅高度变化，忽略以避免闪烁和重绘抖动
 * @param {number} prevWidth
 * @param {number} prevHeight
 * @param {number} nextWidth
 * @param {number} nextHeight
 * @param {number} [mobileBreakpoint=768]
 * @returns {boolean}
 */
export function shouldRerenderOnResize(prevWidth, prevHeight, nextWidth, nextHeight, mobileBreakpoint = 768) {
    if (nextWidth <= mobileBreakpoint) {
        return nextWidth !== prevWidth;
    }
    return nextWidth !== prevWidth || nextHeight !== prevHeight;
}

/**
 * 在微信内置浏览器中移除文件输入框的 accept 属性
 * Android 微信对混合 accept="application/pdf,image/*" 会强制走拍照/相册而屏蔽 PDF，
 * 移除 accept 后可正常拉起系统文件管理器，再由 isSupportedFile() 校验文件类型
 * @param {{ removeAttribute?: (name: string) => void } | null | undefined} inputEl
 * @param {string} [ua]
 */
export function configureFileInputForBrowser(inputEl, ua) {
    if (!inputEl || typeof inputEl.removeAttribute !== 'function') return;
    if (isWeChatBrowser(ua)) {
        inputEl.removeAttribute('accept');
    }
}

/**
 * 禁用微信内置浏览器字体缩放（防止关怀模式/大字体设置撑坏布局）
 */
export function disableWeChatFontScaling() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const handleFontSize = () => {
        const bridge = window.WeixinJSBridge;
        if (!bridge || typeof bridge.invoke !== 'function') return;
        try {
            bridge.invoke('setFontSizeCallback', { fontSize: 0 });
            if (typeof bridge.on === 'function') {
                bridge.on('menu:setfont', () => {
                    bridge.invoke('setFontSizeCallback', { fontSize: 0 });
                });
            }
        } catch {
            // 非微信环境或旧版 Bridge 忽略异常
        }
    };

    if (window.WeixinJSBridge && typeof window.WeixinJSBridge.invoke === 'function') {
        handleFontSize();
    } else {
        document.addEventListener('WeixinJSBridgeReady', handleFontSize, false);
    }
}
