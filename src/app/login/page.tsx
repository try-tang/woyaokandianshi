/* eslint-disable @typescript-eslint/no-explicit-any */

'use client';

import { AlertCircle, CheckCircle, Lock, Send, User, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { CURRENT_VERSION } from '@/lib/version';
import { checkForUpdates, UpdateStatus } from '@/lib/version_check';

import { useSite } from '@/components/SiteProvider';
import { OIDCProviderLogo, detectProvider, getProviderButtonStyle, getProviderButtonText } from '@/components/OIDCProviderLogos';

// 版本显示（放在卡片底部，样式走目标站的灰阶小字）
function VersionDisplay() {
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkUpdate = async () => {
      try {
        const status = await checkForUpdates();
        setUpdateStatus(status);
      } catch (_) {
        // do nothing
      } finally {
        setIsChecking(false);
      }
    };

    checkUpdate();
  }, []);

  return (
    <div className='jw-auth-ver'>
      <span className='font-mono'>v{CURRENT_VERSION}</span>
      {!isChecking && updateStatus !== UpdateStatus.FETCH_FAILED && (
        <>
          {updateStatus === UpdateStatus.HAS_UPDATE && (
            <span className='ml-2 text-[color:var(--gold)]'>
              <AlertCircle className='mr-1 inline h-3 w-3 align-[-2px]' />
              有新版本
            </span>
          )}
          {updateStatus === UpdateStatus.NO_UPDATE && (
            <span className='ml-2 text-[color:#4fd18b]'>
              <CheckCircle className='mr-1 inline h-3 w-3 align-[-2px]' />
              已是最新
            </span>
          )}
        </>
      )}
    </div>
  );
}

// 仅允许跳回站内地址，避免 ?redirect= 被用作开放重定向
function sanitizeRedirect(target: string | null): string {
  if (!target) return '/';
  // 必须是以单个 / 开头的站内路径（排除 //evil.com 与 /\\evil.com 这类协议相对地址）
  if (!target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
    return '/';
  }
  return target;
}

