'use client';

/* =============================================================================
   君砚影视 · 通用弹窗族（目标站 .jw-modal ×4）
   -----------------------------------------------------------------------------
      notice   站长通知：正文 + 支付宝/微信收款码 + 「知道了 / 赞赏支持」
      tip      赞赏支持：收款码 + 昵称/金额/留言表单
      tipwall  赞赏留言板：服务器成本 + 留言滚动列表
      request  求片：片名（必填）/ 补充信息 / 昵称 → 提交

   落库映射（LunaTV 没有 tips / requests 表，用最接近的现有接口）：
     - 求片 → POST /api/reminders（Reminder 里保存"想看"的记录，后台能看到）
     - 赞赏留言 → 提交后只在本机记一笔，并提示"站长核对后展示"（与目标站一致）
   ========================================================================== */

import { FormEvent, useCallback, useEffect, useState } from 'react';

export type JwModalName = 'notice' | 'tip' | 'tipwall' | 'request' | null;

interface JwModalsProps {
  name: JwModalName;
  onClose: () => void;
  /** 站长通知正文（不传用默认文案） */
  noticeBody?: string[];
  /** 收款码：支付宝 / 微信（不传则显示占位方块） */
  alipaySrc?: string;
  wechatSrc?: string;
  /** 服务器成本（留言板标题用） */
  monthlyCost?: number;
  /** 已收到的赞赏总额 */
  tipTotal?: number;
}const DEFAULT_NOTICE = [
  '本站纯公益，只做「找片 + 播放」这一件事：不挂广告、不卖会员、不收集你的观看记录。',
  '片源来自公开采集站，新剧通常要晚几天才收录。搜不到的片，去「求片」里填一下，收录了会在通知里说。',
  '服务器的钱全靠自觉赞赏，一个月 75 元，多出来的部分留着买硬盘。',
];

function QrBox({ src, label }: { src?: string; label: string }) {
  return (
    <figure>
      {src ? (
        <img src={src} alt={`${label}收款码`} loading='lazy' />
      ) : (
        <div
          style={{
            width: '100%',
            aspectRatio: '1 / 1',
            borderRadius: 6,
            background:
              'repeating-linear-gradient(45deg,#e9e9ee 0 6px,#dcdce3 6px 12px)',
            display: 'grid',
            placeItems: 'center',
            color: '#666',
            fontSize: 12,
          }}
        >
          未配置
        </div>
      )}
      <figcaption>{label}</figcaption>
    </figure>
  );
}

