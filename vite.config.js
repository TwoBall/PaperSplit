import { defineConfig } from 'vite';

export default defineConfig({
    base: './', // 使用相对路径，解决本地构建打开白屏问题
    build: {
        target: ['es2020', 'chrome87', 'safari14'],
        rollupOptions: {
            output: {
                manualChunks: {
                    'pdf-core': ['pdfjs-dist/legacy/build/pdf.mjs'],
                    'jspdf': ['jspdf']
                }
            }
        }
    }
});
