'use client';
import { Message, MessageAvatar, MessageContent, MessageHeader, MessageFooter } from '@/components/ui/message';
import { ShareIconButton } from '@/components/ShareIcon';
import { Bubble, BubbleContent } from '@/components/ui/bubble';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import ActiveToday from './ActiveToday';
import GroupInviteSheet from '@/components/GroupInviteSheet';
import {normalizeInviteCode} from '@/lib/group-invites';
import ModerationSheet from '@/components/ModerationSheet';
import { getBlockedUserIds } from '@/lib/blocks';
import { ProtlysLoader } from '@/app/calculator/ProtlysLoader';

const TYPE_META={steps:{label:'Steps',unit:'steps',icon:'👣'},protein:{label:'Protein',unit:'g',icon:'🥛'},movement_days:{label:'Movement days',unit:'days',icon:'🏃'},stillness:{label:'Stillness',unit:'min',icon:'🧘'},distance:{label:'Distance',unit:'km',icon:'📍'}};
function dayLabel(ts){const d=new Date(ts),now=new Date(),todayKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Nairobi'}).format(now),yesterday=new Date(todayKey+'T12:00:00+03:00');yesterday.setUTCDate(yesterday.getUTCDate()-1);const key=x=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Nairobi'}).format(x);if(key(d)===todayKey)return 'Today';if(key(d)===key(yesterday))return 'Yesterday';return new Intl.DateTimeFormat('en-KE',{timeZone:'Africa/Nairobi',day:'numeric',month:'short',year:d.getFullYear()===now.getFullYear()?undefined:'numeric'}).format(d)}
function messageTime(ts){if(!ts)return '';const d=new Date(ts);if(Number.isNaN(d.getTime()))return '';return new Intl.DateTimeFormat('en-KE',{timeZone:'Africa/Nairobi',hour:'numeric',minute:'2-digit',hour12:true}).format(d);}
function Card({children,featured=false,onClick}){return <section onClick={onClick} style={{background:'var(--white)',border:`1.5px solid ${featured?'rgba(46,158,91,.32)':'var(--line)'}`,borderRadius:18,padding:18,boxShadow:'0 2px 10px rgba(15,42,74,.035)',marginBottom:12,cursor:onClick?'pointer':'default'}}>{children}</section>}
function Avatar({member,size=32}){const initial=(member?.name||'P').trim().charAt(0).toUpperCase();return member?.avatar?<img src={member.avatar} alt="" style={{width:size,height:size,borderRadius:'50%',objectFit:'cover',border:'2px solid var(--white)'}}/>:<span style={{width:size,height:size,borderRadius:'50%',background:'var(--green-soft)',color:'var(--green-dark)',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:Math.max(10,size/3),fontWeight:900,border:'2px solid var(--white)'}}>{initial}</span>}
function calculateCurrentStepStreak(rows){const keys=[...new Set((rows||[]).filter(r=>Number(r.steps||0)>0).map(r=>r.step_date))].sort();if(!keys.length)return 0;const keyDate=k=>{const [y,m,d]=k.split('-').map(Number);return Date.UTC(y,m-1,d)};const diff=(a,b)=>Math.round((keyDate(a)-keyDate(b))/86400000);const key=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Nairobi'}).format(new Date());const yesterday=new Date(key+'T12:00:00+03:00');yesterday.setUTCDate(yesterday.getUTCDate()-1);const yKey=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Nairobi'}).format(yesterday);const last=keys[keys.length-1];if(last!==key&&last!==yKey)return 0;let run=1;for(let i=keys.length-1;i>0;i-=1){if(diff(keys[i],keys[i-1])===1)run+=1;else break;}return run;}
function milestoneText(count,cap){if(!cap)return count===0?'Be one of the first to join.':`${count} ${count===1?'person is':'people are'} already in.`;if(count>=cap)return 'The founding 250 is full.';const milestones=[10,25,50,100,150,200,250],next=milestones.find(n=>n>count)||cap,left=next-count;if(count===0)return `Be one of the first ${next} members.`;return `${left} more ${left===1?'member':'members'} to reach ${next}.`}
function GroupCard({group,members,userId,onOpen,lastMessage,unread=0,onJoin}){const mine=members.some(m=>m.id===userId),count=members.length;const time=lastMessage?messageTime(lastMessage.created_at):'';return <div onClick={()=>mine&&onOpen(group.id)} style={{display:'flex',alignItems:'center',gap:11,minHeight:68,padding:'9px 2px',borderBottom:'1px solid var(--line)',cursor:mine?'pointer':'default'}}><div style={{width:48,height:48,borderRadius:'50%',background:'var(--green-soft)',display:'grid',placeItems:'center',fontSize:22,overflow:'hidden',flexShrink:0}}>{group.image_url?<img src={group.image_url} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:(group.emoji||group.name?.charAt(0)||'G')}</div><div style={{flex:1,minWidth:0}}><div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:8}}><strong style={{fontSize:14,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{group.name}</strong>{mine&&<span style={{fontSize:9.5,color:'var(--ink-45)',flexShrink:0}}>{time}</span>}</div>{mine?<div style={{display:'flex',alignItems:'center',gap:7,marginTop:4}}><span style={{flex:1,minWidth:0,fontSize:11.5,color:'var(--ink-45)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{lastMessage?`${lastMessage.sender_name}: ${lastMessage.text||'Photo'}`:'No messages yet'}</span>{unread>0&&<span style={{minWidth:20,height:20,padding:'0 6px',borderRadius:999,background:'var(--green)',color:'#fff',fontSize:10,fontWeight:900,display:'grid',placeItems:'center'}}>{unread>99?'99+':unread}</span>}</div>:<div style={{fontSize:11,color:'var(--ink-45)',marginTop:4}}>{count} {count===1?'member':'members'} · public</div>}</div>{!mine&&group.privacy==='public'&&<button type="button" onClick={e=>{e.stopPropagation();onJoin(group.id)}} className="btn-primary" style={{width:'auto',minHeight:44,margin:0,padding:'0 14px',borderRadius:999}}>Join</button>}</div>}

export default function ChallengesClient(props){
  const {challenges:initialChallenges=[],joinedIds:initialJoinedIds=[],memberCounts:initialMemberCounts={},memberPreviews:initialMemberPreviews={},progressByChallenge:initialProgressByChallenge={},challengeLeaderboards:initialChallengeLeaderboards={},userId,isAdmin=false,groups:initialGroups=[],groupMembers:initialGroupMembers={},groupLastMessages:initialGroupLastMessages={},unreadCounts:initialUnreadCounts={},activeToday:initialActiveToday=[],foundingCount:initialFoundingCount=0}=props;
  const cacheKey = userId ? `protlys-challenges-cache-v1:${userId}` : null;
  const [cachedSnapshot,setCachedSnapshot]=useState(null);
  const cachedFallback=Boolean(cachedSnapshot&&!initialChallenges.length&&!initialGroups.length);
  const challenges=cachedFallback?(cachedSnapshot.challenges||[]):initialChallenges;
  const joinedIds=cachedFallback?(cachedSnapshot.joinedIds||[]):initialJoinedIds;
  const memberCounts=cachedFallback?(cachedSnapshot.memberCounts||{}):initialMemberCounts;
  const memberPreviews=cachedFallback?(cachedSnapshot.memberPreviews||{}):initialMemberPreviews;
  const progressByChallenge=cachedFallback?(cachedSnapshot.progressByChallenge||{}):initialProgressByChallenge;
  const challengeLeaderboards=cachedFallback?(cachedSnapshot.challengeLeaderboards||{}):initialChallengeLeaderboards;
  const groups=cachedFallback?(cachedSnapshot.groups||[]):initialGroups;
  const groupMembers=cachedFallback?(cachedSnapshot.groupMembers||{}):initialGroupMembers;
  const groupLastMessages=cachedFallback?(cachedSnapshot.groupLastMessages||{}):initialGroupLastMessages;
  const unreadCounts=cachedFallback?(cachedSnapshot.unreadCounts||{}):initialUnreadCounts;
  const activeToday=cachedFallback?(cachedSnapshot.activeToday||[]):initialActiveToday;
  const foundingCount=cachedFallback?Number(cachedSnapshot.foundingCount||0):initialFoundingCount;
  const router=useRouter();
  const [isOffline,setIsOffline]=useState(false);
  useEffect(()=>{const update=()=>setIsOffline(!navigator.onLine);update();window.addEventListener('offline',update);window.addEventListener('online',update);return()=>{window.removeEventListener('offline',update);window.removeEventListener('online',update)}},[]);
  useEffect(()=>{const refresh=()=>router.refresh();window.addEventListener('protlys:steps-updated',refresh);window.addEventListener('focus',refresh);return()=>{window.removeEventListener('protlys:steps-updated',refresh);window.removeEventListener('focus',refresh)}},[router]);
  const [supabase]=useState(()=>createClient());
  useEffect(()=>{
    if(!cacheKey)return;
    try{
      const cached=JSON.parse(window.localStorage.getItem(cacheKey)||'null');
      if(cached&&(!initialChallenges.length&&!initialGroups.length))setCachedSnapshot(cached);
    }catch{}
  },[cacheKey,initialChallenges.length,initialGroups.length]);
  useEffect(()=>{
    if(!cacheKey||(!initialChallenges.length&&!initialGroups.length))return;
    try{window.localStorage.setItem(cacheKey,JSON.stringify({
      challenges:initialChallenges,joinedIds:initialJoinedIds,memberCounts:initialMemberCounts,
      memberPreviews:initialMemberPreviews,progressByChallenge:initialProgressByChallenge,
      challengeLeaderboards:initialChallengeLeaderboards,groups:initialGroups,groupMembers:initialGroupMembers,
      groupLastMessages:initialGroupLastMessages,unreadCounts:initialUnreadCounts,activeToday:initialActiveToday,
      foundingCount:initialFoundingCount,cachedAt:Date.now()
    }));}catch{}
  },[cacheKey,initialChallenges,initialJoinedIds,initialMemberCounts,initialMemberPreviews,initialProgressByChallenge,initialChallengeLeaderboards,initialGroups,initialGroupMembers,initialGroupLastMessages,initialUnreadCounts,initialActiveToday,initialFoundingCount]);
  useEffect(()=>{
    if(!cachedFallback)return;
    setJoined(new Set(joinedIds));
    setCounts({...memberCounts});
    setLastMessages({...groupLastMessages});
  },[cachedFallback]);
  const [tab,setTab]=useState('challenges'),[joined,setJoined]=useState(()=>new Set(joinedIds)),[counts,setCounts]=useState(()=>({...memberCounts}));
  const [lastMessages,setLastMessages]=useState(()=>({...groupLastMessages}));
  useEffect(()=>{
    if(!cacheKey||(!cachedFallback&&!initialChallenges.length&&!initialGroups.length))return;
    try{
      const base=cachedFallback?(cachedSnapshot||{}):{
        challenges:initialChallenges,memberPreviews:initialMemberPreviews,progressByChallenge:initialProgressByChallenge,
        challengeLeaderboards:initialChallengeLeaderboards,groups:initialGroups,groupMembers:initialGroupMembers,
        unreadCounts:initialUnreadCounts,activeToday:initialActiveToday,foundingCount:initialFoundingCount
      };
      window.localStorage.setItem(cacheKey,JSON.stringify({...base,joinedIds:[...joined],memberCounts:counts,groupLastMessages:lastMessages,cachedAt:Date.now()}));
    }catch{}
  },[cacheKey,cachedFallback,cachedSnapshot,initialChallenges,initialGroups,initialMemberPreviews,initialProgressByChallenge,initialChallengeLeaderboards,initialGroupMembers,initialUnreadCounts,initialActiveToday,initialFoundingCount,joined,counts,lastMessages]);
  const [error,setError]=useState(''),[details,setDetails]=useState(null),[showCreate,setShowCreate]=useState(false),[creating,setCreating]=useState(false),[editing,setEditing]=useState(null),[saving,setSaving]=useState(false);
  const [groupView,setGroupView]=useState('list'),[groupDetails,setGroupDetails]=useState(null),[groupModal,setGroupModal]=useState(null),[groupName,setGroupName]=useState(''),[groupEmoji,setGroupEmoji]=useState(''),[groupPrivacy,setGroupPrivacy]=useState('public'),[groupImageUrl,setGroupImageUrl]=useState(''),[inviteCode,setInviteCode]=useState(''),[groupSaving,setGroupSaving]=useState(false);
  const [messages,setMessages]=useState([]),[messageText,setMessageText]=useState(''),[messageImageUrl,setMessageImageUrl]=useState(''),[messageUploading,setMessageUploading]=useState(false),[sending,setSending]=useState(false),[chatLoading,setChatLoading]=useState(false),[userStreak,setUserStreak]=useState(0),[showMembers,setShowMembers]=useState(false),[copyToast,setCopyToast]=useState('');
  const chatScrollRef=useRef(null),composerRef=useRef(null);
  const [hasOlder,setHasOlder]=useState(false),[loadingOlder,setLoadingOlder]=useState(false),[jumpLatest,setJumpLatest]=useState(false),[failedMessage,setFailedMessage]=useState(null),[chatMenu,setChatMenu]=useState(false),[chatHeight,setChatHeight]=useState('100dvh');
  const [inviteSheet,setInviteSheet]=useState(false),[inviteOverrides,setInviteOverrides]=useState({});
  const [blockedIds,setBlockedIds]=useState([]),[moderationMenu,setModerationMenu]=useState(null),[moderationSheet,setModerationSheet]=useState(null),[revealedBlockedMessages,setRevealedBlockedMessages]=useState(new Set());
  const longPressTimer=useRef(null);
  const [form,setForm]=useState({name:'',description:'',emoji:'👣',stepTarget:'10000',startDate:'',endDate:'',allowTeams:false,visibility:'public',groupId:null});
  useEffect(()=>{
    if(!details)return;
    const previousBodyOverflow=document.body.style.overflow;
    const previousRootOverflow=document.documentElement.style.overflow;
    document.body.style.overflow='hidden';
    document.documentElement.style.overflow='hidden';
    return()=>{
      document.body.style.overflow=previousBodyOverflow;
      document.documentElement.style.overflow=previousRootOverflow;
    };
  },[details]);
  const selected=useMemo(()=>challenges.find(c=>Number(c.id)===details),[challenges,details]);
  const selectedLeaderboard=selected?(challengeLeaderboards[Number(selected.id)]||progressByChallenge[Number(selected.id)]||[]):[];
  const selectedPodium=selectedLeaderboard.length>1?selectedLeaderboard.slice(0,3):[];
  const canManageSelected=!!selected&&selected.name?.trim().toLowerCase()!=='founding 250'&&(isAdmin||selected.creator_id===userId);
  const selectedGroup=useMemo(()=>groups.find(g=>g.id===groupDetails),[groups,groupDetails]);
  const selectedGroupMembers=groupDetails?(groupMembers[groupDetails]||[]).filter(m=>!blockedIds.includes(String(m.id))):[];
  const currentGroupAdmin=selectedGroupMembers.some(m=>m.id===userId&&m.role==='admin') || selectedGroup?.created_by===userId;

  const refreshGroupLastMessages=useCallback(async()=>{
    const ids=groups.filter(g=>(groupMembers[g.id]||[]).some(m=>m.id===userId)).map(g=>g.id);
    if(!ids.length)return;
    const entries=await Promise.all(ids.map(async id=>{
      const {data,error}=await supabase.from('messages').select('id,group_id,sender_id,text,image_url,created_at').eq('group_id',id).order('created_at',{ascending:false}).limit(1);
      if(error||!data?.[0])return [id,null];
      const row=data[0],sender=groupMembers[id]?.find(m=>m.id===row.sender_id);
      return [id,{...row,sender_name:sender?.name||(row.sender_id===userId?'You':'Member')}];
    }));
    setLastMessages(current=>{
      const next={...current};
      entries.forEach(([id,row])=>{if(row)next[id]=row;});
      return next;
    });
  },[groups,groupMembers,userId,supabase]);
  useEffect(()=>{getBlockedUserIds(supabase,userId).then(setBlockedIds).catch(()=>{});},[supabase,userId]);
  useEffect(()=>{
    if(tab!=='groups'||groupView!=='list')return;
    refreshGroupLastMessages();
    const refresh=()=>{if(document.visibilityState!=='hidden')refreshGroupLastMessages()};
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    const channel=supabase.channel('group-list-message-previews')
      .on('postgres_changes',{event:'*',schema:'public',table:'messages'},()=>refreshGroupLastMessages())
      .subscribe();
    return()=>{
      window.removeEventListener('focus',refresh);
      document.removeEventListener('visibilitychange',refresh);
      supabase.removeChannel(channel);
    };
  },[tab,groupView,refreshGroupLastMessages,supabase]);
  useEffect(()=>{setLastMessages({...groupLastMessages})},[groupLastMessages]);
  useEffect(()=>{const saved=window.localStorage.getItem('protlys-challenges-tab');if(saved==='groups'||saved==='challenges')setTab(saved);const toast=sessionStorage.getItem('protlys-toast');if(toast){setCopyToast(toast);sessionStorage.removeItem('protlys-toast')}},[]);
  function chooseTab(next){setTab(next);window.localStorage.setItem('protlys-challenges-tab',next)}
  function resetForm(){setForm({name:'',description:'',emoji:'👣',stepTarget:'10000',startDate:'',endDate:'',allowTeams:false,visibility:'public',groupId:null});}
  function openCreate(groupId=null){router.push(groupId?'/challenges/new?group='+encodeURIComponent(groupId):'/challenges/new')}
  function canManageChallenge(challenge){
    return !!challenge&&challenge.name?.trim().toLowerCase()!=='founding 250'&&(isAdmin||challenge.creator_id===userId);
  }
  function openEdit(challenge){
    if(!canManageChallenge(challenge)){setError('Founding 250 is locked.');return;}
    setDetails(null);setShowCreate(false);setEditing(Number(challenge.id));
    setForm({name:challenge.name||'',description:challenge.description||'',emoji:challenge.emoji||TYPE_META[challenge.challenge_type||'steps']?.icon||'👣',stepTarget:String(challenge.target||challenge.step_target||0),startDate:challenge.start_date||'',endDate:challenge.end_date||'',allowTeams:!!challenge.allow_teams,visibility:challenge.visibility||'public',groupId:challenge.group_id||null});
  }
  async function joinChallenge(id){
    const leaving=joined.has(id),before=new Set(joined),old=Number(counts[id]||0);
    setError('');setJoined(p=>{const n=new Set(p);leaving?n.delete(id):n.add(id);return n});
    setCounts(p=>({...p,[id]:Math.max(0,old+(leaving?-1:1))}));
    const {data:{user}}=await supabase.auth.getUser();
    if(!user){setJoined(before);setCounts(p=>({...p,[id]:old}));setError('Please sign in to join a challenge.');return}
    const result=leaving
      ? await supabase.from('challenge_members').delete().eq('challenge_id',id).eq('user_id',user.id).select('id').maybeSingle()
      : await supabase.from('challenge_members').insert({challenge_id:id,user_id:user.id}).select('id').maybeSingle();
    if(result.error){
      if(!leaving&&result.error.code==='23505'){setJoined(p=>new Set([...p,id]));setCounts(p=>({...p,[id]:old}));router.refresh();return}
      setJoined(before);setCounts(p=>({...p,[id]:old}));setError('We could not update your challenge membership. Please try again.');return;
    }
    if(leaving&&!result.data){setJoined(before);setCounts(p=>({...p,[id]:old}));router.refresh();return}
    router.refresh();
  }
  async function createChallenge(ev){ev.preventDefault();setError('');setCreating(true);const start=form.startDate||new Date().toISOString().slice(0,10),end=form.endDate||start;const payload={creator_id:userId,name:form.name.trim(),description:form.description.trim()||null,step_target:Math.max(0,Number(form.stepTarget)||0),start_date:start,end_date:end,visibility:form.groupId?'private':form.visibility,allow_teams:form.allowTeams,group_id:form.groupId||null};const {data:created,error:createError}=await supabase.from('challenges').insert(payload).select('id').single();if(createError){setError(createError.message||'We could not create that challenge.');setCreating(false);return}await supabase.from('challenge_members').insert({challenge_id:created.id,user_id:userId});setShowCreate(false);setCreating(false);resetForm();router.refresh()}
  async function deleteChallenge(challengeId=editing){
    if(!challengeId)return;
    const challenge=challenges.find(c=>Number(c.id)===Number(challengeId));
    if(!canManageChallenge(challenge)){setError('You do not have permission to delete this challenge.');return;}
    const challengeName=challenge?.name||'this challenge';
    if(!window.confirm(`Delete “${challengeName}”? This will remove the challenge and its memberships.`))return;
    setError('');setSaving(true);
    const {error:deleteChallengeError}=await supabase.from('challenges').delete().eq('id',Number(challengeId));
    if(deleteChallengeError){setError(deleteChallengeError.message||'We could not delete that challenge.');setSaving(false);return;}
    setEditing(null);setDetails(null);setSaving(false);resetForm();router.refresh();
  }
  async function updateChallenge(ev){
    ev.preventDefault();
    const challenge=challenges.find(c=>Number(c.id)===Number(editing));
    if(!canManageChallenge(challenge)){setError('You do not have permission to edit this challenge.');return;}
    setError('');setSaving(true);
    const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Nairobi'}).format(new Date());
    const start=form.startDate||today,end=form.endDate||start;
    if(end<start){setError('The end date must be on or after the start date.');setSaving(false);return;}
    const targetValue=Math.round(Number(form.stepTarget));
    const maxTarget={steps:1000000,protein:10000,distance:10000,movement_days:90,stillness:10000}[challenge.challenge_type||'steps']||10000;
    if(!Number.isFinite(targetValue)||targetValue<1||targetValue>maxTarget){setError('Enter a valid target for this challenge type.');setSaving(false);return;}
    const {error:updateError}=await supabase.from('challenges').update({
      name:form.name.trim(),description:form.description.trim()||null,emoji:form.emoji.trim()||null,
      step_target:challenge.challenge_type==='steps'?targetValue:0,target:targetValue,
      start_date:start,end_date:end,visibility:form.groupId?'private':form.visibility,group_id:form.groupId||null,allow_teams:form.allowTeams
    }).eq('id',Number(editing));
    if(updateError){setError(updateError.message||'We could not update that challenge.');setSaving(false);return;}
    setEditing(null);setSaving(false);resetForm();router.refresh();
  }
  async function shareChallenge(c){
    const url=`${window.location.origin}/hub/challenges?challenge=${encodeURIComponent(c.id)}${c.visibility==='private'&&c.invite_token?`&invite=${encodeURIComponent(c.invite_token)}`:''}`;
    try {
      if (navigator.share) {
        await navigator.share({ title:c.name, text:'Join me in this Protlys challenge.', url });
        return;
      }
      throw new Error('native-share-unavailable');
    } catch (error) {
      if (error?.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(url);
        setCopyToast('Link copied');
      } catch {
        setError('We could not copy the challenge link. Please try again.');
      }
    }
  }
  async function joinPublicGroup(id){setError('');const {error:e}=await supabase.from('group_members').insert({group_id:id,user_id:userId,role:'member'});if(e&&e.code!=='23505'){setError(e.message||'We could not join that group.');return}router.refresh();window.setTimeout(()=>openGroup(id),300)}
  async function handleGroupImage(file){if(!file)return;setGroupSaving(true);setError('');const ext=(file.name.split('.').pop()||'jpg').toLowerCase();const path=`${userId}/${groupDetails}-${Date.now()}.${ext}`;const {error:uploadError}=await supabase.storage.from('group-avatars').upload(path,file,{upsert:false,contentType:file.type||'image/jpeg'});if(uploadError){setError(uploadError.message||'We could not upload that photo.');setGroupSaving(false);return}const {data}=supabase.storage.from('group-avatars').getPublicUrl(path);setGroupImageUrl(data.publicUrl);setGroupSaving(false)} async function saveGroup(){if(!groupDetails||!groupName.trim())return;setGroupSaving(true);setError('');const {error:saveGroupError}=await supabase.rpc('update_group_details',{p_group_id:groupDetails,p_name:groupName.trim(),p_emoji:groupEmoji.trim()||null,p_privacy:groupPrivacy,p_image_url:groupImageUrl||null});if(saveGroupError){setError(saveGroupError.message||'We could not update the group.');setGroupSaving(false);return}setGroupModal(null);setGroupSaving(false);router.refresh()} async function joinGroup(){const code=inviteCode.trim().toUpperCase();if(!code)return;setGroupSaving(true);setError('');const {data:joinedGroupId,error:joinGroupError}=await supabase.rpc('join_group_by_invite_code',{p_invite_code:code});if(joinGroupError){setError(joinGroupError.message||'That invite code is not valid.');setGroupSaving(false);return}const groupId=typeof joinedGroupId==='string'?joinedGroupId:joinedGroupId?.id;if(!groupId){setError('The group was joined, but we could not open it. Please try again from Groups.');setGroupSaving(false);return}setInviteCode('');setGroupSaving(false);setGroupModal(null);window.location.href=`/challenges?group=${encodeURIComponent(groupId)}`}
  useEffect(()=>{if(!copyToast)return;const timer=window.setTimeout(()=>setCopyToast(''),2500);return()=>window.clearTimeout(timer)},[copyToast])
  function backToList(){setChatMenu(false);setGroupView('list');setGroupDetails(null);setMessages([]);setMessageText('');setMessageImageUrl('');setUserStreak(0);history.replaceState(null,'','/challenges');window.scrollTo(0,0);refreshGroupLastMessages()}
  async function openGroup(id){setGroupDetails(id);setGroupView('detail');chooseTab('groups');history.pushState({group:id},'',`/challenges#group=${encodeURIComponent(id)}`);window.scrollTo(0,0);setChatLoading(true);await supabase.from('group_members').update({last_read_at:new Date().toISOString()}).eq('group_id',id).eq('user_id',userId);const [{data,error:openGroupError},{data:stepRows}]=await Promise.all([supabase.from('messages').select('id,group_id,sender_id,text,image_url,created_at,deleted_at').eq('group_id',id).order('created_at',{ascending:false}).limit(50),supabase.from('daily_steps').select('step_date,steps').eq('user_id',userId).order('step_date',{ascending:true})]);if(openGroupError)setError(openGroupError.message||'We could not load the group chat.');setMessages([...(data||[])].reverse());setHasOlder((data||[]).length===50);setUserStreak(calculateCurrentStepStreak(stepRows||[]));setChatLoading(false)}
  useEffect(()=>{const onPop=()=>{if(groupView==='detail')backToList()};window.addEventListener('popstate',onPop);return()=>window.removeEventListener('popstate',onPop)},[groupView]);
  useEffect(()=>{const hash=window.location.hash.match(/^#group=(.+)$/);if(hash&&groupView==='list'){const id=decodeURIComponent(hash[1]);if(groups.some(g=>String(g.id)===id))openGroup(id)}},[groups]);
  useEffect(()=>{const deepCode=normalizeInviteCode(new URLSearchParams(window.location.search).get('join')||'');if(deepCode)router.replace('/challenges/join?code='+encodeURIComponent(deepCode));},[router]);
  useEffect(()=>{const initialChallengeId=new URLSearchParams(window.location.search).get('challenge');if(!initialChallengeId)return;const challenge=challenges.find(item=>String(item.id)===initialChallengeId);if(challenge)setDetails(Number(challenge.id));},[challenges]);
  useEffect(()=>{if(groupView!=='detail')return;const vv=window.visualViewport;const sync=()=>setChatHeight(vv?vv.height+'px':'100dvh');sync();vv?.addEventListener('resize',sync);vv?.addEventListener('scroll',sync);return()=>{vv?.removeEventListener('resize',sync);vv?.removeEventListener('scroll',sync)}},[groupView]);
  useEffect(()=>{if(groupView!=='detail')return;requestAnimationFrame(()=>{const el=chatScrollRef.current;if(el)el.scrollTop=el.scrollHeight})},[groupDetails,groupView]);
  useEffect(()=>{if(!groupDetails)return;const channel=supabase.channel(`group-messages-${groupDetails}`).on('postgres_changes',{event:'*',schema:'public',table:'messages',filter:`group_id=eq.${groupDetails}`},payload=>{if(payload.eventType==='INSERT')setMessages(p=>p.some(m=>m.id===payload.new.id)?p:[...p,payload.new]);if(payload.eventType==='UPDATE')setMessages(p=>p.map(m=>m.id===payload.new.id?payload.new:m));if(payload.eventType==='DELETE')setMessages(p=>p.filter(m=>m.id!==payload.old.id))}).subscribe();return()=>{supabase.removeChannel(channel)}},[groupDetails,supabase])
  useEffect(()=>{const initialGroupId=new URLSearchParams(window.location.search).get('group');if(!initialGroupId||groupView!=='list')return;if(groups.some(g=>String(g.id)===initialGroupId))openGroup(initialGroupId)},[groups,groupView])
  async function loadOlder(){if(loadingOlder||!hasOlder||!messages.length)return;setLoadingOlder(true);const el=chatScrollRef.current,oldHeight=el?.scrollHeight||0;const {data,error:e}=await supabase.from('messages').select('id,group_id,sender_id,text,image_url,created_at,deleted_at').eq('group_id',groupDetails).lt('created_at',messages[0].created_at).order('created_at',{ascending:false}).limit(50);if(!e){const older=[...(data||[])].reverse();setMessages(p=>[...older,...p]);setHasOlder((data||[]).length===50);requestAnimationFrame(()=>{if(el)el.scrollTop=el.scrollHeight-oldHeight})}setLoadingOlder(false)}
  async function leaveGroup(){if(!groupDetails)return;const {error:e}=await supabase.from('group_members').delete().eq('group_id',groupDetails).eq('user_id',userId);if(e){setError(e.message||'We could not leave the group.');return}backToList();router.refresh()}
  async function handleMessagePhoto(file){if(!file||!groupDetails)return;setMessageUploading(true);setError('');const ext=(file.name.split('.').pop()||'jpg').toLowerCase();const path=`${userId}/${groupDetails}-${Date.now()}.${ext}`;const {error:uploadError}=await supabase.storage.from('group-media').upload(path,file,{upsert:false,contentType:file.type||'image/jpeg'});if(uploadError){setError(uploadError.message||'We could not upload that photo.');setMessageUploading(false);return}const {data}=supabase.storage.from('group-media').getPublicUrl(path);setMessageImageUrl(data.publicUrl);setMessageUploading(false)}
  async function sendMessage(e,retry=null){e?.preventDefault?.();const text=(retry?.text??messageText).trim(),imageUrl=retry?.image_url??messageImageUrl;if((!text&&!imageUrl)||sending||!groupDetails)return;setSending(true);setFailedMessage(null);const optimisticId='pending-'+Date.now(),optimistic={id:optimisticId,group_id:groupDetails,sender_id:userId,text:text||null,image_url:imageUrl||null,created_at:new Date().toISOString(),pending:true};setMessages(p=>[...p,optimistic]);setMessageText('');setMessageImageUrl('');requestAnimationFrame(()=>{const el=chatScrollRef.current;if(el)el.scrollTop=el.scrollHeight});const {data:sent,error:e1}=await supabase.from('messages').insert({group_id:groupDetails,sender_id:userId,text:text||null,image_url:imageUrl||null}).select('id,group_id,sender_id,text,image_url,created_at,deleted_at').single();if(e1){setMessages(p=>p.filter(m=>m.id!==optimisticId));setFailedMessage({text,image_url:imageUrl});setError('Message could not be sent.');}else{setMessages(p=>p.map(m=>m.id===optimisticId?sent:m));const sender=groupMembers[groupDetails]?.find(m=>m.id===userId);setLastMessages(p=>({...p,[groupDetails]:{...sent,sender_name:sender?.name||'You'}}));}setSending(false)}
  function openModeration(target){setModerationMenu(target)}
  function reportTarget(target){setModerationMenu(null);setModerationSheet({...target,mode:'report'})}
  function blockTarget(target){setModerationMenu(null);setModerationSheet({...target,mode:'block'})}
  async function deleteMessage(id){const {error:deleteError}=await supabase.from('messages').update({deleted_at:new Date().toISOString()}).eq('id',id);if(deleteError)setError(deleteError.message||'Only group admins can moderate messages.')}
  async function removeMember(memberId){if(!currentGroupAdmin||memberId===userId)return;const {error:removeError}=await supabase.from('group_members').delete().eq('group_id',groupDetails).eq('user_id',memberId);if(removeError)setError(removeError.message||'We could not remove that member.');else router.refresh()}
  function renderChallengeForm(){
    if(!editing)return null;
    return <div onClick={()=>setEditing(null)} style={{position:'fixed',inset:0,zIndex:12001,background:'rgba(15,20,18,.48)',display:'flex',alignItems:'flex-end',justifyContent:'center',padding:12}}>
      <form onClick={e=>e.stopPropagation()} onSubmit={updateChallenge} style={{width:'100%',maxWidth:620,maxHeight:'90dvh',overflowY:'auto',overscrollBehavior:'contain',background:'var(--white)',borderRadius:22,padding:20,paddingBottom:'calc(20px + env(safe-area-inset-bottom,0px))'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',position:'sticky',top:-20,background:'var(--white)',zIndex:2,padding:'4px 0 10px'}}>
          <h2 style={{fontSize:22,margin:0}}>Edit challenge</h2>
          <button type="button" aria-label="Close" onClick={()=>setEditing(null)} style={{width:44,height:44,border:0,borderRadius:'50%',background:'var(--paper)',fontSize:20}}>×</button>
        </div>
        <label style={{display:'block',fontSize:12,fontWeight:800,marginTop:12}}>Challenge name<input required maxLength={50} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} style={{width:'100%',marginTop:6}}/></label>
        <label style={{display:'block',fontSize:12,fontWeight:800,marginTop:12}}>Emoji<input type="text" maxLength={8} value={form.emoji} onChange={e=>setForm({...form,emoji:e.target.value})} placeholder="👣" style={{width:'100%',marginTop:6}}/></label>
        <label style={{display:'block',fontSize:12,fontWeight:800,marginTop:12}}>What is it about?<textarea maxLength={200} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} style={{width:'100%',marginTop:6}}/></label>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:9,marginTop:12}}>
          <label style={{fontSize:11}}>Start<input type="date" value={form.startDate} onChange={e=>setForm({...form,startDate:e.target.value})} style={{width:'100%',marginTop:5}}/></label>
          <label style={{fontSize:11}}>End<input type="date" value={form.endDate} onChange={e=>setForm({...form,endDate:e.target.value})} style={{width:'100%',marginTop:5}}/></label>
        </div>
        <label style={{display:'block',fontSize:12,fontWeight:800,marginTop:12}}>Privacy<select value={form.visibility} disabled={!!form.groupId} onChange={e=>setForm({...form,visibility:e.target.value})} style={{display:'block',width:'100%',marginTop:6,minHeight:44,border:'1px solid var(--line)',borderRadius:10,padding:'0 10px',background:'var(--white)',color:'var(--ink)'}}><option value="public">Public</option><option value="private">Private</option></select></label>
        <label style={{display:'block',fontSize:12,fontWeight:800,marginTop:12}}>Target<input type="number" min="1" value={form.stepTarget} onChange={e=>setForm({...form,stepTarget:e.target.value})} style={{width:'100%',marginTop:6}}/></label>
        {error&&<div role="alert" style={{marginTop:10,color:'#a33',fontSize:12}}>{error}</div>}
        <button className="btn-primary" disabled={saving} style={{width:'100%',height:48,minHeight:48,marginTop:16}}>{saving?'Saving…':'Save changes'}</button>
      </form>
    </div>;
  }
  function renderGroupModal(){if(groupModal!=='edit')return null;return <div onClick={()=>setGroupModal(null)} style={{position:'fixed',inset:0,zIndex:10000,background:'rgba(15,20,18,.48)',display:'flex',alignItems:'flex-end',justifyContent:'center',padding:12}}><div onClick={e=>e.stopPropagation()} style={{width:'100%',maxWidth:620,maxHeight:'calc(100dvh - 24px)',overflowY:'auto',background:'var(--white)',borderRadius:22,padding:20}}><form onSubmit={e=>{e.preventDefault();saveGroup()}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><div><span className="eyebrow">Groups</span><h2 style={{fontSize:23,margin:'5px 0 0'}}>Edit group</h2></div><button type="button" aria-label="Close" onClick={()=>setGroupModal(null)} style={{width:44,height:44,border:0,borderRadius:'50%',background:'var(--paper)',fontSize:20}}>×</button></div><label style={{display:'block',fontSize:12,fontWeight:800,marginTop:16}}>Group name<input required maxLength={80} value={groupName} onChange={e=>setGroupName(e.target.value)} style={{width:'100%',marginTop:6}}/></label><label style={{display:'block',fontSize:12,fontWeight:800,marginTop:12}}>Emoji<input maxLength={8} value={groupEmoji} onChange={e=>setGroupEmoji(e.target.value)} style={{width:'100%',marginTop:6}}/></label><button type="submit" className="btn-primary" disabled={groupSaving} style={{width:'100%',height:48,minHeight:48,marginTop:18}}>{groupSaving?'Saving…':'Save changes'}</button></form></div></div>}
  function renderGroupDetail(){
    if(!selectedGroup)return null;
    return <div className="protlys-chat" style={{position:'fixed',inset:0,zIndex:9000,width:'100%',height:chatHeight,background:'var(--paper)',display:'flex',flexDirection:'column',overflow:'hidden',paddingTop:'env(safe-area-inset-top)',paddingBottom:'env(safe-area-inset-bottom)',boxSizing:'border-box'}}>
      <header style={{height:62,minHeight:62,display:'flex',alignItems:'center',gap:9,padding:'0 10px',background:'var(--white)',borderBottom:'1px solid var(--line)',zIndex:3}}>
        <button type="button" aria-label="Back to groups" onClick={()=>history.back()} style={{width:44,height:44,border:0,background:'transparent',color:'var(--ink)',fontSize:25,borderRadius:'50%'}}>‹</button>
        <div style={{width:40,height:40,borderRadius:'50%',background:'var(--green-soft)',display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden',flexShrink:0,fontSize:20}}>{selectedGroup.image_url?<img src={selectedGroup.image_url} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>:(selectedGroup.emoji||selectedGroup.name?.charAt(0)||'G')}</div>
        <button type="button" onClick={()=>setShowMembers(true)} style={{flex:1,minWidth:0,border:0,background:'transparent',padding:0,textAlign:'left',color:'var(--ink)'}}><strong style={{display:'block',fontSize:14,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{selectedGroup.name}</strong><span style={{display:'block',fontSize:10.5,color:'var(--ink-45)',marginTop:2}}>{selectedGroupMembers.length} {selectedGroupMembers.length===1?'member':'members'} · {selectedGroup.privacy}</span></button>
        <button type="button" aria-label="Open group leaderboard" onClick={()=>router.push(`/leaderboard?scope=group&group=${encodeURIComponent(selectedGroup.id)}`)} style={{width:44,height:44,border:0,borderRadius:'50%',background:'transparent',fontSize:18}}>🏆</button>
        <div style={{position:'relative'}}><button type="button" aria-label="Group menu" onClick={()=>setChatMenu(v=>!v)} style={{width:44,height:44,border:0,borderRadius:'50%',background:'transparent',color:'var(--ink)',fontSize:23}}>⋮</button>{chatMenu&&<div style={{position:'absolute',right:0,top:46,width:160,padding:5,border:'1px solid var(--line)',borderRadius:12,background:'var(--white)',boxShadow:'0 8px 24px rgba(0,0,0,.14)',zIndex:10}}>{currentGroupAdmin&&<button type="button" onClick={()=>{setChatMenu(false);setGroupName(selectedGroup.name||'');setGroupEmoji(selectedGroup.emoji||'');setGroupPrivacy(selectedGroup.privacy||'public');setGroupImageUrl(selectedGroup.image_url||'');setGroupModal('edit')}} style={{width:'100%',minHeight:44,border:0,background:'transparent',textAlign:'left',color:'var(--ink)'}}>Edit group</button>}{(currentGroupAdmin||selectedGroup.privacy==='public')&&<button type="button" onClick={()=>{setChatMenu(false);setInviteSheet(true)}} style={{width:'100%',minHeight:44,border:0,background:'transparent',textAlign:'left',color:'var(--ink)'}}>Invite</button>}{currentGroupAdmin&&<button type="button" onClick={()=>{setChatMenu(false);router.push('/challenges/new?group='+encodeURIComponent(selectedGroup.id))}} style={{width:'100%',minHeight:44,border:0,background:'transparent',textAlign:'left',color:'var(--ink)'}}>Create group challenge</button>}<button type="button" onClick={()=>{setChatMenu(false);setShowMembers(true)}} style={{width:'100%',minHeight:44,border:0,background:'transparent',textAlign:'left',color:'var(--ink)'}}>Members</button><button type="button" onClick={leaveGroup} style={{width:'100%',minHeight:44,border:0,background:'transparent',textAlign:'left',color:'#9b3f4b'}}>Leave group</button></div>}</div>
      </header>
      <div ref={chatScrollRef} onScroll={e=>{const el=e.currentTarget;if(el.scrollTop<70)loadOlder();const near=el.scrollHeight-el.scrollTop-el.clientHeight<120;setJumpLatest(!near);if(document.visibilityState==='visible')supabase.from('group_members').update({last_read_at:new Date().toISOString()}).eq('group_id',groupDetails).eq('user_id',userId)}} style={{flex:1,minHeight:0,overflowY:'auto',padding:'12px 10px 18px',overscrollBehavior:'contain',WebkitOverflowScrolling:'touch'}}>
        {loadingOlder&&<div style={{textAlign:'center',fontSize:10,color:'var(--ink-45)',padding:6}}>Loading older messages…</div>}
        {messages.length?messages.map((m,i)=>{const prev=messages[i-1],sender=selectedGroupMembers.find(x=>x.id===m.sender_id),mine=m.sender_id===userId,blockedMessage=!mine&&blockedIds.includes(String(m.sender_id)),revealed=revealedBlockedMessages.has(m.id),same=prev&&prev.sender_id===m.sender_id&&dayLabel(prev.created_at)===dayLabel(m.created_at),dateChange=!prev||dayLabel(prev.created_at)!==dayLabel(m.created_at);return <div key={m.id}>{dateChange&&<div style={{textAlign:'center',margin:'8px 0 12px'}}><span style={{fontSize:10.5,padding:'5px 9px',borderRadius:999,background:'var(--white)',color:'var(--ink-45)',border:'1px solid var(--line)'}}>{dayLabel(m.created_at)}</span></div>}<div style={{display:'flex',justifyContent:mine?'flex-end':'flex-start',marginTop:same?3:9,paddingLeft:mine?44:0,paddingRight:mine?0:44}}><div style={{maxWidth:'82%',padding:'8px 10px 6px',borderRadius:mine?'15px 15px 4px 15px':'15px 15px 15px 4px',background:mine?'var(--green-soft)':'var(--white)',border:'1px solid var(--line)',boxShadow:'0 1px 2px rgba(0,0,0,.03)'}}>{!mine&&!same&&<div style={{fontSize:11,fontWeight:900,color:'var(--green-dark)',marginBottom:3}}>{sender?.name||'Protlys member'}</div>}{m.deleted_at?<span style={{fontSize:13,fontStyle:'italic',color:'var(--ink-45)'}}>Message removed.</span>:blockedMessage&&!revealed?<button type="button" onClick={()=>setRevealedBlockedMessages(prev=>new Set(prev).add(m.id))} style={{border:0,background:'transparent',padding:0,color:'var(--ink-45)',fontSize:13,fontStyle:'italic',cursor:'pointer'}}>Message from a blocked user · Tap to reveal</button>:<>{m.image_url&&<img src={m.image_url} alt="Group photo" style={{display:'block',maxWidth:'100%',maxHeight:300,borderRadius:10,objectFit:'cover',marginBottom:m.text?6:0}}/>}{m.text&&<div style={{fontSize:14,lineHeight:1.4,whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{m.text}</div>}</>}<div style={{display:'flex',justifyContent:'flex-end',gap:6,marginTop:3,fontSize:9.5,color:'var(--ink-45)'}}><span>{m.pending?'Sending…':messageTime(m.created_at)}</span>{currentGroupAdmin&&!m.deleted_at&&!m.pending&&<button type="button" aria-label="Remove message" onClick={()=>deleteMessage(m.id)} style={{border:0,padding:0,background:'transparent',fontSize:9.5,color:'var(--ink-45)'}}>Remove</button>}</div></div></div></div>}):<div style={{height:'100%',display:'grid',placeItems:'center',padding:24,textAlign:'center'}}><div><strong style={{fontSize:14}}>Start the conversation.</strong><div style={{fontSize:12,color:'var(--ink-45)',marginTop:4}}>Share a win, ask a question, or post a photo.</div></div></div>}
      </div>
      {jumpLatest&&<button type="button" onClick={()=>{const el=chatScrollRef.current;if(el)el.scrollTo({top:el.scrollHeight,behavior:'smooth'})}} style={{position:'absolute',right:16,bottom:'calc(76px + env(safe-area-inset-bottom))',minHeight:44,padding:'0 13px',border:'1px solid var(--line)',borderRadius:999,background:'var(--white)',color:'var(--ink)',fontWeight:800,boxShadow:'0 4px 14px rgba(0,0,0,.12)'}}>Jump to latest</button>}
      {failedMessage&&<button type="button" onClick={e=>sendMessage(e,failedMessage)} style={{minHeight:36,border:0,borderTop:'1px solid var(--line)',background:'var(--berry-soft)',color:'var(--ink)',fontSize:11,fontWeight:800}}>Message failed · Tap to retry</button>}
      {messageImageUrl&&<div style={{padding:'7px 12px 0',background:'var(--white)'}}><div style={{position:'relative',display:'inline-block'}}><img src={messageImageUrl} alt="Photo preview" style={{width:70,height:70,borderRadius:12,objectFit:'cover'}}/><button type="button" aria-label="Remove photo" onClick={()=>setMessageImageUrl('')} style={{position:'absolute',right:-8,top:-8,width:28,height:28,border:0,borderRadius:'50%',background:'var(--ink)',color:'var(--white)'}}>×</button></div></div>}
      <form onSubmit={sendMessage} style={{display:'flex',alignItems:'flex-end',gap:7,padding:'8px 10px calc(8px + env(safe-area-inset-bottom))',background:'var(--white)',borderTop:'1px solid var(--line)'}}>
        <label aria-label="Attach photo" style={{width:44,height:44,flex:'0 0 44px',borderRadius:'50%',display:'grid',placeItems:'center',background:'var(--paper)',fontSize:21,cursor:'pointer'}}>＋<input type="file" accept="image/*" hidden disabled={messageUploading} onChange={e=>handleMessagePhoto(e.target.files?.[0])}/></label>
        <textarea ref={composerRef} rows={1} value={messageText} onChange={e=>{setMessageText(e.target.value);e.target.style.height='auto';e.target.style.height=Math.min(e.target.scrollHeight,110)+'px'}} placeholder="Message" maxLength={2000} style={{flex:1,minWidth:0,minHeight:44,maxHeight:110,resize:'none',overflowY:'auto',border:'1px solid var(--line)',borderRadius:20,background:'var(--paper)',color:'var(--ink)',padding:'11px 13px',lineHeight:'20px',outline:'none',boxSizing:'border-box'}}/>
        <button type="submit" aria-label="Send message" disabled={sending||messageUploading||(!messageText.trim()&&!messageImageUrl)} style={{width:44,height:44,flex:'0 0 44px',border:0,borderRadius:'50%',background:'var(--green)',color:'#fff',fontSize:20,fontWeight:900}}>↑</button>
      </form>
      {showMembers&&<div onClick={()=>setShowMembers(false)} style={{position:'absolute',inset:0,zIndex:30,background:'rgba(15,20,18,.42)',display:'flex',alignItems:'flex-end'}}><div onClick={e=>e.stopPropagation()} style={{width:'100%',maxHeight:'72%',overflowY:'auto',background:'var(--white)',borderRadius:'22px 22px 0 0',padding:20,paddingBottom:'calc(20px + env(safe-area-inset-bottom))'}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><h2 style={{fontSize:20,margin:0}}>Members · {selectedGroupMembers.length}</h2><button type="button" aria-label="Close members" onClick={()=>setShowMembers(false)} style={{width:44,height:44,border:0,borderRadius:'50%',background:'var(--paper)',fontSize:20}}>×</button></div>{selectedGroupMembers.map(m=><div key={m.id} style={{display:'flex',alignItems:'center',gap:10,minHeight:52,borderBottom:'1px solid var(--line)'}}><Avatar member={m} size={34}/><span style={{flex:1,fontSize:13,fontWeight:800}}>{m.name}</span><span style={{fontSize:10,color:'var(--ink-45)',textTransform:'capitalize'}}>{m.role}</span>{currentGroupAdmin&&m.id!==userId&&<button type="button" onClick={()=>removeMember(m.id)} style={{minHeight:44,border:0,background:'transparent',color:'#9b3f4b'}}>Remove</button>}</div>)}</div></div>}
      {editing&&renderChallengeForm()}
    {groupModal==='edit'&&renderGroupModal()}
    {moderationMenu?.contentType==='message'&&<div style={{position:'fixed',inset:0,zIndex:25000}} onClick={()=>setModerationMenu(null)}><div className="post-menu" style={{position:'absolute',right:12,bottom:90}} onClick={e=>e.stopPropagation()}><button onClick={()=>reportTarget(moderationMenu)}>Report</button><button onClick={()=>blockTarget(moderationMenu)} className="danger">Block</button></div></div>}
    {moderationSheet&&<ModerationSheet open={true} onClose={()=>setModerationSheet(null)} mode={moderationSheet.mode} reportedUserId={moderationSheet.userId} reportedUsername={moderationSheet.username} contentType={moderationSheet.contentType} contentId={moderationSheet.contentId} contentSnapshot={moderationSheet.snapshot} onBlocked={()=>{setModerationSheet(null);getBlockedUserIds(supabase,userId).then(setBlockedIds).catch(()=>{});}}/>}
    <GroupInviteSheet open={inviteSheet} group={selectedGroup?{...selectedGroup,invite_code:inviteOverrides[selectedGroup.id]||selectedGroup.invite_code}:null} isAdmin={currentGroupAdmin} onClose={()=>setInviteSheet(false)} onToast={setCopyToast} onReset={code=>setInviteOverrides(p=>({...p,[selectedGroup.id]:code}))}/>
    </div>
  }

  if(groupView==='detail')return renderGroupDetail();

  return <div className="screen-pad" style={{maxWidth:620,margin:'0 auto',paddingTop:20,paddingBottom:24}}>
    {isOffline && <div role="status" style={{display:'flex',alignItems:'center',gap:8,padding:'10px 12px',marginBottom:12,borderRadius:12,border:'1px solid var(--protlys-border)',background:'var(--protlys-surface)',color:'var(--protlys-text)',fontSize:12}}><ProtlysLoader variant="inline" label="Offline"/><span style={{flex:1}}><strong>You're offline.</strong> {cachedFallback?'Showing your last saved challenges.':'No saved challenge data is available yet.'}</span><button type="button" onClick={()=>router.refresh()} style={{border:0,borderRadius:999,padding:'7px 10px',background:'var(--protlys-green)',color:'var(--protlys-text)',fontWeight:800}}>Try again</button></div>}
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12}}><h1 style={{fontSize:26,margin:0}}>Challenges</h1><button type="button" className="btn-primary" onClick={()=>tab==='groups'?router.push('/challenges/new-group'):router.push('/challenges/new')} style={{width:'auto',margin:0,borderRadius:999,minHeight:44,padding:'0 16px'}}>{tab==='groups'?'New group':'New challenge'}</button></div>
    <div className="protlys-segmented-tabs" role="tablist" aria-label="Challenge sections"><span className="protlys-segmented-indicator" aria-hidden="true" data-active={tab}/>{[['challenges','Challenges'],['groups','Groups']].map(([v,label])=><button className={`protlys-segmented-tab${tab===v?' is-active':''}`} key={v} role="tab" aria-selected={tab===v} onClick={()=>chooseTab(v)}>{label}</button>)}</div>
    {error&&<div role="alert" style={{marginTop:14,padding:'11px 13px',borderRadius:12,background:'var(--berry-soft)',fontSize:12.5,fontWeight:700}}>{error}</div>}
    {copyToast&&<div role="status" aria-live="polite" style={{position:'fixed',left:'50%',bottom:'calc(84px + env(safe-area-inset-bottom))',transform:'translateX(-50%)',zIndex:12000,padding:'9px 14px',borderRadius:999,background:'var(--ink)',color:'var(--white)',fontSize:12,fontWeight:800,boxShadow:'0 6px 20px rgba(15,42,74,.18)',pointerEvents:'none',whiteSpace:'nowrap'}}>{copyToast}</div>}

    {tab==='groups' ? (
      <>
        {groupView==='list' && (
          <div style={{marginTop:18}}>
            <ActiveToday userId={userId} enabled={tab==='groups'} />
            <div style={{display:'flex',gap:8,marginTop:16}}>
              <button className="btn-primary" onClick={()=>router.push('/challenges/new-group')} style={{margin:0,flex:1}}>Create group</button>
              <button className="btn-secondary" onClick={()=>router.push('/challenges/join')} style={{width:'auto',margin:0}}>Join with code</button>
            </div>
            <div style={{marginTop:18}}>
              {[...groups].sort((a,b)=>new Date(groupLastMessages[b.id]?.created_at||b.created_at)-new Date(groupLastMessages[a.id]?.created_at||a.created_at)).map(g => <div key={g.id} style={{position:'relative'}}><GroupCard group={g} members={(groupMembers[g.id]||[]).filter(m=>!blockedIds.includes(String(m.id)))} userId={userId} onOpen={openGroup} lastMessage={lastMessages[g.id]} unread={unreadCounts[g.id]||0} onJoin={joinPublicGroup}/>{g.created_by!==userId&&<><button type="button" aria-label="Group options" onClick={()=>openModeration({userId:g.created_by,username:g.name||'Group owner',contentType:'group',contentId:g.id,snapshot:{name:g.name,privacy:g.privacy}})} style={{position:'absolute',right:4,top:10,width:36,height:36,border:0,borderRadius:'50%',background:'transparent',color:'var(--ink-45)',fontSize:20}}>⋮</button>{moderationMenu?.contentId===g.id&&<div className="post-menu" style={{position:'absolute',right:2,top:48,zIndex:20}}><button onClick={()=>reportTarget(moderationMenu)}>Report</button><button onClick={()=>blockTarget(moderationMenu)} className="danger">Block</button></div>}</>}</div>)}
            </div>
            {!groups.length && (
              <Card>
                <div style={{fontWeight:800}}>No groups yet.</div>
                <p className="subhead" style={{marginTop:5}}>Create a group or join one with an invite code.</p>
              </Card>
            )}
          </div>
        )}

      </>
    ) : (
      <>
        {challenges.map(c => {
          const id=Number(c.id),isJoined=joined.has(id),isCreator=c.creator_id===userId,isFounding=c.name==='Founding 250',count=isFounding?Number(foundingCount||0):Number(counts[id]||0),cap=isFounding?250:null,preview=memberPreviews[id]||[],meta=TYPE_META[c.challenge_type||'steps']||TYPE_META.steps,meProgress=(progressByChallenge[id]||[]).find(r=>r.user_id===userId),progress=Number(meProgress?.progress||0),target=Number(c.target||c.step_target||0),topRows=(challengeLeaderboards[id]||[]).slice(0,3);
          return (
            <Card key={id} featured={isFounding} onClick={()=>setDetails(id)}>
              <div style={{display:'flex',justifyContent:'space-between',gap:14}}>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:10,fontWeight:800,letterSpacing:'.1em',textTransform:'uppercase',color:'var(--ink-45)'}}>{c.group_id?'Group challenge':'Community challenge'}{c.visibility==='private'&&<span style={{marginLeft:7}}>· Private</span>}</div>
                  <h2 style={{fontSize:20,margin:'5px 0 0'}}>{!isFounding&&<span style={{fontSize:18,marginRight:6}}>{c.emoji||meta.icon}</span>}{c.name}</h2>
                  <p style={{fontSize:13,lineHeight:1.5,color:'var(--ink-70)',margin:'7px 0 0'}}>{c.description||'A Protlys community challenge.'}</p>
                </div>
                <div style={{display:'flex',gap:6,flexShrink:0,alignItems:'center'}}>
                  <ShareIconButton label="Share challenge" onClick={()=>shareChallenge(c)} />
                  {!isCreator&&<div style={{position:'relative'}}><button type="button" aria-label="Challenge options" onClick={e=>{e.stopPropagation();openModeration({userId:c.creator_id,username:'Challenge creator',contentType:'challenge',contentId:c.id,snapshot:{name:c.name,description:c.description,created_at:c.created_at}})}} style={{width:30,height:30,border:'1px solid var(--line)',borderRadius:'50%',background:'var(--white)',color:'var(--ink-70)',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:18,cursor:'pointer'}}>⋮</button>{moderationMenu?.contentId===c.id&&<div className="post-menu" style={{position:'absolute',right:0,top:34,zIndex:20}}><button onClick={()=>reportTarget(moderationMenu)}>Report</button><button onClick={()=>blockTarget(moderationMenu)} className="danger">Block</button></div>}</div>}{isCreator&&<button type="button" aria-label="Edit challenge" title="Edit challenge" onClick={e=>{e.stopPropagation();openEdit(c)}} style={{width:30,height:30,flexShrink:0,border:'1px solid var(--line)',borderRadius:'50%',background:'var(--white)',color:'var(--ink-70)',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:14,cursor:'pointer'}}>✎</button>}
                </div>
              </div>
              <div style={{marginTop:16,padding:13,background:'var(--paper)',borderRadius:13}}>
                <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:10}}><div style={{fontSize:12,fontWeight:800}}>{count.toLocaleString()} of {(cap||Math.max(count,1)).toLocaleString()} joined</div><span style={{fontSize:10.5,fontWeight:900,color:'var(--green-dark)'}}>{Math.min(100,(count/(cap||Math.max(count,1)))*100).toFixed(1)}%</span></div><div style={{marginTop:9}}><div style={{height:8,borderRadius:999,background:'rgba(46,158,91,.12)',overflow:'hidden'}}><div style={{height:'100%',width:Math.min(100,(count/cap)*100)+'%',background:'var(--green)',borderRadius:999,transition:'width .3s ease'}}/></div> </div>
              </div>
              {preview.length>0&&<div style={{marginTop:11,display:'flex',alignItems:'center',gap:8}}><Avatar member={preview[0]}/><span style={{fontSize:11.5,color:'var(--ink-70)'}}>{preview[0]?.name}{count>1?' + '+(count-1)+' others':''}</span></div>}
               <div style={{marginTop:12,paddingTop:10,borderTop:'1px solid var(--line)'}}><div style={{fontSize:10,fontWeight:850,letterSpacing:'.08em',textTransform:'uppercase',color:'var(--ink-45)',marginBottom:7}}>Challenge leaderboard</div>{topRows.length>0?<div style={{display:'grid',gap:6}}>{topRows.map(row=><div key={row.user_id} style={{display:'flex',alignItems:'center',gap:8,fontSize:11.5}}><span style={{width:16,fontWeight:900,color:'var(--green-dark)'}}>#{row.rank}</span><Avatar member={{name:row.name,avatar:row.avatar}} size={25}/><span style={{flex:1,minWidth:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{row.user_id===userId?'You':row.name}</span><strong>{Number(row.progress||0).toLocaleString()} {meta.unit}</strong></div>)}</div>:<div style={{fontSize:11,color:'var(--ink-45)'}}>No participants yet. Be the first to join.</div>}<Link href={`/challenges/leaderboard?id=${id}`} onClick={e=>e.stopPropagation()} style={{display:'inline-flex',marginTop:9,fontSize:11.5,fontWeight:850,color:'var(--green-dark)',textDecoration:'none'}}>See full challenge leaderboard →</Link></div>
              <div style={{marginTop:13,display:'flex',justifyContent:'flex-end',gap:8}}>
                <button className={isJoined?'btn-secondary':'btn-primary'} onClick={e=>{e.stopPropagation();joinChallenge(id)}} style={{width:'auto',padding:'9px 16px',margin:0}}>{isJoined?'Joined':'Join'}</button>
                {isJoined&&<ShareIconButton label="Share challenge" onClick={()=>shareChallenge(c)} />}
              </div>
            </Card>
          );
        })}
        {!challenges.length&&<Card><div style={{fontWeight:800}}>No challenges are live yet.</div><p className="subhead" style={{marginTop:5}}>Create the first Protlys community challenge.</p></Card>}
      </>
    )}

    {details&&selected&&(
      <div onClick={()=>setDetails(null)} style={{position:'fixed',inset:0,zIndex:12000,background:'rgba(15,20,18,.48)',display:'flex',alignItems:'flex-end',justifyContent:'center',padding:0,overscrollBehavior:'contain'}}>
        <div onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label={selected.name+' challenge details'} style={{width:'100%',maxWidth:620,maxHeight:'90dvh',height:'90dvh',background:'var(--white)',borderRadius:'22px 22px 0 0',display:'flex',flexDirection:'column',overflow:'hidden',overscrollBehavior:'contain'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',position:'sticky',top:0,zIndex:3,flex:'0 0 auto',padding:'18px 20px 14px',background:'var(--white)',borderBottom:'1px solid var(--line)'}}>
            <div style={{minWidth:0}}>
              <span className="eyebrow">Challenge details</span>
              <h2 style={{fontSize:24,margin:'5px 0 0',overflowWrap:'anywhere'}}>{selected.emoji||(selected.name==='Founding 250'?'🏆':(TYPE_META[selected.challenge_type||'steps']||TYPE_META.steps).icon)} {selected.name}</h2>
            </div>
            <button type="button" aria-label="Close" onClick={()=>setDetails(null)} style={{width:40,height:40,flex:'0 0 40px',border:0,borderRadius:'50%',background:'var(--paper)',color:'var(--ink-70)',display:'inline-flex',alignItems:'center',justifyContent:'center',fontSize:22,lineHeight:1,cursor:'pointer'}}>×</button>
          </div>
          <div style={{flex:'1 1 auto',minHeight:0,overflowY:'auto',overflowX:'hidden',overscrollBehavior:'contain',WebkitOverflowScrolling:'touch',padding:'0 20px calc(88px + env(safe-area-inset-bottom,0px))'}}>
            <p style={{fontSize:14,lineHeight:1.6,color:'var(--ink-70)',marginTop:14}}>{selected.description||'Join the community and take part together.'}</p>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginTop:16}}>
              <div style={{padding:13,borderRadius:14,background:'var(--paper)'}}>
                <div style={{fontSize:10,textTransform:'uppercase',fontWeight:800,color:'var(--ink-45)'}}>Dates</div>
                <strong style={{display:'block',marginTop:4}}>{selected.start_date} → {selected.end_date}</strong>
              </div>
              <div style={{padding:13,borderRadius:14,background:'var(--paper)'}}>
                <div style={{fontSize:10,textTransform:'uppercase',fontWeight:800,color:'var(--ink-45)'}}>Target</div>
                <strong style={{display:'block',marginTop:4}}>{selected.name==='Founding 250'?'Community membership':Number(selected.target||selected.step_target||0).toLocaleString()+' '+(TYPE_META[selected.challenge_type||'steps']||TYPE_META.steps).unit}</strong>
              </div>
            </div>
            <div style={{marginTop:16,fontSize:12,color:'var(--ink-60)'}}>{selected.name==='Founding 250'?'Members join the founding community.':(TYPE_META[selected.challenge_type||'steps']||TYPE_META.steps).label+' · '+(selected.scoring_mode==='days_hit'?'Days you hit the target':'Total over challenge')}</div>
            <div style={{marginTop:14}}>
              <div style={{fontSize:11,fontWeight:800,textTransform:'uppercase',letterSpacing:'.08em',color:'var(--ink-45)'}}>Leaderboard</div>
              {selectedPodium.length>0&&<div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:7,marginTop:12,marginBottom:12}}>
                {selectedPodium.map((row,index)=>(
                  <div key={'podium-'+row.user_id} style={{minWidth:0,textAlign:'center',padding:'10px 5px',borderRadius:13,background:'var(--green-soft)',border:index===0?'1.5px solid var(--green)':'1px solid var(--line)'}}>
                    <div style={{fontSize:10,fontWeight:900,color:'var(--green-dark)'}}>#{row.rank}</div>
                    <div style={{display:'flex',justifyContent:'center',margin:'6px 0'}}><Avatar member={{name:row.name||'Protlys member',avatar:row.avatar||null}} size={36}/></div>
                    <div style={{fontSize:10,fontWeight:800,overflowWrap:'anywhere'}}>{row.user_id===userId?'You':row.name||'Protlys member'}</div>
                    <div style={{fontSize:10,color:'var(--ink-60)',marginTop:3}}>{Number(row.progress||0).toLocaleString()} {(TYPE_META[selected.challenge_type||'steps']||TYPE_META.steps).unit}</div>
                  </div>
                ))}
              </div>}
              {selectedLeaderboard.map(row=>(
                <div key={row.user_id} style={{display:'flex',alignItems:'center',gap:9,padding:'9px 8px',borderBottom:'1px solid var(--line)',background:row.user_id===userId?'var(--green-soft)':'transparent',borderRadius:row.user_id===userId?10:0}}>
                  <span style={{width:24,fontWeight:900,fontSize:12}}>{row.rank}</span>
                  <Avatar member={{name:row.name||'Protlys member',avatar:row.avatar||null}} size={27}/>
                  <span style={{flex:1,fontSize:12,fontWeight:row.user_id===userId?850:500}}>{row.user_id===userId?'You':row.name||'Protlys member'}</span>
                  <strong style={{fontSize:12}}>{Number(row.progress||0).toLocaleString()} {(TYPE_META[selected.challenge_type||'steps']||TYPE_META.steps).unit}</strong>
                </div>
              ))}
              {!selectedLeaderboard.length&&<p style={{fontSize:12,color:'var(--ink-45)',marginTop:10}}>No participants yet.</p>}
            </div>
            <div style={{marginTop:16,display:'flex',gap:9}}>
              <button className={joined.has(Number(selected.id))?'btn-secondary':'btn-primary'} onClick={()=>joinChallenge(Number(selected.id))} style={{flex:1,margin:0}}>{joined.has(Number(selected.id))?'Joined':'Join challenge'}</button>
              <ShareIconButton label="Share challenge" onClick={()=>shareChallenge(selected)} />
            </div>
            {error&&<div role="alert" style={{marginTop:12,color:'#B3261E',fontSize:12}}>{error}</div>}
          </div>
          {canManageSelected&&<div style={{position:'sticky',bottom:0,zIndex:3,flex:'0 0 auto',display:'flex',gap:10,padding:'12px 20px calc(12px + env(safe-area-inset-bottom,0px))',background:'var(--white)',borderTop:'1px solid var(--line)',boxShadow:'0 -6px 18px rgba(15,42,74,.06)'}}>
            <button type="button" onClick={()=>openEdit(selected)} disabled={saving} className="btn-primary" style={{flex:1,minHeight:46,margin:0}}>Edit</button>
            <button type="button" onClick={()=>deleteChallenge(Number(selected.id))} disabled={saving} style={{flex:1,minHeight:46,margin:0,border:'1px solid #D94B4B',borderRadius:999,background:'#FFF1F0',color:'#B3261E',fontWeight:850,cursor:'pointer'}}>Delete</button>
          </div>}
        </div>
      </div>
    )}
    {groupModal&&renderGroupModal()}
  </div>
}