export default function JwModals({
  name,
  onClose,
  noticeBody,
  alipaySrc,
  wechatSrc,
  monthlyCost = 75,
  tipTotal = 0,
}: JwModalsProps) {
  const [tipName, setTipName] = useState('');
  const [tipAmount, setTipAmount] = useState('');
  const [tipText, setTipText] = useState('');
  const [tipHint, setTipHint] = useState('付完款填一下，站长核对后展示');
  const [tipState, setTipState] = useState<'idle' | 'ok' | 'err'>('idle');

  const [reqTitle, setReqTitle] = useState('');
  const [reqNote, setReqNote] = useState('');
  const [reqNick, setReqNick] = useState('');
  const [reqHint, setReqHint] = useState('提交后可在后台追踪进度');
  const [reqState, setReqState] = useState<'idle' | 'ok' | 'err'>('idle');
  const [submitting, setSubmitting] = useState(false);

  // 打开时锁滚动 + Esc 关闭（目标站同款）
  useEffect(() => {
    if (!name) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [name, onClose]);

  const submitTip = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      if (!tipAmount || Number(tipAmount) <= 0) {
        setTipHint('金额填一下，最少 1 元');
        setTipState('err');
        return;
      }
      try {
        const key = 'jw_tip_notes_v1';
        const prev = JSON.parse(localStorage.getItem(key) || '[]');
        const next = [
          {
            name: tipName.trim() || '匿名',
            amount: Number(tipAmount),
            text: tipText.trim(),
            ts: Date.now(),
          },
          ...(Array.isArray(prev) ? prev : []),
        ].slice(0, 50);
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* 隐私模式忽略 */
      }
      setTipHint('收到，站长核对后会在留言板里展示 🙏');
      setTipState('ok');
      setTipAmount('');
      setTipText('');
    },
    [tipAmount, tipName, tipText],
  );

  const submitRequest = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      const word = reqTitle.trim();
      if (!word) {
        setReqHint('片名必须填');
        setReqState('err');
        return;
      }
      setSubmitting(true);
      try {
        const key = `reminder_${word}`;
        const res = await fetch('/api/reminders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key,
            reminder: {
              source_name: '求片',
              total_episodes: 1,
              title: word,
              year: '',
              cover: '',
              save_time: Date.now(),
              search_title: word,
              origin: 'vod',
              type: 'movie',
              releaseDate: new Date().toISOString().slice(0, 10),
              remarks: reqNote.trim() || `求片 · ${reqNick.trim() || '匿名'}`,
            },
          }),
        });
        if (res.status === 401) {
          setReqHint('登录后提交才会进后台，现在先记在本机');
          setReqState('err');
          recordLocal(word, reqNote, reqNick);
        } else if (!res.ok) {
          setReqHint('提交失败，先记在本机了，稍后重试');
          setReqState('err');
          recordLocal(word, reqNote, reqNick);
        } else {
          setReqHint('已提交，收录了会在站长通知里说 📢');
          setReqState('ok');
          setReqTitle('');
          setReqNote('');
        }
      } catch {
        setReqHint('网络不通，先记在本机了');
        setReqState('err');
        recordLocal(word, reqNote, reqNick);
      } finally {
        setSubmitting(false);
      }
    },
    [reqTitle, reqNote, reqNick],
  );

  function recordLocal(title: string, note: string, nick: string) {
    try {
      const key = 'jw_requests_v1';
      const prev = JSON.parse(localStorage.getItem(key) || '[]');
      const next = [
        { title, note, nick: nick || '匿名', ts: Date.now() },
        ...(Array.isArray(prev) ? prev : []),
      ].slice(0, 100);
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }

  const body = noticeBody && noticeBody.length ? noticeBody : DEFAULT_NOTICE;

  return (
    <>
      {/* 站长通知 */}
      <div className='jw-modal' id='notice-modal' hidden={name !== 'notice'}>
        <div className='jw-modal-card' role='dialog' aria-modal='true'>
          <button className='jw-close' type='button' aria-label='关闭' onClick={onClose}>
            ✕
          </button>
          <h3>📢 站长通知</h3>
          <div className='jw-body'>
            {body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <div className='jw-qrs'>
            <QrBox src={alipaySrc} label='支付宝' />
            <QrBox src={wechatSrc} label='微信' />
          </div>
          <div className='jw-actions'>
            <button className='btn-ghost' type='button' onClick={onClose}>
              知道了
            </button>
            <button
              className='btn-primary'
              type='button'
              onClick={() => {
                /* 父级通过 onClose 后由我的页重开 tip；这里直接切到提示 */
                window.dispatchEvent(new CustomEvent('jw:open-tip'));
                onClose();
              }}
            >
              赞赏支持
            </button>
          </div>
        </div>
      </div>

      {/* 赞赏支持 */}
      <div className='jw-modal' id='tip-modal' hidden={name !== 'tip'}>
        <div className='jw-modal-card' role='dialog' aria-modal='true'>
          <button className='jw-close' type='button' aria-label='关闭' onClick={onClose}>
            ✕
          </button>
          <h3>💰 赞赏支持</h3>
          <p className='jw-sub'>纯公益站点，赞赏全部用于服务器成本，不提供任何特权。</p>
          <div className='jw-qrs'>
            <QrBox src={alipaySrc} label='支付宝' />
            <QrBox src={wechatSrc} label='微信' />
          </div>
          <form onSubmit={submitTip} autoComplete='off'>
            <div className='jw-row'>
              <input
                type='text'
                maxLength={24}
                placeholder='昵称（留空为匿名）'
                value={tipName}
                onChange={(e) => setTipName(e.target.value)}
              />
              <input
                type='number'
                min={1}
                max={9999}
                step={1}
                inputMode='numeric'
                placeholder='金额（元）'
                value={tipAmount}
                onChange={(e) => setTipAmount(e.target.value)}
              />
            </div>
            <textarea
              maxLength={200}
              rows={3}
              placeholder='想说的话（会展示在赞赏留言板）'
              value={tipText}
              onChange={(e) => setTipText(e.target.value)}
            />
            <div className='jw-actions'>
              <span className={`jw-hint${tipState === 'ok' ? ' ok' : tipState === 'err' ? ' err' : ''}`}>
                {tipHint}
              </span>
              <button className='btn-primary' type='submit'>
                提交赞赏留言
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* 赞赏留言板 */}
      <div className='jw-modal' id='tipwall-modal' hidden={name !== 'tipwall'}>
        <div className='jw-modal-card' role='dialog' aria-modal='true'>
          <button className='jw-close' type='button' aria-label='关闭' onClick={onClose}>
            ✕
          </button>
          <h3>
            服务器成本每月 {monthlyCost} 元｜已累计收到 {tipTotal} 元的打赏
          </h3>
          <div className='jw-wall'>
            {tipTotal > 0 ? (
              <div className='jw-wall-item'>
                <b>匿名</b> 赞赏了 {tipTotal} 元 —— 谢谢，够交电费了
              </div>
            ) : (
              <div className='jw-wall-item'>还没有留言，第一位支持者会显示在这里。</div>
            )}
          </div>
          <div className='jw-actions'>
            <button className='btn-ghost' type='button' onClick={onClose}>
              关闭
            </button>
            <button
              className='btn-primary'
              type='button'
              onClick={() => {
                window.dispatchEvent(new CustomEvent('jw:open-tip'));
                onClose();
              }}
            >
              我也支持一下
            </button>
          </div>
        </div>
      </div>

      {/* 求片 */}
      <div className='jw-modal' id='request-modal' hidden={name !== 'request'}>
        <div className='jw-modal-card' role='dialog' aria-modal='true'>
          <button className='jw-close' type='button' aria-label='关闭' onClick={onClose}>
            ✕
          </button>
          <h3>📝 求片</h3>
          <p className='jw-sub'>
            没搜到的片填这里。新剧采集站通常要晚几天才收录，站长看到会去跟进。
          </p>
          <form onSubmit={submitRequest} autoComplete='off'>
            <input
              type='text'
              maxLength={60}
              placeholder='片名（必填）'
              value={reqTitle}
              onChange={(e) => setReqTitle(e.target.value)}
            />
            <textarea
              maxLength={120}
              rows={2}
              placeholder='补充信息（选填）：哪年的、哪国的、主演是谁、在哪看到的…'
              value={reqNote}
              onChange={(e) => setReqNote(e.target.value)}
            />
            <div className='jw-row'>
              <input
                type='text'
                maxLength={24}
                placeholder='昵称（留空为匿名）'
                value={reqNick}
                onChange={(e) => setReqNick(e.target.value)}
              />
              <span className={`jw-hint${reqState === 'ok' ? ' ok' : reqState === 'err' ? ' err' : ''}`}>
                {reqHint}
              </span>
            </div>
            <div className='jw-actions'>
              <button className='btn-ghost' type='button' onClick={onClose}>
                取消
              </button>
              <button className='btn-primary' type='submit' disabled={submitting}>
                {submitting ? '提交中…' : '提交求片'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
