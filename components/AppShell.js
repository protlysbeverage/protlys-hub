'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import dynamic from 'next/dynamic';
import ThemeToggle from '@/components/ThemeToggle';
import BuildStamp from '@/components/BuildStamp';
import FeedVisualPatch from '@/components/FeedVisualPatch';
const DotClient = dynamic(() => import('@/app/dot/DotClient'), { ssr: false });

const NAV_ITEMS = [
  { href: '/feed', label: 'Feed', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg> },
  { href: '/movement', label: 'Movement', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1 8"/></svg> },
  { href: '/challenges', label: 'Challenges', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 22V4h13l-2.5 4L17 12H4"/></svg> },
  { href: '/calculator', label: 'Protein', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h2"/></svg> },
  { href: '/account', label: 'Dashboard', icon: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg> },
];

export default function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const handleNavClick = (item, event) => {
    if (item.href !== '/account') setExpandedNav(false);
    if (item.href === '/feed' && pathname === '/feed') {
      event.preventDefault();
      const screen = document.querySelector('.protlys-app .screen');
      if (screen) screen.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };
  const logoSrc = '/protlys-logo-exact.png';
  const [darkTheme, setDarkTheme] = useState(false);
  const [chatMode,setChatMode]=useState(false);
  const [overlayOpen,setOverlayOpen]=useState(false);
  const [menuOpen,setMenuOpen]=useState(false);
  const [expandedNav,setExpandedNav]=useState(false);
  const [signOutConfirm,setSignOutConfirm]=useState(false);
  const [signingOut,setSigningOut]=useState(false);
  const [signOutError,setSignOutError]=useState('');
  useEffect(()=>{const onOverlay=e=>setOverlayOpen(Boolean(e.detail?.open));window.addEventListener('protlys:overlay',onOverlay);return()=>window.removeEventListener('protlys:overlay',onOverlay)},[]);
  useEffect(()=>{const syncTheme=()=>setDarkTheme(document.documentElement.dataset.theme==='dark');syncTheme();window.addEventListener('protlys:theme-change',syncTheme);return()=>window.removeEventListener('protlys:theme-change',syncTheme)},[]);
  useEffect(()=>{setMenuOpen(false);setSignOutConfirm(false);setSignOutError('')},[pathname]);
  async function handleMenuSignOut(){
    if(!signOutConfirm){setSignOutConfirm(true);setSignOutError('');return;}
    setSigningOut(true);setSignOutError('');
    try{
      const supabase=createClient();
      const {error}=await supabase.auth.signOut();
      if(error)throw error;
      try{window.ProtlysNative?.clearSyncToken?.()}catch{}
      setMenuOpen(false);
      router.replace('/login');
      router.refresh();
    }catch(error){setSignOutError(error?.message||'Could not sign out. Please try again.');setSigningOut(false)}
  }
  useEffect(()=>{if(!menuOpen)return;const previous=document.body.style.overflow;document.body.style.overflow='hidden';const onKey=e=>{if(e.key==='Escape')setMenuOpen(false)};window.addEventListener('keydown',onKey);return()=>{document.body.style.overflow=previous;window.removeEventListener('keydown',onKey)}},[menuOpen]);
  useEffect(()=>{const sync=()=>setChatMode(pathname==='/challenges'&&window.location.hash.startsWith('#group='));sync();window.addEventListener('hashchange',sync);window.addEventListener('popstate',sync);const timer=window.setInterval(sync,250);return()=>{window.removeEventListener('hashchange',sync);window.removeEventListener('popstate',sync);window.clearInterval(timer)}},[pathname]);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setDarkTheme(root.classList.contains('protlys-dark'));
    sync();
    const observer = new MutationObserver(sync);

    observer.observe(root, { attributes:true, attributeFilter:['class'] });

    return () => observer.disconnect();
  }, []);

  const fullscreenRoute = pathname.startsWith('/challenges/new-group') || pathname.startsWith('/challenges/new') || pathname.startsWith('/challenges/join') || pathname.startsWith('/join/');
  if (fullscreenRoute) return <>{children}</>;

  return <div className="protlys-app"><FeedVisualPatch /><style>{`
    .protlys-app .hub-card .mono,.protlys-app .metric-number,.protlys-app .stat-number { font-family:'Space Grotesk',sans-serif!important;font-variant-numeric:tabular-nums;letter-spacing:-.025em; }
    .protlys-app .screen,
    .protlys-app .screen:has(.dashboard-mascot-wrap),
    .protlys-app .screen:has(.account-screen-content) { padding-bottom:calc(68px + env(safe-area-inset-bottom,0px) + 24px) !important; }
    .protlys-app .menu-header-button { width:44px;height:44px;display:grid;place-items:center;border:1px solid var(--line);border-radius:50%;background:var(--white);color:var(--ink);cursor:pointer;transition:background .15s ease,border-color .15s ease,transform .15s ease; }
    .protlys-app .menu-header-button:hover { background:var(--green-soft);border-color:var(--green); }
    .protlys-app .menu-header-button:active { transform:scale(.96); }
    .protlys-app .menu-header-button svg { width:21px;height:21px;display:block; }
    .protlys-app .hub-menu-overlay { position:fixed;inset:0;z-index:12000;background:rgba(0,0,0,.46);display:flex;justify-content:flex-end; }
    .protlys-app .hub-menu-drawer { width:min(340px,88vw);height:100%;box-sizing:border-box;padding:calc(18px + env(safe-area-inset-top)) 18px calc(18px + env(safe-area-inset-bottom));background:var(--white);color:var(--ink);box-shadow:-18px 0 48px rgba(0,0,0,.2);transform:translateX(0);animation:hub-menu-in .22s ease-out both; }
    .protlys-app .hub-menu-head { display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:18px;border-bottom:1px solid var(--line);font-size:19px;font-weight:850; }
    .protlys-app .hub-menu-close { width:44px;height:44px;border:1px solid var(--line);border-radius:50%;background:var(--paper);color:var(--ink);font-size:25px;line-height:1;cursor:pointer; }
    .protlys-app .hub-menu-links { display:grid;gap:8px;padding-top:18px; }
    .protlys-app .hub-menu-link { display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:58px;padding:0 14px;border:1px solid var(--line);border-radius:14px;background:var(--paper);color:var(--ink);font-size:13px;font-weight:800;text-decoration:none; }
    .protlys-app .hub-menu-link span:last-child { color:var(--green-dark);font-size:19px; }
    .protlys-app button.hub-menu-link { width:100%;font-family:inherit;text-align:left;cursor:pointer; }
    .protlys-app .hub-menu-signout { margin-top:14px;padding-top:14px;border-top:1px solid var(--line); }
    .protlys-app .hub-menu-confirm { padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--paper); }
    .protlys-app .hub-menu-confirm-actions { display:flex;gap:8px;margin-top:10px; }
    .protlys-app .hub-menu-confirm-actions button { flex:1;min-height:42px;border-radius:999px;font:inherit;font-size:12px;font-weight:800;cursor:pointer; }
    .protlys-app .hub-menu-cancel { border:1px solid var(--line);background:var(--white);color:var(--ink); }
    .protlys-app .hub-menu-confirm-signout { border:0;background:var(--green);color:#fff; }
    .protlys-app .hub-menu-error { margin-top:8px;color:#B3261E;font-size:12px;line-height:1.4; }
    @keyframes hub-menu-in { from { transform:translateX(24px);opacity:.7; } to { transform:translateX(0);opacity:1; } }
    .protlys-app .movement-setting-card { background:#fff;border:1px solid var(--line);border-radius:16px;padding:15px;margin-top:10px; }
    .protlys-app .movement-setting-head { display:flex;justify-content:space-between;gap:12px;align-items:flex-start; }
    .protlys-app .movement-setting-kicker { font-size:10px;letter-spacing:1.1px;text-transform:uppercase;color:var(--ink-45);font-weight:800; }
    .protlys-app .movement-setting-title { font-family:'Space Grotesk',sans-serif;font-size:15px;font-weight:750;margin-top:3px; }
    .protlys-app .movement-setting-value { font-size:12px;color:var(--ink-70);margin-top:3px; }
    .protlys-app .movement-setting-button { min-height:44px;border:0;background:var(--green-soft);color:var(--green-dark);border-radius:999px;padding:8px 13px;font-size:11.5px;font-weight:800;white-space:nowrap;cursor:pointer; }
    .protlys-app button:has(svg[stroke-width="2.3"]) { color:#E1306C!important; }
    .protlys-app button:has(svg[stroke-width="2.3"]) svg { color:#E1306C; }
    .protlys-app button:has(svg[stroke-width="2.3"]) svg path { fill:#E1306C;stroke:#E1306C; }
    .protlys-app .feed-card { width:100%;margin:0 0 14px;padding:16px;background:#fff;border:1.5px solid var(--line);border-radius:18px;box-shadow:0 2px 8px rgba(15,42,74,.035);overflow:hidden; }
    .protlys-app .feed-card.profile-post-card { padding:18px!important;border-radius:20px!important;margin-bottom:14px!important;box-shadow:0 2px 10px rgba(15,42,74,.045)!important; }
    .protlys-app .profile-post-topline { display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 0 14px; }
    .protlys-app .profile-post-author { display:flex;align-items:center;gap:11px;min-width:0; }
    .protlys-app .profile-post-type { display:inline-flex;align-items:center;background:var(--green-soft);color:var(--green-dark);border-radius:999px;padding:6px 11px;font-size:11px;font-weight:800;white-space:nowrap; }
    .protlys-app .post-more-btn { width:44px;height:44px;min-width:44px;min-height:44px;padding:0;margin:0;border:0;background:transparent;color:var(--ink-45);display:flex;align-items:center;justify-content:center;border-radius:50%;cursor:pointer; }
    .protlys-app .post-more-btn:hover { background:var(--paper);color:var(--ink); }
    .protlys-app .post-menu { position:absolute;right:0;top:38px;z-index:30;width:148px;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:5px; }
    .protlys-app .post-menu button { width:100%;display:flex;gap:8px;align-items:center;padding:9px 10px;border:0;background:transparent;cursor:pointer;border-radius:8px;font:inherit;text-align:left;color:var(--ink); }
    .protlys-app .post-menu button:hover { background:var(--paper); }
    .protlys-app .post-menu button.danger { color:#B3261E; }
    .protlys-app .feed-card-head { display:flex;align-items:center;gap:11px;min-height:44px;padding:0 0 13px;margin:0;border-bottom:0; }
    .protlys-app .feed-card-head>a { flex-shrink:0; }
    .protlys-app .feed-author { display:block;font-size:14px;line-height:1.25;font-weight:800;color:var(--ink); }
    .protlys-app .feed-meta { margin-top:4px;font-size:11px;line-height:1.2;color:var(--ink-45); }
    .protlys-app .feed-card-body { padding:0!important;font-size:15px;line-height:1.5; }
    .protlys-app .feed-card-body p { margin:0!important; }
    .protlys-app .feed-card-body img { display:block;width:100%;height:auto;max-height:520px;margin:12px 0 0;border-radius:14px;object-fit:cover;background:var(--paper); }
    .protlys-app .profile-post-engagement { border-top:1px solid var(--line);margin-top:16px;padding-top:12px; }
    .protlys-app .profile-post-actions { display:flex;align-items:center;gap:18px;min-height:30px; }
    .protlys-app .profile-action { display:inline-flex;align-items:center;gap:7px;padding:3px 0;border:0;background:transparent;color:var(--ink-60);font:inherit;font-size:14px;font-weight:700;cursor:pointer; }
    .protlys-app .profile-action:hover { color:var(--ink); }
    .protlys-app .profile-action.liked { color:#E1306C; }
    .protlys-app .profile-like-summary { margin-top:12px;font-size:14px;font-weight:800;color:var(--ink); }
    .protlys-app .profile-comments { margin-top:12px; }
    .protlys-app .profile-comment-input { position:relative; }
    .protlys-app .profile-comment-input .btn-secondary { flex:0 0 auto; }
    .protlys-app .feed-post-type-selector {
      display:flex;flex-wrap:wrap;gap:8px;overflow:visible;
      width:calc(100% + 28px);margin:0 0 12px -14px;padding:0 14px 2px;
      box-sizing:border-box;scrollbar-width:none;
    }
    .protlys-app .feed-post-type-selector::-webkit-scrollbar { display:none; }
    .protlys-app .feed-post-type-selector button {
      box-sizing:border-box;min-width:0;min-height:40px;max-width:100%;
      border-radius:999px!important;padding:10px 16px!important;font-size:14px!important;
      line-height:1.15;white-space:normal!important;display:inline-flex;align-items:center;
      justify-content:center;gap:5px;overflow-wrap:anywhere;
    }
    .protlys-app .feed-post-type-selector button:nth-child(-n+3) {
      flex:0 0 calc((100% - 16px)/3);
    }
    .protlys-app .feed-post-type-selector button:nth-child(n+4) {
      flex:0 0 calc((100% - 8px)/2);
    }
    .protlys-app .feed-post-type-selector button svg { flex:0 0 13px;width:13px;height:13px; }
    .protlys-app .profile-comment a:hover { text-decoration:underline!important; }
    .protlys-app .hub-expand-backdrop { position:fixed;inset:0;z-index:9997;background:transparent; }
    .protlys-app .hub-expand-panel { position:fixed;left:50%;bottom:calc(88px + var(--protlys-system-bottom-inset, env(safe-area-inset-bottom, 0px)));z-index:10000;width:min(408px,calc(100vw - 24px));box-sizing:border-box;padding:14px;border:1px solid rgba(255,255,255,.72);border-radius:26px;background:color-mix(in srgb,var(--white) 91%,transparent);backdrop-filter:blur(24px) saturate(1.35);-webkit-backdrop-filter:blur(24px) saturate(1.35);box-shadow:0 22px 64px rgba(15,42,74,.2);transform:translate(-50%,12px) scale(.97);transform-origin:bottom center;opacity:0;animation:protlys-nav-expand 360ms cubic-bezier(.2,.85,.25,1.12) forwards; }
    .protlys-app .hub-expand-head { display:flex;align-items:center;justify-content:space-between;gap:12px;padding:3px 3px 12px; }
    .protlys-app .hub-expand-eyebrow { color:var(--ink-45);font-size:10px;font-weight:850;letter-spacing:1.2px;text-transform:uppercase; }
    .protlys-app .hub-expand-title { margin-top:3px;color:var(--ink);font-size:17px;font-weight:850;letter-spacing:-.4px; }
    .protlys-app .hub-expand-close { width:36px;height:36px;border:1px solid var(--line);border-radius:50%;background:var(--paper);color:var(--ink);font-size:20px;cursor:pointer; }
    .protlys-app .hub-expand-grid { display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px; }
    .protlys-app .hub-expand-link { display:flex;align-items:center;gap:10px;min-height:58px;padding:10px 12px;border:1px solid var(--line);border-radius:16px;background:var(--paper);color:var(--ink);text-decoration:none;font-size:12px;font-weight:800;transition:transform 180ms cubic-bezier(.2,.8,.2,1),background 180ms ease,border-color 180ms ease; }
    .protlys-app .hub-expand-link:active { transform:scale(.96);background:var(--green-soft);border-color:var(--green); }
    .protlys-app .hub-expand-link-icon { display:grid;place-items:center;width:34px;height:34px;flex:0 0 34px;border-radius:12px;background:var(--green-soft);color:var(--green-dark);font-size:16px; }
    .protlys-app .hub-expand-profile { display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:10px;padding:12px;border:1px solid var(--line);border-radius:18px;background:var(--white); }
    .protlys-app .hub-expand-profile-copy { min-width:0; }
    .protlys-app .hub-expand-profile-name { color:var(--ink);font-size:13px;font-weight:850; }
    .protlys-app .hub-expand-profile-meta { margin-top:3px;color:var(--ink-45);font-size:11px; }
    .protlys-app .hub-expand-profile-action { flex:0 0 auto;padding:10px 13px;border-radius:999px;background:var(--green);color:#fff;text-decoration:none;font-size:11px;font-weight:850; }
    @keyframes protlys-nav-expand { 0% { transform:translate(-50%,16px) scale(.94);opacity:0; } 65% { transform:translate(-50%,-2px) scale(1.01);opacity:1; } 100% { transform:translate(-50%,0) scale(1);opacity:1; } }
    @media (min-width:900px) { .protlys-app .hub-expand-backdrop,.protlys-app .hub-expand-panel { display:none!important; } }
    @media (prefers-reduced-motion:reduce) { .protlys-app .hub-expand-panel { animation:none;transform:translateX(-50%);opacity:1; } .protlys-app .hub-expand-link { transition:none; } }
    .protlys-app .bottom-nav {
      align-items:stretch!important;
      position:relative;
      background:var(--white)!important;
      border-top:1px solid var(--line)!important;
      box-shadow:0 -4px 14px rgba(15,42,74,.06);
    }
    .protlys-app .bottom-nav .nav-active-slot {
      position:absolute;
      z-index:0;
      top:7px;
      left:0;
      width:20%;
      height:32px;
      pointer-events:none;
      transform:translate3d(calc(var(--nav-index,0) * 100%),0,0);
      transition:transform 250ms var(--ease-out);
    }
    .protlys-app .bottom-nav .nav-active-slot::before {
      content:'';
      position:absolute;
      inset:0 auto auto 50%;
      width:min(56px,calc(100% - 8px));
      height:32px;
      transform:translateX(-50%);
      border-radius:999px;
      background:rgba(107,203,69,.14);
    }
    .protlys-app .bottom-nav .nav-btn {
      position:relative;
      z-index:1;
      box-sizing:border-box!important;
      display:flex!important;
      flex:1 1 0!important;
      min-width:0!important;
      min-height:48px!important;
      height:68px!important;
      padding:7px 2px 6px!important;
      flex-direction:column!important;
      align-items:center!important;
      justify-content:center!important;
      gap:5px!important;
      font-family:'Manrope',sans-serif!important;
      font-size:12px!important;
      font-weight:500!important;
      line-height:1.05!important;
      letter-spacing:0!important;
      text-transform:none!important;
      text-align:center!important;
      white-space:nowrap!important;
      font-style:normal!important;
      font-variant:normal!important;
      margin:0!important;
      color:var(--ink-45);
      text-decoration:none;
      -webkit-tap-highlight-color:transparent;
      transition:transform 150ms var(--ease-out),color 150ms ease;
    }
    .protlys-app .bottom-nav .nav-btn:focus,
    .protlys-app .bottom-nav .nav-btn:focus-visible {
      outline:2px solid var(--green)!important;
      outline-offset:-3px!important;
      border-radius:12px!important;
      box-shadow:0 0 0 2px var(--white)!important;
    }
    .protlys-app .bottom-nav .nav-btn:active {
      transform:scale(.96)!important;
      transition-duration:100ms!important;
    }
    .protlys-app .bottom-nav .nav-btn.active {
      color:var(--green)!important;
      font-weight:500!important;
    }
    .protlys-app .bottom-nav .nav-btn.active svg {
      stroke-width:2.2;
    }
    .protlys-app .bottom-nav .nav-btn svg {
      flex:0 0 24px!important;
      width:24px!important;
      height:24px!important;
      display:block!important;
      margin:0!important;
      stroke-width:2;
    }
    .protlys-app .bottom-nav .nav-label {
      display:block;
      max-width:100%;
      overflow:hidden;
      text-overflow:clip;
      white-space:nowrap;
    }
    .protlys-app .bottom-nav .nav-badge {
      position:absolute;
      top:7px;
      right:calc(50% - 22px);
      width:6px;
      height:6px;
      border-radius:50%;
      background:var(--green);
      border:1.5px solid var(--white);
      display:none;
    }
    @media (max-width:899px) {
      .protlys-app .bottom-nav {
        position:fixed!important;
        left:50%!important;
        right:auto!important;
        bottom:0!important;
        width:min(432px,100vw)!important;
        transform:translateX(-50%)!important;
        z-index:9999!important;
        padding:7px 4px calc(12px + var(--protlys-system-bottom-inset, env(safe-area-inset-bottom, 0px)))!important;
      }
      .protlys-app .app-shell {
        height:100dvh!important;
        min-height:100dvh!important;
        overflow:hidden!important;
      }
      .protlys-app .screen {
        flex:1 1 auto!important;
        min-height:0!important;
        height:auto!important;
        overflow-y:auto!important;
        overflow-x:hidden!important;
        padding-bottom:calc(88px + var(--protlys-system-bottom-inset, env(safe-area-inset-bottom, 0px)) + 24px)!important;
        scroll-padding-bottom:calc(88px + var(--protlys-system-bottom-inset, env(safe-area-inset-bottom, 0px)) + 24px)!important;
        -webkit-overflow-scrolling:touch!important;
      }
    }
    .protlys-app .app-shell.chat-mode{display:block!important;width:100%!important;max-width:none!important;height:100dvh!important;min-height:100dvh!important;border-radius:0!important;background:var(--white)!important;padding:0!important}.protlys-app .app-shell.chat-mode .screen{height:100dvh!important;min-height:0!important;max-height:100dvh!important;padding:0!important;overflow:hidden!important;background:var(--white)!important}
    @media (prefers-reduced-motion:reduce) {
      .protlys-app .bottom-nav .nav-btn {
        transition:none!important;
      }
      .protlys-app .bottom-nav .nav-btn:active {
        transform:none!important;
      }
    }
    .protlys-app .disclaimer { display:none!important; }
    .protlys-app .desktop-sidebar { display:none; }
    .protlys-app .brand-link { display:flex!important;align-items:center!important;justify-content:center!important;text-decoration:none!important;position:static!important;left:auto!important;top:auto!important;transform:none!important;z-index:auto!important;width:fit-content!important;max-width:min(60vw,260px)!important;min-width:0!important;margin:0!important;padding:0!important;overflow:visible!important; }
    .protlys-app .brand-link .logo { display:block!important;width:auto!important;height:auto!important;max-width:min(60vw,260px)!important;max-height:54px!important;object-fit:contain!important; }
    .protlys-app .app-header {
      grid-column:2;grid-row:1;position:sticky!important;top:0!important;
      display:grid!important;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)!important;
      align-items:center!important;min-height:76px!important;height:auto!important;
      padding:9px calc(14px + env(safe-area-inset-right, 0px)) 9px calc(14px + env(safe-area-inset-left, 0px))!important;
      background:var(--paper)!important;border-bottom:1px solid var(--line)!important;
      box-sizing:border-box!important;gap:0!important;width:100%;min-width:0;
    }
    .protlys-app .app-header > .theme-toggle {
      grid-column:1!important;grid-row:1!important;justify-self:start!important;align-self:center!important;
      width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;
      margin:0!important;flex:none!important;position:relative!important;box-sizing:border-box!important;
    }
    .protlys-app .app-header > .brand-link {
      grid-column:2!important;grid-row:1!important;justify-self:center!important;align-self:center!important;
    }
    .protlys-app .app-header > .header-actions {
      grid-column:3!important;grid-row:1!important;justify-self:end!important;align-self:center!important;
      display:flex!important;align-items:center!important;justify-content:flex-end!important;gap:8px!important;
      min-width:0!important;margin:0!important;padding:0!important;
    }
    .protlys-app .header-actions > .protlys-prot-launch {
      width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;
      margin:0!important;box-sizing:border-box!important;position:relative!important;flex:none!important;
    }
    .protlys-app .header-actions > .menu-header-button {
      display:grid!important;place-items:center!important;width:44px!important;height:44px!important;
      min-width:44px!important;min-height:44px!important;margin:0!important;padding:0!important;
      flex:none!important;box-sizing:border-box!important;
    }
    @media (min-width:900px) {
      .protlys-app { min-height:100vh!important;background:var(--protlys-bg)!important;display:flex!important;justify-content:center!important;align-items:flex-start!important;padding:28px!important; }
      .protlys-app .app-shell { width:min(1180px,100%)!important;max-width:none!important;min-height:calc(100vh - 56px)!important;height:auto!important;border-radius:28px!important;overflow:hidden!important;box-shadow:0 30px 70px -28px rgba(15,42,74,.35)!important;background:var(--paper)!important;display:grid!important;grid-template-columns:220px minmax(0,1fr)!important;grid-template-rows:auto 1fr!important; }
      .protlys-app .desktop-sidebar { grid-column:1;grid-row:1 / span 2;display:flex;flex-direction:column;padding:24px 14px;background:#fff;border-right:1px solid var(--line); }
      .protlys-app .sidebar-brand { display:flex;justify-content:center;align-items:center;padding:2px 12px 28px;border-bottom:1px solid var(--line); }
      .protlys-app .sidebar-brand .logo { width:150px;height:auto;display:block; }
      .protlys-app .sidebar-nav { display:flex;flex-direction:column;gap:4px;padding-top:22px; }
      .protlys-app .sidebar-nav .nav-btn { display:flex;align-items:center;gap:12px;width:100%;padding:11px 13px;border-radius:11px;color:var(--ink-70);font-size:12.5px;font-weight:750;text-decoration:none;transition:background .15s ease,color .15s ease; }
      .protlys-app .sidebar-nav .nav-btn svg { width:19px;height:19px;flex:0 0 19px; }
      .protlys-app .sidebar-nav .nav-btn:hover { background:var(--green-soft);color:var(--green-dark); }
      .protlys-app .sidebar-nav .nav-btn.active { background:var(--green-soft);color:var(--green-dark);font-weight:850; }
      .protlys-app .sidebar-spacer { flex:1; }
      .protlys-app .logo-dark { display:none!important; }
      html.protlys-dark .protlys-app .logo-light { display:none!important; }
      html.protlys-dark .protlys-app .logo-dark { display:block!important; }
    }
    @media (max-width:899px) {
      .protlys-app .desktop-sidebar { display:none!important; }
      .protlys-app .app-header {
        min-height:calc(72px + env(safe-area-inset-top, 0px))!important;
        height:calc(72px + env(safe-area-inset-top, 0px))!important;
        padding-top:calc(9px + env(safe-area-inset-top, 0px))!important;
      }
      .protlys-app .screen .screen-pad:first-of-type { padding-top:12px!important; }
    }
  `}</style>

  <div className={`app-shell${chatMode?' chat-mode':''}`}>
    <aside className="desktop-sidebar" aria-label="Protlys Hub navigation">
      <div className="sidebar-brand">
        <Link href="/" aria-label="Protlys Hub home"><img className="logo logo-light" src={logoSrc} alt="Protlys" width="2000" height="973" /><img className="logo logo-dark" src="/protlys-logo-dark.png" alt="Protlys" width="2000" height="973" /></Link>
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(item => <Link key={item.href} href={item.href} prefetch={true} className={`nav-btn${pathname===item.href?' active':''}`}>{item.icon}<span>{item.label}</span></Link>)}
      </nav>
      <div className="sidebar-spacer" />
    </aside>

    {!chatMode ? (
      <div className="app-header">
        <ThemeToggle />
        <Link className="brand-link" href="/" aria-label="Protlys Hub home"><img className="logo" src={darkTheme ? "/protlys-logo-dark.png" : logoSrc} alt="Protlys" width="2000" height="973" /></Link>
        <div className="header-actions">
          <button type="button" className="menu-header-button" aria-label="Open navigation menu" aria-expanded={menuOpen} aria-controls="protlys-hub-menu" onClick={()=>setMenuOpen(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
          </button>
        </div>
      </div>
    ) : null}
    {!chatMode && !overlayOpen && <DotClient />}
    {menuOpen && !chatMode ? (
      <div className="hub-menu-overlay" onClick={()=>setMenuOpen(false)}>
        <aside id="protlys-hub-menu" className="hub-menu-drawer" role="dialog" aria-modal="true" aria-label="Protlys Hub menu" onClick={e=>e.stopPropagation()}>
          <div className="hub-menu-head"><span>Menu</span><button type="button" className="hub-menu-close" aria-label="Close menu" onClick={()=>setMenuOpen(false)}>×</button></div>
          <nav className="hub-menu-links" aria-label="More from Protlys Hub">
            <Link className="hub-menu-link" href="/library" onClick={()=>setMenuOpen(false)}><span>Blog and learn</span><span>›</span></Link>
            <Link className="hub-menu-link" href="/leaderboard" onClick={()=>setMenuOpen(false)}><span>Leaderboard and Hall of Fame</span><span>›</span></Link>
            <Link className="hub-menu-link" href="/invite" onClick={()=>setMenuOpen(false)}><span>Invite friends</span><span>›</span></Link>
            <Link className="hub-menu-link" href="/help" onClick={()=>setMenuOpen(false)}><span>Help and feedback</span><span>›</span></Link>
          </nav>
          <div className="hub-menu-signout">
            {!signOutConfirm ? <button type="button" className="hub-menu-link" onClick={handleMenuSignOut}><span>Sign out</span><span>↗</span></button> : <div className="hub-menu-confirm"><div style={{fontSize:13,fontWeight:800}}>Sign out of Protlys Hub?</div><div className="hub-menu-confirm-actions"><button type="button" className="hub-menu-cancel" onClick={()=>{setSignOutConfirm(false);setSignOutError('')}} disabled={signingOut}>Cancel</button><button type="button" className="hub-menu-confirm-signout" onClick={handleMenuSignOut} disabled={signingOut}>{signingOut?'Signing out…':'Sign out'}</button></div>{signOutError&&<div className="hub-menu-error" role="alert">{signOutError}</div>}</div>}
          </div>
        </aside>
      </div>
    ) : null}

    <section className="screen active">{children}</section>
    {!chatMode && !overlayOpen ? <div style={{ padding: "8px 12px calc(8px + env(safe-area-inset-bottom, 0px))", textAlign: "center" }}><BuildStamp /></div> : null}

    {expandedNav&&!chatMode&&!overlayOpen ? <>
      <div className="hub-expand-backdrop" onClick={()=>setExpandedNav(false)} aria-hidden="true" />
      <section className="hub-expand-panel" role="dialog" aria-label="Protlys workspace shortcuts">
        <div className="hub-expand-head">
          <div><div className="hub-expand-eyebrow">Protlys workspace</div><div className="hub-expand-title">Your Hub, at a glance</div></div>
          <button type="button" className="hub-expand-close" aria-label="Close expanded navigation" onClick={()=>setExpandedNav(false)}>×</button>
        </div>
        <div className="hub-expand-grid">
          <Link className="hub-expand-link" href="/library" onClick={()=>setExpandedNav(false)}><span className="hub-expand-link-icon">✦</span><span>Blog and learn</span></Link>
          <Link className="hub-expand-link" href="/leaderboard" onClick={()=>setExpandedNav(false)}><span className="hub-expand-link-icon">♛</span><span>Leaderboard</span></Link>
          <Link className="hub-expand-link" href="/invite" onClick={()=>setExpandedNav(false)}><span className="hub-expand-link-icon">＋</span><span>Invite friends</span></Link>
          <Link className="hub-expand-link" href="/help" onClick={()=>setExpandedNav(false)}><span className="hub-expand-link-icon">?</span><span>Help and feedback</span></Link>
        </div>
        <div className="hub-expand-profile">
          <div className="hub-expand-profile-copy"><div className="hub-expand-profile-name">Your Protlys account</div><div className="hub-expand-profile-meta">Dashboard, goals and personal progress</div></div>
          <Link className="hub-expand-profile-action" href="/account" onClick={()=>setExpandedNav(false)}>Open dashboard</Link>
        </div>
      </section>
    </> : null}
    {!chatMode&&!overlayOpen&&<nav className="bottom-nav" role="navigation" aria-label="Protlys Hub primary navigation" >
      {NAV_ITEMS.map(item=>{
        const isActive=pathname===item.href;
        const commonProps={key:item.href,className:`nav-btn${isActive?' active':''}`, 'aria-current':isActive?'page':undefined};
        const content=<>{item.icon}<span className="nav-label">{item.label}</span>{item.badge ? <span className="nav-badge" aria-hidden="true" /> : null}</>;
        return item.href==='/challenges'
          ? <a {...commonProps} href="/challenges" onClick={e=>{e.stopPropagation();}}>{content}</a>
          : <Link {...commonProps} href={item.href} onClick={e=>{if(item.href==='/account')setExpandedNav(value=>!value);handleNavClick(item,e);}}>{content}</Link>;
      })}
    </nav>}
  </div>
</div>;
}
