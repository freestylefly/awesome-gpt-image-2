import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { matches, revealFor, shouldPlayOpening, wallOrder } from '../src/gallery/galleryModel.js';

const { cases } = JSON.parse(readFileSync(new URL('../data/cases.json', import.meta.url)));

test('the homepage plays on every fresh navigation and reload', () => {
  const home = new URL('https://example.com/');
  for (const type of ['navigate', 'reload', 'reload', 'navigate']) {
    assert.equal(shouldPlayOpening(home, type, false), true);
  }
  assert.equal(shouldPlayOpening(home, 'back_forward', false), false);
  assert.equal(shouldPlayOpening(home, 'reload', true), false);
});

test('the gallery link goes to the wall but refreshing it plays the opening', () => {
  const gallery = new URL('https://example.com/#gallery');
  assert.equal(shouldPlayOpening(gallery, 'navigate', false), false);
  assert.equal(shouldPlayOpening(gallery, 'reload', false), true);
  assert.equal(shouldPlayOpening(gallery, 'back_forward', false), false);
  assert.equal(shouldPlayOpening(gallery, 'reload', true), false);
});

test('other sections, cases and searches bypass the opening even on reload', () => {
  for (const target of ['#templates', '#agent-skill', '?case=139', '?q=festival', '?q=festival#gallery']) {
    const url = new URL(target, 'https://example.com/');
    assert.equal(shouldPlayOpening(url, 'navigate', false), false);
    assert.equal(shouldPlayOpening(url, 'reload', false), false);
  }
});

test('opening triptych lands in the middle of the second row without duplicating or changing cases', () => {
  const before = cases.slice();
  const wall = wallOrder(cases);
  assert.deepEqual(
    wall.slice(6, 9).map(({ id }) => id),
    [523, 518, 278]
  );
  assert.deepEqual(cases, before);
  assert.equal(wall.length, cases.length);
  assert.deepEqual(new Set(wall), new Set(cases));
});

test('new works keep their order and missing opening images leave no empty tiles', () => {
  const incoming = [{ id: 9001 }, { id: 9000 }, { id: 518 }];
  assert.deepEqual(
    wallOrder(incoming).map(({ id }) => id),
    [518, 9001, 9000]
  );
});

test('each of the first ten works has its own reveal, unchanged by filtering', () => {
  const first = wallOrder(cases).slice(0, 10);
  const cuts = first.map(({ id }) => revealFor(id));
  assert.equal(new Set(cuts).size, 10);
  assert.equal(revealFor(first.find(({ id }) => id === 518).id), 'iris');
  assert.equal(revealFor(9001), 'diagonal');
});

test('search combines category, style, scene, exact case number and full prompt text', () => {
  const poster = cases.find(({ id }) => id === 139);
  const filter = (q) => cases.filter((item) => matches(item, 'All', 'All', 'All', q));
  assert.deepEqual(filter(' #139 '), [poster]);
  assert.ok(matches(poster, 'Posters & Typography', poster.styles[0], poster.scenes[0], 'FESTIVAL'));
  assert.ok(matches(poster, 'All', 'All', 'All', poster.prompt.slice(-42)));
  assert.ok(matches(poster, 'All', 'All', 'All', 'posters & typography'));
  assert.equal(matches(poster, 'Other Use Cases', 'All', 'All', '#139'), false);
  assert.equal(matches(poster, 'All', 'missing', 'All', '#139'), false);
  assert.equal(matches(poster, 'All', 'All', 'missing', '#139'), false);
});
