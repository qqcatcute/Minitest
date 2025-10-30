// vite.config.ts - 最简配置，修复hash不一致问题
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
const { miniSentryVitePlugin } = require('./plugins/vite-mini-sentry-plugin.js')

export default defineConfig({
  plugins: [
    react(),
    miniSentryVitePlugin({
      projectId: 'pro-60500958',
      apiUrl: 'http://47.113.224.195:30422/api/frontend/formData',
      apiKey: 'test-api-key',
      enabled: true,
      debug: true,
      // 简化过滤规则
      include: ['assets/*.js.map'],
      exclude: ['assets/vendor*.js.map']
    })
  ],

  build: {
    sourcemap: true,

    // 🎯 最小化配置，让Vite自动处理所有命名
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom']
        }
        // 移除所有自定义文件命名配置
      }
    }
  }
})