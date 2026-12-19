'use client';

import Link from 'next/link';
import { useRef, useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { ProtlysLoader } from '@/app/calculator/ProtlysLoader';
import NativeStepTrackerBootstrap from '@/components/NativeStepTrackerBootstrap';
import { Message, MessageAvatar, MessageContent, MessageHeader, MessageFooter } from '@/components/ui/message';
import { Bubble, BubbleContent } from '@/components/ui/bubble';
import {
  createFeedPostAction,
  updateFeedPostAction,
  deleteFeedPostAction,
  deleteFeedCommentAction,
  getFeedCommentsAction,
  toggleFeedLikeAction,
  toggleFeedCommentLikeAction,
  addFeedCommentAction,
  getFeedPageAction,
  getMoreFeedPostsAction,
} from './feed-actions';

const PostShareSheet = dynamic(() => import('@/components/PostShareSheet'), { ssr: false });

const POST_TYPES = [
  { value: 'progress', label: 'Progress', icon: 'chart-bar' },
  { value: 'run', label: 'Run', icon: 'run' },
  { value: 'workout', label: 'Workout', icon: 'barbell' },
  { value: 'milestone', label: 'Milestone', icon: 'flag' },
  { value: 'general', label: 'Post', icon: 'message-circle' },
];

function Icon({ name, size = 18, strokeWidth = 1.8 }) {
  const paths = {
    image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="M3 16l5-5 4 4 3-3 6 6" /></>,
    chart: <><path d="M4 19V10" /><path d="M10 19V5" /><path d="M16 19v-7" /><path d="M22 19H2" /></>,
    'chart-bar': <><path d="M4 19V10" /><path d="M10 19V5" /><path d="M16 19v-7" /><path d="M22 19H2" /></>,
    run: <><circle cx="15" cy="5" r="2" /><path d="m12 10 3-2 3 3 3 1M12 10l-2 4-4 2M10 14l3 2 1 5M13 16l4-2 3 2" /></>,
    dumbbell: <><path d="M6 9v6M3 10v4M18 9v6M21 10v4M6 12h12" /></>,
    barbell: <><path d="M4 8v8M8 6v12M16 6v12M20 8v8M8 12h8" /></>,
    flag: <><path d="M5 21V4" /><path d="M5 4c6-3 8 3 14 0v11c-6 3-8-3-14 0" /></>,
    message: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.8-3.3A7.5 7.5 0 1 1 20 11.5Z" /><path d="M9 11h6M9 14h4" /></>,
    'message-circle': <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l1.8-3.3A7.5 7.5 0 1 1 20 11.5Z" /><path d="M9 11h6M9 14h4" /></>,
    share: <><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="m8.2 10.9 7.6-4.5M8.2 13.1l7.6 4.5" /></>,
    more: <><circle cx="5" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.2" fill="currentColor" stroke="none" /></>,
    edit: <><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" /></>,
    trash: <><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 14h10l1-14M9 7V4h6v3" /></>,
    x: <><path d="M6 6l12 12" /><path d="M18 6 6 18" /></>,
    chevron: <path d="m7 9 5 5 5-5" />,
    check: <path d="m5 12 4 4L19 6" />,
  };
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function HeartIcon({ liked, size = 18 }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill={liked ? '#E1306C' : 'none'} stroke={liked ? '#E1306C' : 'currentColor'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 8.8c0 5-8.8 10.2-8.8 10.2S3.2 13.8 3.2 8.8A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 8.8 1.4Z" /></svg>;
}

function CommentHeartIcon({ liked, size = 17 }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill={liked ? '#E1306C' : 'none'} stroke={liked ? '#E1306C' : 'currentColor'} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 8.8c0 5-8.8 10.2-8.8 10.2S3.2 13.8 3.2 8.8A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 8.8 1.4Z" /></svg>;
}

function CommentIcon({ size = 19 }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11.5a7.5 7.5 0 0 1-7.7 7.5 8.5 8.5 0 0 1-3.4-.7L4 20l1.3-3.7A7.2 7.2 0 0 1 4.5 12 7.5 7.5 0 0 1 12 4.5h.5A7.5 7.5 0 0 1 20 11.5Z" /></svg>;
}

function Avatar({ name, url, size = 40, href }) {
  const avatar = url
    ? <img src={url} alt="" loading="lazy" decoding="async" style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
    : <div style={{ width: size, height: size, borderRadius: '50%', background: 'var(--green-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.38, fontWeight: 800, color: 'var(--green-dark)', flexShrink: 0 }}>{(name || '?')[0].toUpperCase()}</div>;
  if (!href) return avatar;
  return <Link href={href} aria-label={`View ${name || 'member'} profile`} style={{ display: 'block', lineHeight: 0 }}>{avatar}</Link>;
}

function parseProtlysDate(value) {
  if (!value) return null;
  const raw = String(value);
  const normalized = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : `${raw}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

function timeAgo(ts) {
  const date = parseProtlysDate(ts);
  if (!date) return '';
  const seconds = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h`;
  if (seconds < 172800) return 'Yesterday';
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d`;
  return new Intl.DateTimeFormat('en-KE', { timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short' }).format(date);
}

function postDateTime(ts) {
  const date = parseProtlysDate(ts);
  if (!date) return '';
  return new Intl.DateTimeFormat('en-KE', {
    timeZone: 'Africa/Nairobi', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(date);
}

function postTypeLabel(value) {
  return POST_TYPES.find(type => type.value === value)?.label || 'Post';
}

function postPlaceholder(value) {
  const placeholders = {
    progress: 'Share your progress with the community…',
    run: 'How was your run?',
    workout: 'What did you train? e.g. Leg day',
    milestone: 'Milestone title, e.g. 100,000 steps',
    general: "What's on your mind?",
  };
  return placeholders[value] || placeholders.general;
}

function StatChip({ label, value }) {
  return <div style={{ border: '1px solid var(--line)', borderRadius: 10, padding: '7px 9px', background: 'var(--paper)', minWidth: 88 }}><div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '.06em', fontWeight: 800, color: 'var(--ink-45)' }}>{label}</div><div className="mono" style={{ fontSize: 12, fontWeight: 800, color: 'var(--ink)', marginTop: 2 }}>{value}</div></div>;
}

async function prepareImage(file) {
  const maxSide = 1600;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d'); ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
  let blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', 0.82));
  let extension = 'webp';
  let type = 'image/webp';
  if (!blob) {
    blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.82));
    extension = 'jpg';
    type = 'image/jpeg';
  }
  if (!blob) throw new Error('Could not process this image. Try another photo.');
  const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onerror = reject; reader.onload = () => resolve(String(reader.result).split(',')[1]); reader.readAsDataURL(blob); });
  return { base64, name: `${file.name.replace(/\.[^.]+$/, '')}.${extension}`, type };
}

function CommentInput({ postId, parentCommentId = null, onDone, compact = false }) {
  const ref = useRef(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function submit() {
    const body = ref.current?.value?.trim();
    if (!body || loading) return;
    if (!navigator.onLine) { setError('You are offline. Reconnect to comment.'); return; }
    setLoading(true); setError('');
    try {
      const result = await addFeedCommentAction({ postId, body, parentCommentId });
      if (result?.error) { setError(result.error); return; }
      if (ref.current) ref.current.value = '';
      await onDone?.();
    } catch {
      setError('Could not post. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }
  return <div className="profile-comment-input" style={{ marginTop: compact ? 7 : 14, display: 'flex', gap: compact ? 7 : 10, alignItems: 'center' }}>
    <input ref={ref} maxLength={1000} className="field-input" type="text" placeholder={parentCommentId ? 'Write a reply…' : 'Add a comment…'} style={{ flex: 1, minWidth: 0, padding: compact ? '8px 10px' : '12px 15px', borderRadius: 999, fontSize: compact ? 12 : 14, background: '#fff' }} onKeyDown={e => e.key === 'Enter' && submit()} />
    <button className="btn-secondary" onClick={submit} disabled={loading} style={{ width: 'auto', minWidth: compact ? 62 : 82, padding: compact ? '7px 10px' : '11px 18px', marginTop: 0, fontSize: compact ? 11 : 14 }}>{loading ? 'Posting…' : parentCommentId ? 'Reply' : 'Post'}</button>
    {error && <span style={{ position: 'absolute', marginTop: compact ? 52 : 62, color: '#B3261E', fontSize: 12 }}>{error}</span>}
  </div>;
}

function CommentRow({ comment, onLike, onReply, onDelete, postId, depth = 0, currentUserId, onModerate }) {
  const [replyOpen, setReplyOpen] = useState(false);
  const likeCount = Number(comment.like_count || 0);
  return <Message className="protlys-feed-comment">
    <MessageAvatar>
      <Avatar name={comment.profiles?.display_name} url={comment.profiles?.avatar_url} size={34} href={`/member/${comment.user_id}`} />
    </MessageAvatar>
    <MessageContent>
      <MessageHeader>
        <Link href={`/member/${comment.user_id}`} style={{fontWeight:800,color:'var(--ink)',textDecoration:'none'}}>{comment.profiles?.display_name || 'Member'}</Link>
        <span style={{display:'inline-flex',alignItems:'center',gap:8}}>{timeAgo(comment.created_at)}{String(comment.user_id)===String(currentUserId)?<button type="button" aria-label="Delete comment" onClick={()=>onDelete?.(comment)} style={{border:0,background:'transparent',padding:0,color:'#B3261E',fontSize:11,fontWeight:800,cursor:'pointer'}}>Delete</button>:<button type="button" aria-label="Comment options" onClick={()=>onModerate?.(comment)} style={{border:0,background:'transparent',padding:0,color:'var(--ink-45)',fontSize:18,lineHeight:1}}>⋮</button>}</span>
      </MessageHeader>
      <Bubble><BubbleContent>{comment.body}</BubbleContent></Bubble>
      <MessageFooter>
        <button type="button" onClick={() => onLike(comment.id)} aria-label={comment.liked ? 'Unlike comment' : 'Like comment'} style={{border:0,background:'transparent',padding:0,display:'inline-flex',alignItems:'center',gap:4,color:comment.liked ? '#E1306C' : 'var(--ink-45)',fontSize:12,fontWeight:700,cursor:'pointer'}}><CommentHeartIcon liked={comment.liked} size={16} /> {likeCount}</button>
        <button type="button" onClick={() => setReplyOpen(value => !value)} style={{border:0,background:'transparent',padding:0,color:'var(--ink-45)',fontSize:12,fontWeight:700,cursor:'pointer'}}>{replyOpen ? 'Cancel' : 'Reply'}</button>
      </MessageFooter>
      {replyOpen && <CommentInput postId={postId} parentCommentId={comment.id} compact onDone={async () => { setReplyOpen(false); await onReply?.(); }} />}
    </MessageContent>
  </Message>;
}

function CommentsPanel({ postId, initialCount, onCommented, currentUserId, onModerate }) {
  const [comments, setComments] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  async function loadComments() {
    if (loading) return;
    setLoading(true); setError('');
    try {
      const result = await getFeedCommentsAction({ postId });
      if (result?.error) { setError(result.error); return; }
      setComments(result.comments || []);
    } catch {
      setError('Could not load comments. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if ((initialCount || 0) > 0 && comments === null) loadComments();
  }, [postId, initialCount]);

  async function deleteComment(comment) {
    if (!window.confirm('Delete this comment?')) return;
    setError('');
    const result = await deleteFeedCommentAction({ commentId:comment.id });
    if (result?.error) { setError(result.error); return; }
    await loadComments();
    onCommented?.();
  }

  async function toggleCommentLike(commentId) {
    if (!navigator.onLine) { setError('You are offline. Reconnect to like comments.'); return; }
    setComments(current => (current || []).map(comment => comment.id === commentId ? { ...comment, liked: !comment.liked, like_count: Math.max(0, Number(comment.like_count || 0) + (comment.liked ? -1 : 1)) } : comment));
    const result = await toggleFeedCommentLikeAction({ commentId });
    if (result?.error) { setError(result.error); await loadComments(); }
  }

  if (comments === null) return <div className="profile-comments" style={{ marginTop:10 }}><button type="button" onClick={loadComments} disabled={loading} style={{ border:0,background:'transparent',padding:0,color:'var(--ink-45)',fontSize:12,fontWeight:700,cursor:'pointer' }}>{loading?<ProtlysLoader variant="inline" label="Loading comments"/>:`${initialCount||0} ${initialCount===1?'comment':'comments'}`}</button>{error&&<div style={{color:'#B3261E',fontSize:12,marginTop:8}}>{error}</div>}<CommentInput postId={postId} onDone={async()=>{await loadComments();onCommented?.();}} /></div>;

  const roots = comments.filter(comment => !comment.parent_comment_id);
  const replies = comments.filter(comment => comment.parent_comment_id);
  const visibleRoots = expanded ? roots : roots.slice(0, 3);
  const hiddenCount = Math.max(0, roots.length - 3);

  return <div className="profile-comments" style={{ marginTop: 10 }}>
    {error && <div style={{ color: '#B3261E', fontSize: 12, marginBottom: 8 }}>{error}</div>}
    {!error && comments.length > 0 && <div style={{ display: 'grid', gap: 12 }}>
      {visibleRoots.map(comment => <div key={comment.id}>
        <CommentRow comment={comment} onLike={toggleCommentLike} postId={postId} onReply={loadComments} onDelete={deleteComment} currentUserId={currentUserId} onModerate={onModerate} />
        {replies.filter(reply => String(reply.parent_comment_id) === String(comment.id)).map(reply => <div key={reply.id} style={{ marginLeft: 44, marginTop: 9, paddingLeft: 10, borderLeft: '2px solid var(--line)' }}><CommentRow comment={reply} onLike={toggleCommentLike} postId={postId} onReply={loadComments} onDelete={deleteComment} depth={1} currentUserId={currentUserId} onModerate={onModerate} /></div>)}
      </div>)}
      {hiddenCount > 0 && <button onClick={() => setExpanded(value => !value)} style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left', color: 'var(--ink-60)', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>{expanded ? 'Show fewer comments' : `View ${hiddenCount} more comment${hiddenCount === 1 ? '' : 's'}`}</button>}
    </div>}
    {!error && comments.length === 0 && <div style={{ fontSize: 12, color: 'var(--ink-45)', marginTop: 8 }}>No comments yet.</div>}
    <CommentInput postId={postId} onDone={async () => { await loadComments(); onCommented?.(); }} />
  </div>;
}

function EditPost({ post, onDone, onCancel, onToast }) {
  const [body, setBody] = useState(post.body || '');
  const [postType, setPostType] = useState(post.post_type || 'general');
  const [stats, setStats] = useState({ steps: post.stats?.steps || '', distance: post.stats?.distance || '', duration: post.stats?.duration || '' });
  const [removeImage, setRemoveImage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function save() {
    if (!body.trim() && !post.image_url) { setError('Add some text or keep a photo on the post.'); return; }
    setLoading(true); setError('');
    const statsData = (stats.steps || stats.distance || stats.duration) ? { steps: stats.steps || null, distance: stats.distance || null, duration: stats.duration || null } : null;
    const result = await updateFeedPostAction({ postId: post.id, body, postType, stats: statsData, removeImage });
    setLoading(false);
    if (result?.error) { setError(result.error); return; }
    onToast(result?.warning || 'Post updated'); onDone();
  }
  return <div style={{ marginTop: 12, padding: 14, border: '1px solid var(--line)', borderRadius: 14, background: 'var(--paper)' }}>
    <textarea value={body} onChange={e => setBody(e.target.value)} className="field-input" style={{ width: '100%', minHeight: 86, resize: 'vertical', padding: 10, fontFamily: 'inherit', marginBottom: 10 }} placeholder="Edit your post…" />
    <div className="feed-post-type-selector" role="group" aria-label="Post type" style={{ marginBottom: 10 }}>{POST_TYPES.map(type => <button type="button" key={type.value} onClick={() => setPostType(type.value)} aria-pressed={postType === type.value} style={{ border: postType === type.value ? '1.5px solid var(--green)' : '1.5px solid var(--line)', background: postType === type.value ? 'var(--green-soft)' : '#fff', borderRadius: 999, padding: '10px 16px', minHeight: 40, fontSize: 14, fontWeight: 700, cursor: 'pointer', whiteSpace: 'normal', lineHeight: 1.15, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5, color: postType === type.value ? 'var(--green-dark)' : 'var(--ink-70)' }}><Icon name={type.icon} size={13}/><span>{type.label}</span></button>)}</div>
    {post.image_url && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 10, fontSize: 12 }}><span>Photo attached</span><button className="btn-secondary" onClick={() => setRemoveImage(v => !v)} style={{ width: 'auto', padding: '7px 10px', marginTop: 0 }}>{removeImage ? 'Keep photo' : 'Remove photo'}</button></div>}
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>{[['steps', 'Steps'], ['distance', 'Distance (km)'], ['duration', 'Duration']].map(([key, label]) => <div key={key}><label style={{ fontSize: 10, fontWeight: 800, color: 'var(--ink-45)', display: 'block', marginBottom: 3 }}>{label.toUpperCase()}</label><input className="field-input" value={stats[key]} onChange={e => setStats(s => ({ ...s, [key]: e.target.value }))} style={{ padding: '8px 10px', fontSize: 13 }} placeholder="—" /></div>)}</div>
    {error && <div style={{ color: '#B3261E', fontSize: 12, marginBottom: 8 }}>{error}</div>}
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}><button className="btn-secondary" onClick={onCancel} disabled={loading} style={{ width: 'auto', padding: '8px 13px', marginTop: 0 }}>Cancel</button><button className="btn-primary" onClick={save} disabled={loading} style={{ width: 'auto', padding: '8px 15px', marginTop: 0 }}>{loading ? 'Saving…' : 'Save changes'}</button></div>
  </div>;
}

function ComposePost({ profile, onPosted }) {
  const fileRef = useRef(null);
  const [postType, setPostType] = useState(() => {
    if (typeof window === 'undefined') return 'progress';
    const saved = window.localStorage.getItem('protlys-last-post-type');
    return POST_TYPES.some(type => type.value === saved) ? saved : 'progress';
  });
  const [preview, setPreview] = useState(null); const [imageData, setImageData] = useState(null);
  const [stats, setStats] = useState({ steps: '', distance: '', duration: '' });
  const [loading, setLoading] = useState(false); const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const isMetricsType = postType === 'progress' || postType === 'run';
  const hasTitle = postType === 'workout' || postType === 'milestone';
  const bodyText = () => body.trim();
  const hasStats = isMetricsType && Object.values(stats).some(value => String(value).trim());
  const canPost = Boolean(bodyText() || title.trim() || hasStats || imageData);
  function chooseType(value) {
    setPostType(value);
    try { window.localStorage.setItem('protlys-last-post-type', value); } catch {}
    setError('');
  }
  function handleFile(e) {
    const file = e.target.files?.[0]; if (!file) return;
    if (!file.type.startsWith('image/')) { setError('Please choose an image file.'); return; }
    setError(''); setPreview(URL.createObjectURL(file));
    prepareImage(file).then(setImageData).catch(() => setError('Could not prepare that photo.'));
  }
  const handleStatChange = useCallback(key => e => setStats(current => ({ ...current, [key]: e.target.value })), []);
  async function handlePost() {
    if (!canPost || loading) return;
    if (!navigator.onLine) { setError('You are offline. Reconnect to publish your post.'); return; }
    const body = [title.trim(), bodyText()].filter(Boolean).join('\n\n');
    if (!body && !imageData && !hasStats) { setError('Add something before posting.'); return; }
    setLoading(true); setError('');
    try {
      const statsData = isMetricsType && hasStats ? { steps: stats.steps || null, distance: stats.distance || null, duration: stats.duration || null } : null;
      const result = await createFeedPostAction({ body, postType, stats: statsData, imageBase64: imageData?.base64 || null, imageName: imageData?.name || null, imageType: imageData?.type || null });
      if (result?.error) { setError(result.error); return; }
      setBody('');
      if (preview) URL.revokeObjectURL(preview);
      setPreview(null); setImageData(null); setStats({ steps: '', distance: '', duration: '' }); setTitle('');
      if (fileRef.current) fileRef.current.value = '';
      onPosted(result?.warning);
    } catch { setError('Could not publish your post. Check your connection and try again.'); }
    finally { setLoading(false); }
  }
  return <div className="feed-composer" style={{ background: 'var(--white)', borderRadius: 20, padding: 10, marginBottom: 16, border: '1.5px solid var(--line)', boxShadow: '0 2px 8px rgba(15,42,74,.04)' }}>
    <style>{`
      .protlys-app .feed-post-type-selector{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:4px!important;width:100%!important;margin:0 0 10px!important;padding:0!important;overflow:hidden!important;}
      .protlys-app .feed-post-type-selector button{box-sizing:border-box!important;width:100%!important;min-width:0!important;height:58px!important;min-height:58px!important;padding:4px 2px!important;border-radius:12px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:4px!important;font-size:9px!important;letter-spacing:0!important;line-height:1!important;white-space:nowrap!important;overflow:hidden!important;}
      .protlys-app .feed-post-type-selector button svg{width:20px!important;height:20px!important;flex:0 0 20px!important;}
      .protlys-app .feed-post-type-selector button span{display:block;max-width:100%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
      .protlys-app .feed-post-type-selector button[aria-pressed="true"]{background:#6BCB45!important;border:1px solid #6BCB45!important;color:#111!important;}
      .protlys-app .feed-post-type-selector button[aria-pressed="false"]{background:var(--protlys-surface)!important;border:1px solid var(--protlys-border)!important;color:var(--protlys-text)!important;}
      .protlys-app .feed-metric-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:0 0 12px;}
      .protlys-app .feed-metric-tile{min-width:0;padding:10px 8px;border:1px solid var(--protlys-border);border-radius:13px;background:var(--protlys-surface);}
      .protlys-app .feed-metric-tile label{display:block;font-size:10px;font-weight:800;color:var(--protlys-muted);margin-bottom:5px;}
      .protlys-app .feed-metric-tile input{width:100%;min-width:0;border:0;background:transparent;color:var(--protlys-text);font-size:19px;font-weight:800;padding:0;outline:none;}
      .protlys-app .feed-metric-tile small{display:block;font-size:9px;color:var(--protlys-muted);margin-top:2px;}
      .protlys-app .feed-title-input{width:100%;margin-bottom:10px;padding:12px;border:1px solid var(--protlys-border);border-radius:12px;background:var(--protlys-surface);color:var(--protlys-text);font-size:14px;font-weight:700;}
      @media(max-width:360px){.protlys-app .feed-metric-tiles{gap:5px}.protlys-app .feed-metric-tile{padding:9px 6px}.protlys-app .feed-metric-tile input{font-size:17px}}
    `}</style>
    <div className="feed-post-type-selector" role="group" aria-label="Post type">
      {POST_TYPES.map(type=><button type="button" key={type.value} onClick={()=>chooseType(type.value)} aria-pressed={postType===type.value}><Icon name={type.icon} size={13}/><span>{type.label}</span></button>)}
    </div>
    {isMetricsType && <div className="feed-metric-tiles">
      {[
        ['steps','Steps','steps'],
        ['distance','Distance','km'],
        ['duration','Duration','min'],
      ].map(([key,label,unit])=><div className="feed-metric-tile" key={key}>
        <label htmlFor={'feed-'+key}>{label}</label>
        <input id={'feed-'+key} type="number" inputMode="decimal" min="0" value={stats[key]} onChange={handleStatChange(key)} aria-label={label+' ('+unit+')'} />
        <small>{unit}</small>
      </div>)}
    </div>}
    {hasTitle ? <input className="feed-title-input" value={title} onChange={e=>setTitle(e.target.value)} placeholder={postPlaceholder(postType)} aria-label={postType==='workout'?'Workout title':'Milestone title'} /> : <div style={{display:'flex',gap:10,alignItems:'flex-start',marginBottom:10}}><Avatar name={profile?.display_name} url={profile?.avatar_url} /><textarea value={body} onChange={e=>setBody(e.target.value)} placeholder={postPlaceholder(postType)} aria-label="Post text" style={{flex:1,minWidth:0,border:'none',outline:'none',fontSize:14,lineHeight:1.5,fontFamily:'inherit',resize:'vertical',minHeight:76,whiteSpace:'pre-wrap',color:'var(--ink)',background:'transparent'}} /></div>}
    {preview && <div style={{position:'relative',marginBottom:12}}><img src={preview} alt="Selected photo" style={{width:'100%',borderRadius:12,maxHeight:280,objectFit:'cover'}} /><button type="button" onClick={()=>{URL.revokeObjectURL(preview);setPreview(null);setImageData(null);if(fileRef.current)fileRef.current.value='';}} aria-label="Remove photo" style={{position:'absolute',top:8,right:8,width:32,height:32,borderRadius:'50%',border:0,background:'rgba(0,0,0,.65)',color:'#fff',display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer'}}><Icon name="x" size={16}/></button></div>}
    {error && <div role="alert" style={{fontSize:12,color:'#B3261E',marginBottom:10}}>{error}</div>}
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,minWidth:0,borderTop:'1px solid var(--line)',paddingTop:7}}>
      <button type="button" onClick={()=>fileRef.current?.click()} aria-label="Add photo" title="Add photo" style={{minHeight:40,padding:'0 10px',border:'1px solid var(--line)',background:'transparent',borderRadius:10,color:'var(--ink-70)',display:'inline-flex',alignItems:'center',justifyContent:'center',gap:7,cursor:'pointer',fontSize:12,fontWeight:700}}><Icon name="image" size={17}/><span>Add photo</span></button>
      <button className="btn-primary" type="button" onClick={handlePost} disabled={!canPost||loading} style={{width:'auto',minHeight:44,padding:'0 18px',marginTop:0,flexShrink:0,opacity:!canPost?'.55':1}}>{loading?<><ProtlysLoader variant="button"/> </>:'Post'}</button>
    </div>
    <input ref={fileRef} type="file" accept="image/*" style={{display:'none'}} onChange={handleFile}/>
  </div>;
}

function EmptyState() { return <div style={{ textAlign: 'center', padding: '38px 20px', background: '#fff', borderRadius: 18, border: '1.5px solid var(--line)' }}><div style={{ width: 44, height: 44, margin: '0 auto 12px', borderRadius: 12, background: 'var(--green-soft)', color: 'var(--green-dark)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="image" size={21} /></div><div style={{ fontWeight: 800, marginBottom: 5 }}>Start the conversation</div><p className="subhead" style={{ margin: 0 }}>Share a workout, walk, milestone or photo with the community.</p></div>; }

function RelaxationContextCard() {
  return <Link href="/relaxation" className="feed-relaxation-card">
    <div className="feed-relaxation-copy">
      <div className="feed-relaxation-kicker">Need a reset?</div>
      <div className="feed-relaxation-title">Take a moment to slow down.</div>
      <div className="feed-relaxation-desc">Try a short breathing session between everything else.</div>
      <span className="feed-relaxation-link">Relax for a few minutes →</span>
    </div>
    <div className="feed-relaxation-art"><ProtlysLoader /></div>
    <style>{`
      .feed-relaxation-card{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:-2px 0 16px;padding:14px 15px;border:1.5px solid var(--line);border-radius:18px;background:var(--card);color:inherit;text-decoration:none;overflow:hidden}
      .feed-relaxation-copy{min-width:0;flex:1}.feed-relaxation-kicker{font-size:9px;text-transform:uppercase;letter-spacing:.1em;font-weight:800;color:var(--ink-45)}
      .feed-relaxation-title{font-size:14px;font-weight:800;margin-top:3px}.feed-relaxation-desc{font-size:11px;line-height:1.4;color:var(--ink-45);margin-top:3px}.feed-relaxation-link{display:inline-block;margin-top:7px;font-size:10.5px;font-weight:800;color:var(--green-dark)}
      .feed-relaxation-art{width:58px;height:58px;flex:0 0 58px;display:flex;align-items:center;justify-content:center}.feed-relaxation-art .protlys-loader,.feed-relaxation-art .protlys-loader-mascot,.feed-relaxation-art .protlys-loader-svg{width:58px!important;height:58px!important}
    `}</style>
  </Link>;
}

export default function FeedClient({ posts, likedIds, userId, profile, loadError: initialError, hasMore: initialHasMore, nextOffset: initialNextOffset }) {
  const [feedPosts, setFeedPosts] = useState(posts || []);
  const feedPostsCountRef = useRef((posts || []).length);
  feedPostsCountRef.current = feedPosts.length;
  const [feedProfile, setFeedProfile] = useState(profile || null);
  const [feedError, setFeedError] = useState(initialError || '');
  const [initialLoading, setInitialLoading] = useState(true);
  const [showFeedLoader, setShowFeedLoader] = useState(false);
  const [slowLoading, setSlowLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [offlineAt, setOfflineAt] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(Boolean(initialHasMore));
  const [nextOffset, setNextOffset] = useState(Number(initialNextOffset) || 0);
  const sentinelRef = useRef(null);
  const [liked, setLiked] = useState(new Set(likedIds || []));
  const [editing, setEditing] = useState(null); const [menu, setMenu] = useState(null); const [toast, setToast] = useState(''); const [sharePost, setSharePost] = useState(null); const [lightboxImage, setLightboxImage] = useState(null);
  const [moderationMenu, setModerationMenu] = useState(null); const [moderationSheet, setModerationSheet] = useState(null);
  const cacheKey = userId ? `protlys-feed-cache-v1:${userId}` : null;

  const refreshFeed = useCallback(async () => {
    setRefreshing(true);
    setFeedError('');
    try {
      const result = await getFeedPageAction();
      if (result?.error) {
        if (feedPostsCountRef.current || !navigator.onLine) setIsOffline(true);
        setFeedError(result.error);
        return;
      }
      setFeedPosts(result.posts || []);
      setIsOffline(false);
      setOfflineAt(Date.now());
      setLiked(new Set(result.likedIds || []));
      setFeedProfile(result.profile || null);
      setHasMore(Boolean(result.hasMore));
      setNextOffset(Number(result.nextOffset || 0));
    } catch (error) {
      setIsOffline(true);
      setFeedError(error?.message || 'Could not refresh the feed. Check your connection and try again.');
    } finally {
      setRefreshing(false);
      setInitialLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialLoading || feedPosts.length) { setSlowLoading(false); return; }
    const timer = window.setTimeout(() => setSlowLoading(true), 8000);
    return () => window.clearTimeout(timer);
  }, [initialLoading, feedPosts.length]);

  useEffect(() => {
    let showTimer;
    let hideTimer;
    if (initialLoading && !feedPosts.length) {
      showTimer = window.setTimeout(() => setShowFeedLoader(true), 300);
    } else if (showFeedLoader) {
      hideTimer = window.setTimeout(() => setShowFeedLoader(false), 400);
    }
    return () => { window.clearTimeout(showTimer); window.clearTimeout(hideTimer); };
  }, [initialLoading, feedPosts.length, showFeedLoader]);

  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => refreshFeed();
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => { window.removeEventListener('offline', onOffline); window.removeEventListener('online', onOnline); };
  }, [refreshFeed]);

  useEffect(() => {
    let hasCachedPosts = false;
    try {
      const raw = cacheKey ? localStorage.getItem(cacheKey) : null;
      if (raw) {
        const cached = JSON.parse(raw);
        if (Array.isArray(cached.posts)) {
          setFeedPosts(cached.posts);
          setOfflineAt(cached.cachedAt || null);
          setIsOffline(!navigator.onLine);
          setLiked(new Set(cached.likedIds || []));
          setFeedProfile(cached.profile || null);
          setHasMore(Boolean(cached.hasMore));
          setNextOffset(Number(cached.nextOffset || 0));
          hasCachedPosts = cached.posts.length > 0;
        }
      }
    } catch {}
    setInitialLoading(!hasCachedPosts);
    refreshFeed();
  }, [cacheKey, refreshFeed]);

  useEffect(() => {
    if (!cacheKey || !feedPosts.length) return;
    try {
      localStorage.setItem(cacheKey, JSON.stringify({
        posts: feedPosts,
        likedIds: [...liked],
        profile: feedProfile,
        hasMore,
        nextOffset,
        cachedAt: Date.now(),
      }));
    } catch {}
  }, [cacheKey, feedPosts, liked, feedProfile, hasMore, nextOffset]);

  const loadMore = useCallback(async () => {
    if (loadingMore || refreshing || !hasMore || feedError) return;
    setLoadingMore(true);
    try {
      const result = await getMoreFeedPostsAction({ offset: nextOffset });
      if (result?.error) {
        if (feedPostsCountRef.current) setIsOffline(true);
        setFeedError(result.error);
        return;
      }
      setFeedPosts(current => [...current, ...(result.posts || [])]);
      setLiked(current => new Set([...current, ...(result.likedIds || [])]));
      setNextOffset(Number(result.nextOffset || nextOffset));
      setHasMore(Boolean(result.hasMore));
    } catch {
      setFeedError('Could not load more posts. Check your connection and try again.');
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, refreshing, hasMore, feedError, nextOffset]);

  useEffect(() => {
    const target = sentinelRef.current;
    if (!target || !hasMore || feedError || loadingMore || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) loadMore();
    }, { rootMargin: '360px' });
    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, feedError, loadingMore, loadMore]);
  function showToast(message) { setToast(message); window.clearTimeout(showToast.timer); showToast.timer = window.setTimeout(() => setToast(''), 2200); }
  async function handleLike(postId) {
    if (!navigator.onLine) { showToast('You are offline. Likes will be available when you reconnect.'); return; }
    const wasLiked = liked.has(postId);
    const delta = wasLiked ? -1 : 1;
    setLiked(current => { const next = new Set(current); if (wasLiked) next.delete(postId); else next.add(postId); return next; });
    setFeedPosts(current => current.map(post => post.id === postId ? { ...post, like_count: Math.max(0, Number(post.like_count || 0) + delta) } : post));
    const result = await toggleFeedLikeAction({ postId });
    if (result?.error) {
      setLiked(current => { const next = new Set(current); if (wasLiked) next.add(postId); else next.delete(postId); return next; });
      setFeedPosts(current => current.map(post => post.id === postId ? { ...post, like_count: Math.max(0, Number(post.like_count || 0) - delta) } : post));
      showToast(result.error);
    }
  }
  async function handleDelete(post) {
    setMenu(null);
    if (!window.confirm('Delete this post? This will also remove its photo and comments.')) return;
    const result = await deleteFeedPostAction({ postId: post.id });
    if (result?.error) { showToast(result.error); return; }
    setFeedPosts(current => current.filter(item => item.id !== post.id));
    showToast(result?.warning || 'Post deleted');
  }
  function handleShare(post) { setSharePost(post); }
  function moderate(target) { setModerationMenu(target); }
  function openReport(target) { setModerationMenu(null); setModerationSheet({ ...target, mode:'report' }); }
  function openBlock(target) { setModerationMenu(null); setModerationSheet({ ...target, mode:'block' }); }

  return <div className="screen-pad feed-home">
    <NativeStepTrackerBootstrap userId={userId} />
    <span className="eyebrow">Community</span>
    <h1>Progress feed</h1>
    <p className="subhead">Share movement, milestones and everyday wins with the Hub.</p>
    <ComposePost profile={feedProfile} onPosted={(warning) => { showToast(warning || 'Posted'); refreshFeed(); }} />

    <RelaxationContextCard />

    {isOffline && <div style={{marginBottom:12}}><ProtlysLoader variant="offline" onRetry={refreshFeed}/></div>}
    {slowLoading && !feedPosts.length && <div role="status" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:9,padding:'12px',color:'var(--protlys-muted)',fontSize:12,fontWeight:700}}><ProtlysLoader variant="inline"/>Slow connection</div>}
    {feedError && !feedPosts.length && !isOffline && <div role="alert" style={{padding:'12px 14px',marginBottom:14,border:'1px solid var(--protlys-border)',borderRadius:12,background:'var(--protlys-surface)',color:'var(--protlys-text)',fontSize:13}}>We couldn't refresh the feed. <button type="button" onClick={refreshFeed} style={{border:0,borderRadius:999,padding:'8px 12px',background:'#6BCB45',color:'#111',fontWeight:800,cursor:'pointer'}}>Try again</button></div>}

    {refreshing && feedPosts.length > 0 && <p className="subhead" aria-live="polite" style={{marginBottom:10,display:'flex',alignItems:'center',gap:7}}><ProtlysLoader variant="inline" label="Refreshing your feed"/>Refreshing your feed…</p>}
    {!feedPosts.length && initialLoading && showFeedLoader && !slowLoading && <ProtlysLoader variant="full" label="Loading your Hub" />}
    {feedPosts?.length ? feedPosts.map(post => {
      const isLiked = liked.has(post.id);
      const likeCount = post.like_count || 0;
      const commentCount = post.comment_count || 0;
      return <article key={post.id} className="feed-card profile-post-card">
        <div className="profile-post-topline">
          <div className="profile-post-author">
            <Avatar name={post.profiles?.display_name} url={post.profiles?.avatar_url} size={42} href={`/member/${post.user_id}`} />
            <div style={{ minWidth: 0 }}>
              <Link href={`/member/${post.user_id}`} className="feed-author">{post.profiles?.display_name || 'Member'}</Link>
              <div className="feed-meta">{postDateTime(post.created_at)}</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <span className="profile-post-type">{postTypeLabel(post.post_type)}</span>
            {post.user_id === userId ? <div style={{ position: 'relative' }}><button onClick={() => setMenu(menu === post.id ? null : post.id)} aria-label="Post options" className="post-more-btn"><Icon name="more" size={18} /></button>{menu === post.id && <div className="post-menu"><button onClick={() => { setEditing(post.id); setMenu(null); }}><Icon name="edit" size={15} /> Edit post</button><button onClick={() => handleDelete(post)} className="danger"><Icon name="trash" size={15} /> Delete post</button></div>}</div> : <div style={{position:'relative'}}><button onClick={() => moderate({userId:post.user_id,username:post.profiles?.display_name||'Member',contentType:'post',contentId:post.id,snapshot:{body:post.body,post_type:post.post_type,created_at:post.created_at}})} aria-label="Post options" className="post-more-btn"><Icon name="more" size={18}/></button>{moderationMenu?.contentId===post.id && <div className="post-menu"><button onClick={() => openReport(moderationMenu)}>Report</button><button onClick={() => openBlock(moderationMenu)} className="danger">Block</button></div>}</div>}
          </div>
        </div>

        {editing === post.id ? <EditPost post={post} onDone={() => { setEditing(null); refreshFeed(); }} onCancel={() => setEditing(null)} onToast={showToast} /> : <>
          <div className="feed-card-body">
            {post.body && <p className="post-content-text" style={{ whiteSpace: 'pre-wrap', wordWrap: 'break-word', overflowWrap: 'break-word' }}>{post.body}</p>}
            {post.image_url && <button type="button" onClick={()=>setLightboxImage(post.image_url)} aria-label="Open post photo full screen" style={{display:'block',width:'100%',maxWidth:'100%',marginTop:10,padding:0,border:0,borderRadius:12,background:'var(--paper)',cursor:'zoom-in',overflow:'hidden'}}><img src={post.image_url} alt="Post photo" loading="lazy" decoding="async" style={{display:'block',width:'100%',height:'auto',maxHeight:480,objectFit:'contain',objectPosition:'center',background:'var(--paper)',margin:'0 auto',borderRadius:12}} /></button>}
            {post.stats && <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginTop: 12 }}>{post.stats.steps && <StatChip label="Steps" value={post.stats.steps} />}{post.stats.distance && <StatChip label="Distance" value={`${post.stats.distance} km`} />}{post.stats.duration && <StatChip label="Duration" value={post.stats.duration} />}</div>}
          </div>

          <div className="profile-post-engagement">
            <div className="profile-post-actions">
              <button onClick={() => handleLike(post.id)} aria-pressed={isLiked} aria-label={isLiked ? 'Unlike post' : 'Like post'} className={`profile-action ${isLiked ? 'liked' : ''}`}><HeartIcon liked={isLiked} size={20} /><span>{likeCount}</span></button>
              <button onClick={() => { const el = document.getElementById(`comments-${post.id}`); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} className="profile-action"><CommentIcon size={20} /><span>{commentCount}</span></button>
              <button onClick={() => handleShare(post)} className="profile-action share-action"><Icon name="share" size={19} /><span>Share</span></button>
            </div>
            <div className="profile-like-summary">{likeCount} {likeCount === 1 ? 'like' : 'likes'}</div>
            <div id={`comments-${post.id}`}><CommentsPanel postId={post.id} initialCount={commentCount} onCommented={refreshFeed} currentUserId={userId} onModerate={comment => moderate({userId:comment.user_id,username:comment.profiles?.display_name||'Member',contentType:'comment',contentId:comment.id,snapshot:{body:comment.body,created_at:comment.created_at,post_id:post.id}})} /></div>
          </div>
        </>}
      </article>;
    }) : feedError || initialLoading ? null : <EmptyState />}

    {hasMore && <div ref={sentinelRef} aria-live="polite" style={{display:'flex',justifyContent:'center',padding:'12px 0 22px',minHeight:48}}>
      {loadingMore ? <span className="subhead" style={{display:'inline-flex',alignItems:'center',gap:7}}><ProtlysLoader variant="inline" label="Loading more posts"/>Loading more posts…</span> : <button type="button" onClick={loadMore} className="btn-secondary" style={{width:'auto',marginTop:0,padding:'9px 16px'}}>Load more</button>}
    </div>}

    {toast && <div style={{ position: 'fixed', left: '50%', bottom: 84, transform: 'translateX(-50%)', zIndex: 100, background: 'var(--ink)', color: '#fff', borderRadius: 999, padding: '10px 16px', fontSize: 13, fontWeight: 700, boxShadow: '0 8px 24px rgba(0,0,0,.2)' }}>{toast}</div>}
    {lightboxImage && <div role="dialog" aria-modal="true" aria-label="Full-size post photo" onClick={()=>setLightboxImage(null)} style={{position:'fixed',inset:0,zIndex:30000,background:'rgba(0,0,0,.96)',display:'flex',alignItems:'center',justifyContent:'center',padding:'calc(18px + env(safe-area-inset-top)) 12px calc(18px + env(safe-area-inset-bottom))',boxSizing:'border-box'}}><button type="button" aria-label="Close photo" onClick={()=>setLightboxImage(null)} style={{position:'absolute',top:'calc(12px + env(safe-area-inset-top))',right:14,width:44,height:44,border:0,borderRadius:'50%',background:'rgba(255,255,255,.16)',color:'#fff',fontSize:28,lineHeight:1,cursor:'pointer'}}>×</button><img src={lightboxImage} alt="Full-size post photo" onClick={e=>e.stopPropagation()} style={{display:'block',maxWidth:'100%',maxHeight:'100%',width:'auto',height:'auto',objectFit:'contain',borderRadius:4}} /></div>}
     <PostShareSheet open={Boolean(sharePost)} onClose={() => setSharePost(null)} post={sharePost} replies={[]} currentUserId={userId} />
    {moderationSheet && <ModerationSheet open={true} onClose={() => setModerationSheet(null)} mode={moderationSheet.mode} reportedUserId={moderationSheet.userId} reportedUsername={moderationSheet.username} contentType={moderationSheet.contentType} contentId={moderationSheet.contentId} contentSnapshot={moderationSheet.snapshot} onBlocked={() => { setModerationSheet(null); refreshFeed(); }} />}
  </div>;
}
