'use client';

import { AlertCircle, CheckCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

import { CURRENT_VERSION } from '@/lib/version';
import { checkForUpdates, UpdateStatus } from '@/lib/version_check';

export function VersionDisplay() {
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
