'use client';

import { useRouter } from 'next/navigation';
import { AlertCircle, User } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { CURRENT_VERSION } from '@/lib/version';

import { useSite } from '@/components/SiteProvider';

export default function OIDCRegisterPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [oidcInfo, setOidcInfo] = useState<any>(null);

  const { siteName } = useSite();

  // 检查OIDC session
  useEffect(() => {
    const checkSession = async () => {
      try {
        const res = await fetch('/api/auth/oidc/session-info');
        if (res.ok) {
          const data = await res.json();
          setOidcInfo(data);
        } else {
          // session无效,跳转到登录页
          router.replace('/login?error=' + encodeURIComponent('OIDC会话已过期'));
        }
      } catch (error) {
        console.error('检查session失败:', error);
        router.replace('/login');
      }
    };

    checkSession();
  }, [router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!username) {
      setError('请输入用户名');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('/api/auth/oidc/complete-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });

      if (res.ok) {
        const data = await res.json();
        // Upstash 需要额外延迟等待数据同步
        const delay = data.needDelay ? 1500 : 0;

        setTimeout(() => {
          router.replace('/');
        }, delay);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || '注册失败');
      }
    } catch (error) {
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  if (!oidcInfo) {
    return (
      <div translate='no' className='jw-root jw-auth'>
        <div className='jw-auth-bg' aria-hidden='true' />
        <div className='jw-auth-card'>
          <div className='jw-auth-brand'>
            <span className='tb-mark'>{(siteName || '君').charAt(0)}</span>
            <h1>{siteName || '君砚影视'}</h1>
          </div>
          <p className='jw-auth-sub'>正在校验 OIDC 会话…</p>
          <div className='results-loading'>加载中...</div>
        </div>
      </div>
    );
  }

  return (
    <div translate='no' className='jw-root jw-auth'>
      <div className='jw-auth-bg' aria-hidden='true' />

      <div className='jw-auth-card'>
        <div className='jw-auth-brand'>
          <span className='tb-mark'>{(siteName || '君').charAt(0)}</span>
          <h1>{siteName || '君砚影视'}</h1>
        </div>
        <p className='jw-auth-sub'>完成OIDC注册</p>

        {/* OIDC信息显示 */}
        {oidcInfo && (
          <div
            style={{
              margin: '0 0 16px',
              padding: '11px 13px',
              borderRadius: 'var(--r-s)',
              border: '1px solid rgba(0,166,255,.3)',
              background: 'var(--brand-soft)',
              fontSize: '12px',
              lineHeight: 1.7,
              color: 'var(--txt-2)',
            }}
          >
            <p style={{ margin: 0 }}>
              {oidcInfo.email && (
                <>
                  邮箱: <strong style={{ color: 'var(--txt)', wordBreak: 'break-all' }}>{oidcInfo.email}</strong>
                  <br />
                </>
              )}
              {oidcInfo.name && (
                <>
                  名称: <strong style={{ color: 'var(--txt)', wordBreak: 'break-all' }}>{oidcInfo.name}</strong>
                  <br />
                </>
              )}
              {oidcInfo.trust_level !== undefined && (
                <>
                  信任等级: <strong style={{ color: 'var(--txt)' }}>{oidcInfo.trust_level}</strong>
                </>
              )}
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor='username' className='jw-auth-label'>
            选择用户名
          </label>
          <div className='jw-auth-field'>
            <User />
            <input
              id='username'
              type='text'
              autoComplete='username'
              placeholder='输入用户名（3-20位）'
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <p className='jw-auth-tip' style={{ margin: '-8px 0 14px' }}>
            用户名只能包含字母、数字、下划线，长度3-20位
          </p>

          {error && (
            <div role='alert' className='jw-auth-err'>
              <AlertCircle className='h-4 w-4 shrink-0' />
              <span>{error}</span>
            </div>
          )}

          <button
            type='submit'
            disabled={!username || loading}
            className='jw-auth-btn'
          >
            {loading ? '注册中...' : '完成注册'}
          </button>

          {/* 返回登录链接 */}
          <p className='jw-auth-foot'>
            <Link href='/login'>
              <span>←</span>
              <span className='ml-2'>返回登录</span>
            </Link>
          </p>
        </form>

        {/* 版本信息 */}
        <div className='jw-auth-ver'>v{CURRENT_VERSION}</div>
      </div>
    </div>
  );
}
