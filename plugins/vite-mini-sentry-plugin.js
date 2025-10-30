import { SourceMapUploader } from 'mini-sentry-sdk';

/**
 * Vite 插件：使用 Mini Sentry SDK 的上传功能
 */
export function miniSentryVitePlugin(options) {
  let uploader;

  // 🎯 将方法定义在插件外部，避免 this 上下文问题
  const shouldInclude = (filename, options) => {
    const { include = ['**/*.map'], exclude = [] } = options;

    // 检查包含规则
    if (include.length > 0) {
      const isIncluded = include.some(pattern => matchPattern(filename, pattern));
      if (!isIncluded) return false;
    }

    // 检查排除规则
    if (exclude.length > 0) {
      const isExcluded = exclude.some(pattern => matchPattern(filename, pattern));
      if (isExcluded) return false;
    }

    return true;
  };

  // 🎯 模式匹配逻辑
  const matchPattern = (filename, pattern) => {
    const regexPattern = pattern
      .replace(/\./g, '\\.')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(filename);
  };

  // 格式化字节大小
  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return {
    name: 'mini-sentry-vite-plugin',

    configResolved() {
      try {
        // 初始化 SDK 的上传器
        uploader = new SourceMapUploader({
          apiUrl: options.apiUrl,
          apiKey: options.apiKey,
          timeout: options.timeout || 30000,
          retries: options.retries || 3,
          debug: options.debug || false
        });

        if (options.debug) {
          console.log('🔧 [MiniSentry] Vite 插件已初始化');
          console.log('📡 API URL:', options.apiUrl);
          console.log('🆔 项目ID:', options.projectId);
        }
      } catch (error) {
        console.error('❌ [MiniSentry] 插件初始化失败:', error.message);
        console.log('💡 请检查 mini-sentry-sdk 是否正确安装');
      }
    },

    async writeBundle(opts, bundle) {
      if (!uploader || !options.enabled) {
        if (options.debug) {
          console.log('⏭️ [MiniSentry] 插件已禁用，跳过上传');
        }
        return;
      }

      try {
        console.log('🔍 [MiniSentry] 开始收集 sourcemap 文件...');

        // 🎯 修复：使用外部函数，避免 this 上下文问题
        const sourceMapFiles = Object.keys(bundle)
          .filter(filename => filename.endsWith('.map'))
          .filter(filename => shouldInclude(filename, options))  // 🎯 修复：移除 this.
          .map(filename => {
            const asset = bundle[filename];
            let content;

            // 处理不同类型的 asset
            if (typeof asset.source === 'string') {
              content = asset.source;
            } else if (asset.source && typeof asset.source.toString === 'function') {
              content = asset.source.toString();
            } else if (asset.code) {
              content = asset.code;
            } else {
              console.warn(`⚠️ [MiniSentry] 无法读取文件内容: ${filename}`);
              return null;
            }

            // 🎯 复用 SDK 的验证和压缩逻辑
            if (!uploader.validateSourceMap(content)) {
              console.warn(`⚠️ [MiniSentry] 跳过无效的sourcemap: ${filename}`);
              return null;
            }

            const compressedContent = uploader.compressSourceMap(content);

            const result = {
              filename,
              content: compressedContent,
              size: compressedContent.length,
              jsFilename: uploader.getJsFilename(filename) // 🎯 复用 SDK 方法
            };

            if (options.debug) {
              console.log(`✅ [MiniSentry] 收集到: ${filename} -> ${result.jsFilename} (${formatBytes(result.size)})`);
            }

            return result;
          })
          .filter(Boolean);

        if (sourceMapFiles.length === 0) {
          console.log('📭 [MiniSentry] 没有找到需要上传的 sourcemap 文件');
          return;
        }

        console.log(`📦 [MiniSentry] 准备上传 ${sourceMapFiles.length} 个 sourcemap 文件...`);

        // 🎯 使用 SDK 的上传方法
        const response = await uploader.upload({
          projectId: options.projectId,
          timestamp: Date.now(),
          files: sourceMapFiles,
          version: options.version || Date.now().toString()
        });

        if (response.success) {
          console.log(`✅ [MiniSentry] Sourcemap 上传成功!`);
          console.log(`   📁 上传文件: ${response.uploadedCount || sourceMapFiles.length} 个`);

          if (options.debug) {
            sourceMapFiles.forEach(file => {
              console.log(`   🔗 ${file.jsFilename} (${formatBytes(file.size)})`);
            });
          }

          if (response.failedFiles && response.failedFiles.length > 0) {
            console.warn(`⚠️ [MiniSentry] 部分文件上传失败: ${response.failedFiles.join(', ')}`);
          }
        } else {
          throw new Error(response.message || '上传失败');
        }

      } catch (error) {
        console.error(`❌ [MiniSentry] Sourcemap 上传失败:`, error.message);

        if (options.failOnError) {
          throw error;
        } else {
          console.log('⚠️ [MiniSentry] 构建将继续进行...');
        }
      }
    }
  };
}