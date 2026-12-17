import test from 'node:test';
import assert from 'node:assert/strict';
import {
    A4_HEIGHT_MM,
    A4_TRIM_MARGIN_MM,
    A4_WIDTH_MM,
    buildColumnRanges,
    computeTrimScale,
    detectContentBounds,
    filterValidRanges,
    getDefaultSplits
} from '../src/split-utils.js';

function createPixelBuffer(width, height, fill = [255, 255, 255, 255]) {
    const data = new Uint8ClampedArray(width * height * 4);
    for (let i = 0; i < data.length; i += 4) {
        data[i] = fill[0];
        data[i + 1] = fill[1];
        data[i + 2] = fill[2];
        data[i + 3] = fill[3];
    }
    return data;
}

function paintRect(data, width, x0, y0, x1, y1, color = [0, 0, 0, 255]) {
    for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
            const idx = (y * width + x) * 4;
            data[idx] = color[0];
            data[idx + 1] = color[1];
            data[idx + 2] = color[2];
            data[idx + 3] = color[3];
        }
    }
}

test('getDefaultSplits 返回两栏和三栏的均分切割位置', () => {
    assert.deepEqual(getDefaultSplits(2), [0.5]);
    const three = getDefaultSplits(3);
    assert.equal(three.length, 2);
    assert.ok(Math.abs(three[0] - 1 / 3) < 1e-12);
    assert.ok(Math.abs(three[1] - 2 / 3) < 1e-12);
});

test('buildColumnRanges 与 filterValidRanges 正确处理两栏、三栏与密封线', () => {
    assert.deepEqual(buildColumnRanges([0.5], null), [[0, 0.5], [0.5, 1]]);
    assert.deepEqual(buildColumnRanges([0.33, 0.66], null), [[0, 0.33], [0.33, 0.66], [0.66, 1]]);

    // 正常左侧/右侧密封线
    assert.deepEqual(
        buildColumnRanges([0.4, 0.7], { x: 0.15, type: 'left' }),
        [[0.15, 0.4], [0.4, 0.7], [0.7, 1]]
    );
    assert.deepEqual(
        buildColumnRanges([0.3, 0.6], { x: 0.85, type: 'right' }),
        [[0, 0.3], [0.3, 0.6], [0.6, 0.85]]
    );

    // 密封线拖过第一条切割线：左侧密封丢弃 [0, 0.4]，只保留后面的切割线
    assert.deepEqual(
        buildColumnRanges([0.3, 0.65], { x: 0.4, type: 'left' }),
        [[0.4, 0.65], [0.65, 1]]
    );

    // 异常密封线位置回退为整页
    assert.deepEqual(
        buildColumnRanges([0.5], { x: 0.995, type: 'left' }),
        [[0, 0.5], [0.5, 1]]
    );

    // 密封线紧贴切割线产生 <= 1% 的极窄切片时过滤掉
    const filtered = filterValidRanges(buildColumnRanges([0.155, 0.6], { x: 0.15, type: 'left' }));
    assert.deepEqual(filtered, [[0.155, 0.6], [0.6, 1]]);
});

test('detectContentBounds 可准确裁剪切片内文字并忽略噪点、空白与极窄切片', () => {
    const width = 200;
    const height = 200;
    const data = createPixelBuffer(width, height);

    // 在左半边 [0, 0.5] 内绘制一块内容区域 [20..80, 40..160]
    paintRect(data, width, 20, 40, 80, 160, [20, 20, 20, 255]);
    // 在左半边角落放一个 1px 孤立扫描噪点，应被密度阈值过滤
    paintRect(data, width, 5, 5, 6, 6, [0, 0, 0, 255]);

    const bounds = detectContentBounds(data, width, height, 0, 0.5);
    assert.ok(bounds);
    assert.ok(bounds.x0 >= 0 && bounds.x0 <= 20 / width);
    assert.ok(bounds.x1 <= 0.5 && bounds.x1 >= 80 / width);
    assert.ok(bounds.y0 <= 40 / height && bounds.y1 >= 160 / height);

    // 右半边 [0.5, 1] 为纯白空白
    assert.equal(detectContentBounds(data, width, height, 0.5, 1), null);
    // 过窄或越界切片
    assert.equal(detectContentBounds(data, width, height, 0.5, 0.501), null);
    assert.equal(detectContentBounds(data, width, height, 1, 1), null);
});

test('detectContentBounds 将透明 PNG 透明背景视为白底而非黑色墨迹', () => {
    const width = 200;
    const height = 200;
    // 全透明画布 (0, 0, 0, 0)
    const emptyTransparent = createPixelBuffer(width, height, [0, 0, 0, 0]);
    assert.equal(detectContentBounds(emptyTransparent, width, height, 0, 1), null);

    // 透明画布中央有不透明黑色文字块 [60..140, 50..150]
    paintRect(emptyTransparent, width, 60, 50, 140, 150, [0, 0, 0, 255]);
    const bounds = detectContentBounds(emptyTransparent, width, height, 0, 1);
    assert.ok(bounds);
    assert.ok(bounds.x0 > 0.25 && bounds.x1 < 0.75);
    assert.ok(bounds.y0 > 0.2 && bounds.y1 < 0.8);
});

test('computeTrimScale 为去白边导出保留打印安全留白且不缩放空内容', () => {
    assert.equal(computeTrimScale(0, 100), null);
    assert.equal(computeTrimScale(100, 0), null);

    const printableW = A4_WIDTH_MM - A4_TRIM_MARGIN_MM * 2;
    const printableH = A4_HEIGHT_MM - A4_TRIM_MARGIN_MM * 2;

    // 高度受限的内容
    const tallScale = computeTrimScale(500, 1000);
    assert.ok(Math.abs(tallScale * 1000 - printableH) < 1e-9);
    assert.ok(tallScale * 500 <= printableW + 1e-9);

    // 宽度受限的内容
    const wideScale = computeTrimScale(1000, 500);
    assert.ok(Math.abs(wideScale * 1000 - printableW) < 1e-9);
    assert.ok(wideScale * 500 <= printableH + 1e-9);
});
