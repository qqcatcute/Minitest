// 渐进式测试脚本 - 逐步排查后端期望格式
async function debugSourcemapAPI() {
  const baseUrl = 'http://192.168.1.161:8080/frontend/formData';
  const apiKey = 'your-real-api-key';

  // 🔍 测试1：最基本的请求（只发送必填字段）
  console.log('\n=== 测试1：基本字段测试 ===');
  try {
    const formData1 = new FormData();
    formData1.append('projectId', 'TEST-PROJECT-001');

    const response1 = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: formData1
    });

    console.log('📊 状态:', response1.status);
    const text1 = await response1.text();
    console.log('📊 响应:', text1);

    if (response1.status !== 400) {
      console.log('✅ 基本字段测试通过！');
      return; // 如果基本测试通过，说明问题在其他字段
    }
  } catch (error) {
    console.error('❌ 基本测试失败:', error.message);
  }

  // 🔍 测试2：添加时间戳
  console.log('\n=== 测试2：添加时间戳 ===');
  try {
    const formData2 = new FormData();
    formData2.append('projectId', 'TEST-PROJECT-001');
    formData2.append('timestamp', Date.now().toString());

    const response2 = await fetch(baseUrl, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: formData2
    });

    console.log('📊 状态:', response2.status);
    const text2 = await response2.text();
    console.log('📊 响应:', text2);

    if (response2.status !== 400) {
      console.log('✅ 时间戳测试通过！');
    }
  } catch (error) {
    console.error('❌ 时间戳测试失败:', error.message);
  }

  // 🔍 测试3：尝试不同的字段名格式
  console.log('\n=== 测试3：尝试不同字段名 ===');

  const fieldVariations = [
    // 可能的字段名变体
    { projectId: 'projectId', timestamp: 'timestamp' },
    { projectId: 'project_id', timestamp: 'timestamp' },
    { projectId: 'projectId', timestamp: 'time' },
    { projectId: 'id', timestamp: 'timestamp' },
  ];

  for (const [index, fields] of fieldVariations.entries()) {
    try {
      const formData = new FormData();
      formData.append(fields.projectId, 'TEST-PROJECT-001');
      formData.append(fields.timestamp, Date.now().toString());

      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${apiKey}` },
        body: formData
      });

      console.log(`📊 变体${index + 1} (${JSON.stringify(fields)}) 状态:`, response.status);

      if (response.status !== 400) {
        console.log(`✅ 字段变体${index + 1}测试通过！正确字段名:`, fields);
        return;
      }
    } catch (error) {
      console.error(`❌ 变体${index + 1}测试失败:`, error.message);
    }
  }

  // 🔍 测试4：尝试单文件上传格式
  console.log('\n=== 测试4：单文件上传格式 ===');
  try {
    const testSourceMap = JSON.stringify({
      version: 3,
      sources: ["test.js"],
      names: [],
      mappings: "AAAA",
      sourcesContent: ["console.log('test');"]
    });

    const blob = new Blob([testSourceMap], { type: 'application/json' });

    // 尝试不同的文件字段名
    const fileFieldNames = ['file', 'sourcemap', 'mapFile', 'upload'];

    for (const fieldName of fileFieldNames) {
      const formData = new FormData();
      formData.append('projectId', 'TEST-PROJECT-001');
      formData.append('timestamp', Date.now().toString());
      formData.append(fieldName, blob, 'test.js.map');

      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${apiKey}` },
        body: formData
      });

      console.log(`📊 文件字段"${fieldName}"状态:`, response.status);

      if (response.status !== 400) {
        console.log(`✅ 文件字段"${fieldName}"测试通过！`);
        return;
      }
    }
  } catch (error) {
    console.error('❌ 文件上传测试失败:', error.message);
  }

  // 🔍 测试5：检查是否需要特殊的Content-Type
  console.log('\n=== 测试5：Content-Type测试 ===');
  try {
    const formData = new FormData();
    formData.append('projectId', 'TEST-PROJECT-001');
    formData.append('timestamp', Date.now().toString());

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'multipart/form-data' // 显式设置
      },
      body: formData
    });

    console.log('📊 显式Content-Type状态:', response.status);
    const text = await response.text();
    console.log('📊 响应:', text);

  } catch (error) {
    console.error('❌ Content-Type测试失败:', error.message);
  }

  // 🔍 测试6：检查API密钥格式
  console.log('\n=== 测试6：API密钥格式测试 ===');

  const authVariations = [
    `Bearer ${apiKey}`,
    apiKey,
    `Token ${apiKey}`,
    `API-Key ${apiKey}`
  ];

  for (const [index, authHeader] of authVariations.entries()) {
    try {
      const formData = new FormData();
      formData.append('projectId', 'TEST-PROJECT-001');

      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Authorization': authHeader },
        body: formData
      });

      console.log(`📊 认证方式${index + 1} ("${authHeader.substring(0, 20)}...") 状态:`, response.status);

      if (response.status === 401) {
        console.log('🔑 这个认证方式被后端识别了（虽然可能密钥不对）');
      } else if (response.status !== 400) {
        console.log(`✅ 认证方式${index + 1}可能正确！`);
      }

    } catch (error) {
      console.error(`❌ 认证测试${index + 1}失败:`, error.message);
    }
  }

  console.log('\n💡 建议下一步：');
  console.log('1. 检查后端API文档或源码，确认期望的字段名');
  console.log('2. 联系后端开发者确认接口规范');
  console.log('3. 查看后端详细错误日志');
  console.log('4. 确认API密钥是否正确');
}

// 运行测试
debugSourcemapAPI();