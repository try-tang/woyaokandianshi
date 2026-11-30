import { Metadata } from 'next';

export const metadata: Metadata = {
  title: '安全警告 - 君砚影视',
  description: '站点安全配置警告',
};

export default async function WarningPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const { reason } = await searchParams;
  const isWeakPassword = reason === 'weak-password';

  const risks = [
    '未经授权的访问可能导致内容被恶意传播',
    '服务器资源可能被滥用，影响正常服务',
    '可能收到相关权利方的法律通知',
    '服务提供商可能因合规问题终止服务',
  ];

  return (
    <div translate='no' className='jw-root' style={{ minHeight: '100vh', padding: '32px 16px', background: 'var(--bg)' }}>
      <div
        style={{
          maxWidth: 620,
          margin: '0 auto',
          padding: '24px 20px',
          borderRadius: 'var(--r-l)',
          background: 'var(--surface)',
          border: '1px solid var(--line)',
        }}
      >
        <div className='view-head' style={{ padding: 0, marginBottom: 16 }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ color: 'var(--hot)' }}>⚠️</span> 安全合规配置警告
          </h2>
          <span className='hint'>请尽快完成下方配置，避免服务中断</span>
        </div>

        <div className='jw-auth-err' style={{ marginBottom: 18 }}>
          <span style={{ fontWeight: 700 }}>安全风险提示</span>
        </div>

        <p style={{ margin: '0 0 18px', fontSize: 13.5, lineHeight: 1.85, color: 'var(--txt-2)' }}>
          {isWeakPassword
            ? '检测到您的站点密码为常见弱密码/默认密码，可被轻易猜中，存在潜在的安全风险和法律合规问题。'
            : '检测到您的站点未配置访问控制，存在潜在的安全风险和法律合规问题。'}
        </p>

        <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700 }}>主要风险</h3>
        <ul style={{ margin: '0 0 18px', padding: 0, listStyle: 'none' }}>
          {risks.map((item) => (
            <li
              key={item}
              style={{ display: 'flex', gap: 8, fontSize: 13, lineHeight: 1.9, color: 'var(--txt-2)' }}
            >
              <span style={{ color: 'var(--hot)' }}>•</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <h3 style={{ margin: '0 0 10px', fontSize: 15, fontWeight: 700 }}>
          <span style={{ color: 'var(--gold)' }}>🔒</span> 安全配置建议
        </h3>
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 'var(--r-m)',
            border: '1px solid rgba(255,196,77,.28)',
            background: 'rgba(255,196,77,.08)',
            fontSize: 13,
            lineHeight: 1.85,
            color: 'var(--txt-2)',
          }}
        >
          {isWeakPassword ? (
            <>
              您已配置{' '}
              <code style={{ padding: '1px 6px', borderRadius: 4, background: 'var(--surface-3)', fontFamily: 'monospace' }}>
                PASSWORD
              </code>{' '}
              环境变量，但其值命中常见弱密码/默认密码黑名单（如 admin、admin123、password、123456 等）。请立即修改为一个不在此列表中的强密码。
            </>
          ) : (
            <>
              请立即配置{' '}
              <code style={{ padding: '1px 6px', borderRadius: 4, background: 'var(--surface-3)', fontFamily: 'monospace' }}>
                PASSWORD
              </code>{' '}
              环境变量以启用访问控制。
            </>
          )}
        </div>

        <p className='site-footer' style={{ marginTop: 22, padding: '16px 0 0' }}>
          为确保系统安全性和合规性，请及时完成安全配置
        </p>
      </div>
    </div>
  );
}
