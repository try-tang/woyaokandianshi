// 观影室首页 - 选项卡式界面
'use client';

import { useState, useEffect } from 'react';
import { Users, UserPlus, List as ListIcon, Lock, RefreshCw, Video, LogOut, Play, Radio, Monitor } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useWatchRoomContext } from '@/components/WatchRoomProvider';
import PageLayout from '@/components/PageLayout';
import { getAuthInfoFromBrowserCookie } from '@/lib/auth';
import MiniVideoCard from '@/components/watch-room/MiniVideoCard';
import type { Room, PlayState, LiveState, ScreenState, RoomType } from '@/types/watch-room.types';

type TabType = 'create' | 'join' | 'list';

export default function WatchRoomPage() {
  const router = useRouter();
  const watchRoom = useWatchRoomContext();
  const { getRoomList, isConnected, createRoom, joinRoom, leaveRoom, currentRoom, isOwner, members, configLoading, hasOwnerToken, dismissRoomFromList } = watchRoom;
  const [activeTab, setActiveTab] = useState<TabType>('create');

  // 获取当前登录用户
  const [currentUsername, setCurrentUsername] = useState<string>('游客');

  useEffect(() => {
    const authInfo = getAuthInfoFromBrowserCookie();
    setCurrentUsername(authInfo?.username || '游客');
  }, []);

  // 创建房间表单
  const [createForm, setCreateForm] = useState({
    roomName: '',
    description: '',
    password: '',
    isPublic: true,
    roomType: 'sync' as RoomType,
  });

  // 加入房间表单
  const [joinForm, setJoinForm] = useState({
    roomId: '',
    password: '',
  });

  // 房间列表
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [joinLoading, setJoinLoading] = useState(false);

  // 加载房间列表
  const loadRooms = async () => {
    if (!isConnected) return;

    setLoading(true);
    try {
      const roomList = await getRoomList();
      setRooms(roomList);
    } catch (error) {
      console.error('[WatchRoom] Failed to load rooms:', error);
    } finally {
      setLoading(false);
    }
  };

  // 切换到房间列表 tab 时加载房间
  useEffect(() => {
    if (activeTab === 'list') {
      loadRooms();
      // 每1小时刷新一次
      const interval = setInterval(loadRooms, 60 * 60 * 1000);
      return () => clearInterval(interval);
    }
  }, [activeTab, isConnected]);

  // 如果是屏幕共享房间，自动跳转到专门页面
  useEffect(() => {
    if (currentRoom?.roomType === 'screen') {
      router.push('/watch-room/screen');
    }
  }, [currentRoom, router]);

  // 处理创建房间
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.roomName.trim()) {
      alert('请输入房间名称');
      return;
    }

    setCreateLoading(true);
    try {
      await createRoom({
        name: createForm.roomName.trim(),
        description: createForm.description.trim(),
        password: createForm.password.trim() || undefined,
        isPublic: createForm.isPublic,
        roomType: createForm.roomType,
      });

      // 清空表单
      setCreateForm({
        roomName: '',
        description: '',
        password: '',
        isPublic: true,
        roomType: 'sync',
      });
    } catch (error: any) {
      alert(error.message || '创建房间失败');
    } finally {
      setCreateLoading(false);
    }
  };

  // 处理加入房间
  const handleJoinRoom = async (e: React.FormEvent, roomId?: string) => {
    e.preventDefault();
    const targetRoomId = roomId || joinForm.roomId.trim().toUpperCase();
    if (!targetRoomId) {
      alert('请输入房间ID');
      return;
    }

    setJoinLoading(true);
    try {
      await joinRoom({
        roomId: targetRoomId,
        password: joinForm.password.trim() || undefined,
      });

      // 清空表单
      setJoinForm({
        roomId: '',
        password: '',
      });
    } catch (error: any) {
      alert(error.message || '加入房间失败');
    } finally {
      setJoinLoading(false);
    }
  };

  // 从房间列表加入房间
  const handleJoinFromList = (room: Room) => {
    setJoinForm({
      roomId: room.id,
      password: '',
    });
    setActiveTab('join');
  };

  // 离开/解散房间
  const handleLeaveRoom = () => {
    if (confirm(isOwner ? '确定要解散房间吗？所有成员将被踢出房间。' : '确定要退出房间吗？')) {
      leaveRoom();
    }
  };

  // 从房间列表解散房间
  const handleDismissRoom = async (roomId: string, roomName: string) => {
    if (!confirm(`确定要解散房间"${roomName}"吗？所有成员将被踢出房间。`)) {
      return;
    }

    try {
      const result = await dismissRoomFromList(roomId);
      if (result.success) {
        // 刷新房间列表
        await loadRooms();
      } else {
        alert(result.error || '解散房间失败');
      }
    } catch (error) {
      console.error('[WatchRoom] Failed to dismiss room:', error);
      alert('解散房间失败');
    }
  };

  const formatTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}天前`;
    if (hours > 0) return `${hours}小时前`;
    if (minutes > 0) return `${minutes}分钟前`;
    return '刚刚';
  };

  const tabs = [
    { id: 'create' as TabType, label: '创建房间', icon: Users },
    { id: 'join' as TabType, label: '加入房间', icon: UserPlus },
    { id: 'list' as TabType, label: '房间列表', icon: ListIcon },
  ];

  // 配置加载中
  if (configLoading) {
    return (
      <PageLayout>
        <div className='flex items-center justify-center min-h-screen'>
          <div className='text-center max-w-md'>
            <RefreshCw className='w-16 h-16 mx-auto mb-4 animate-spin' style={{ color: 'var(--brand)' }} />
            <h2 className='results-status' style={{ fontSize: 14, color: 'var(--txt)' }}>
            加载配置中...
            </h2>
          </div>
        </div>
      </PageLayout>
    );
  }

  // 未启用提示
  if (!watchRoom.isEnabled) {
    return (
      <PageLayout>
        <div className='flex items-center justify-center min-h-screen'>
          <div className='text-center max-w-md'>
            <Video className='w-16 h-16 mx-auto mb-4' style={{ color: 'var(--txt-3)' }} />
            <h2 className='results-status' style={{ fontSize: 14, color: 'var(--txt)' }}>
            观影室未启用
            </h2>
            <p className='results-empty' style={{ padding: '6px 0 14px' }}>
            请联系管理员启用观影室功能
            </p>
          </div>
        </div>
      </PageLayout>
    );
  }

  // 连接中提示
  if (!isConnected) {
    return (
      <PageLayout>
        <div className='flex items-center justify-center min-h-screen'>
          <div className='text-center max-w-md'>
            <RefreshCw className='w-16 h-16 mx-auto mb-4 animate-spin' style={{ color: 'var(--brand)' }} />
            <h2 className='results-status' style={{ fontSize: 14, color: 'var(--txt)' }}>
            正在连接观影室服务器...
            </h2>
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout activePath="/watch-room">
      <div className='flex flex-col gap-4 py-2'>
      {/* 页面标题 */}
      <div className='view-head'>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className='flex items-center gap-2' style={{ margin: 0 }}>
          <Users className='w-5 h-5 sm:w-6 sm:h-6' style={{ color: 'var(--brand)' }} />
          观影室
          {currentRoom && (
          <span className='hint' style={{ display: 'inline', marginTop: 0 }}>
          ({isOwner ? '房主' : '房员'})
          </span>
          )}
          </h2>
          {/* 连接状态指示器 */}
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'animate-pulse' : ''}`} style={{ background: isConnected ? 'var(--brand)' : 'var(--hot)' }} />
              <span className='results-status' style={{ marginTop: 0, marginLeft: 8 }}>
              {isConnected ? '已连接' : '未连接'}
              </span>
            </div>
            <span className='hint'>
            与好友一起看视频，实时同步播放
            </span>
          </div>
      </div>

          {/* 选项卡 */}
          <div className='seg'>
            {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
            <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`seg-item ${activeTab === tab.id ? 'active' : ''}`}
            >
            <Icon className='w-3.5 h-3.5 sm:w-4 sm:h-4' />
            <span className='ml-2'>{tab.label}</span>
            </button>
            );
            })}
          </div>

    {/* 选项卡内容 */}
    <div className="flex-1">
      {/* 创建房间 */}
      {activeTab === 'create' && (
      <div className="max-w-2xl mx-auto py-8">
        <div style={{ background:'var(--surface)', border:'1px solid var(--line)', borderRadius:'var(--r-l)', padding:'16px'}}>
          <h2 style={{ margin: '0 0 18px', fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>
          创建新房间
          </h2>

            {/* 如果已在房间内，显示当前房间信息 */}
            {currentRoom ? (
            <div className="space-y-4">
              {/* 房间信息卡片 */}
              <div style={{ background: 'linear-gradient(135deg, rgba(0,96,255,.32), rgba(0,166,255,.12))', border: '1px solid rgba(0,166,255,.35)', borderRadius: 'var(--r-l)', padding: '18px', color: 'var(--txt)' }}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 700, color: 'var(--txt)' }}>{currentRoom.name}</h3>
                    <p style={{ margin: 0, fontSize: 12.5, color: 'var(--txt-2)' }}>{currentRoom.description || '暂无描述'}</p>
                  </div>
                  {isOwner && (
                  <span className='chip' style={{ color: 'var(--gold)', borderColor: 'rgba(245,200,80,.4)' }}>
                  房主
                  </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-4">
                  <div style={{ background: 'var(--surface-3)', borderRadius: 'var(--r-m)', padding: '10px 12px' }}>
                    <p style={{ margin: '0 0 4px', fontSize: 11.5, color: 'var(--txt-3)' }}>房间号</p>
                    <p style={{ margin: 0, fontSize: 18, fontWeight: 700, fontFamily: 'var(--mono, monospace)', letterSpacing: '.06em', color: 'var(--txt)' }}>{currentRoom.id}</p>
                  </div>
                  <div style={{ background: 'var(--surface-3)', borderRadius: 'var(--r-m)', padding: '10px 12px' }}>
                    <p style={{ margin: '0 0 4px', fontSize: 11.5, color: 'var(--txt-3)' }}>在线成员</p>
                    <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--txt)' }}>{members.length} 人</p>
                  </div>
                </div>

                {/* 正在观看的影片 */}
                {currentRoom.currentState && currentRoom.currentState.type === 'play' && (
                <div style={{ background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', padding:'14px'}}>
                  <div className="flex items-center gap-2 mb-3">
                    <Play className='w-4 h-4' style={{ color: 'var(--brand)' }} />
                    <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>正在观看</h4>
                  </div>
                  <MiniVideoCard
                  title={currentRoom.currentState.videoName}
                  year={currentRoom.currentState.videoYear}
                  episode={currentRoom.currentState.episode}
                  poster={currentRoom.currentState.poster}
                  totalEpisodes={currentRoom.currentState.totalEpisodes}
                  onClick={() => {
                  const state = currentRoom.currentState as PlayState;
                  const params = new URLSearchParams();
                  params.set('id', state.videoId);
                  params.set('source', state.source);
                  params.set('title', state.videoName);
                  if (state.videoYear) params.set('year', state.videoYear);
                  if (state.searchTitle) params.set('stitle', state.searchTitle);
                  if (state.episode !== undefined && state.episode !== null) {
                  params.set('index', state.episode.toString());
                  }
                  if (state.currentTime) {
                  params.set('t', state.currentTime.toString());
                  }
                  params.set('prefer', 'true');
                  router.push(`/play?${params.toString()}`);
                  }}
                  />
                </div>
              )}

              {/* 正在观看的直播 */}
              {currentRoom.currentState && currentRoom.currentState.type === 'live' && (
              <div style={{ background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', padding:'14px'}}>
                <div className="flex items-center gap-2 mb-3">
                  <Radio className='w-4 h-4' style={{ color: 'var(--hot)' }} />
                  <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>正在观看直播</h4>
                </div>
                <div className='cursor-pointer' style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: '14px' }} onClick={() => {
                  const state = currentRoom.currentState as LiveState;
                  router.push(`/live?id=${state.channelId}&source=${state.channelUrl}`);
                  }}
                  >
                  <div className="flex items-center gap-3">
                    <div className='w-12 h-12 flex items-center justify-center' style={{ background: 'var(--surface-3)', borderRadius: 'var(--r-m)' }}>
                      <Radio className='w-6 h-6' style={{ color: 'var(--hot)' }} />
                    </div>
                    <div>
                      <h5 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--txt)' }}>
                      {(currentRoom.currentState as LiveState).channelName}
                      </h5>
                      <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--txt-3)' }}>
                      点击加入观看
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              )}

              {/* 屏幕共享状态 */}
              {currentRoom.currentState && currentRoom.currentState.type === 'screen' && (
              <div style={{ background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', padding:'14px'}}>
                <div className="flex items-center gap-2 mb-3">
                  <Monitor className='w-4 h-4' style={{ color: 'var(--brand)' }} />
                  <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>屏幕共享中</h4>
                </div>
                <div style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: '14px' }}>
                  <div className="flex items-center gap-3">
                    <div className='w-12 h-12 flex items-center justify-center' style={{ background: 'var(--surface-3)', borderRadius: 'var(--r-m)' }}>
                      <Monitor className='w-6 h-6' style={{ color: 'var(--brand)' }} />
                    </div>
                    <div className="flex-1">
                      <h5 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--txt)' }}>
                      {(currentRoom.currentState as ScreenState).ownerName} 的屏幕
                      </h5>
                      <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--txt-3)' }}>
                      {(currentRoom.currentState as ScreenState).status === 'sharing' ? '正在共享' : '空闲'}
                      {(currentRoom.currentState as ScreenState).hasAudio && ' • 包含音频'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              )}

              {/* 成员列表 */}
              <div style={{ background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', padding:'14px'}}>
                <h4 style={{ margin: '0 0 12px', fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>房间成员</h4>
                <div className="space-y-2">
                  {members.map((member) => (
                  <div key={member.id} className='flex items-center justify-between' style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: '10px 12px' }}>
                    <div className="flex items-center gap-3">
                      <div className='w-10 h-10 rounded-full flex items-center justify-center font-bold' style={{ background: 'linear-gradient(135deg, #29c8ff, #0060ff)', color: '#fff' }}>
                        {member.name.charAt(0).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 600, color: 'var(--txt)' }}>
                      {member.name}
                      </span>
                    </div>
                    {member.isOwner && (
                    <span className='chip' style={{ height: 22, color: 'var(--gold)', borderColor: 'rgba(245,200,80,.4)' }}>
                    房主
                    </span>
                    )}
                  </div>
                  ))}
                </div>

                {/* 提示信息 */}
                <div style={{ background:'var(--brand-soft)', border:'1px solid rgba(0,166,255,.3)', borderRadius:'var(--r-m)', padding:'12px 14px'}}>
                  <p style={{ margin:0, fontSize:'12.5px', lineHeight:1.7, color:'var(--txt-2)'}}>
                  💡 {currentRoom.currentState && (currentRoom.currentState.type === 'play' || currentRoom.currentState.type === 'live')
                  ? '点击上方卡片可跳转到播放页面继续观看'
                  : '前往播放页面或直播页面开始观影，房间成员将自动同步您的操作'}
                  </p>
                </div>

                {/* 离开/解散房间按钮 */}
                <button
                onClick={handleLeaveRoom}
                className='w-full flex items-center justify-center gap-2'
                style={{ height: 42, borderRadius: 'var(--full)', border: '1px solid rgba(255,90,95,.4)', background: 'rgba(255,90,95,.12)', color: 'var(--hot)', fontSize: 14, fontWeight: 600 }}
                >
                <LogOut className="h-5 w-5" />
                {isOwner ? '解散房间' : '退出房间'}
                </button>
              </div>
            </div>
            </div>
            ) : (
            <form onSubmit={handleCreateRoom} className="space-y-4">
            {/* 显示当前用户 */}
            <div style={{ background:'var(--brand-soft)', border:'1px solid rgba(0,166,255,.3)', borderRadius:'var(--r-m)', padding:'12px 14px', marginBottom: 16 }}>
              <p style={{ margin:0, fontSize:'12.5px', lineHeight:1.7, color:'var(--txt-2)'}}>
              <strong>当前用户：</strong>{currentUsername}
              </p>
            </div>

            <div>
              <label style={{ display:'block', margin:'0 0 8px', fontSize:'12px', color:'var(--txt-3)'}}>房间类型
              <span style={{ color: 'var(--hot)' }}>*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                type="button"
                onClick={() => setCreateForm({ ...createForm, roomType: 'sync' })}
                className={`chip ${createForm.roomType === 'sync' ? 'active' : ''}`}
                style={{ height: 44, justifyContent: 'center', width: '100%', fontSize: 13.5 }}
                >
                <Video className="w-5 h-5" />
                <span>视频同步</span>
                </button>
                <button
                type="button"
                onClick={() => setCreateForm({ ...createForm, roomType: 'screen' })}
                className={`chip ${createForm.roomType === 'screen' ? 'active' : ''}`}
                style={{ height: 44, justifyContent: 'center', width: '100%', fontSize: 13.5 }}
                >
                <Monitor className="w-5 h-5" />
                <span>屏幕共享</span>
                </button>
              </div>
              <p style={{ margin: '8px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
              {createForm.roomType === 'sync' ? '同步观看在线视频和直播' : '共享您的屏幕给房间成员'}
              </p>
            </div>

            <div>
              <label style={{ display:'block', margin:'0 0 8px', fontSize:'12px', color:'var(--txt-3)'}}>房间名称
              <span style={{ color: 'var(--hot)' }}>*</span>
              </label>
              <input
              type="text"
              value={createForm.roomName}
              onChange={(e) => setCreateForm({ ...createForm, roomName: e.target.value })}
              placeholder="请输入房间名称"
              style={{ width: '100%', background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', color:'var(--txt)', padding:'10px 12px'}}
              maxLength={50}
              required
              />
            </div>

            <div>
              <label style={{ display:'block', margin:'0 0 8px', fontSize:'12px', color:'var(--txt-3)'}}>
              房间描述
              </label>
              <textarea
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              placeholder="请输入房间描述（可选）"
              style={{ width: '100%', resize: 'none', background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', color:'var(--txt)', padding:'10px 12px'}}
              rows={3}
              maxLength={200}
              />
            </div>

            <div>
              <label style={{ display:'block', margin:'0 0 8px', fontSize:'12px', color:'var(--txt-3)'}}>
              房间密码
              </label>
              <input
              type="password"
              value={createForm.password}
              onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })}
              placeholder="留空表示无需密码"
              style={{ width: '100%', background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', color:'var(--txt)', padding:'10px 12px'}}
              maxLength={20}
              />
            </div>

            <div className="flex items-center gap-3">
              <input
              type="checkbox"
              id="isPublic"
              checked={createForm.isPublic}
              onChange={(e) => setCreateForm({ ...createForm, isPublic: e.target.checked })}
              className='w-4 h-4' style={{ accentColor: 'var(--brand)' }}
              />
              <label htmlFor='isPublic' style={{ fontSize: 13, color: 'var(--txt-2)' }}>
              在房间列表中公开显示
              </label>
            </div>

            <button
            type="submit"
            disabled={createLoading || !createForm.roomName.trim()}
            className='btn-primary' style={{ width: '100%', height: 42 }}
            >
            {createLoading ? '创建中...' : '创建房间'}
            </button>
            </form>
              )}
          </div>

          {/* 使用说明 - 仅在未在房间内时显示 */}
          {!currentRoom && (
          <div style={{ background:'var(--brand-soft)', border:'1px solid rgba(0,166,255,.3)', borderRadius:'var(--r-m)', padding:'12px 14px', marginTop: 16 }}>
            <p style={{ margin:0, fontSize:'12.5px', lineHeight:1.7, color:'var(--txt-2)'}}>
            <strong>提示：</strong>创建房间后，您将成为房主。所有成员的播放进度将自动跟随您的操作。
            </p>
          </div>
          )}
        </div>
        )}

        {/* 加入房间 */}
        {activeTab === 'join' && (
        <div className="max-w-2xl mx-auto py-8">
          <div style={{ background:'var(--surface)', border:'1px solid var(--line)', borderRadius:'var(--r-l)', padding:'16px'}}>
            <h2 style={{ margin: '0 0 18px', fontSize: 15, fontWeight: 700, color: 'var(--txt)' }}>
            加入房间
            </h2>

            {/* 如果已在房间内，显示当前房间信息 */}
            {currentRoom ? (
            <div className="space-y-4">
              {/* 房间信息卡片 */}
              <div style={{ background: 'linear-gradient(135deg, rgba(0,96,255,.32), rgba(0,166,255,.12))', border: '1px solid rgba(0,166,255,.35)', borderRadius: 'var(--r-l)', padding: '18px', color: 'var(--txt)' }}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: 20, fontWeight: 700, color: 'var(--txt)' }}>{currentRoom.name}</h3>
                    <p style={{ margin: 0, fontSize: 12.5, color: 'var(--txt-2)' }}>{currentRoom.description || '暂无描述'}</p>
                  </div>
                  {isOwner && (
                  <span className='chip' style={{ color: 'var(--gold)', borderColor: 'rgba(245,200,80,.4)' }}>
                  房主
                  </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div style={{ background: 'var(--surface-3)', borderRadius: 'var(--r-m)', padding: '10px 12px' }}>
                    <p style={{ margin: '0 0 4px', fontSize: 11.5, color: 'var(--txt-3)' }}>房间号</p>
                    <p style={{ margin: 0, fontSize: 18, fontWeight: 700, fontFamily: 'var(--mono, monospace)', letterSpacing: '.06em', color: 'var(--txt)' }}>{currentRoom.id}</p>
                  </div>
                  <div style={{ background: 'var(--surface-3)', borderRadius: 'var(--r-m)', padding: '10px 12px' }}>
                    <p style={{ margin: '0 0 4px', fontSize: 11.5, color: 'var(--txt-3)' }}>在线成员</p>
                    <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: 'var(--txt)' }}>{members.length} 人</p>
                  </div>
                </div>
                </div>

                {/* 正在观看的影片 */}
                {currentRoom.currentState && currentRoom.currentState.type === 'play' && (
                <div style={{ background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', padding:'14px'}}>
                  <div className="flex items-center gap-2 mb-3">
                    <Play className='w-4 h-4' style={{ color: 'var(--brand)' }} />
                    <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>正在观看</h4>
                  </div>
                  <MiniVideoCard
                  title={currentRoom.currentState.videoName}
                  year={currentRoom.currentState.videoYear}
                  episode={currentRoom.currentState.episode}
                  poster={currentRoom.currentState.poster}
                  totalEpisodes={currentRoom.currentState.totalEpisodes}
                  onClick={() => {
                  const state = currentRoom.currentState as PlayState;
                  const params = new URLSearchParams();
                  params.set('id', state.videoId);
                  params.set('source', state.source);
                  params.set('title', state.videoName);
                  if (state.videoYear) params.set('year', state.videoYear);
                  if (state.searchTitle) params.set('stitle', state.searchTitle);
                  if (state.episode !== undefined && state.episode !== null) {
                  params.set('index', state.episode.toString());
                  }
                  if (state.currentTime) {
                  params.set('t', state.currentTime.toString());
                  }
                  params.set('prefer', 'true');
                  router.push(`/play?${params.toString()}`);
                  }}
                  />
                </div>
                )}

                {/* 正在观看的直播 */}
                {currentRoom.currentState && currentRoom.currentState.type === 'live' && (
                <div style={{ background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', padding:'14px'}}>
                  <div className="flex items-center gap-2 mb-3">
                    <Radio className='w-4 h-4' style={{ color: 'var(--hot)' }} />
                    <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>正在观看直播</h4>
                  </div>
                  <div className='cursor-pointer' style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: '14px' }} onClick={() => {
                    const state = currentRoom.currentState as LiveState;
                    router.push(`/live?id=${state.channelId}&source=${state.channelUrl}`);
                    }}
                    >
                    <div className="flex items-center gap-3">
                      <div className='w-12 h-12 flex items-center justify-center' style={{ background: 'var(--surface-3)', borderRadius: 'var(--r-m)' }}>
                        <Radio className='w-6 h-6' style={{ color: 'var(--hot)' }} />
                      </div>
                      <div>
                        <h5 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--txt)' }}>
                        {(currentRoom.currentState as LiveState).channelName}
                        </h5>
                        <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--txt-3)' }}>
                        点击加入观看
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                )}

                {/* 屏幕共享状态 */}
                {currentRoom.currentState && currentRoom.currentState.type === 'screen' && (
                <div style={{ background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', padding:'14px'}}>
                  <div className="flex items-center gap-2 mb-3">
                    <Monitor className='w-4 h-4' style={{ color: 'var(--brand)' }} />
                    <h4 style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>屏幕共享中</h4>
                  </div>
                  <div style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: '14px' }}>
                    <div className="flex items-center gap-3">
                      <div className='w-12 h-12 flex items-center justify-center' style={{ background: 'var(--surface-3)', borderRadius: 'var(--r-m)' }}>
                        <Monitor className='w-6 h-6' style={{ color: 'var(--brand)' }} />
                      </div>
                      <div className="flex-1">
                        <h5 style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--txt)' }}>
                        {(currentRoom.currentState as ScreenState).ownerName} 的屏幕
                        </h5>
                        <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--txt-3)' }}>
                        {(currentRoom.currentState as ScreenState).status === 'sharing' ? '正在共享' : '空闲'}
                        {(currentRoom.currentState as ScreenState).hasAudio && ' • 包含音频'}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                )}

                {/* 成员列表 */}
                <div style={{ background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', padding:'14px'}}>
                  <h4 style={{ margin: '0 0 12px', fontSize: 13.5, fontWeight: 600, color: 'var(--txt)' }}>房间成员</h4>
                  <div className="space-y-2">
                    {members.map((member) => (
                    <div key={member.id} className='flex items-center justify-between' style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: '10px 12px' }}>
                      <div className="flex items-center gap-3">
                        <div className='w-10 h-10 rounded-full flex items-center justify-center font-bold' style={{ background: 'linear-gradient(135deg, #29c8ff, #0060ff)', color: '#fff' }}>
                          {member.name.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600, color: 'var(--txt)' }}>
                        {member.name}
                        </span>
                      </div>
                      {member.isOwner && (
                      <span className='chip' style={{ height: 22, color: 'var(--gold)', borderColor: 'rgba(245,200,80,.4)' }}>
                      房主
                      </span>
                      )}
                    </div>
                    ))}
                  </div>
                </div>

                  {/* 提示信息 */}
                  <div style={{ background:'var(--brand-soft)', border:'1px solid rgba(0,166,255,.3)', borderRadius:'var(--r-m)', padding:'12px 14px'}}>
                    <p style={{ margin:0, fontSize:'12.5px', lineHeight:1.7, color:'var(--txt-2)'}}>
                    💡 {currentRoom.currentState && (currentRoom.currentState.type === 'play' || currentRoom.currentState.type === 'live')
                    ? '点击上方卡片可跳转到播放页面继续观看'
                    : isOwner
                    ? '前往播放页面或直播页面开始观影，房间成员将自动同步您的操作'
                    : '等待房主开始播放，您的播放进度将自动跟随房主'}
                    </p>
                  </div>

                  {/* 离开/解散房间按钮 */}
                  <button
                  onClick={handleLeaveRoom}
                  className='w-full flex items-center justify-center gap-2'
                  style={{ height: 42, borderRadius: 'var(--full)', border: '1px solid rgba(255,90,95,.4)', background: 'rgba(255,90,95,.12)', color: 'var(--hot)', fontSize: 14, fontWeight: 600 }}
                  >
                  <LogOut className="h-5 w-5" />
                  {isOwner ? '解散房间' : '退出房间'}
                  </button>
                </div>
                ) : (
                <form onSubmit={handleJoinRoom} className="space-y-4">
                {/* 显示当前用户 */}
                <div style={{ background:'var(--brand-soft)', border:'1px solid rgba(0,166,255,.3)', borderRadius:'var(--r-m)', padding:'12px 14px', marginBottom: 16 }}>
                  <p style={{ margin:0, fontSize:'12.5px', lineHeight:1.7, color:'var(--txt-2)'}}>
                  <strong>当前用户：</strong>{currentUsername}
                  </p>
                </div>

                <div>
                  <label style={{ display:'block', margin:'0 0 8px', fontSize:'12px', color:'var(--txt-3)'}}>
                  <span style={{ color: 'var(--hot)' }}>*</span>
                  </label>
                  <input
                  type="text"
                  value={joinForm.roomId}
                  onChange={(e) => setJoinForm({ ...joinForm, roomId: e.target.value.toUpperCase() })}
                  placeholder="请输入6位房间号"
                  style={{ width: '100%', fontFamily: 'var(--mono, monospace)', fontSize: 17, letterSpacing: '.08em', background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', color:'var(--txt)', padding:'10px 12px'}}
                  maxLength={6}
                  required
                  />
                </div>

                <div>
                  <label style={{ display:'block', margin:'0 0 8px', fontSize:'12px', color:'var(--txt-3)'}}>
                  房间密码
                  </label>
                  <input
                  type="password"
                  value={joinForm.password}
                  onChange={(e) => setJoinForm({ ...joinForm, password: e.target.value })}
                  placeholder="如果房间有密码，请输入"
                  style={{ width: '100%', background:'var(--surface-2)', border:'1px solid var(--line)', borderRadius:'var(--r-m)', color:'var(--txt)', padding:'10px 12px'}}
                  maxLength={20}
                  />
                </div>

                <button
                type="submit"
                disabled={joinLoading || !joinForm.roomId.trim()}
                className='btn-primary' style={{ width: '100%', height: 42 }}
                >
                {joinLoading ? '加入中...' : '加入房间'}
                </button>
                </form>
                )}
            </div>

            {/* 使用说明 - 仅在未在房间内时显示 */}
            {!currentRoom && (
            <div style={{ background:'var(--brand-soft)', border:'1px solid rgba(0,166,255,.3)', borderRadius:'var(--r-m)', padding:'12px 14px', marginTop: 16 }}>
              <p style={{ margin:0, fontSize:'12.5px', lineHeight:1.7, color:'var(--txt-2)'}}>
              <strong>提示：</strong>加入房间后，您的播放进度将自动跟随房主的操作。
              </p>
            </div>
            )}
          </div>
        )}

        {/* 房间列表 */}
        {activeTab === 'list' && (
        <div className='py-2 sm:py-4'>
          {/* 顶部操作栏 */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4 sm:mb-6">
            <p className='results-status' style={{ marginTop: 0, marginLeft: 8 }}>
            找到 <span style={{ color: 'var(--txt)', fontWeight: 600 }}>{rooms.length}</span> 个公开房间
            </p>
            <button
            onClick={loadRooms}
            disabled={loading}
            className='btn-ghost' style={{ height: 34, padding: '0 14px', fontSize: 13, gap: 6 }}
            >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            刷新
            </button>
          </div>

          {/* 加载中 */}
          {loading && rooms.length === 0 && (
          <div className='results-loading'>
            <RefreshCw className='mx-auto mb-4 h-12 w-12 animate-spin' style={{ color: 'var(--txt-3)' }} />
            <p>加载中...</p>
          </div>
          )}

          {/* 空状态 */}
          {!loading && rooms.length === 0 && (
          <div className='results-empty'>
            <Users className='mx-auto mb-4 h-16 w-16' style={{ color: 'var(--txt-3)' }} />
            <p style={{ margin: '0 0 6px', fontSize: 16, color: 'var(--txt-2)' }}>暂无公开房间</p>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--txt-3)' }}>
            创建一个新房间或通过房间号加入私密房间
            </p>
          </div>
          )}

          {/* 房间卡片列表 */}
          {rooms.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {rooms.map((room) => (
            <div
              key={room.id}
              className='card-wrap' style={{ background:'var(--surface)', border:'1px solid var(--line)', borderRadius:'var(--r-l)', padding:'16px'}}>
              <div className="flex items-start justify-between mb-2.5">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className='truncate' style={{ margin: 0, fontSize: 14, fontWeight: 700, color: 'var(--txt)' }}>
                    {room.name}
                    </h3>
                    {room.roomType === 'screen' && (
                    <span className='chip' style={{ height: 22 }}>
                    <Monitor className="w-3 h-3" />
                    屏幕共享
                    </span>
                    )}
                  </div>
                  {room.description && (
                  <p className='truncate' style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--txt-3)' }}>
                  {room.description}
                  </p>
                  )}
                </div>
                {room.password && (
                <Lock className='w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ml-2' style={{ color: 'var(--gold)' }} />
                )}
              </div>

              <div className="space-y-1.5 mb-3">
                <div className="flex items-center justify-between">
                  <span style={{ fontSize: 12, color: 'var(--txt-3)' }}>房间号</span>
                  <span style={{ fontFamily: 'var(--mono, monospace)', fontSize: 16, fontWeight: 700, color: 'var(--txt)' }}>
                  {room.id}
                  </span>
                </div>
                <div className='flex items-center gap-2' style={{ fontSize: 12.5, color: 'var(--txt-2)' }}>
                  <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>{room.memberCount} 人在线</span>
                </div>
                <div className='flex items-center justify-between' style={{ fontSize: 12.5, color: 'var(--txt-2)' }}>
                  <span>房主</span>
                  <span className='truncate ml-2' style={{ color: 'var(--txt)', fontWeight: 600 }}>{room.ownerName}</span>
                </div>
                <div className='flex items-center justify-between' style={{ fontSize: 12.5, color: 'var(--txt-2)' }}>
                  <span>创建时间</span>
                  <span className="whitespace-nowrap">{formatTime(room.createdAt)}</span>
                </div>
              </div>

              {/* 正在观看的影片 - 小型卡片 */}
              {room.currentState && room.currentState.type === 'play' && (() => {
              const playState = room.currentState as PlayState;
              return (
              <div className="mb-3">
                <div className="flex items-center gap-2 mb-2">
                  <Play className='w-4 h-4' style={{ color: 'var(--brand)' }} />
                  <span className='chip' style={{ height: 22, color: 'var(--gold)', borderColor: 'rgba(245,200,80,.4)' }}>正在观看</span>
                </div>
                <MiniVideoCard
                title={playState.videoName}
                year={playState.videoYear}
                episode={playState.episode}
                poster={playState.poster}
                totalEpisodes={playState.totalEpisodes}
                onClick={() => {
                // 房间列表：用户未加入房间，只跳转观看，不同步时间
                const params = new URLSearchParams();
                params.set('id', playState.videoId);
                params.set('source', playState.source);
                params.set('title', playState.videoName);
                if (playState.videoYear) params.set('year', playState.videoYear);
                if (playState.searchTitle) params.set('stitle', playState.searchTitle);
                if (playState.episode !== undefined && playState.episode !== null) {
                params.set('index', playState.episode.toString());
                }
                // ⚠️ 不携带时间参数 t 和 prefer，因为用户还没加入房间

                router.push(`/play?${params.toString()}`);
                }}
                />
              </div>
              );
              })()}

              {/* 正在观看的直播 - 小型卡片 */}
              {room.currentState && room.currentState.type === 'live' && (() => {
              const liveState = room.currentState as LiveState;
              return (
              <div className="mb-3">
                <div className="flex items-center gap-2 mb-2">
                  <Radio className='w-4 h-4' style={{ color: 'var(--hot)' }} />
                  <span className='chip' style={{ height: 22, color: 'var(--hot)', borderColor: 'rgba(255,90,95,.4)' }}>正在直播</span>
                </div>
                <div className='cursor-pointer' style={{ background: 'var(--surface-2)', border: '1px solid var(--line)', borderRadius: 'var(--r-m)', padding: '10px 12px' }} onClick={() => {
                  router.push(`/live?id=${liveState.channelId}&source=${liveState.channelUrl}`);
                  }}
                  >
                  <div className="flex items-center gap-2">
                    <Radio className='w-5 h-5' style={{ color: 'var(--hot)' }} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--txt)' }}>
                    {liveState.channelName}
                    </span>
                  </div>
                </div>
                </div>
                );
                })()}

                {/* 按钮区域 */}
                <div className="space-y-2">
                  {/* 如果有 ownerToken，显示解散房间按钮 */}
                  {hasOwnerToken(room.id) && (
                  <button
                  onClick={() => handleDismissRoom(room.id, room.name)}
                  className='w-full flex items-center justify-center gap-2'
                  style={{ height: 34, borderRadius: 'var(--full)', border: '1px solid rgba(255,90,95,.4)', background: 'rgba(255,90,95,.12)', color: 'var(--hot)', fontSize: 13, fontWeight: 600 }}
                  >
                  <LogOut className="w-4 h-4" />
                  解散房间
                  </button>
                  )}

                  {/* 加入房间按钮 */}
                  <button
                  onClick={() => handleJoinFromList(room)}
                  className='btn-primary' style={{ width: '100%', height: 34, fontSize: 13 }}
                  >
                  加入房间
                  </button>
                </div>
              </div>
              ))}
                </div>
              )}
            </div>
          )}
        </div>
          </div>
      </PageLayout>
    );
}
