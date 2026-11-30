import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('Hub header centers the logo and keeps PROT AI beside the menu', () => {
  const shell = fs.readFileSync('components/AppShell.js', 'utf8');
  assert.match(shell, /grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/);
  assert.match(shell, /\.app-header > \.theme-toggle[\s\S]*?grid-column:1/);
  assert.match(shell, /\.app-header > \.brand-link[\s\S]*?grid-column:2/);
  assert.match(shell, /\.app-header > \.header-actions[\s\S]*?grid-column:3/);
  assert.match(shell, /\.header-actions > \.protlys-prot-launch[\s\S]*?width:44px!important/);
  assert.match(shell, /\.header-actions > \.menu-header-button[\s\S]*?width:44px!important/);
  assert.match(shell, /max-width:min\(60vw,260px\)/);
  assert.doesNotMatch(shell, /\.brand-link \{ position:absolute!important/);
  const start = shell.indexOf('<div className="app-header">');
  const end = shell.indexOf('\n      </div>\n    ) : null}', start);
  const header = shell.slice(start, end);
  assert.ok(header.indexOf('<ThemeToggle />') < header.indexOf('className="brand-link"'));
  assert.ok(header.indexOf('className="brand-link"') < header.indexOf('className="header-actions"'));
  assert.ok(header.indexOf('<DotClient') < header.indexOf('className="menu-header-button"'));
});

test('Movement sync label distinguishes Android sensor from Health Connect', () => {
  const movement = fs.readFileSync('app/movement/MovementClient.js', 'utf8');
  assert.match(movement, /source === 'android_sensor' \? 'Phone step sensor'/);
  assert.match(movement, /source === 'health_connect' \? 'Health Connect'/);
});
