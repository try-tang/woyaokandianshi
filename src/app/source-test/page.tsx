'use client';

import {
  ArrowLeftIcon,
  MagnifyingGlassIcon,
  ShieldExclamationIcon,
} from '@heroicons/react/24/outline';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import SourceTestModule from '@/components/SourceTestModule';

export default function SourceTestPage() {
  const router = useRouter();
  const [accessStatus, setAccessStatus] = useState<
    'checking' | 'authorized' | 'unauthorized'
  >('checking');

  useEffect(() => {
    let cancelled = false;

    const verifyAccess = async () => {
      try {
        const response = await fetch('/api/admin/role', {
          method: 'GET',
          cache: 'no-store',
        });

        if (!response.ok) {
          throw new Error('forbidden');
        }

        if (!cancelled) {
          setAccessStatus('authorized');
        }
      } catch (error) {
        if (!cancelled) {
          setAccessStatus('unauthorized');
        }
      }
    };

    verifyAccess();

    return () => {
      cancelled = true;
    };
  }, []);

  if (accessStatus === 'checking') {
    return (
      <div className='jw-root' style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <span className='results-status'>正在校验访问权限…</span>
      </div>
    );
  }

  if (accessStatus === 'unauthorized') {
    return (
      <div className='jw-root' style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '0 16px' }}>
        <div className='jw-auth-card' style={{ textAlign: 'center' }}>
          <div
            className='svc-ico'
            style={{ margin: '0 auto 12px', width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center', color: 'var(--hot)' }}
          >
            <ShieldExclamationIcon className='h-5 w-5' />
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: 17, fontWeight: 700 }}>无访问权限</h1>
          <p className='jw-auth-sub' style={{ margin: '0 0 16px' }}>
            源检测功能仅向管理员开放，请联系站长或管理员获取访问权限。
          </p>
          <button type='button' onClick={() => router.replace('/')} className='jw-auth-btn'>
            返回首页
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='jw-root view'>
      <div className='view-head'>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type='button' onClick={() => router.back()} className='pg-btn' aria-label='返回'>
            ‹
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className='svc-ico' style={{ color: 'var(--brand)' }}>
              <MagnifyingGlassIcon className='h-4 w-4' />
            </span>
            <h2>源检测工具</h2>
          </div>
        </div>
        <span className='hint'>测试各个源的搜索性能和质量</span>
      </div>

      <SourceTestModule />
    </div>
  );
}
