'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { ChevronUp } from 'lucide-react';

import { getAuthInfoFromBrowserCookie } from '@/lib/auth';
import { PlayRecord, ReleaseCalendarItem } from '@/lib/types';
import type { WatchingUpdate } from '@/hooks/useWatchingUpdates';

import PageLayout from '@/components/PageLayout';
import VideoCard from '@/components/VideoCard';
import {
  useAdminStatsQuery,
  useUserStatsQuery,
  usePlayStatsWatchingUpdatesQuery,
  useUpcomingReleasesQuery,
  useInvalidatePlayStats,
} from '@/hooks/usePlayStatsQueries';

// 用户等级系统
const USER_LEVELS = [
  { level: 1, name: "新星观众", icon: "🌟", minLogins: 1, maxLogins: 9, description: "刚刚开启观影之旅", gradient: "from-slate-400 to-slate-600" },
  { level: 2, name: "常客影迷", icon: "🎬", minLogins: 10, maxLogins: 49, description: "热爱电影的观众", gradient: "from-blue-400 to-blue-600" },
  { level: 3, name: "资深观众", icon: "📺", minLogins: 50, maxLogins: 199, description: "对剧集有独特品味", gradient: "from-emerald-400 to-emerald-600" },
  { level: 4, name: "影院达人", icon: "🎭", minLogins: 200, maxLogins: 499, description: "深度电影爱好者", gradient: "from-violet-400 to-violet-600" },
  { level: 5, name: "观影专家", icon: "🏆", minLogins: 500, maxLogins: 999, description: "拥有丰富观影经验", gradient: "from-amber-400 to-amber-600" },
  { level: 6, name: "传奇影神", icon: "👑", minLogins: 1000, maxLogins: 2999, description: "影视界的传奇人物", gradient: "from-red-400 via-red-500 to-red-600" },
  { level: 7, name: "殿堂影帝", icon: "💎", minLogins: 3000, maxLogins: 9999, description: "影视殿堂的至尊", gradient: "from-pink-400 via-pink-500 to-pink-600" },
  { level: 8, name: "永恒之光", icon: "✨", minLogins: 10000, maxLogins: Infinity, description: "永恒闪耀的观影之光", gradient: "from-indigo-400 via-purple-500 to-pink-500" }
];

function calculateUserLevel(loginCount: number) {
  // 0次登录的特殊处理
  if (loginCount === 0) {
    return {
      level: 0,
      name: "待激活",
      icon: "💤",
      minLogins: 0,
      maxLogins: 0,
      description: "尚未开始观影之旅",
      gradient: "from-gray-400 to-gray-500"
    };
  }

  for (const level of USER_LEVELS) {
    if (loginCount >= level.minLogins && loginCount <= level.maxLogins) {
      return level;
    }
  }
  return USER_LEVELS[USER_LEVELS.length - 1];
}

function formatLoginDisplay(loginCount: number) {
  const userLevel = calculateUserLevel(loginCount);

  return {
    isSimple: false,
    level: userLevel,
    displayCount: loginCount === 0 ? '0' :
                  loginCount > 10000 ? '10000+' :
                  loginCount > 1000 ? `${Math.floor(loginCount / 1000)}k+` :
                  loginCount.toString()
  };
}

import { PlayStatsResult } from '@/app/api/admin/play-stats/route';