function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const shouldAskUsername = process.env.NEXT_PUBLIC_STORAGE_TYPE !== 'localstorage';

  // Telegram Magic Link 状态
  const [telegramLoading, setTelegramLoading] = useState(false);
  const [telegramDeepLink, setTelegramDeepLink] = useState('');
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [telegramUsername, setTelegramUsername] = useState('');

  // OIDC 登录状态
  const [oidcProviders, setOidcProviders] = useState<Array<{
    id: string;
    name: string;
    buttonText: string;
    issuer: string;
  }>>([]);
  const [oidcEnabled, setOidcEnabled] = useState(false);
  const [oidcButtonText, setOidcButtonText] = useState('使用OIDC登录');
  const [oidcIssuer, setOidcIssuer] = useState<string>('');

  const { siteName } = useSite();

  // 获取 Telegram Magic Link 配置
  useEffect(() => {
    const fetchTelegramConfig = async () => {
      try {
        console.log('[Login] Fetching server config...');
        const response = await fetch('/api/server-config');
        const data = await response.json();
        console.log('[Login] Server config received:', data);
        console.log('[Login] TelegramAuthConfig:', data.TelegramAuthConfig);
        if (data.TelegramAuthConfig?.enabled) {
          console.log('[Login] Telegram is enabled!');
          setTelegramEnabled(true);
        } else {
          console.log('[Login] Telegram is NOT enabled');
        }

        // 检查 OIDC 配置
        console.log('[Login] OIDCConfig:', data.OIDCConfig);
        console.log('[Login] OIDCProviders:', data.OIDCProviders);

        // 优先使用新的多 Provider 配置
        if (data.OIDCProviders && data.OIDCProviders.length > 0) {
          console.log('[Login] Multiple OIDC providers enabled!');
          setOidcProviders(data.OIDCProviders);
          setOidcEnabled(true);
        } else if (data.OIDCConfig?.enabled) {
          // 向后兼容：旧的单 Provider 配置
          console.log('[Login] OIDC is enabled!');
          setOidcEnabled(true);
          setOidcButtonText(data.OIDCConfig.buttonText || '使用OIDC登录');
          setOidcIssuer(data.OIDCConfig.issuer || '');
        } else {
          console.log('[Login] OIDC is NOT enabled');
        }
      } catch (error) {
        console.log('Failed to fetch server config:', error);
      }
    };

    fetchTelegramConfig();
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!password || (shouldAskUsername && !username)) return;

    try {
      setLoading(true);
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password,
          ...(shouldAskUsername ? { username } : {}),
        }),
      });

      if (res.ok) {
        // 记录登入时间
        const loginTime = Date.now();
        try {
          await fetch('/api/user/my-stats', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ loginTime })
          });
          // 更新 localStorage 记录
          localStorage.setItem('lastRecordedLogin', loginTime.toString());
        } catch (error) {
          console.log('记录登入时间失败:', error);
          // 登入时间记录失败不影响正常登录流程
        }

        const redirect = sanitizeRedirect(searchParams.get('redirect'));
        router.replace(redirect);
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? (res.status === 401 ? '密码错误' : '服务器错误'));
      }
    } catch (error) {
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  // 生成 Telegram 登录链接
  const handleTelegramLogin = async () => {
    console.log('[Frontend] Telegram login clicked');
    setError(null);

    // 验证 Telegram 用户名
    if (!telegramUsername || telegramUsername.trim() === '') {
      setError('请输入您的 Telegram 用户名');
      return;
    }

    setTelegramLoading(true);

    try {
      console.log('[Frontend] Generating deep link for user:', telegramUsername);
      const res = await fetch('/api/telegram/send-magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telegramUsername: telegramUsername.trim() }),
      });

      const data = await res.json();
      console.log('[Frontend] API response:', { ok: res.ok, status: res.status, data });

      if (res.ok && data.deepLink) {
        setTelegramDeepLink(data.deepLink);
        // 自动打开 Telegram
        window.open(data.deepLink, '_blank');
      } else {
        setError(data.error || '生成链接失败，请重试');
      }
    } catch (error) {
      console.error('[Frontend] Error:', error);
      setError('网络错误，请稍后重试');
    } finally {
      setTelegramLoading(false);
    }
  };




  const submitLabel = loading ? '登录中…' : '立即登录';

  return (
    <div translate='no' className='jw-root jw-auth'>
      {/* 顶部一束品牌蓝辉光，和目标站 hero 的冷光呼应 */}
      <div className='jw-auth-bg' aria-hidden='true' />

      <div className='jw-auth-card'>
        {/* 品牌区：方块 logo + 站点名 */}
        <div className='jw-auth-brand'>
          <span className='tb-mark'>{(siteName || '君').charAt(0)}</span>
          <h1>{siteName || '君砚影视'}</h1>
        </div>
        <p className='jw-auth-sub'>欢迎回来，请登录后继续观影</p>

        <form onSubmit={handleSubmit}>
          {shouldAskUsername && (
            <>
              <label htmlFor='username' className='jw-auth-label'>
                用户名
              </label>
              <div className='jw-auth-field'>
                <User />
                <input
                  id='username'
                  type='text'
                  autoComplete='username'
                  placeholder='请输入用户名'
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </>
          )}

          <label htmlFor='password' className='jw-auth-label'>
            密码
          </label>
          <div className='jw-auth-field'>
            <Lock />
            <input
              id='password'
              type='password'
              autoComplete='current-password'
              placeholder='请输入访问密码'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && (
            <div role='alert' className='jw-auth-err'>
              <AlertCircle className='h-4 w-4 shrink-0' />
              <span>{error}</span>
            </div>
          )}

          <button
            type='submit'
            disabled={!password || loading || (shouldAskUsername && !username)}
            className='jw-auth-btn'
          >
            {submitLabel}
          </button>

          {shouldAskUsername && (
            <p className='jw-auth-foot'>
              还没有账户？<Link href='/register'>立即注册</Link>
              <UserPlus className='ml-1 inline h-3.5 w-3.5 align-[-2px]' />
            </p>
          )}
        </form>

        {telegramEnabled && (
          <>
            <div className='jw-auth-sep'>
              <span>或使用 Telegram 登录</span>
            </div>
            <div className='jw-auth-field'>
              <Send />
              <input
                type='text'
                value={telegramUsername}
                onChange={(e) => setTelegramUsername(e.target.value)}
                placeholder='输入您的 Telegram 用户名'
                disabled={telegramLoading}
              />
            </div>
            <p className='jw-auth-tip'>💡 输入您的 Telegram 用户名（不含 @）</p>
            <button
              type='button'
              onClick={handleTelegramLogin}
              disabled={telegramLoading || !telegramUsername.trim()}
              className='jw-auth-alt mt-3'
            >
              {telegramLoading ? '正在打开 Telegram…' : '通过 Telegram 登录'}
            </button>

            {telegramDeepLink && (
              <div className='jw-auth-deep'>
                📱 已在新标签页打开 Telegram
                <br />
                如果没有自动打开，请点击{' '}
                <a href={telegramDeepLink} target='_blank' rel='noopener noreferrer'>
                  这里
                </a>
              </div>
            )}
          </>
        )}

        {oidcEnabled && shouldAskUsername && (
          <>
            <div className='jw-auth-sep'>
              <span>或</span>
            </div>
            {oidcProviders.length > 0 ? (
              <div className='flex flex-col gap-2.5'>
                {oidcProviders.map((provider) => {
                  // 优先使用 provider.id，如果是自定义 provider 则从 issuer 推断
                  const providerId = provider.id.toLowerCase();
                  const detectedProvider = ['google', 'github', 'microsoft', 'facebook', 'wechat', 'apple', 'linuxdo'].includes(providerId)
                    ? (providerId as 'google' | 'github' | 'microsoft' | 'facebook' | 'wechat' | 'apple' | 'linuxdo')
                    : detectProvider(provider.issuer || provider.buttonText);
                  const buttonStyle = getProviderButtonStyle(detectedProvider);
                  const customText = provider.buttonText && provider.buttonText !== '使用OIDC登录' ? provider.buttonText : undefined;
                  const buttonText = getProviderButtonText(detectedProvider, customText);

                  return (
                    <button
                      key={provider.id}
                      type='button'
                      onClick={() => (window.location.href = `/api/auth/oidc/login?provider=${provider.id}`)}
                      className={`jw-auth-alt inline-flex items-center justify-center ${buttonStyle}`}
                    >
                      <OIDCProviderLogo provider={detectedProvider} />
                      <span className='ml-2'>{buttonText}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* 单 Provider 按钮（向后兼容） */
              (() => {
                const provider = detectProvider(oidcIssuer || oidcButtonText);
                const buttonStyle = getProviderButtonStyle(provider);
                const customText = oidcButtonText && oidcButtonText !== '使用OIDC登录' ? oidcButtonText : undefined;
                const buttonText = getProviderButtonText(provider, customText);

                return (
                  <button
                    type='button'
                    onClick={() => (window.location.href = '/api/auth/oidc/login')}
                    className={`jw-auth-alt inline-flex items-center justify-center ${buttonStyle}`}
                  >
                    <OIDCProviderLogo provider={provider} />
                    <span className='ml-2'>{buttonText}</span>
                  </button>
                );
              })()
            )}
          </>
        )}

        {/* 版本信息（保留原来的更新检测结果） */}
        <VersionDisplay />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageClient />
    </Suspense>
  );
}
