// 类型声明文件，告诉 TypeScript 如何处理 JS 插件

export interface MiniSentryOptions {
  /** 项目ID */
  projectId: string;
  /** 上传API地址 */
  apiUrl: string;
  /** API密钥 */
  apiKey: string;
  /** 是否启用插件 */
  enabled?: boolean;
  /** 包含的文件模式 */
  include?: string[];
  /** 排除的文件模式 */
  exclude?: string[];
  /** 请求超时时间（毫秒） */
  timeout?: number;
  /** 重试次数 */
  retries?: number;
  /** 是否开启调试模式 */
  debug?: boolean;
  /** 上传失败时是否中断构建 */
  failOnError?: boolean;
  /** 构建版本 */
  version?: string;
}

/**
 * Mini Sentry Vite 插件
 * @param options 插件配置选项
 * @returns Vite 插件对象
 */
export function miniSentryVitePlugin(options: MiniSentryOptions): any;