const PlayStatsPage: React.FC = () => {
  const router = useRouter();
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());
  const [authInfo, setAuthInfo] = useState<{ username?: string; role?: string } | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [showWatchingUpdates, setShowWatchingUpdates] = useState(false);
  const [activeTab, setActiveTab] = useState<'admin' | 'personal'>('admin'); // 新增Tab状态

  // 🚀 TanStack Query - 管理员统计数据
  const {
    data: statsData = null,
    error: adminError,
    isLoading: adminLoading,
  } = useAdminStatsQuery(!!authInfo && isAdmin);

  // 🚀 TanStack Query - 用户个人统计数据
  const {
    data: userStats = null,
    error: userError,
    isLoading: userLoading,
  } = useUserStatsQuery(!!authInfo);

  // 🚀 TanStack Query - 追番更新
  const {
    data: watchingUpdates = null,
  } = usePlayStatsWatchingUpdatesQuery(!!authInfo);

  // 🚀 TanStack Query - 即将上映
  const {
    data: upcomingReleases = [],
    isLoading: upcomingLoading,
  } = useUpcomingReleasesQuery(!!authInfo);

  // 🚀 TanStack Query - 刷新所有数据
  const invalidatePlayStats = useInvalidatePlayStats();

  // 兼容旧代码的loading和error状态
  const loading = isAdmin ? (adminLoading || userLoading) : userLoading;
  const error = adminError?.message || userError?.message || null;
  const upcomingInitialized = !upcomingLoading;

  // 检查用户权限
  useEffect(() => {
    const auth = getAuthInfoFromBrowserCookie();
    if (!auth || !auth.username) {
      router.push('/login');
      return;
    }

    setAuthInfo(auth);
    const adminRole = auth.role === 'admin' || auth.role === 'owner';
    setIsAdmin(adminRole);
  }, [router]);

  // 时间格式化函数
  const formatTime = (seconds: number): string => {
    if (seconds === 0) return '00:00';

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = Math.round(seconds % 60);

    if (hours === 0) {
      return `${minutes.toString().padStart(2, '0')}:${remainingSeconds
        .toString()
        .padStart(2, '0')}`;
    } else {
      return `${hours.toString().padStart(2, '0')}:${minutes
        .toString()
        .padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
  };

  const formatDateTime = (timestamp: number): string => {
    if (!timestamp) return '未知时间';

    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return '时间格式错误';

    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
    });
  };

  // 🚀 数据获取由 TanStack Query 自动管理

  // 清理过期缓存
  const cleanExpiredCache = useCallback(() => {
    const CACHE_DURATION = 2 * 60 * 60 * 1000; // 2小时
    const now = Date.now();

    // 检查即将上映缓存
    const cacheTimeKey = 'upcoming_releases_cache_time';
    const cachedTime = localStorage.getItem(cacheTimeKey);

    if (cachedTime) {
      const age = now - parseInt(cachedTime);
      if (age >= CACHE_DURATION) {
        localStorage.removeItem('upcoming_releases_cache');
        localStorage.removeItem(cacheTimeKey);
        console.log('已清理过期的即将上映缓存');
      }
    }

    // 清理其他可能过期的缓存项
    const keysToCheck = [
      'moontv_watching_updates',
      'moontv_last_update_check',
      'release_calendar_all_data',
      'release_calendar_all_data_time'
    ];

    // 检查追番更新缓存（这个有不同的过期时间）
    const watchingUpdateTime = localStorage.getItem('moontv_last_update_check');
    if (watchingUpdateTime) {
      const WATCHING_CACHE_DURATION = 30 * 60 * 1000; // 30分钟
      const age = now - parseInt(watchingUpdateTime);
      if (age >= WATCHING_CACHE_DURATION) {
        localStorage.removeItem('moontv_watching_updates');
        localStorage.removeItem('moontv_last_update_check');
        console.log('已清理过期的追番更新缓存');
      }
    }

    // 检查发布日历缓存
    keysToCheck.forEach(key => {
      if (key.endsWith('_time')) {
        const timeStr = localStorage.getItem(key);
        if (timeStr) {
          const age = now - parseInt(timeStr);
          if (age >= CACHE_DURATION) {
            const dataKey = key.replace('_time', '');
            localStorage.removeItem(dataKey);
            localStorage.removeItem(key);
            console.log(`已清理过期缓存: ${dataKey}`);
          }
        }
      }
    });
  }, []);

  // 🚀 即将上映由 TanStack Query 自动管理

  // 处理刷新按钮点击
  const handleRefreshClick = async () => {
    console.log('刷新按钮被点击');
    try {
      await invalidatePlayStats();
      console.log('所有数据已刷新');
    } catch (error) {
      console.error('刷新数据失败:', error);
    }
  };

  // 切换用户详情展开状态（仅管理员）
  const toggleUserExpanded = (username: string) => {
    setExpandedUsers((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(username)) {
        newSet.delete(username);
      } else {
        newSet.add(username);
      }
      return newSet;
    });
  };

  // 获取进度百分比
  const getProgressPercentage = (
    playTime: number,
    totalTime: number
  ): number => {
    if (!totalTime || totalTime === 0) return 0;
    return Math.min(Math.round((playTime / totalTime) * 100), 100);
  };

  // 跳转到播放页面
  const handlePlayRecord = (record: PlayRecord) => {
    const searchTitle = record.search_title || record.title;
    const params = new URLSearchParams({
      title: record.title,
      year: record.year,
      stitle: searchTitle,
      stype: record.total_episodes > 1 ? 'tv' : 'movie',
    });

    router.push(`/play?${params.toString()}`);
  };

  // 检查是否支持播放统计
  const storageType =
    typeof window !== 'undefined' && (window as any).RUNTIME_CONFIG?.STORAGE_TYPE
      ? (window as any).RUNTIME_CONFIG.STORAGE_TYPE
      : 'localstorage';

  // 🚀 数据获取由 TanStack Query 的 enabled 选项自动控制
  // 当 authInfo 和 isAdmin 变化时，queries 自动重新执行

  // 处理401重定向
  useEffect(() => {
    if (adminError?.message === 'UNAUTHORIZED' || userError?.message === 'UNAUTHORIZED') {
      router.push('/login');
    }
  }, [adminError, userError, router]);

  // 监听播放记录更新事件，刷新追番数据
  useEffect(() => {
    if (!authInfo) return;

    let updateTimeout: ReturnType<typeof setTimeout> | null = null;
    const handlePlayRecordsUpdate = () => {
      console.log('播放记录更新，重新检查 watchingUpdates');

      // 🔧 防抖：避免无限循环，1秒内只执行一次
      if (updateTimeout) {
        console.log('⏸️ 防抖：跳过本次更新请求');
        return;
      }

      updateTimeout = setTimeout(() => {
        updateTimeout = null;
      }, 1000);

      invalidatePlayStats();
    };

    window.addEventListener('playRecordsUpdated', handlePlayRecordsUpdate);

    return () => {
      window.removeEventListener('playRecordsUpdated', handlePlayRecordsUpdate);
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }
    };
  }, [authInfo, invalidatePlayStats]);

  // 处理追番更新卡片点击
  const handleWatchingUpdatesClick = () => {
    console.log('点击追番卡片，watchingUpdates:', watchingUpdates);
    console.log('updatedCount:', watchingUpdates?.updatedCount);
    console.log('continueWatchingCount:', watchingUpdates?.continueWatchingCount);

    if (watchingUpdates && ((watchingUpdates.updatedCount || 0) > 0 || (watchingUpdates.continueWatchingCount || 0) > 0)) {
      console.log('条件满足，显示弹窗');
      setShowWatchingUpdates(true);
      console.log('setShowWatchingUpdates(true) 已调用');

      // 强制刷新状态
      setTimeout(() => {
        setShowWatchingUpdates(prev => {
          console.log('强制状态更新，当前值:', prev);
          return true;
        });
      }, 100);
    } else {
      console.log('条件不满足，不显示弹窗');
    }
  };

  // 测试函数：强制显示弹窗
  const forceShowPopup = () => {
    console.log('强制显示弹窗');
    setShowWatchingUpdates(true);
  };

  // 关闭追番更新详情
  const handleCloseWatchingUpdates = () => {
    setShowWatchingUpdates(false);
  };

  // 格式化更新时间
  const formatLastUpdate = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));

    if (minutes < 1) return '刚刚更新';
    if (minutes < 60) return `${minutes}分钟前`;

    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}小时前`;

    const days = Math.floor(hours / 24);
    return `${days}天前`;
  };

  // 监听滚动位置，显示/隐藏回到顶部按钮
  useEffect(() => {
    // 获取滚动位置的函数
    const getScrollTop = () => {
      return document.body.scrollTop || document.documentElement.scrollTop || 0;
    };

    // 滚动事件处理
    const handleScroll = () => {
      const scrollTop = getScrollTop();
      setShowBackToTop(scrollTop > 300);
    };

    // 监听 body 元素的滚动事件（参考搜索页面的实现方式）
    document.body.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      document.body.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // 返回顶部功能
  const scrollToTop = () => {
    try {
      // 根据搜索页面的调试结果，真正的滚动容器是 document.body
      document.body.scrollTo({
        top: 0,
        behavior: 'smooth',
      });
    } catch (error) {
      // 如果平滑滚动完全失败，使用立即滚动
      document.body.scrollTop = 0;
    }
  };

  // 未授权时显示加载
  if (!authInfo) {
    return (
      <PageLayout activePath="/play-stats">
        <div style={{ padding: '0 16px' }}>
          <div className='results-loading' style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '60px 0', fontSize: 13, color: 'var(--txt-3)' }}>
            <svg
              style={{ width: 20, height: 20 }}
              className='animate-spin'
              fill='none'
              stroke='currentColor'
              viewBox='0 0 24 24'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2'
                d='M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
              />
            </svg>
            <span>检查权限中...</span>
          </div>
        </div>
      </PageLayout>
    );
  }

  if (loading) {
    return (
      <PageLayout activePath="/play-stats">
        <div style={{ padding: '0 16px' }}>
          <div className='results-loading' style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '60px 0', fontSize: 13, color: 'var(--txt-3)' }}>
            <svg
              style={{ width: 20, height: 20 }}
              className='animate-spin'
              fill='none'
              stroke='currentColor'
              viewBox='0 0 24 24'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2'
                d='M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
              />
            </svg>
            <span>正在加载{isAdmin ? '播放统计' : '个人统计'}...</span>
          </div>
        </div>
      </PageLayout>
    );
  }

  if (storageType === 'localstorage') {
    return (
      <PageLayout activePath="/play-stats">
        <div style={{ padding: '0 16px' }}>
          <div className='view-head' style={{ padding: '6px 0 0' }}>
            <h2>{isAdmin ? '播放统计' : '个人统计'}</h2>
            <span className='hint'>
              {isAdmin ? '查看用户播放数据和趋势分析' : '查看您的个人播放记录和统计'}
            </span>
          </div>

          <div style={{ marginTop: 16, padding: 18, borderRadius: 'var(--r-l)', background: 'rgba(255,176,32,.08)', border: '1px solid rgba(255,176,32,.28)' }}>
            <div className='flex items-center' style={{ gap: 12 }}>
              <div style={{ color: 'var(--gold)' }}>
                <svg
                  style={{ width: 22, height: 22 }}
                  fill='none'
                  stroke='currentColor'
                  viewBox='0 0 24 24'
                >
                  <path
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth='2'
                    d='M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5C2.962 17.333 3.924 19 5.464 19z'
                  />
                </svg>
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--gold)' }}>
                  统计功能不可用
                </h3>
                <p style={{ margin: '4px 0 0', fontSize: 12.5, lineHeight: 1.6, color: 'var(--txt-2)' }}>
                  当前使用本地存储模式（localStorage），不支持统计功能。
                  <br />
                  如需使用此功能，请配置 Redis 或 Upstash 数据库存储。
                </p>
              </div>
            </div>
          </div>
        </div>
      </PageLayout>
    );
  }

  // 管理员统计页面渲染
  if (isAdmin && statsData && userStats) {
    return (
      <PageLayout activePath="/play-stats">
        <div style={{ padding: '0 16px' }}>
          {/* 页面标题和描述 */}
          <div className='view-head' style={{ padding: '6px 0 0' }}>
            <h2>播放统计</h2>
            <span className='hint'>
              {activeTab === 'admin' ? '查看全站播放数据和趋势分析' : '查看您的个人播放记录和统计'}
            </span>
          </div>

          {/* Tab切换和刷新按钮 */}
          <div className='flex justify-between items-end' style={{ marginBottom: 14, marginTop: 6 }}>
            {/* Tab 切换 */}
            <div className='seg' style={{ padding: '0 0 6px' }}>
              <button
                onClick={() => setActiveTab('admin')}
                className={`seg-item ${activeTab === 'admin' ? 'active' : ''}`}
              >
                全站统计
              </button>
              <button
                onClick={() => setActiveTab('personal')}
                className={`seg-item ${activeTab === 'personal' ? 'active' : ''}`}
              >
                我的统计
              </button>
            </div>

            {/* 刷新按钮 */}
            <button
              onClick={handleRefreshClick}
              disabled={loading}
              className='btn-ghost'
              style={{ height: 32, fontSize: 12.5, padding: '0 13px', gap: 6, marginBottom: 2, opacity: loading ? 0.6 : 1 }}
            >
              <svg
                style={{ width: 14, height: 14 }}
                className={loading ? 'animate-spin' : ''}
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth='2'
                  d='M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
                />
              </svg>
              <span>{loading ? '刷新中...' : '刷新数据'}</span>
            </button>
          </div>

          {/* 错误提示 */}
          {error && (
            <div style={{ marginBottom: 16, padding: 14, borderRadius: 'var(--r-m)', background: 'rgba(255,64,96,.09)', border: '1px solid rgba(255,64,96,.3)' }}>
              <div className='flex items-center' style={{ gap: 12 }}>
                <div style={{ color: 'var(--hot)' }}>
                  <svg
                    style={{ width: 18, height: 18 }}
                    fill='none'
                    stroke='currentColor'
                    viewBox='0 0 24 24'
                  >
                    <path
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth='2'
                      d='M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
                    />
                  </svg>
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--hot)' }}>
                    获取统计数据失败
                  </h4>
                  <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--txt-2)' }}>
                    {error}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 内容 */}
          {activeTab === 'admin' ? (
            /* 全站统计内容 */
            <>
              {/* 全站统计概览 */}
              <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3 mb-6'>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--brand)' }}>
                    {statsData.totalUsers}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    总用户数
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--txt)' }}>
                    {formatTime(statsData.totalWatchTime)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    总观看时长
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--gold)' }}>
                    {statsData.totalPlays}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    总播放次数
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--txt)' }}>
                    {formatTime(statsData.avgWatchTimePerUser)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    人均观看时长
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--brand)' }}>
                    {Math.round(statsData.avgPlaysPerUser)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    人均播放次数
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--hot)' }}>
                    {statsData.registrationStats.todayNewUsers}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    今日新增用户
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--txt)' }}>
                    {statsData.activeUsers.daily}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    日活跃用户
                  </div>
                </div>
              </div>

              {/* 图表区域 */}
              <div className='grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3 mb-6'>
                {/* 近7天播放趋势 */}
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: 16 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>
                    近7天播放趋势
                  </h3>
                  <div>
                    {statsData.dailyStats.map((stat) => (
                      <div key={stat.date} className='flex items-center justify-between' style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                        <span style={{ fontSize: 12.5, color: 'var(--txt-3)' }}>
                          {formatDate(stat.date)}
                        </span>
                        <div className='flex items-center' style={{ gap: 12, fontSize: 12.5 }}>
                          <span style={{ color: 'var(--txt)' }}>
                            {formatTime(stat.watchTime)}
                          </span>
                          <span style={{ color: 'var(--brand)' }}>
                            {stat.plays}次
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 近7天注册趋势 */}
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: 16 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>
                    近7天注册趋势
                  </h3>
                  <div>
                    {statsData.registrationStats.registrationTrend.map((stat) => (
                      <div key={stat.date} className='flex items-center justify-between' style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                        <span style={{ fontSize: 12.5, color: 'var(--txt-3)' }}>
                          {formatDate(stat.date)}
                        </span>
                        <div className='flex items-center' style={{ gap: 6 }}>
                          <span style={{ fontSize: 12.5, color: 'var(--txt)' }}>
                            {stat.newUsers} 人
                          </span>
                          {stat.newUsers > 0 && (
                            <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--brand)' }}></div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 用户活跃度统计 */}
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: 16 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>
                    用户活跃度统计
                  </h3>
                  <div>
                    <div className='flex items-center justify-between' style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                      <span style={{ fontSize: 12.5, color: 'var(--txt-3)' }}>日活跃用户</span>
                      <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>
                        {statsData.activeUsers.daily}
                      </span>
                    </div>
                    <div className='flex items-center justify-between' style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                      <span style={{ fontSize: 12.5, color: 'var(--txt-3)' }}>周活跃用户</span>
                      <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--brand)' }}>
                        {statsData.activeUsers.weekly}
                      </span>
                    </div>
                    <div className='flex items-center justify-between' style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                      <span style={{ fontSize: 12.5, color: 'var(--txt-3)' }}>月活跃用户</span>
                      <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--gold)' }}>
                        {statsData.activeUsers.monthly}
                      </span>
                    </div>
                    <div style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
                      <div style={{ fontSize: 11.5, color: 'var(--txt-3)' }}>
                        活跃度 = 最近有播放记录的用户
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 热门来源统计 */}
              <div className='mb-6'>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: 16 }}>
                  <h3 style={{ margin: '0 0 10px', fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>
                    热门视频来源
                  </h3>
                  <div>
                    {statsData.topSources.map((source, index) => (
                      <div key={source.source} className='flex items-center justify-between' style={{ padding: '7px 0', borderBottom: '1px solid var(--line)' }}>
                        <div className='flex items-center' style={{ gap: 9 }}>
                          <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--surface-2)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11.5, fontWeight: 700, color: index < 3 ? 'var(--gold)' : 'var(--txt-3)' }}>
                            {index + 1}
                          </span>
                          <span style={{ fontSize: 13, color: 'var(--txt)' }}>
                            {source.source}
                          </span>
                        </div>
                        <span style={{ fontSize: 12.5, color: 'var(--txt-3)' }}>
                          {source.count} 次
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              </div>

              {/* 用户播放统计 */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <span style={{ width: 3, height: 14, borderRadius: 2, background: 'var(--brand)' }} />
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>
                    用户播放统计
                  </h3>
                  <span style={{ fontSize: 12, color: 'var(--txt-3)' }}>
                    共 {statsData.userStats.length} 位用户
                  </span>
                </div>
                <div className='space-y-3'>
                  {statsData.userStats.map((userStat) => (
                    <div
                      key={userStat.username}
                      style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', overflow: 'hidden' }}
                    >
                      {/* 用户概览行 */}
                      <div
                        style={{ padding: 14, cursor: 'pointer' }}
                        onClick={() => toggleUserExpanded(userStat.username)}
                      >
                        {/* 移动端：垂直布局；桌面端：水平布局 */}
                        <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
                          <div className='flex items-start min-w-0' style={{ gap: 12 }}>
                            <div className='shrink-0'>
                              <div style={{ width: 38, height: 38, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--brand-soft)', color: 'var(--brand)' }}>
                                <span style={{ fontSize: 13.5, fontWeight: 700 }}>
                                  {userStat.username.charAt(0).toUpperCase()}
                                </span>
                              </div>
                            </div>
                            <div className='min-w-0 flex-1'>
                              <h5 style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>
                                {userStat.username}
                              </h5>
                              <p style={{ margin: '3px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
                                最后播放:{' '}
                                {userStat.lastPlayTime
                                  ? formatDateTime(userStat.lastPlayTime)
                                  : '从未播放'}
                              </p>
                              <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
                                注册天数: {userStat.registrationDays} 天
                              </p>
                              <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
                                最后登入:{' '}
                                {userStat.lastLoginTime !== userStat.createdAt
                                  ? formatDateTime(userStat.lastLoginTime)
                                  : '注册时'}
                              </p>
                              {(userStat as any).lastLoginIp && (
                                <p className='flex items-center flex-wrap' style={{ margin: '2px 0 0', gap: 4, fontSize: 11.5, color: 'var(--txt-3)' }}>
                                  <span>🌐</span>
                                  <span className='break-words' style={{ fontFamily: 'var(--font-mono, ui-monospace, monospace)' }}>{(userStat as any).lastLoginIp}</span>
                                  {(userStat as any).lastLoginLocation && (
                                    <span className='shrink-0' style={{ color: 'var(--brand)' }}>
                                      ({(userStat as any).lastLoginLocation})
                                    </span>
                                  )}
                                </p>
                              )}
                              {(userStat as any).lastLoginDevice && (
                                <p className='flex items-center' style={{ margin: '2px 0 0', gap: 4, fontSize: 11.5, color: 'var(--txt-3)' }}>
                                  <span>
                                    {(userStat as any).lastLoginDevice === 'mobile' ? '📱'
                                      : (userStat as any).lastLoginDevice === 'tablet' ? '📟'
                                      : '💻'}
                                  </span>
                                  <span className='truncate min-w-0'>
                                    {(userStat as any).lastLoginOs || ''}
                                    {(userStat as any).lastLoginBrowser ? ` · ${(userStat as any).lastLoginBrowser}` : ''}
                                  </span>
                                </p>
                              )}
                              <div style={{ marginTop: 4, fontSize: 11.5, color: 'var(--txt-3)' }}>
                                {(() => {
                                  const loginCount = userStat.loginCount || 0;
                                  const loginDisplay = formatLoginDisplay(loginCount);

                                  return (
                                    <div>
                                      <div className='flex items-center' style={{ gap: 5 }}>
                                        <span style={{ fontSize: 13, flexShrink: 0 }}>{loginDisplay.level.icon}</span>
                                        <span style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--gold)', lineHeight: 1.35 }}>
                                          {loginDisplay.level.name}
                                        </span>
                                      </div>
                                      <div style={{ fontSize: 11, color: 'var(--txt-3)', marginTop: 2 }}>
                                        {loginCount === 0 ? '尚未登录' : `${loginDisplay.displayCount}次登录`}
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>
                              {userStat.mostWatchedSource && (
                                <p className='truncate' style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
                                  常用来源: {userStat.mostWatchedSource}
                                </p>
                              )}
                            </div>
                          </div>
                          {/* 统计数字：移动端横排紧凑，桌面端右对齐 */}
                          <div className='flex items-center justify-between sm:justify-end' style={{ gap: 18, paddingLeft: 50 }}>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt)' }}>
                                {formatTime(userStat.totalWatchTime)}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--txt-3)' }}>
                                总观看时长
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt)' }}>
                                {userStat.totalPlays}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--txt-3)' }}>
                                播放次数
                              </div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt)' }}>
                                {formatTime(userStat.avgWatchTime)}
                              </div>
                              <div style={{ fontSize: 11, color: 'var(--txt-3)' }}>
                                平均时长
                              </div>
                            </div>
                            <div className='shrink-0'>
                              <svg
                                style={{ width: 16, height: 16, color: 'var(--txt-3)' }}
                                className={`transition-transform ${
                                  expandedUsers.has(userStat.username)
                                    ? 'rotate-180'
                                    : ''
                                }`}
                                fill='none'
                                stroke='currentColor'
                                viewBox='0 0 24 24'
                              >
                                <path
                                  strokeLinecap='round'
                                  strokeLinejoin='round'
                                  strokeWidth='2'
                                  d='M19 9l-7 7-7-7'
                                />
                              </svg>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* 展开的播放记录详情 */}
                      {expandedUsers.has(userStat.username) && (
                        <div style={{ padding: 14, background: 'var(--surface-2)', borderTop: '1px solid var(--line)' }}>
                          {((userStat as any).lastLoginIp || (userStat as any).lastLoginDevice) && (
                            <div style={{ marginBottom: 14, padding: 12, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)' }}>
                              <h6 style={{ margin: '0 0 8px', fontSize: 11, fontWeight: 600, color: 'var(--txt-3)', letterSpacing: '.04em' }}>
                                最近登入信息
                              </h6>
                              <div className='flex flex-col' style={{ gap: 6 }}>
                                {(userStat as any).lastLoginIp && (
                                  <div className='flex items-start min-w-0' style={{ gap: 6, fontSize: 11.5, color: 'var(--txt-2)' }}>
                                    <span className='shrink-0'>🌐</span>
                                    <span className='break-words flex-1 min-w-0' style={{ fontFamily: 'var(--font-mono, ui-monospace, monospace)' }}>{(userStat as any).lastLoginIp}</span>
                                    {(userStat as any).lastLoginLocation && (
                                      <span className='shrink-0' style={{ padding: '1px 6px', borderRadius: 'var(--r-s)', background: 'var(--brand-soft)', color: 'var(--brand)', fontSize: 11 }}>
                                        {(userStat as any).lastLoginLocation}
                                      </span>
                                    )}
                                  </div>
                                )}
                                {(userStat as any).lastLoginDevice && (
                                  <div className='flex items-center' style={{ gap: 6, fontSize: 11.5, color: 'var(--txt-2)' }}>
                                    <span className='shrink-0'>
                                      {(userStat as any).lastLoginDevice === 'mobile' ? '📱'
                                        : (userStat as any).lastLoginDevice === 'tablet' ? '📟'
                                        : '💻'}
                                    </span>
                                    <span className='truncate'>
                                      {[(userStat as any).lastLoginOs, (userStat as any).lastLoginBrowser].filter(Boolean).join(' · ')}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                          {userStat.recentRecords.length > 0 ? (
                            <>
                              <h6 style={{ margin: '0 0 10px', fontSize: 13, fontWeight: 600, color: 'var(--txt-2)' }}>
                                最近播放记录 (最多显示10条)
                              </h6>
                              <div className='grid grid-cols-1 lg:grid-cols-2' style={{ gap: 10 }}>
                                {userStat.recentRecords.map((record: any) => (
                                  <div
                                    key={record.title + record.save_time}
                                    className='flex items-center'
                                    style={{ gap: 12, padding: 10, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', cursor: 'pointer' }}
                                    onClick={() => handlePlayRecord(record)}
                                  >
                                    <div className='shrink-0 overflow-hidden' style={{ width: 48, height: 64, borderRadius: 'var(--r-s)', background: 'var(--surface-3)' }}>
                                      {record.cover ? (
                                        <Image
                                          src={record.cover}
                                          alt={record.title}
                                          width={48}
                                          height={64}
                                          className='w-full h-full object-cover'
                                          onError={(e) => {
                                            (
                                              e.target as HTMLImageElement
                                            ).style.display = 'none';
                                          }}
                                        />
                                      ) : (
                                        <div className='w-full h-full flex items-center justify-center' style={{ color: 'var(--txt-3)' }}>
                                          <svg
                                            style={{ width: 22, height: 22 }}
                                            fill='none'
                                            stroke='currentColor'
                                            viewBox='0 0 24 24'
                                          >
                                            <path
                                              strokeLinecap='round'
                                              strokeLinejoin='round'
                                              strokeWidth='2'
                                              d='M7 4V2a1 1 0 011-1h8a1 1 0 011 1v2m0 0V1a1 1 0 011-1h2a1 1 0 011 1v18a1 1 0 01-1 1H4a1 1 0 01-1-1V1a1 1 0 011-1h2'
                                            />
                                          </svg>
                                        </div>
                                      )}
                                    </div>
                                    <div className='flex-1 min-w-0'>
                                      <h6 className='truncate' style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--txt)' }}>
                                        {record.title}
                                      </h6>
                                      <p style={{ margin: '3px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
                                        来源: {record.source_name} | 年份:{' '}
                                        {record.year}
                                      </p>
                                      <p style={{ margin: '1px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
                                        第 {record.index} 集 / 共{' '}
                                        {record.total_episodes} 集
                                      </p>
                                      <div style={{ marginTop: 6 }}>
                                        <div className='flex items-center justify-between' style={{ marginBottom: 3, fontSize: 11, color: 'var(--txt-3)' }}>
                                          <span>播放进度</span>
                                          <span>
                                            {formatTime(record.play_time)} /{' '}
                                            {formatTime(record.total_time)} (
                                            {getProgressPercentage(
                                              record.play_time,
                                              record.total_time
                                            )}
                                            %)
                                          </span>
                                        </div>
                                        <div className='w-full' style={{ height: 4, borderRadius: 'var(--full)', background: 'var(--surface-3)' }}>
                                          <div
                                            style={{
                                              height: 4,
                                              borderRadius: 'var(--full)',
                                              background: 'linear-gradient(90deg,var(--brand),#0060ff)',
                                              width: `${getProgressPercentage(
                                                record.play_time,
                                                record.total_time
                                              )}%`,
                                            }}
                                          ></div>
                                        </div>
                                      </div>
                                    </div>
                                    <div className='shrink-0' style={{ textAlign: 'right' }}>
                                      <div style={{ fontSize: 11, color: 'var(--txt-3)' }}>
                                        {formatDateTime(record.save_time)}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </>
                          ) : (
                            <div className='results-empty'>该用户暂无播放记录</div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* 个人统计内容 */
            <>
              {/* 个人统计概览 */}
              <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-6'>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--brand)' }}>
                    {formatTime(userStats.totalWatchTime)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    总观看时长
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--txt)' }}>
                    {userStats.registrationDays || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    注册天数
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--gold)' }}>
                    {userStats.loginDays || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    登录天数
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--txt)' }}>
                    {userStats.totalMovies || userStats.totalPlays || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    观看影片
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--brand)' }}>
                    {userStats.totalPlays}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    总播放次数
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--txt)' }}>
                    {formatTime(userStats.avgWatchTime)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    平均观看时长
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  {(() => {
                    const loginCount = userStats.loginCount || 0;
                    const loginDisplay = formatLoginDisplay(loginCount);

                    return (
                      <div className="space-y-2">
                        <div className='flex items-center gap-2'>
                          <span style={{ fontSize: 20, flexShrink: 0 }}>{loginDisplay.level.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gold)', lineHeight: 1.3 }}>
                              {loginDisplay.level.name}
                            </div>
                          </div>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--txt-2)', lineHeight: 1.5 }}>
                          {loginDisplay.level.description}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--txt-3)' }}>
                          {loginCount === 0 ? '尚未登录' : `已登录 ${loginDisplay.displayCount} 次`}
                        </div>
                      </div>
                    );
                  })()}
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt)', wordBreak: 'break-all' }}>
                    {userStats.mostWatchedSource || '暂无'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    常用来源
                  </div>
                </div>
                {/* 新集数更新 */}
                <div
                  style={{
                    background: 'var(--surface)', borderRadius: 'var(--r-l)', padding: '14px 16px',
                    border: '1px solid ' + ((watchingUpdates?.updatedCount || 0) > 0 ? 'rgba(255,64,96,.45)' : 'var(--line)'),
                  }}
                >
                  <div style={{ fontSize: 21, fontWeight: 700, color: (watchingUpdates?.updatedCount || 0) > 0 ? 'var(--hot)' : 'var(--txt)' }}>
                    {watchingUpdates?.updatedCount || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    新集数更新
                  </div>
                  {(watchingUpdates?.updatedCount || 0) > 0 && (
                    <div style={{ fontSize: 11, color: 'var(--hot)', marginTop: 4 }}>
                      有新集数发布！
                    </div>
                  )}
                </div>

                {/* 继续观看提醒 */}
                <div
                  style={{
                    background: 'var(--surface)', borderRadius: 'var(--r-l)', padding: '14px 16px',
                    border: '1px solid ' + ((watchingUpdates?.continueWatchingCount || 0) > 0 ? 'rgba(0,166,255,.45)' : 'var(--line)'),
                  }}
                >
                  <div style={{ fontSize: 21, fontWeight: 700, color: (watchingUpdates?.continueWatchingCount || 0) > 0 ? 'var(--brand)' : 'var(--txt)' }}>
                    {watchingUpdates?.continueWatchingCount || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    继续观看
                  </div>
                  {(watchingUpdates?.continueWatchingCount || 0) > 0 && (
                    <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 4 }}>
                      有剧集待续看！
                    </div>
                  )}
                </div>
              </div>

              {/* 即将上映卡片 */}
              {(upcomingInitialized || upcomingLoading) && (
                <div style={{ marginBottom: 24 }}>
                  <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: 16 }}>
                    <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--txt)' }} className="flex items-center gap-2">
                          📅 即将上映
                        </h3>
                        <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--txt-3)' }}>
                          {upcomingLoading ? '正在获取最新内容...' : `未来两周将有 ${upcomingReleases.length} 部新内容上线`}
                        </p>
                      </div>
                      <button
                        onClick={() => router.push('/release-calendar')}
                        style={{ padding: '6px 12px', borderRadius: 'var(--full)', border: '1px solid var(--line-2)', background: 'none', color: 'var(--txt-2)', fontSize: 12.5 }}
                        className="transition-colors flex items-center gap-1"
                      >
                        <span>查看全部</span>
                        <svg style={{ width: 14, height: 14 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                        </svg>
                      </button>
                    </div>
                    {/* 横向滚动的发布项目 */}
                    <div className="flex space-x-4 overflow-x-auto pb-2 scrollbar-hide">
                      {upcomingLoading ? (
                        // Loading skeleton
                        Array.from({ length: 3 }).map((_, index) => (
                          <div key={`loading-${index}`} style={{ minWidth: 140, background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: 12, flexShrink: 0 }}>
                            <div style={{ height: 14, borderRadius: 'var(--r-s)', background: 'var(--surface-3)', marginBottom: 8 }}></div>
                            <div style={{ height: 11, borderRadius: 'var(--r-s)', background: 'var(--surface-3)', marginBottom: 8, width: '75%' }}></div>
                            <div style={{ height: 11, borderRadius: 'var(--r-s)', background: 'var(--surface-3)', marginBottom: 8, width: '50%' }}></div>
                            <div style={{ height: 11, borderRadius: 'var(--r-s)', background: 'var(--surface-3)', width: '66%' }}></div>
                          </div>
                        ))
                      ) : (
                        <div className="flex flex-col gap-6">
                          {/* 电影部分 */}
                          {upcomingReleases.filter(item => item.type === 'movie').length > 0 && (
                            <div className="w-full">
                              <div style={{ paddingBottom: 6, marginBottom: 10, borderBottom: '1px solid var(--line)', fontSize: 12.5, fontWeight: 600, color: 'var(--txt-2)' }} className="flex items-center gap-2">
                                🎬 电影
                              </div>
                              <div className="flex space-x-3 overflow-x-auto pb-1 w-full">
                                {upcomingReleases.filter(item => item.type === 'movie').slice(0, 7).map(item => (
                                  <div key={item.id} style={{ minWidth: 140, background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: 12, flexShrink: 0 }}>
                                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, color: 'var(--txt)' }} className="line-clamp-2" title={item.title}>
                                      {item.title}
                                    </div>
                                    <div style={{ fontSize: 11.5, color: 'var(--brand)', marginBottom: 4 }}>
                                      {new Date(item.releaseDate).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
                                    </div>
                                    <div style={{ fontSize: 11.5, color: 'var(--txt-3)' }} className="truncate">
                                      {item.region}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 电视剧部分 */}
                          {upcomingReleases.filter(item => item.type === 'tv').length > 0 && (
                            <div className="w-full">
                              <div style={{ paddingBottom: 6, marginBottom: 10, borderBottom: '1px solid var(--line)', fontSize: 12.5, fontWeight: 600, color: 'var(--txt-2)' }} className="flex items-center gap-2">
                                📺 电视剧
                              </div>
                              <div className="flex space-x-3 overflow-x-auto pb-1 w-full">
                                {upcomingReleases.filter(item => item.type === 'tv').slice(0, 7).map(item => (
                                  <div key={item.id} style={{ minWidth: 140, background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: 12, flexShrink: 0 }}>
                                    <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4, color: 'var(--txt)' }} className="line-clamp-2" title={item.title}>
                                      {item.title}
                                    </div>
                                    <div style={{ fontSize: 11.5, color: 'var(--brand)', marginBottom: 4 }}>
                                      {new Date(item.releaseDate).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
                                    </div>
                                    <div style={{ fontSize: 11.5, color: 'var(--txt-3)' }} className="truncate">
                                      {item.region}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 空状态提示 */}
                          {upcomingReleases.length === 0 && !upcomingLoading && upcomingInitialized && (
                            <div className="results-empty">
                              <div style={{ fontSize: 20, marginBottom: 6 }}>📅</div>
                              <div>
                                暂无即将上映的内容
                              </div>
                              <div style={{ fontSize: 11.5, color: 'var(--txt-3)', marginTop: 4 }}>
                                数据获取可能失败，请尝试刷新
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 有新集数的剧集 */}
              {watchingUpdates && watchingUpdates.updatedSeries.filter(series => series.hasNewEpisode).length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <div className="flex items-center gap-2" style={{ marginBottom: 12 }}>
                    <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>
                      有新集数
                    </h2>
                    <div className="flex items-center gap-1">
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--hot)' }}></div>
                      <span style={{ fontSize: 12.5, color: 'var(--hot)' }}>
                        {watchingUpdates.updatedSeries.filter(series => series.hasNewEpisode).length}部剧集有更新
                      </span>
                    </div>
                  </div>

                  {/* 移动端网格布局 */}
                  <div className="sm:hidden">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-8 pt-4 pb-6">
                      {watchingUpdates.updatedSeries
                        .filter(series => series.hasNewEpisode)
                        .map((series, index) => (
                          <div key={`new-${series.title}_${series.year}_${index}`} className="relative w-full group/card">
                            <div className="relative group-hover/card:z-5 transition-all duration-300 ease-in-out">
                              <VideoCard
                                title={series.title}
                                poster={series.cover || ''}
                                year={series.year}
                                from="playrecord"
                                progress={0}
                                currentEpisode={series.currentEpisode}
                                episodes={series.totalEpisodes}
                                source={series.sourceKey}
                                id={series.videoId}
                                onDelete={undefined}
                                remarks={series.remarks}
                              />
                              {/* 新集数提示光环效果 */}
                              <div style={{ position: 'absolute', inset: 0, borderRadius: 'var(--r-m)', boxShadow: 'inset 0 0 0 2px rgba(255,64,96,.5)', pointerEvents: 'none' }}></div>
                            </div>
                            {/* 新集数徽章 - Netflix 统一风格 */}
                            <div style={{ position: 'absolute', top: -6, right: -6, background: 'var(--hot)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 'var(--r-s)' }}>
                              +{series.newEpisodes}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* 桌面端网格布局 */}
                  <div className="hidden sm:block">
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
                      {watchingUpdates.updatedSeries
                        .filter(series => series.hasNewEpisode)
                        .map((series, index) => (
                          <div key={`new-${series.title}_${series.year}_${index}`} className="relative w-full group/card">
                            <div className="relative group-hover/card:z-5 transition-all duration-300 ease-in-out">
                              <VideoCard
                                title={series.title}
                                poster={series.cover || ''}
                                year={series.year}
                                from="playrecord"
                                progress={0}
                                currentEpisode={series.currentEpisode}
                                episodes={series.totalEpisodes}
                                source={series.sourceKey}
                                id={series.videoId}
                                onDelete={undefined}
                                remarks={series.remarks}
                              />
                              {/* 新集数提示光环效果 */}
                              <div style={{ position: 'absolute', inset: 0, borderRadius: 'var(--r-m)', boxShadow: 'inset 0 0 0 2px rgba(255,64,96,.5)', pointerEvents: 'none' }}></div>
                            </div>
                            {/* 新集数徽章 - Netflix 统一风格 */}
                            <div style={{ position: 'absolute', top: -6, right: -6, background: 'var(--hot)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 'var(--r-s)' }}>
                              +{series.newEpisodes}
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}
              {/* 继续观看的剧集 */}
              {watchingUpdates && watchingUpdates.updatedSeries.filter(series => series.hasContinueWatching && !series.hasNewEpisode).length > 0 && (
                <div style={{ marginBottom: 24 }}>
                  <div className="flex items-center gap-2" style={{ marginBottom: 12 }}>
                    <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>
                      继续观看
                    </h2>
                    <div className="flex items-center gap-1">
                      <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--brand)' }}></div>
                      <span style={{ fontSize: 12.5, color: 'var(--brand)' }}>
                        {watchingUpdates.updatedSeries.filter(series => series.hasContinueWatching && !series.hasNewEpisode).length}部剧集待续看
                      </span>
                    </div>
                  </div>
                  {/* 移动端网格布局 */}
                  <div className="sm:hidden">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-8 pt-4 pb-6">
                      {watchingUpdates.updatedSeries
                        .filter(series => series.hasContinueWatching && !series.hasNewEpisode)
                        .map((series, index) => (
                          <div key={`continue-${series.title}_${series.year}_${index}`} className="relative w-full group/card">
                            <div className="relative group-hover/card:z-5 transition-all duration-300 ease-in-out">
                              <VideoCard
                                title={series.title}
                                poster={series.cover || ''}
                                year={series.year}
                                from="playrecord"
                                progress={0}
                                currentEpisode={series.currentEpisode}
                                episodes={series.totalEpisodes}
                                source={series.sourceKey}
                                id={series.videoId}
                                onDelete={undefined}
                                remarks={series.remarks}
                              />
                              {/* 继续观看提示光环效果 */}
                              <div style={{ position: 'absolute', inset: 0, borderRadius: 'var(--r-m)', boxShadow: 'inset 0 0 0 2px rgba(0,166,255,.45)', pointerEvents: 'none' }}></div>
                            </div>
                            {/* 继续观看徽章 - Netflix 统一风格 */}
                            <div style={{ position: 'absolute', top: -6, right: -6, background: 'var(--brand)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 'var(--r-s)' }}>
                              继续看
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                  </div>

                  {/* 桌面端网格布局 */}
                  <div className="hidden sm:block">
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-6 gap-y-10 pt-6 pb-8">
                    <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
                      {watchingUpdates.updatedSeries
                        .filter(series => series.hasContinueWatching && !series.hasNewEpisode)
                        .map((series, index) => (
                          <div key={`continue-${series.title}_${series.year}_${index}`} className="relative w-full group/card">
                            <div className="relative group-hover/card:z-5 transition-all duration-300 ease-in-out">
                              <VideoCard
                                title={series.title}
                                poster={series.cover || ''}
                                year={series.year}
                                from="playrecord"
                                progress={0}
                                currentEpisode={series.currentEpisode}
                                episodes={series.totalEpisodes}
                                source={series.sourceKey}
                                id={series.videoId}
                                onDelete={undefined}
                                remarks={series.remarks}
                              />
                              {/* 继续观看提示光环效果 */}
                              <div style={{ position: 'absolute', inset: 0, borderRadius: 'var(--r-m)', boxShadow: 'inset 0 0 0 2px rgba(0,166,255,.45)', pointerEvents: 'none' }}></div>
                            </div>
                            <div style={{ position: 'absolute', top: -6, right: -6, background: 'var(--brand)', color: '#fff', fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 'var(--r-s)' }}>
                              继续看
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}


              {/* 最近播放记录 */}
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <span style={{ width: 3, height: 14, borderRadius: 2, background: 'var(--brand)' }} />
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>
                    最近播放记录
                  </h3>
                </div>
                {userStats.recentRecords && userStats.recentRecords.length > 0 ? (
                  <div className='grid grid-cols-1 lg:grid-cols-2 gap-3'>
                    {userStats.recentRecords.map((record: PlayRecord) => (
                      <div
                        key={record.title + record.save_time}
                        className='flex items-center'
                        style={{ gap: 12, padding: 12, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', cursor: 'pointer' }}
                        onClick={() => handlePlayRecord(record)}
                      >
                        <div className='shrink-0 overflow-hidden' style={{ width: 48, height: 64, borderRadius: 'var(--r-s)', background: 'var(--surface-3)' }}>
                          {record.cover ? (
                            <Image
                              src={record.cover}
                              alt={record.title}
                              width={56}
                              height={76}
                              className='w-full h-full object-cover'
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <div className='w-full h-full flex items-center justify-center' style={{ color: 'var(--txt-3)' }}>
                              <svg
                                style={{ width: 22, height: 22 }}
                                fill='none'
                                stroke='currentColor'
                                viewBox='0 0 24 24'
                              >
                                <path
                                  strokeLinecap='round'
                                  strokeLinejoin='round'
                                  strokeWidth='2'
                                  d='M7 4V2a1 1 0 011-1h8a1 1 0 011 1v2m0 0V1a1 1 0 011-1h2a1 1 0 011 1v18a1 1 0 01-1 1H4a1 1 0 01-1-1V1a1 1 0 011-1h2a1 1 0 011 1v3'
                                />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div className='flex-1 min-w-0'>
                          <h6 className='truncate' style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--txt)' }}>
                            {record.title}
                          </h6>
                          <p style={{ margin: '3px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
                            来源: {record.source_name} | 年份: {record.year}
                          </p>
                          <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
                            第 {record.index} 集 / 共 {record.total_episodes} 集
                          </p>
                          <div style={{ marginTop: 6 }}>
                            <div className='flex items-center justify-between' style={{ fontSize: 11, color: 'var(--txt-3)', marginBottom: 3 }}>
                              <span>播放进度</span>
                              <span>
                                {formatTime(record.play_time)} / {formatTime(record.total_time)}
                                {getProgressPercentage(record.play_time, record.total_time)}%
                              </span>
                            </div>
                            <div className='w-full' style={{ height: 4, borderRadius: 'var(--full)', background: 'var(--surface-3)' }}>
                              <div
                                style={{
                                  width: `${getProgressPercentage(
                                    record.play_time,
                                    record.total_time
                                  )}%`,
                                  height: 4,
                                  borderRadius: 'var(--full)',
                                  background: 'linear-gradient(90deg,var(--brand),#0060ff)',
                                }}
                              ></div>
                            </div>
                          </div>
                          <div style={{ fontSize: 11, color: 'var(--txt-3)', marginTop: 6 }}>
                            {formatDateTime(record.save_time)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className='results-empty'>
                    <svg
                      style={{ width: 40, height: 40, margin: '0 auto 10px', color: 'var(--txt-3)' }}
                      fill='none'
                      stroke='currentColor'
                      viewBox='0 0 24 24'
                    >
                      <path
                        strokeLinecap='round'
                        strokeLinejoin='round'
                        strokeWidth='2'
                        d='M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0012 15c-2.239 0-4.236.18-6.101.532C4.294 15.661 4 16.28 4 16.917V19a2 2 0 002 2h12a2 2 0 002-2v-2.083c0-.636-.293-1.256-.899-1.385A7.962 7.962 0 0012 15z'
                      />
                    </svg>
                    <p style={{ margin: 0 }}>暂无播放记录</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
        <button
          onClick={scrollToTop}
          style={{ background: 'linear-gradient(135deg,#29c8ff,#0060ff)', color: '#fff', boxShadow: '0 8px 24px rgba(0,96,255,.35)' }}
          className={`fixed bottom-20 md:bottom-6 right-6 z-500 w-12 h-12 rounded-full transition-all duration-300 ease-in-out flex items-center justify-center group ${showBackToTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          aria-label='返回顶部'
        >
          <ChevronUp className='w-6 h-6 transition-transform group-hover:scale-110' />
        </button>

      </PageLayout>
    );
  }

  // 渲染普通用户个人统计页面
  if (!isAdmin && userStats) {
    return (
      <PageLayout activePath="/play-stats">
        <div style={{ padding: '0 16px' }}>
          {/* 页面标题和刷新按钮 */}
          <div className='view-head' style={{ padding: '6px 0 0' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>个人统计</span>
            </h2>
            <span className='hint'>查看您的个人播放记录和统计数据</span>
          </div>
          <div className='flex justify-between items-end' style={{ marginTop: 6, marginBottom: 16 }}>
            <div style={{ fontSize: 12, color: 'var(--txt-3)' }}></div>
            <button
              onClick={handleRefreshClick}
              disabled={loading}
              className='btn-ghost'
              style={{ height: 32, fontSize: 12.5, padding: '0 13px', gap: 6, opacity: loading ? 0.6 : 1 }}
            >
              <svg
                className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
                style={{ width: 14, height: 14 }}
              >
                <path
                  strokeLinecap='round'
                  strokeLinejoin='round'
                  strokeWidth='2'
                  d='M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15'
                />
              </svg>
              <span>{loading ? '刷新中...' : '刷新数据'}</span>
            </button>
          </div>

          {/* 错误提示 */}
          {error && (
            <div style={{ marginBottom: 18, padding: 14, background: 'rgba(255,64,96,.09)', border: '1px solid rgba(255,64,96,.3)', borderRadius: 'var(--r-m)' }}>
              <div className='flex items-center' style={{ gap: 10 }}>
                <div style={{ color: 'var(--hot)' }}>
                  <svg
                    fill='none'
                    stroke='currentColor'
                    viewBox='0 0 24 24'
                    style={{ width: 18, height: 18 }}
                  >
                    <path
                      strokeLinecap='round'
                      strokeLinejoin='round'
                      strokeWidth='2'
                      d='M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
                    />
                  </svg>
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--hot)' }}>
                    获取个人统计失败
                  </h4>
                  <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--txt-2)' }}>
                    {error}
                  </p>
                </div>
              </div>
            </div>
          )}

              {/* 个人统计概览 */}
              <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mb-6'>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--brand)' }}>
                    {formatTime(userStats.totalWatchTime)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    总观看时长
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--txt)' }}>
                    {userStats.registrationDays || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    注册天数
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--gold)' }}>
                    {userStats.loginDays || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    登录天数
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--txt)' }}>
                    {userStats.totalMovies || userStats.totalPlays || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    观看影片
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--brand)' }}>
                    {userStats.totalPlays}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    总播放次数
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 21, fontWeight: 700, color: 'var(--txt)' }}>
                    {formatTime(userStats.avgWatchTime)}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    平均观看时长
                  </div>
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  {(() => {
                    const loginCount = userStats.loginCount || 0;
                    const loginDisplay = formatLoginDisplay(loginCount);

                    return (
                      <div className="space-y-2">
                        <div className='flex items-center gap-2'>
                          <span style={{ fontSize: 20, flexShrink: 0 }}>{loginDisplay.level.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--gold)', lineHeight: 1.3 }}>
                              {loginDisplay.level.name}
                            </div>
                          </div>
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--txt-2)', lineHeight: 1.5 }}>
                          {loginDisplay.level.description}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--txt-3)' }}>
                          {loginCount === 0 ? '尚未登录' : `已登录 ${loginDisplay.displayCount} 次`}
                        </div>
                      </div>
                    );
                  })()}
                </div>
                <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: '14px 16px' }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--txt)', wordBreak: 'break-all' }}>
                    {userStats.mostWatchedSource || '暂无'}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    常用来源
                  </div>
                </div>
                {/* 新集数更新 */}
                <div
                  style={{
                    background: 'var(--surface)', borderRadius: 'var(--r-l)', padding: '14px 16px',
                    border: '1px solid ' + ((watchingUpdates?.updatedCount || 0) > 0 ? 'rgba(255,64,96,.45)' : 'var(--line)'),
                  }}
                >
                  <div style={{ fontSize: 21, fontWeight: 700, color: (watchingUpdates?.updatedCount || 0) > 0 ? 'var(--hot)' : 'var(--txt)' }}>
                    {watchingUpdates?.updatedCount || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    新集数更新
                  </div>
                  {(watchingUpdates?.updatedCount || 0) > 0 && (
                    <div style={{ fontSize: 11, color: 'var(--hot)', marginTop: 4 }}>
                      有新集数发布！
                    </div>
                  )}
                </div>

                {/* 继续观看提醒 */}
                <div
                  style={{
                    background: 'var(--surface)', borderRadius: 'var(--r-l)', padding: '14px 16px',
                    border: '1px solid ' + ((watchingUpdates?.continueWatchingCount || 0) > 0 ? 'rgba(0,166,255,.45)' : 'var(--line)'),
                  }}
                >
                  <div style={{ fontSize: 21, fontWeight: 700, color: (watchingUpdates?.continueWatchingCount || 0) > 0 ? 'var(--brand)' : 'var(--txt)' }}>
                    {watchingUpdates?.continueWatchingCount || 0}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--txt-3)', marginTop: 3 }}>
                    继续观看
                  </div>
                  {(watchingUpdates?.continueWatchingCount || 0) > 0 && (
                    <div style={{ fontSize: 11, color: 'var(--brand)', marginTop: 4 }}>
                      有剧集待续看！
                    </div>
                  )}
                </div>
              </div>

              {/* 即将上映卡片 */}
              {(upcomingInitialized || upcomingLoading) && (
                <div style={{ marginBottom: 24 }}>
                  <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-l)', padding: 16 }}>
                    <div className="flex items-center justify-between" style={{ marginBottom: 12 }}>
                      <div>
                        <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--txt)' }} className="flex items-center gap-2">
                          📅 即将上映
                        </h3>
                        <p style={{ margin: '3px 0 0', fontSize: 12, color: 'var(--txt-3)' }}>
                          {upcomingLoading ? '正在获取最新内容...' : `未来两周将有 ${upcomingReleases.length} 部新内容上线`}
                        </p>
                      </div>
                      <button
                        onClick={() => router.push('/release-calendar')}
                        style={{ padding: '6px 12px', borderRadius: 'var(--full)', border: '1px solid var(--line-2)', background: 'none', color: 'var(--txt-2)', fontSize: 12.5 }}
                        className="transition-colors flex items-center gap-1"
                      >
                        <span>查看全部</span>
                        <svg style={{ width: 14, height: 14 }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/>
                        </svg>
                      </button>
                    </div>
                {/* 垂直分组显示：电影一行，电视剧一行 */}
                <div>
                  {upcomingLoading ? (
                    // Loading skeleton
                    Array.from({ length: 3 }).map((_, index) => (
                      <div key={`loading-${index}`} style={{ minWidth: 140, background: 'var(--surface-2)', borderRadius: 'var(--r-m)', padding: 12, border: '1px solid var(--line)', marginBottom: 8 }}>
                        <div style={{ height: 12, background: 'var(--surface-3)', borderRadius: 4, marginBottom: 8 }}></div>
                        <div style={{ height: 10, width: '50%', background: 'var(--surface-3)', borderRadius: 4, marginBottom: 8 }}></div>
                        <div style={{ height: 10, width: '66%', background: 'var(--surface-3)', borderRadius: 4 }}></div>
                      </div>
                    ))
                  ) : (
                    <div className="flex flex-col gap-6">
                      {/* 电影部分 */}
                      {upcomingReleases.filter(item => item.type === 'movie').length > 0 && (
                        <div className="w-full">
                          <div className="flex items-center gap-2" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--txt-2)', marginBottom: 10, paddingBottom: 6, borderBottom: '1px solid var(--line)' }}>
                            🎬 电影
                          </div>
                          <div className="flex overflow-x-auto" style={{ gap: 10, paddingBottom: 4, width: '100%' }}>
                            {upcomingReleases.filter(item => item.type === 'movie').slice(0, 7).map(item => (
                              <div key={item.id} style={{ minWidth: 140, background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: 12, flexShrink: 0 }}>
                                <div className="text-sm font-medium line-clamp-2" title={item.title} style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt)', marginBottom: 4 }}>
                                  {item.title}
                                </div>
                                <div style={{ fontSize: 11.5, color: 'var(--brand)', marginBottom: 4 }}>
                                  {new Date(item.releaseDate).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
                                </div>
                                <div className="truncate" style={{ fontSize: 11.5, color: 'var(--txt-3)' }}>
                                  {item.region}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 电视剧部分 */}
                      {upcomingReleases.filter(item => item.type === 'tv').length > 0 && (
                        <div className="w-full">
                          <div className="flex items-center gap-2" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--txt-2)', marginBottom: 10, paddingBottom: 6, borderBottom: '1px solid var(--line)' }}>
                            📺 电视剧
                          </div>
                          <div className="flex overflow-x-auto" style={{ gap: 10, paddingBottom: 4, width: '100%' }}>
                            {upcomingReleases.filter(item => item.type === 'tv').slice(0, 7).map(item => (
                              <div key={item.id} style={{ minWidth: 140, background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: 12, flexShrink: 0 }}>
                                <div className="text-sm font-medium line-clamp-2" title={item.title} style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt)', marginBottom: 4 }}>
                                  {item.title}
                                </div>
                                <div style={{ fontSize: 11.5, color: 'var(--brand)', marginBottom: 4 }}>
                                  {new Date(item.releaseDate).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
                                </div>
                                <div className="truncate" style={{ fontSize: 11.5, color: 'var(--txt-3)' }}>
                                  {item.region}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 空状态提示 */}
                      {upcomingReleases.length === 0 && !upcomingLoading && upcomingInitialized && (
                        <div className="results-empty">
                          <div style={{ fontSize: 20, marginBottom: 6 }}>📅</div>
                          <div style={{ fontSize: 13, color: 'var(--txt-3)' }}>
                            暂无即将上映的内容
                          </div>
                          <div style={{ fontSize: 11.5, color: 'var(--txt-3)', marginTop: 4 }}>
                            数据获取可能失败，请尝试刷新
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 有新集数的剧集 */}
          {watchingUpdates && watchingUpdates.updatedSeries.filter(series => series.hasNewEpisode).length > 0 && (
            <div className="mb-8">
              <div className='flex items-center' style={{ gap: 8, marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>
                  有新集数
                </h2>
                <div className='flex items-center' style={{ gap: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--hot)' }}></div>
                  <span style={{ fontSize: 12.5, color: 'var(--hot)', fontWeight: 600 }}>
                    {watchingUpdates.updatedSeries.filter(series => series.hasNewEpisode).length}部剧集有更新
                  </span>
                </div>
              </div>

              {/* 移动端网格布局 */}
              <div className="sm:hidden">
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 pt-4 pb-6">
                  {watchingUpdates.updatedSeries
                    .filter(series => series.hasNewEpisode)
                    .map((series, index) => (
                      <div key={`new-${series.title}_${series.year}_${index}`} className="relative w-full group/card">
                        <div className="relative group-hover/card:z-5 transition-all duration-300 ease-in-out">
                          <VideoCard
                            title={series.title}
                            poster={series.cover || ''}
                            year={series.year}
                            from="playrecord"
                            progress={0}
                            currentEpisode={series.currentEpisode}
                            episodes={series.totalEpisodes}
                            source={series.sourceKey}
                            id={series.videoId}
                            onDelete={undefined}
                            remarks={series.remarks}
                          />
                          {/* 新集数提示光环效果 */}
                          <div style={{ position: 'absolute', inset: 0, borderRadius: 'var(--r-m)', border: '2px solid rgba(255,64,96,.5)', pointerEvents: 'none' }}></div>
                        </div>
                        {/* 新集数徽章 */}
                        <div style={{ position: 'absolute', top: -8, right: -8, padding: '1px 7px', borderRadius: 'var(--r-s)', background: 'var(--hot)', color: '#fff', fontSize: 11, fontWeight: 700 }}>+{series.newEpisodes}</div>
                      </div>
                    ))}
                </div>
              </div>

              {/* 桌面端网格布局 */}
              <div className="hidden sm:block">
                <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-6 gap-y-10 pt-6 pb-8">
                  {watchingUpdates.updatedSeries
                    .filter(series => series.hasNewEpisode)
                    .map((series, index) => (
                      <div key={`new-${series.title}_${series.year}_${index}`} className="relative w-full group/card">
                        <div className="relative group-hover/card:z-5 transition-all duration-300 ease-in-out">
                          <VideoCard
                            title={series.title}
                            poster={series.cover || ''}
                            year={series.year}
                            from="playrecord"
                            progress={0}
                            currentEpisode={series.currentEpisode}
                            episodes={series.totalEpisodes}
                            source={series.sourceKey}
                            id={series.videoId}
                            onDelete={undefined}
                            remarks={series.remarks}
                          />
                          {/* 新集数提示光环效果 */}
                          <div style={{ position: 'absolute', inset: 0, borderRadius: 'var(--r-m)', border: '2px solid rgba(255,64,96,.5)', pointerEvents: 'none' }}></div>
                        </div>
                        {/* 新集数徽章 */}
                        <div style={{ position: 'absolute', top: -8, right: -8, padding: '1px 7px', borderRadius: 'var(--r-s)', background: 'var(--hot)', color: '#fff', fontSize: 11, fontWeight: 700 }}>+{series.newEpisodes}</div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* 继续观看的剧集 */}
          {watchingUpdates && watchingUpdates.updatedSeries.filter(series => series.hasContinueWatching && !series.hasNewEpisode).length > 0 && (
            <div className="mb-8">
              <div className='flex items-center' style={{ gap: 8, marginBottom: 14 }}>
                <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>
                  继续观看
                </h2>
                <div className='flex items-center' style={{ gap: 6 }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--brand)' }}></div>
                  <span style={{ fontSize: 12.5, color: 'var(--brand)', fontWeight: 600 }}>
                    {watchingUpdates.updatedSeries.filter(series => series.hasContinueWatching && !series.hasNewEpisode).length}部剧集待续看
                  </span>
                </div>
              </div>

              {/* 移动端网格布局 */}
              <div className="sm:hidden">
                <div className="grid grid-cols-2 gap-x-4 gap-y-8 pt-4 pb-6">
                  {watchingUpdates.updatedSeries
                    .filter(series => series.hasContinueWatching && !series.hasNewEpisode)
                    .map((series, index) => (
                      <div key={`continue-${series.title}_${series.year}_${index}`} className="relative w-full group/card">
                        <div className="relative group-hover/card:z-5 transition-all duration-300 ease-in-out">
                          <VideoCard
                            title={series.title}
                            poster={series.cover || ''}
                            year={series.year}
                            from="playrecord"
                            progress={0}
                            currentEpisode={series.currentEpisode}
                            episodes={series.totalEpisodes}
                            source={series.sourceKey}
                            id={series.videoId}
                            onDelete={undefined}
                            remarks={series.remarks}
                          />
                          {/* 继续观看提示光环效果 */}
                          <div style={{ position: 'absolute', inset: 0, borderRadius: 'var(--r-m)', border: '2px solid rgba(0,166,255,.45)', pointerEvents: 'none' }}></div>
                        </div>
                        {/* 继续观看徽章 */}
                        <div style={{ position: 'absolute', top: -8, right: -8, padding: '1px 7px', borderRadius: 'var(--r-s)', background: 'var(--brand)', color: '#fff', fontSize: 11, fontWeight: 700 }}>待续</div>
                      </div>
                    ))}
                </div>
              </div>

              {/* 桌面端网格布局 */}
              <div className="hidden sm:block">
                <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-x-6 gap-y-10 pt-6 pb-8">
                  {watchingUpdates.updatedSeries
                    .filter(series => series.hasContinueWatching && !series.hasNewEpisode)
                    .map((series, index) => (
                      <div key={`continue-${series.title}_${series.year}_${index}`} className="relative w-full group/card">
                        <div className="relative group-hover/card:z-5 transition-all duration-300 ease-in-out">
                          <VideoCard
                            title={series.title}
                            poster={series.cover || ''}
                            year={series.year}
                            from="playrecord"
                            progress={0}
                            currentEpisode={series.currentEpisode}
                            episodes={series.totalEpisodes}
                            source={series.sourceKey}
                            id={series.videoId}
                            onDelete={undefined}
                            remarks={series.remarks}
                          />
                          {/* 继续观看提示光环效果 */}
                          <div style={{ position: 'absolute', inset: 0, borderRadius: 'var(--r-m)', border: '2px solid rgba(0,166,255,.45)', pointerEvents: 'none' }}></div>
                        </div>
                        {/* 继续观看徽章 */}
                        <div style={{ position: 'absolute', top: -8, right: -8, padding: '1px 7px', borderRadius: 'var(--r-s)', background: 'var(--brand)', color: '#fff', fontSize: 11, fontWeight: 700 }}>待续</div>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}

          {/* 历史观看记录 */}
          <div>
            <div className='view-head' style={{ padding: '0 0 4px' }}>
              <h2>
                {watchingUpdates && (watchingUpdates.updatedCount > 0 || watchingUpdates.continueWatchingCount > 0) ? '历史观看' : '观看记录'}
              </h2>
              <span className='hint'>
                共 {userStats.recentRecords ? userStats.recentRecords.length : 0} 条观看记录
              </span>
            </div>
            {userStats.recentRecords && userStats.recentRecords.length > 0 ? (
              <div className='grid grid-cols-1 lg:grid-cols-2 gap-3'>
                {userStats.recentRecords.map((record: PlayRecord) => (
                  <div
                    key={record.title + record.save_time}
                    className='flex items-center cursor-pointer'
                    style={{ gap: 12, padding: 12, background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)' }}
                    onClick={() => handlePlayRecord(record)}
                  >
                    <div className='shrink-0 overflow-hidden' style={{ width: 56, height: 76, borderRadius: 'var(--r-s)', background: 'var(--surface-3)' }}>
                      {record.cover ? (
                        <Image
                          src={record.cover}
                          alt={record.title}
                          width={56}
                          height={76}
                          className='w-full h-full object-cover'
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className='w-full h-full flex items-center justify-center' style={{ color: 'var(--txt-3)' }}>
                          <svg
                            style={{ width: 24, height: 24 }}
                            fill='none'
                            stroke='currentColor'
                            viewBox='0 0 24 24'
                          >
                            <path
                              strokeLinecap='round'
                              strokeLinejoin='round'
                              strokeWidth='2'
                              d='M7 4v16M17 4v16M3 8h4m10 0h4M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z'
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className='flex-1 min-w-0'>
                      <h4 className='line-clamp-1' style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>
                        {record.title}
                      </h4>
                      <p className='line-clamp-1' style={{ margin: '3px 0 6px', fontSize: 11.5, color: 'var(--txt-3)' }}>
                        {record.source_name} · {record.year} · 第{record.index}集
                      </p>
                      <div>
                        <div className='flex items-center justify-between' style={{ fontSize: 11, color: 'var(--txt-3)', marginBottom: 4 }}>
                          <span>播放进度</span>
                          <span>
                            {formatTime(record.play_time)} / {formatTime(record.total_time)} (
                            {getProgressPercentage(record.play_time, record.total_time)}%)
                          </span>
                        </div>
                        <div className='w-full' style={{ background: 'var(--surface-3)', borderRadius: 'var(--full)', height: 4, overflow: 'hidden' }}>
                          <div
                            style={{
                              height: '100%',
                              borderRadius: 'var(--full)',
                              background: 'linear-gradient(90deg,var(--brand),#0060ff)',
                              width: `${getProgressPercentage(
                                record.play_time,
                                record.total_time
                              )}%`,
                            }}
                          ></div>
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--txt-3)', marginTop: 6 }}>
                        {formatDateTime(record.save_time)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className='results-empty'>
                <div style={{ marginBottom: 6 }}>🎬</div>
                <div>暂无播放记录</div>
              </div>
            )}
          </div>
        {/* 返回顶部悬浮按钮 */}
        <button
          onClick={scrollToTop}
          style={{ background: 'linear-gradient(135deg,#29c8ff,#0060ff)', color: '#fff', boxShadow: '0 8px 24px rgba(0,96,255,.35)' }}
          className={`fixed bottom-20 md:bottom-6 right-6 z-500 w-12 h-12 rounded-full transition-all duration-300 ease-in-out flex items-center justify-center group ${showBackToTop
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-4 pointer-events-none'
            }`}
          aria-label='返回顶部'
        >
          <ChevronUp className='w-6 h-6 transition-transform group-hover:scale-110' />
        </button>

      </PageLayout>
    );
  }

  // 加载中或错误状态
  return (
    <PageLayout activePath="/play-stats">
      <div style={{ padding: '0 16px' }}>
        <div className='view-head' style={{ padding: '6px 0 0' }}>
          <h2>播放统计</h2>
          <span className='hint'>正在加载统计信息</span>
        </div>
        {error ? (
          <div style={{ marginTop: 14, padding: 14, background: 'rgba(255,64,96,.09)', border: '1px solid rgba(255,64,96,.3)', borderRadius: 'var(--r-m)', fontSize: 13, color: 'var(--hot)' }}>
            {error}
          </div>
        ) : (
          <div className='results-loading' style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '60px 0', fontSize: 13, color: 'var(--txt-3)' }}>
            <svg className='animate-spin' style={{ width: 20, height: 20 }} fill='none' viewBox='0 0 24 24'>
              <circle className='opacity-25' cx='12' cy='12' r='10' stroke='currentColor' strokeWidth='4'></circle>
              <path className='opacity-75' fill='currentColor' d='M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z'></path>
            </svg>
            <span>{isAdmin ? '加载播放统计中...' : '加载个人统计中...'}</span>
          </div>
        )}
      </div>

      {/* 返回顶部悬浮按钮 */}
      <button
        onClick={scrollToTop}
        style={{ background: 'linear-gradient(135deg,#29c8ff,#0060ff)', color: '#fff', boxShadow: '0 8px 24px rgba(0,96,255,.35)' }}
        className={`fixed bottom-20 md:bottom-6 right-6 z-500 w-12 h-12 rounded-full transition-all duration-300 ease-in-out flex items-center justify-center group ${showBackToTop
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-4 pointer-events-none'
          }`}
        aria-label='返回顶部'
      >
        <ChevronUp className='w-6 h-6 transition-transform group-hover:scale-110' />
      </button>
    </PageLayout>
  );
};
export default PlayStatsPage;
