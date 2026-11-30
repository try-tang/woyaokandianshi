'use client';

import { useEffect, useState } from 'react';
import { Trash2, Download, AlertTriangle } from 'lucide-react';
import PageLayout from '@/components/PageLayout';

interface CrashLog {
  timestamp: string;
  message: string;
  stack?: string;
  digest?: string;
  url: string;
  userAgent: string;
  memory: any;
  localStorage: string;
  type?: string; // 新增：错误类型
  errorName?: string; // 新增：错误名称
  errorSource?: string; // 新增：错误来源
  componentName?: string; // 新增：组件名称
  additionalInfo?: any; // 新增：额外信息
}

export default function CrashLogsPage() {
  const [logs, setLogs] = useState<CrashLog[]>([]);
  const [selectedLog, setSelectedLog] = useState<CrashLog | null>(null);

  useEffect(() => {
    // 从服务器获取崩溃日志
    fetch('/api/crash-report')
      .then((res) => res.json())
      .then((data) => {
        if (data.crashLogs) {
          setLogs(data.crashLogs);
        }
      })
      .catch((err) => {
        console.error('获取崩溃日志失败:', err);
        // 降级到 localStorage
        const storedLogs = localStorage.getItem('crash-logs');
        if (storedLogs) {
          try {
            setLogs(JSON.parse(storedLogs));
          } catch (e) {
            console.error('无法解析崩溃日志:', e);
          }
        }
      });
  }, []);

  const clearLogs = () => {
    if (confirm('确定要清除所有崩溃日志吗？')) {
      // 清除服务器端日志
      fetch('/api/crash-report', { method: 'DELETE' })
        .then(() => {
          // 同时清除 localStorage
          localStorage.removeItem('crash-logs');
          setLogs([]);
          setSelectedLog(null);
        })
        .catch((err) => {
          console.error('清除崩溃日志失败:', err);
          alert('清除失败，请稍后重试');
        });
    }
  };

  const downloadLogs = () => {
    const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crash-logs-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageLayout>
      <div style={{ padding: '0 16px' }}>
        <div className="view-head" style={{ padding: '6px 0 0' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle style={{ width: 18, height: 18, color: 'var(--hot)', flexShrink: 0 }} />
            崩溃日志
          </h2>
          <span className="hint">
            共 {logs.length} 条记录 · 来自客户端崩溃上报
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '10px 0 14px' }}>
          {logs.length > 0 && (
            <>
              <button onClick={downloadLogs} className="btn-ghost" style={{ height: 34, fontSize: 13, padding: '0 14px', gap: 6 }}>
                <Download style={{ width: 14, height: 14 }} />
                <span>下载日志</span>
              </button>
              <button onClick={clearLogs} className="btn-ghost" style={{ height: 34, fontSize: 13, padding: '0 14px', gap: 6, color: 'var(--hot)', borderColor: 'rgba(255, 64, 96, 0.35)' }}>
                <Trash2 style={{ width: 14, height: 14 }} />
                <span>清除日志</span>
              </button>
            </>
          )}
        </div>

        {logs.length === 0 ? (
          <div className="results-empty">暂无崩溃日志</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16, alignItems: 'start' }}>
            {/* 日志列表 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
              <h3 style={{ margin: '2px 0 6px', fontSize: 13, fontWeight: 600, color: 'var(--txt-2)' }}>
                崩溃记录 ({logs.length})
              </h3>
              {logs.map((log, index) => (
                <div
                  key={index}
                  onClick={() => setSelectedLog(log)}
                  style={{
                    padding: '12px 14px',
                    borderRadius: 'var(--r-m)',
                    cursor: 'pointer',
                    background: selectedLog === log ? 'var(--brand-soft)' : 'var(--surface)',
                    border: selectedLog === log ? '1px solid rgba(0, 166, 255, 0.55)' : '1px solid var(--line)',
                    transition: 'background 0.16s, border-color 0.16s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: 12, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--txt-3)' }}>
                      {new Date(log.timestamp).toLocaleString('zh-CN')}
                    </span>
                    {log.type && (
                      <span style={{ fontSize: 11, padding: '1px 7px', borderRadius: 4, background: 'rgba(255, 176, 32, 0.14)', color: 'var(--gold)', border: '1px solid rgba(255, 176, 32, 0.28)', flexShrink: 0 }}>
                        {log.type}
                      </span>
                    )}
                  </div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--hot)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {log.message}
                  </p>
                  {log.componentName && (
                    <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--brand)' }}>
                      组件: {log.componentName}
                    </p>
                  )}
                  <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: '4px 14px', fontSize: 12, color: 'var(--txt-3)' }}>
                    <span>内存: {typeof log.memory === 'object' ? log.memory.used : log.memory}</span>
                    <span>存储: {log.localStorage}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* 日志详情 */}
            <div style={{ position: 'sticky', top: 'calc(var(--top-h) + var(--safe-t) + 8px)', alignSelf: 'start', minWidth: 0 }}>
              {selectedLog ? (
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>详细信息</h3>

                  {selectedLog.type && (
                    <div>
                      <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                        错误类型
                      </h4>
                      <p style={{ margin: 0, fontSize: 13, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--txt)' }}>
                        {selectedLog.type}
                      </p>
                    </div>
                  )}

                  {selectedLog.componentName && (
                    <div>
                      <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                        组件名称
                      </h4>
                      <p style={{ margin: 0, fontSize: 13, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--brand)' }}>
                        {selectedLog.componentName}
                      </p>
                    </div>
                  )}

                  {selectedLog.errorSource && (
                    <div>
                      <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                        错误来源
                      </h4>
                      <p style={{ margin: 0, fontSize: 13, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--txt)' }}>
                        {selectedLog.errorSource}
                      </p>
                    </div>
                  )}

                  <div>
                    <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                      时间
                    </h4>
                    <p style={{ margin: 0, fontSize: 13, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--txt)' }}>
                      {new Date(selectedLog.timestamp).toLocaleString('zh-CN')}
                    </p>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                      错误信息
                    </h4>
                    <p style={{ margin: 0, fontSize: 13, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--hot)', wordBreak: 'break-all' }}>
                      {selectedLog.message}
                    </p>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                      页面 URL
                    </h4>
                    <p style={{ margin: 0, fontSize: 13, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--txt)', wordBreak: 'break-all' }}>{selectedLog.url}</p>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                      内存使用
                    </h4>
                    <p style={{ margin: 0, fontSize: 13, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--txt)' }}>
                      {typeof selectedLog.memory === 'object'
                        ? `${selectedLog.memory.used} / ${selectedLog.memory.limit}`
                        : selectedLog.memory}
                    </p>
                  </div>

                  <div>
                    <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                      localStorage 使用
                    </h4>
                    <p style={{ margin: 0, fontSize: 13, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--txt)' }}>{selectedLog.localStorage}</p>
                  </div>

                  {selectedLog.additionalInfo && (
                    <div>
                      <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                        额外信息
                      </h4>
                      <pre style={{ margin: 0, fontSize: 12, fontFamily: 'var(--font-mono, ui-monospace, monospace)', background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--txt-2)', padding: '10px 12px', borderRadius: 'var(--r-m)', overflowX: 'auto', maxHeight: 128, overflowY: 'auto' }}>
                        {JSON.stringify(selectedLog.additionalInfo, null, 2)}
                      </pre>
                    </div>
                  )}

                  {selectedLog.stack && (
                    <div>
                      <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                        堆栈跟踪
                      </h4>
                      <pre style={{ margin: 0, fontSize: 12, fontFamily: 'var(--font-mono, ui-monospace, monospace)', background: 'var(--surface-2)', border: '1px solid var(--line)', color: 'var(--txt-2)', padding: '10px 12px', borderRadius: 'var(--r-m)', overflowX: 'auto', maxHeight: 256, overflowY: 'auto' }}>
                        {selectedLog.stack}
                      </pre>
                    </div>
                  )}

                  {selectedLog.digest && (
                    <div>
                      <h4 style={{ margin: '0 0 3px', fontSize: 12, fontWeight: 600, color: 'var(--txt-3)' }}>
                        Digest
                      </h4>
                      <p style={{ margin: 0, fontSize: 13, fontFamily: 'var(--font-mono, ui-monospace, monospace)', color: 'var(--txt)' }}>{selectedLog.digest}</p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="results-empty" style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)' }}>
                  选择一条日志查看详情
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </PageLayout>
  );
}
