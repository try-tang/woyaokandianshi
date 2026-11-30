'use client';

import { AlertCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { useSite } from '@/components/SiteProvider';

import { VersionDisplay } from './VersionDisplay';

interface RegisterDisabledPageProps {
  reason: string;
}

export default function RegisterDisabledPage({ reason }: RegisterDisabledPageProps) {
  const router = useRouter();
  const { siteName } = useSite();

  return (
    <div translate='no' className='jw-root jw-auth'>
      <div className='jw-auth-bg' aria-hidden='true' />

      <div className='jw-auth-card'>
        <div className='jw-auth-brand'>
          <span className='tb-mark'>{(siteName || '君').charAt(0)}</span>
          <h1>{siteName || '君砚影视'}</h1>
        </div>
        <p className='jw-auth-sub'>注册功能暂不可用</p>

        <div className='jw-auth-err' style={{ borderColor: 'rgba(255,196,77,.32)', background: 'rgba(255,196,77,.1)', color: 'var(--gold)' }}>
          <AlertCircle className='h-4 w-4 shrink-0' />
          <span>{reason || '管理员已关闭用户注册功能'}</span>
        </div>

        <p className='jw-auth-sub' style={{ margin: '4px 0 16px' }}>
          如需注册账户，请联系网站管理员
        </p>

        <button type='button' onClick={() => router.push('/login')} className='jw-auth-btn'>
          返回登录 →
        </button>

        <VersionDisplay />
      </div>
    </div>
  );
}
