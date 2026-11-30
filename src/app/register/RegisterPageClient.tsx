/* eslint-disable @typescript-eslint/no-explicit-any */

'use client';

import { AlertCircle, CheckCircle, Lock, Shield, Sparkles, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { useSite } from '@/components/SiteProvider';


import { VersionDisplay } from './VersionDisplay';

interface RegisterPageClientProps {
  requireInviteCode: boolean;
}

function RegisterForm({ requireInviteCode }: RegisterPageClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);


  const { siteName } = useSite();
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!username || !password || !confirmPassword) {
      setError('请填写完整信息');
      return;
    }

    if (requireInviteCode && !inviteCode) {
      setError('请输入邀请码');
      return;
    }

    if (password !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }

    try {
      setLoading(true);
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username,
          password,
          confirmPassword,
          inviteCode: inviteCode || undefined,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        // 显示成功消息，稍等一下再跳转
        setError(null);
        setSuccess('注册成功！正在跳转...');

        // Upstash 需要额外延迟等待数据同步
        const delay = data.needDelay ? 2500 : 1500;

        setTimeout(() => {
          const redirect = searchParams.get('redirect') || '/';
          router.replace(redirect);
        }, delay);
      } else {
        const data = await res.json();
        setError(data.error ?? '注册失败');
      }
    } catch (error) {
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div translate='no' className='jw-root jw-auth'>
      <div className='jw-auth-bg' aria-hidden='true' />

      <div className='jw-auth-card'>
        <div className='jw-auth-brand'>
          <span className='tb-mark'>{(siteName || '君').charAt(0)}</span>
          <h1>{siteName || '君砚影视'}</h1>
        </div>
        <p className='jw-auth-sub'>创建您的新账户</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor='username' className='jw-auth-label'>
            用户名
          </label>
          <div className='jw-auth-field'>
            <User />
            <input
              id='username'
              type='text'
              autoComplete='username'
              placeholder='3-20位字母数字下划线'
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <label htmlFor='password' className='jw-auth-label'>
            密码
          </label>
          <div className='jw-auth-field'>
            <Lock />
            <input
              id='password'
              type='password'
              autoComplete='new-password'
              placeholder='至少6位字符'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <label htmlFor='confirmPassword' className='jw-auth-label'>
            确认密码
          </label>
          <div className='jw-auth-field'>
            <Shield />
            <input
              id='confirmPassword'
              type='password'
              autoComplete='new-password'
              placeholder='再次输入密码'
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {requireInviteCode && (
            <>
              <label htmlFor='inviteCode' className='jw-auth-label'>
                邀请码
              </label>
              <div className='jw-auth-field'>
                <Sparkles />
                <input
                  id='inviteCode'
                  type='text'
                  autoComplete='off'
                  placeholder='请输入邀请码'
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                />
              </div>
            </>
          )}

          {error && (
            <div role='alert' className='jw-auth-err'>
              <AlertCircle className='h-4 w-4 shrink-0' />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div role='status' className='jw-auth-err' style={{ borderColor: 'rgba(79,209,139,.32)', background: 'rgba(79,209,139,.1)', color: '#4fd18b' }}>
              <CheckCircle className='h-4 w-4 shrink-0' />
              <span>{success}</span>
            </div>
          )}

          <button
            type='submit'
            disabled={!username || !password || !confirmPassword || loading || !!success}
            className='jw-auth-btn'
          >
            {loading ? '注册中…' : success ? '注册成功，正在跳转…' : '立即注册'}
          </button>

          <p className='jw-auth-foot'>
            已有账户？<Link href='/login' prefetch>立即登录</Link>
            <Lock className='ml-1 inline h-3.5 w-3.5 align-[-2px]' />
          </p>
        </form>

        <VersionDisplay />
      </div>
    </div>
  );
}
export default function RegisterPageClient(props: RegisterPageClientProps) {
  return (
    <Suspense fallback={null}>
      <RegisterForm {...props} />
    </Suspense>
  );
}
