const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const pagePath = path.join(__dirname, '..', '..', '..', 'docs', 'support', 'index.html');
const page = () => fs.readFileSync(pagePath, 'utf8');

test('public support page points at the official browser alpha', () => {
  const html = page();
  assert.match(html, /Play the official browser alpha/);
  assert.match(html, /echoes-world-alpha\.echoes-world-free-runtime\.workers\.dev/);
  assert.match(html, /Join the shared world, gather, build a shelter/);
});

test('public support page describes playtest limits and does not claim an active checkout', () => {
  const html = page();
  assert.match(html, /playtest/i);
  assert.match(html, /not spendable|not enabled|no cash value/i);
  assert.match(html, /issues/);
  assert.doesNotMatch(html, /Donate now|Buy CU|Withdraw funds/i);
});

test('browser alpha is the official game and frozen stacks stay separate', () => {
  const html = page();
  assert.match(html, /official browser alpha/i);
  assert.match(html, /do not share accounts, saves, or world state/i);
  assert.match(html, /frozen/i);
});

test('GitHub Pages publishes support beside the existing browser alpha', () => {
  const root = path.join(__dirname, '..', '..', '..');
  const workflow = fs.readFileSync(path.join(root, '.github', 'workflows', 'pages.yml'), 'utf8');
  assert.match(workflow, /cp -a docs\/play\/\. _site\//);
  assert.match(workflow, /cp -a docs\/support\/\. _site\/support\//);
  assert.match(workflow, /path: _site/);
});
