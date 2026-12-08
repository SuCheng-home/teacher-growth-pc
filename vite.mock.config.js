/**
 * 模拟数据模式（不连后端、不登录）：npm run dev:mock
 * 在 vite.config.js 基础上：
 *   1. 把私有包 auth-layout-zw / auth-layout-components / auth-zw-components 指向 mock/ 下的替身
 *   2. 在 index.html 中先于 main.js 注入 mock/setup.js（AI 会话 axios + SSE 拦截）
 * 生产 / 测试构建仍使用 vite.config.js，不受影响。
 */
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import baseConfig from './vite.config.js';

const r = (p) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig((env) => {
  const config = typeof baseConfig === 'function' ? baseConfig(env) : { ...baseConfig };

  // 别名：更具体的子路径放前面
  const baseAlias = config.resolve.alias || {};
  config.resolve.alias = [
    { find: 'auth-layout-components/dist/index/style.css', replacement: r('./mock/empty.css') },
    { find: /^auth-layout-components$/, replacement: r('./mock/empty.css') },
    { find: 'auth-zw-components/vue/FileUploader', replacement: r('./mock/components/FileUploader.vue') },
    { find: 'auth-zw-components/vue/RichTextEditor', replacement: r('./mock/components/RichTextEditor.vue') },
    { find: /^auth-layout-zw$/, replacement: r('./mock/auth-layout-zw.js') },
    ...(Array.isArray(baseAlias) ? baseAlias : Object.entries(baseAlias).map(([find, replacement]) => ({ find, replacement })))
  ];

  // 私有包已被替身接管，预构建列表里去掉它们及其传递依赖
  const privateDeps = ['auth-layout-zw', 'auth-layout-components', 'auth-zw-components', 'cos-js-sdk-v5', 'vod-js-sdk-v6', 'spark-md5', 'compressorjs', 'js-md5'];
  config.optimizeDeps = {
    ...(config.optimizeDeps || {}),
    include: ((config.optimizeDeps && config.optimizeDeps.include) || []).filter((d) => !privateDeps.includes(d)),
    exclude: privateDeps
  };

  const existingPlugins = config.plugins || [];
  if (!existingPlugins.some((p) => p && p.name === 'teacher-growth-mock-setup')) {
    config.plugins = [
      ...existingPlugins,
      {
        name: 'teacher-growth-mock-setup',
        // order: 'pre'：须在 Vite 内置 HTML 处理之前插入，否则构建时 main.js 标签已被改写
        transformIndexHtml: {
          order: 'pre',
          handler(html) {
            if (html.includes('/mock/setup.js')) return html;
            return html.replace(
              /<script type="module" src="\/src\/main\.js"><\/script>/,
              '<script type="module" src="/mock/setup.js"></script>\n  <script type="module" src="/src/main.js"></script>'
            );
          }
        }
      }
    ];
  }

  config.server = { ...(config.server || {}), port: 8081 };
  return config;
});
