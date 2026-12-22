import test from 'node:test';
import assert from 'node:assert/strict';
import { configureFileInputForBrowser, isSupportedFile, isWeChatBrowser, shouldRerenderOnResize } from '../src/wechat-compat.js';

test('isWeChatBrowser 正确识别 iOS、Android 和桌面端微信 UserAgent', () => {
    const iosWeChat =
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.48(0x1800302e) NetType/WIFI Language/zh_CN';
    const androidWeChat =
        'Mozilla/5.0 (Linux; Android 13; 22041211AC Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/116.0.0.0 Mobile Safari/537.36 XWEB/1160083 MMWEBSDK/20231105 Mobile MicroMessenger/8.0.44.2502';
    const pcWeChat =
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/107.0.0.0 Safari/537.36 NetType/WIFI MicroMessenger/7.0.20.1781 WindowsWechat(0x63090a13)';
    const chrome =
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36';
    const safari =
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1';

    assert.equal(isWeChatBrowser(iosWeChat), true);
    assert.equal(isWeChatBrowser(androidWeChat), true);
    assert.equal(isWeChatBrowser(pcWeChat), true);
    assert.equal(isWeChatBrowser(chrome), false);
    assert.equal(isWeChatBrowser(safari), false);
    assert.equal(isWeChatBrowser(''), false);
});

test('isSupportedFile 兼容微信中 MIME 为空或 octet-stream 的 PDF 与图片', () => {
    assert.deepEqual(isSupportedFile({ type: 'application/pdf', name: 'exam.pdf' }), {
        supported: true,
        isPdf: true,
        isImage: false
    });
    assert.deepEqual(isSupportedFile({ type: '', name: 'EXAM.PDF' }), {
        supported: true,
        isPdf: true,
        isImage: false
    });
    assert.deepEqual(isSupportedFile({ type: 'application/octet-stream', name: 'sheet.pdf' }), {
        supported: true,
        isPdf: true,
        isImage: false
    });

    assert.deepEqual(isSupportedFile({ type: 'image/png', name: 'page.png' }), {
        supported: true,
        isPdf: false,
        isImage: true
    });
    assert.deepEqual(isSupportedFile({ type: '', name: 'photo.JPG' }), {
        supported: true,
        isPdf: false,
        isImage: true
    });
    assert.deepEqual(isSupportedFile({ type: 'application/octet-stream', name: 'scan.webp' }), {
        supported: true,
        isPdf: false,
        isImage: true
    });

    assert.deepEqual(isSupportedFile({ type: 'text/plain', name: 'notes.txt' }), {
        supported: false,
        isPdf: false,
        isImage: false
    });
    assert.deepEqual(isSupportedFile({ type: 'application/octet-stream', name: 'archive.zip' }), {
        supported: false,
        isPdf: false,
        isImage: false
    });
    assert.deepEqual(isSupportedFile(null), {
        supported: false,
        isPdf: false,
        isImage: false
    });
});

test('shouldRerenderOnResize 在移动端忽略仅高度变化，避免微信滚动条抖动重绘', () => {
    assert.equal(shouldRerenderOnResize(375, 667, 375, 740), false);
    assert.equal(shouldRerenderOnResize(375, 667, 667, 375), true);
    assert.equal(shouldRerenderOnResize(768, 1024, 768, 960), false);

    assert.equal(shouldRerenderOnResize(1280, 800, 1280, 800), false);
    assert.equal(shouldRerenderOnResize(1280, 800, 1280, 720), true);
    assert.equal(shouldRerenderOnResize(1280, 800, 1024, 800), true);
});

test('configureFileInputForBrowser 仅在微信内置浏览器中移除 accept 属性', () => {
    const createMockInput = () => {
        const attrs = new Map([['accept', 'application/pdf,image/*']]);
        return {
            getAttribute: (name) => attrs.get(name),
            removeAttribute: (name) => attrs.delete(name)
        };
    };

    const wechatInput = createMockInput();
    configureFileInputForBrowser(
        wechatInput,
        'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Mobile MicroMessenger/8.0.44'
    );
    assert.equal(wechatInput.getAttribute('accept'), undefined);

    const chromeInput = createMockInput();
    configureFileInputForBrowser(
        chromeInput,
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/123.0.0.0 Safari/537.36'
    );
    assert.equal(chromeInput.getAttribute('accept'), 'application/pdf,image/*');

    assert.doesNotThrow(() => configureFileInputForBrowser(null, 'MicroMessenger/8.0'));
    assert.doesNotThrow(() => configureFileInputForBrowser(undefined, 'MicroMessenger/8.0'));
});
