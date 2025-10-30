import express from 'express';
import cors from 'cors';
import multer from 'multer';

const app = express();
const PORT = 3001;

// 中间件配置
app.use(cors({
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// 配置 multer 用于处理 sourcemap 文件上传
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// 存储接收到的数据（内存存储，便于测试）
const receivedData = {
  errors: [],
  performance: [],
  behavior: [],
  sourcemaps: []
};

// 统一数据上报接口 - 简化版本，专注于工作
app.post('/api/monitor/report', (req, res) => {
  try {
    console.log(`\n🎯🎯🎯 [${new Date().toLocaleTimeString()}] 接收到监控数据! 🎯🎯🎯`);
    console.log(`════════════════════════════════════════════════════════════════`);

    // 打印原始请求信息
    console.log(`📦 Content-Type: ${req.headers['content-type']}`);
    console.log(`📦 请求体类型: ${typeof req.body}`);
    console.log(`📦 请求体大小: ${JSON.stringify(req.body).length} 字符`);

    const batchData = req.body;

    // 基本验证
    if (!batchData) {
      console.log(`❌ 请求体为空`);
      return res.status(400).json({
        success: false,
        error: '请求体为空'
      });
    }

    if (!batchData.projectId) {
      console.log(`❌ 缺少项目ID`);
      return res.status(400).json({
        success: false,
        error: '缺少项目ID'
      });
    }

    console.log(`📦 项目ID: ${batchData.projectId}`);
    console.log(`📊 时间戳: ${batchData.timestamp}`);

    // 处理数据 - 兼容多种格式
    let dataItems = [];

    if (batchData.data && Array.isArray(batchData.data)) {
      // 标准格式：{ projectId, timestamp, data: [...] }
      dataItems = batchData.data;
      console.log(`✅ 标准批量格式，数据条数: ${dataItems.length}`);
    } else if (batchData.dataType || batchData.type || batchData.message) {
      // 单个数据项格式
      dataItems = [batchData];
      console.log(`✅ 单个数据项格式`);
    } else {
      console.log(`⚠️ 未知数据格式，尝试处理...`);
      console.log(`原始数据:`, JSON.stringify(batchData, null, 2));
      dataItems = [batchData]; // 尝试处理
    }

    console.log(`📋 处理数据条数: ${dataItems.length}`);

    // 处理每个数据项
    dataItems.forEach((item, index) => {
      console.log(`\n  [${index + 1}] 处理数据项:`);

      // 确定数据类型
      let dataType = item.dataType;
      if (!dataType) {
        if (item.type === 'js_error' || item.type === 'promise_error' || item.type === 'resource_error' || item.type === 'http_error' || item.errorType) {
          dataType = 'error';
        } else if (item.metrics) {
          dataType = 'performance';
        } else if (item.breadcrumbs && item.pageInfo) {
          dataType = 'behavior';
        } else {
          dataType = 'unknown';
        }
      }

      console.log(`    📝 数据类型: ${dataType}`);

      switch (dataType) {
        case 'error':
          receivedData.errors.push(item);
          console.log(`    🔴 错误类型: ${item.errorType || item.type || 'unknown'}`);
          console.log(`    📝 错误信息: ${item.message || 'No message'}`);
          console.log(`    📁 文件名: ${item.filename || item.jsFilename || 'unknown'}`);
          console.log(`    📍 位置: ${item.lineno || '?'}:${item.colno || '?'}`);
          console.log(`    🗂️ 面包屑数量: ${item.breadcrumbs?.length || 0}`);

          if (item.stack) {
            console.log(`    📚 错误堆栈:`);
            const stackLines = item.stack.split('\n').slice(0, 2);
            stackLines.forEach(line => console.log(`      ${line.trim()}`));
          }
          break;

        case 'performance':
          receivedData.performance.push(item);
          console.log(`    ⚡ 性能数据:`);
          if (item.metrics) {
            console.log(`    📊 指标: ${JSON.stringify(item.metrics)}`);
          }
          console.log(`    🌐 URL: ${item.url || 'unknown'}`);
          break;

        case 'behavior':
          receivedData.behavior.push(item);
          console.log(`    👤 行为数据:`);
          console.log(`    🗂️ 面包屑数量: ${item.breadcrumbs?.length || 0}`);
          if (item.breadcrumbs && item.breadcrumbs.length > 0) {
            console.log(`    📋 最新行为:`);
            item.breadcrumbs.slice(-2).forEach(bc => {
              console.log(`      ${bc.category}: ${bc.message}`);
            });
          }
          console.log(`    🌐 URL: ${item.url || 'unknown'}`);
          break;

        default:
          console.log(`    ❓ 未分类数据:`);
          console.log(`    📄 内容: ${JSON.stringify(item).slice(0, 200)}...`);

          // 智能分类
          if (item.message) {
            receivedData.errors.push({ ...item, dataType: 'error' });
            console.log(`    🔄 自动归类为: 错误数据`);
          } else {
            receivedData.behavior.push({ ...item, dataType: 'behavior' });
            console.log(`    🔄 自动归类为: 行为数据`);
          }
          break;
      }
    });

    console.log(`\n📈 当前累计统计:`);
    console.log(`  🔴 错误: ${receivedData.errors.length} 条`);
    console.log(`  ⚡ 性能: ${receivedData.performance.length} 条`);
    console.log(`  👤 行为: ${receivedData.behavior.length} 条`);
    console.log(`  📁 Sourcemap: ${receivedData.sourcemaps.length} 个`);
    console.log(`════════════════════════════════════════════════════════════════\n`);

    // 成功响应
    res.json({
      success: true,
      message: '数据接收成功',
      timestamp: Date.now(),
      received: dataItems.length,
      total: {
        errors: receivedData.errors.length,
        performance: receivedData.performance.length,
        behavior: receivedData.behavior.length
      }
    });

  } catch (error) {
    console.error(`❌ 处理请求时出错:`, error);
    console.error(`❌ 错误堆栈:`, error.stack);

    res.status(500).json({
      success: false,
      error: '服务器内部错误',
      message: error.message
    });
  }
});

// Sourcemap 上传接口
app.post('/api/sourcemap/upload', upload.any(), (req, res) => {
  console.log(`\n📁 [${new Date().toLocaleTimeString()}] Sourcemap 上传:`);
  console.log(`项目ID: ${req.body.projectId}`);
  console.log(`构建版本: ${req.body.buildVersion || 'N/A'}`);
  console.log(`文件数量: ${req.files?.length || 0}`);

  res.json({
    success: true,
    message: `成功接收 ${req.files?.length || 0} 个 sourcemap 文件`,
    uploadedCount: req.files?.length || 0,
    buildVersion: req.body.buildVersion || Date.now().toString()
  });
});

// 测试接口
app.get('/api/test/success', (req, res) => {
  console.log(`✅ 测试成功接口被调用`);
  res.json({ message: '请求成功', timestamp: Date.now() });
});

app.get('/api/test/404', (req, res) => {
  console.log(`❌ 测试404接口被调用`);
  res.status(404).json({ error: '资源未找到' });
});

app.get('/api/test/500', (req, res) => {
  console.log(`💥 测试500接口被调用`);
  res.status(500).json({ error: '服务器内部错误' });
});

// 健康检查接口
app.get('/health', (req, res) => {
  console.log(`💓 健康检查`);
  res.json({
    status: 'ok',
    timestamp: Date.now(),
    message: 'Mock 服务器运行正常'
  });
});

// 获取统计信息
app.get('/api/debug/stats', (req, res) => {
  console.log(`📊 获取统计信息`);
  const stats = {
    errors: receivedData.errors.length,
    performance: receivedData.performance.length,
    behavior: receivedData.behavior.length,
    sourcemaps: receivedData.sourcemaps.length,
    lastActivity: {
      error: receivedData.errors[receivedData.errors.length - 1]?.timestamp,
      performance: receivedData.performance[receivedData.performance.length - 1]?.timestamp,
      behavior: receivedData.behavior[receivedData.behavior.length - 1]?.timestamp
    }
  };

  res.json(stats);
});

// 清空数据
app.post('/api/debug/clear', (req, res) => {
  receivedData.errors = [];
  receivedData.performance = [];
  receivedData.behavior = [];
  receivedData.sourcemaps = [];

  console.log('\n🧹 [清空] 所有测试数据已清空');
  res.json({ message: '数据已清空' });
});

// 错误处理中间件
app.use((error, req, res, next) => {
  console.error('❌ Express错误:', error);
  res.status(500).json({
    success: false,
    error: '服务器错误',
    message: error.message
  });
});

app.listen(PORT, () => {
  console.log(`\n🚀 Mock 服务器启动成功!`);
  console.log(`📍 地址: http://localhost:${PORT}`);
  console.log(`📊 数据上报接口: http://localhost:${PORT}/api/monitor/report`);
  console.log(`📁 Sourcemap上传: http://localhost:${PORT}/api/sourcemap/upload`);
  console.log(`🔧 调试统计: http://localhost:${PORT}/api/debug/stats`);
  console.log(`💓 健康检查: http://localhost:${PORT}/health`);
  console.log(`\n🎯 简化版本，专注稳定工作...\n`);
});