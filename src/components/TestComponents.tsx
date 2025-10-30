// src/components/TestComponents.tsx - 修复版本
import React, { useState } from 'react';

const TestComponents: React.FC = () => {
  const [count, setCount] = useState(0);
  const [asyncLoading, setAsyncLoading] = useState(false);

  // JavaScript 错误测试
  const triggerJSError = () => {
    console.log('触发 JavaScript 错误');
    // 修复：显式抛出错误而不是访问 null 对象
    const obj: any = null;
    if (obj === null) {
      throw new Error('故意触发的 JavaScript 错误：访问 null 对象的属性');
    }
    obj.nonExistentProperty.someMethod();
  };

  // Promise 错误测试
  const triggerPromiseError = async () => {
    setAsyncLoading(true);
    console.log('触发 Promise 错误');

    try {
      await new Promise((resolve, reject) => {
        setTimeout(() => {
          reject(new Error('模拟异步操作失败'));
        }, 1000);
      });
    } catch (error) {
      setAsyncLoading(false);
      throw error; // 重新抛出错误，让 SDK 捕获
    }
  };

  // HTTP 错误测试
  const triggerHttpError = async () => {
    console.log('触发 HTTP 错误');

    try {
      const response = await fetch('http://192.168.1.161:8080/api/nonexistent-endpoint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Test-Header': 'error-test'
        },
        body: JSON.stringify({
          testData: 'error simulation',
          timestamp: Date.now()
        })
      });

      if (!response.ok) {
        console.error(`HTTP 错误: ${response.status} ${response.statusText}`);
      }
    } catch (error) {
      console.error('网络请求失败:', error);
    }
  };

  // 资源加载错误测试
  const triggerResourceError = () => {
    console.log('触发资源加载错误');

    const img = document.createElement('img');
    img.id = 'test-broken-image';
    img.src = 'http://localhost:3000/nonexistent-image.jpg';
    img.alt = '测试破损图片';
    img.style.display = 'none';
    document.body.appendChild(img);

    setTimeout(() => {
      if (document.body.contains(img)) {
        document.body.removeChild(img);
      }
    }, 2000);
  };

  // 模拟业务操作
  const simulateBusinessAction = (actionType: string) => {
    console.log(`执行业务操作: ${actionType}`);

    // 模拟一些业务逻辑
    if (actionType === 'purchase') {
      setCount(prev => prev + 1);
    } else if (actionType === 'save') {
      localStorage.setItem('testData', JSON.stringify({
        count,
        timestamp: Date.now()
      }));
    }
  };

  // 模拟长时间任务
  const triggerLongTask = () => {
    console.log('触发长时间任务');

    const startTime = Date.now();
    while (Date.now() - startTime < 100) {
      // 空循环，造成阻塞
    }
    console.log('长时间任务完成');
  };

  // 其余组件代码保持不变...
  return (
    <div className="test-components" id="test-container">
      <h2 id="test-page-title">错误监控测试页面</h2>

      {/* 错误测试区域 */}
      <section className="test-section" id="error-test-section">
        <h3 id="error-test-title">错误测试</h3>
        <div className="test-buttons" id="error-test-buttons">
          <button
            id="trigger-js-error"
            className="test-button danger"
            onClick={triggerJSError}
            data-test-type="js-error"
          >
            触发 JS 错误
          </button>

          <button
            id="trigger-promise-error"
            className="test-button danger"
            onClick={triggerPromiseError}
            disabled={asyncLoading}
            data-test-type="promise-error"
          >
            {asyncLoading ? '处理中...' : '触发 Promise 错误'}
          </button>

          <button
            id="trigger-http-error"
            className="test-button danger"
            onClick={triggerHttpError}
            data-test-type="http-error"
          >
            触发 HTTP 错误
          </button>

          <button
            id="trigger-resource-error"
            className="test-button danger"
            onClick={triggerResourceError}
            data-test-type="resource-error"
          >
            触发资源错误
          </button>
        </div>
      </section>

      {/* 性能测试区域 */}
      <section className="test-section" id="performance-test-section">
        <h3 id="performance-test-title">性能测试</h3>
        <div className="test-buttons" id="performance-test-buttons">
          <button
            id="trigger-long-task"
            className="test-button warning"
            onClick={triggerLongTask}
            data-test-type="performance"
          >
            触发长时间任务
          </button>

          <button
            id="reload-page"
            className="test-button"
            onClick={() => window.location.reload()}
            data-test-type="navigation"
          >
            重新加载页面
          </button>
        </div>
      </section>

      {/* 用户行为测试区域 */}
      <section className="test-section" id="behavior-test-section">
        <h3 id="behavior-test-title">用户行为测试</h3>
        <div className="behavior-controls" id="behavior-controls">
          <div className="counter-section" id="counter-section">
            <span id="counter-label">计数器: </span>
            <span id="counter-value">{count}</span>
            <button
              id="increment-counter"
              className="test-button"
              onClick={() => {
                setCount(prev => prev + 1);
                simulateBusinessAction('increment');
              }}
              data-test-type="user-action"
            >
              增加
            </button>
            <button
              id="decrement-counter"
              className="test-button"
              onClick={() => {
                setCount(prev => Math.max(0, prev - 1));
                simulateBusinessAction('decrement');
              }}
              data-test-type="user-action"
            >
              减少
            </button>
          </div>

          <div className="business-actions" id="business-actions">
            <button
              id="simulate-purchase"
              className="test-button success"
              onClick={() => simulateBusinessAction('purchase')}
              data-test-type="business-action"
              data-business-type="purchase"
            >
              模拟购买
            </button>

            <button
              id="simulate-save"
              className="test-button"
              onClick={() => simulateBusinessAction('save')}
              data-test-type="business-action"
              data-business-type="save"
            >
              保存数据
            </button>

            <button
              id="simulate-share"
              className="test-button"
              onClick={() => {
                if (navigator.share) {
                  navigator.share({
                    title: 'Mini Sentry 测试',
                    text: '正在测试监控功能',
                    url: window.location.href
                  }).catch(err => console.log('分享失败:', err));
                } else {
                  console.log('浏览器不支持 Web Share API');
                }
              }}
              data-test-type="business-action"
              data-business-type="share"
            >
              分享页面
            </button>
          </div>
        </div>
      </section>

      {/* 其余部分保持原有代码... */}
    </div>
  );
};

export default TestComponents;