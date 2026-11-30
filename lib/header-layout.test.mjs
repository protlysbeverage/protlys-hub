import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Hub header uses symmetric columns and keeps PROT beside the logo', () => {
  const shell = fs.readFileSync('components/AppShell.js', 'utf8');
  assert.match(shell, /grid-template-columns:44px minmax\(0,1fr\) 44px 44px/);
  assert.match(shell, /\.app-header > \.theme-toggle[\s\S]*?grid-column:1/);
  assert.match(shell, /\.app-header > \.brand-link[\s\S]*?grid-column:2/);
  assert.match(shell, /\.app-header > \.protlys-prot-launch[\s\S]*?grid-column:3/);
  assert.match(shell, /\.app-header > \.menu-header-button[\s\S]*?grid-column:4/);
  assert.match(shell, /max-width:min\(60vw,260px\)/);
  assert.doesNotMatch(shell, /\.brand-link \{ position:absolute!important/);
  const header = shell.slice(shell.indexOf('<div className="app-header">'), shell.indexOf('</div>', shell.indexOf('<div className="app-header">')));
  assert.ok(header.indexOf('className="theme-toggle"') < header.indexOf('className="brand-link"'));
  assert.ok(header.indexOf('className="brand-link"') < header.indexOf('<DotClient'));
  assert.ok(header.indexOf('<DotClient') < header.indexOf('className="menu-header-button"'));
});

test('Movement sync label does not call Android sensor data Health Connect', () => {
  const movement = fs.readFileSync('app/movement/MovementClient.js', 'utf8');
  assert.match(movement, /source === 'android_sensor' \? 'Phone step sensor'/);
  assert.match(movement, /source === 'health_connect' \? 'Health Connect'/);
});
