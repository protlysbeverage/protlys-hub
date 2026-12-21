import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

test('public Hub copy describes protein goals without promising intake logging', () => {
  const home = read('../app/page.js');
  assert.match(home, /Use the protein calculator to estimate a practical daily target/);
  assert.doesNotMatch(home, /Keep a simple record of the protein you eat/);
});

test('repository agent guidance routes UI work through the design system and skills', () => {
  const guidance = read('../AGENTS.md');
  assert.match(guidance, /DESIGN\.md/);
  assert.match(guidance, /better-design\/SKILL\.md/);
  assert.match(guidance, /Protein intake\/food logging is out of scope/);
});

test('Protlys design system keeps protein intake logging out of scope', () => {
  const design = read('../DESIGN.md');
  assert.match(design, /protein intake logging is out of scope/i);
  assert.match(design, /44×44/);
});

test('project-local design skills have discoverable entry points', () => {
  for (const skill of [
    'better-design',
    'frontend-design-deslop',
    'make-interfaces-feel-better',
    'motion-director',
    'web-motion-auditor',
  ]) {
    const entry = read('../.agents/skills/' + skill + '/SKILL.md');
    assert.match(entry, /^---\nname:/);
    assert.match(entry, /Protlys/i);
  }
});

test('shared controls retain visible focus and practical touch targets', () => {
  const css = read('../app/globals.css');
  const shell = read('../components/AppShell.js');
  assert.match(css, /\.protlys-app \.pill-opt:focus-visible/);
  assert.match(css, /\.protlys-app \.icon-btn,[\s\S]*?min-width:44px/);
  assert.match(shell, /post-more-btn \{ width:44px;height:44px/);
  assert.match(shell, /movement-setting-button \{ min-height:44px/);
});


test('account dashboard renders one compact build stamp, not duplicate version lines', () => {
  const page = read('../app/account/page.js');
  const account = read('../app/account/AccountClient.js');
  const stamp = read('../components/BuildStamp.js');
  assert.doesNotMatch(page, /NEXT_PUBLIC_BUILD_SHA|NEXT_PUBLIC_BUILD_DATE/);
  assert.equal((account.match(/<BuildStamp\s*\/>/g) || []).length, 1);
  assert.match(stamp, /aria-label="Application build"/);
  assert.match(stamp, /overflowWrap:\s*'anywhere'/);
});

test('feed post cards stay within their column and retain accessible post controls', () => {
  const patch = read('../components/FeedVisualPatch.js');
  const shell = read('../components/AppShell.js');
  assert.match(shell, /import FeedVisualPatch from '@\/components\/FeedVisualPatch'/);
  assert.match(shell, /<FeedVisualPatch \/>/);
  assert.match(patch, /feed-card\.profile-post-card \{ box-sizing:border-box !important; width:100% !important; max-width:100% !important/);
  assert.match(patch, /post-more-btn \{ box-sizing:border-box !important; width:44px !important; height:44px !important/);
  assert.match(patch, /overflow-wrap:anywhere/);
});


test('loading screen uses the shared Protlys cup mark and progress bar immediately', () => {
  const loading = read('../components/LoadingScreen.js');
  const login = read('../app/login/page.js');
  assert.match(loading, /ProtlysLoader/);
  assert.match(loading, /variant="full"/);
  assert.doesNotMatch(loading, /setTimeout/);
  const loader = read('../app/calculator/ProtlysLoader.js');
  assert.match(loader, /protlys-loader-track/);
  assert.doesNotMatch(loader, /ROTLYS|protlys-loader-status|is-animated/);
  assert.doesNotMatch(loading, /protlys-logo-exact\.png|<img/);
  assert.match(login, /fallback=\{<LoadingScreen label="Loading login" \/>\}/);
  assert.match(login, /import LoadingScreen from '@\/components\/LoadingScreen'/);
});


test('dashboard greeting prefers the real account name metadata and omits protein intake logging', () => {
  const page = read('../app/account/page.js');
  const account = read('../app/account/AccountClient.js');
  assert.match(page, /profile\?\.display_name,\s*metadata\.display_name/);
  assert.match(page, /metadata\.full_name/);
  assert.match(page, /FirstVisitDashboard name=\{greetingName\}/);
  assert.match(account, /const greetingUsername = \(greetingName \|\| profile\?\.display_name \|\| ''\)\.trim\(\);/);
  assert.doesNotMatch(account, /greetingUsername = .*split\(/);
  assert.match(page, /greetingName=\{greetingName\}/);
  assert.match(account, /greetingName/);
  assert.doesNotMatch(account, /Protein tracker|Log today.?s intake|\/protein/);
});


test('duplicate signup gives a clear login and password-recovery path with the entered email', () => {
  const signup = read('../app/signup/page.js');
  const login = read('../app/login/page.js');
  assert.match(signup, /data\?\.user\?\.identities\?\.length===0\)\{setExistingAccount\(true\);setError\(''\);return\}/);
  assert.match(signup, /This email already has a Protlys account/);
  assert.match(signup, /login\?email=\$\{encodeURIComponent\(emailValue\.trim\(\)\.toLowerCase\(\)\)\}/);
  assert.match(signup, /mode=forgot&email=\$\{encodeURIComponent\(emailValue\.trim\(\)\.toLowerCase\(\)\)\}/);
  assert.match(login, /searchParams\.get\('mode'\)==='forgot'/);
  assert.match(login, /defaultValue=\{searchParams\.get\('email'\)\|\|''\}/);
});


test('header logo is centered and sign out lives in the menu, not the dashboard', () => {
  const shell = read('../components/AppShell.js');
  const account = read('../app/account/AccountClient.js');
  assert.match(shell, /grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/);
  assert.match(shell, /\.app-header > \.brand-link[\s\S]*?grid-column:2/);
  assert.doesNotMatch(shell, /\.brand-link \{ position:absolute!important/);
  assert.match(shell, /hub-menu-signout/);
  assert.match(shell, /supabase\.auth\.signOut\(\)/);
  assert.doesNotMatch(account, /Sign out of Protlys Hub|>Sign out</);
  assert.doesNotMatch(account, /confirmSignOut|handleSignOut/);
});
