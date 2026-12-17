import test from 'node:test';
import assert from 'node:assert/strict';
import { MessageFlags, MessagePayload, PermissionsBitField, PermissionFlagsBits as P } from 'discord.js';
import config from '../server.json' with { type: 'json' };
import { commands, handle } from '../social.mjs';

const general = '1583006138658594856';
const playtest = '1583006167532306483';
const viChat = '1583007321511038976';
const frChat = '1583007614478843965';
const poll = { question: 'Deck nào?', a: 'Mèo Meme', b: 'Hội Anh Em' };
const allowed = new PermissionsBitField([P.ViewChannel, P.SendMessages, P.SendPolls]);
let uid = 0;

function interaction(commandName, args = {}, patch = {}) {
  const messages = [];
  return {
    commandName, channelId: general, guildId: '1583004490683129859', locale: 'vi',
    member: { isCommunicationDisabled: () => false },
    memberPermissions: allowed, appPermissions: allowed, user: { id: String(++uid) },
    options: { getString: k => args[k] ?? null, getInteger: k => args[k] ?? null },
    messages, async reply(payload) { messages.push(payload); }, ...patch,
  };
}

async function respond(call, ephemeral = false) {
  assert.equal(await handle(call), true);
  assert.equal(call.messages.length, 1);
  const [reply] = call.messages;
  assert.deepEqual(reply.allowedMentions, { parse: [] });
  assert.equal(reply.flags, ephemeral ? MessageFlags.Ephemeral : undefined);
  return reply;
}

test('social commands are isolated from other handlers', async () => {
  assert.deepEqual(commands.map(c => c.name), ['poll', 'duel']);
  assert.equal(commands[0].default_member_permissions, P.SendPolls.toString());
  const other = interaction('card');
  assert.equal(await handle(other), false);
  assert.deepEqual(other.messages, []);
});

test('deny unapproved guilds, channels, bots and missing member or bot permissions', async () => {
  for (const patch of [
    { guildId: null }, { guildId: 'other' }, { user: { id: '1', bot: true } },
    { channelId: '1583004492238946426' }, { channelId: 'general' },
    { memberPermissions: null }, { appPermissions: new PermissionsBitField() },
  ]) {
    for (const cmd of ['poll', 'duel']) await respond(interaction(cmd, poll, patch), true);
  }
  for (const key of ['memberPermissions', 'appPermissions']) {
    for (const missing of [P.ViewChannel, P.SendMessages, P.SendPolls]) {
      const permissions = new PermissionsBitField(allowed.bitfield).remove(missing);
      for (const cmd of missing === P.SendPolls ? ['poll'] : ['poll', 'duel']) {
        const res = await respond(interaction(cmd, poll, { [key]: permissions }), true);
        assert.match(res.content, /thiếu quyền/);
      }
    }
  }
});

test('bad poll fields and arbitrary matchmaking options stay private', async () => {
  for (const text of ['@everyone', '<@123>', '＠here', 'https://spam.invalid', 'a.invalid', 'a。invalid',
    '127.0.0.1', '127．0．0．1', '2130706433', '2001:db8::1', 'bad\ntext', 'a\u200bb', '   ', '!!!']) {
    for (const key of ['question', 'a', 'd']) {
      const res = await respond(interaction('poll', { ...poll, [key]: text }), true);
      assert.ok(!res.content.includes(text));
    }
  }
  for (const patch of [{ a: null }, { b: ' MÈO  MEME ' }, { question: 'x'.repeat(181) }, { c: 'y'.repeat(56) }, { hours: 2 }])
    await respond(interaction('poll', { ...poll, ...patch }), true);
  for (const args of [{ mode: '__proto__' }, { when: '@everyone' }, { mode: 'https://spam.invalid' }])
    await respond(interaction('duel', args), true);
});

test('native poll serializes to the Discord API shape without network access', async () => {
  const reply = await respond(interaction('poll', { ...poll, c: 'Cà Khịa', d: 'Lật Kèo', hours: 6 }));
  const { body } = MessagePayload.create({ client: { options: {} } }, reply).resolveBody();
  assert.equal(body.poll.question.text, poll.question);
  assert.deepEqual(body.poll.answers.map(a => a.poll_media.text), [poll.a, poll.b, 'Cà Khịa', 'Lật Kèo']);
  assert.equal(body.poll.duration, 6);
  assert.equal(body.poll.allow_multiselect, false);
  const defaultPoll = await respond(interaction('poll', poll, { channelId: viChat }));
  assert.equal(defaultPoll.poll.duration, 24);
  assert.equal(defaultPoll.poll.answers.length, 2);
});

test('public duels are preset only, rate-limited by user and channel even concurrently', async () => {
  const user = { id: 'tester' };
  const first = interaction('duel', { mode: 'test', when: 15 }, { user, channelId: playtest, locale: 'en-US' });
  const sameUser = interaction('duel', {}, { user, channelId: viChat });
  const sameRoom = interaction('duel', {}, { channelId: playtest });
  const [result, one, two] = await Promise.all([respond(first), respond(sameUser, true), respond(sameRoom, true)]);
  assert.match(result.content, /LAN playtest.*<t:\d+:t>/);
  assert.match(result.content, /privately/);
  assert.match(one.content, /Thử lại/);
  assert.match(two.content, /Thử lại/);
  const learn = await respond(interaction('duel', { mode: 'learn' }, { channelId: config.languages[1].channel }));
  assert.match(learn.content, /Tập chơi cùng nhau/);
  assert.match(learn.content, /Đừng đăng IP/);
});

test('a failed reply releases its cooldown so the member can retry', async () => {
  const patch = { channelId: frChat, user: { id: 'retry' } };
  const attempt = interaction('duel', {}, { ...patch, async reply() { throw new Error('temporary'); } });
  await assert.rejects(handle(attempt), /temporary/);
  await respond(interaction('duel', {}, patch));
});

test('read-only and feedback channels never relay posts even for an administrator', async () => {
  const { releases, githubUpdates, bugs, cards, sourcesAndText, dev } = config.channels;
  const admin = new PermissionsBitField(P.Administrator);
  for (const channelId of [config.startId, config.rulesId, releases, githubUpdates, bugs, cards, sourcesAndText, dev, 'unknown']) {
    for (const cmd of ['poll', 'duel']) {
      const res = await respond(interaction(cmd, poll, { channelId, memberPermissions: admin, appPermissions: admin }), true);
      assert.match(res.content, /<#1583006138658594856>/);
      assert.equal(res.poll, undefined);
      assert.ok(!res.content.includes(poll.question));
    }
  }
});

test('timeout, screening and unknown states block both posts without consuming cooldown', async () => {
  const patch = { channelId: config.languages[2].channel, user: { id: 'timeout' }, locale: 'en-US' };
  const member = { pending: false, isCommunicationDisabled: () => true };
  for (const state of [member, { pending: true, isCommunicationDisabled: () => false }, {}, null]) {
    for (const cmd of ['poll', 'duel']) {
      const res = await respond(interaction(cmd, poll, { ...patch, member: state }), true);
      assert.match(res.content, /timeout/);
      assert.equal(res.poll, undefined);
    }
  }
  member.isCommunicationDisabled = () => false;
  const chatOnly = new PermissionsBitField([P.ViewChannel, P.SendMessages]);
  await respond(interaction('duel', {}, { ...patch, member, memberPermissions: chatOnly, appPermissions: chatOnly }));
});

for (const [cmd, other, i, userSeconds, roomSeconds] of [['poll', 'duel', 3, 300, 30], ['duel', 'poll', 5, 120, 15]]) {
  test(cmd + ' reserves both commands until the exact user and channel deadlines', async t => {
    t.mock.timers.enable({ apis: ['Date'], now: 2_000_000_000_000 });
    const channelId = config.languages[i].channel;
    const user = { id: 'cross-' + cmd };
    const elsewhere = () => interaction(other, poll, { user, channelId: config.languages[i + 1].channel });
    const here = () => interaction(other, poll, { channelId });
    const [, blockedUser, blockedRoom] = await Promise.all([
      respond(interaction(cmd, poll, { user, channelId })),
      respond(elsewhere(), true), respond(here(), true),
    ]);
    assert.equal(blockedUser.content, 'Thử lại sau ' + userSeconds + ' giây.');
    assert.equal(blockedRoom.content, 'Thử lại sau ' + roomSeconds + ' giây.');
    t.mock.timers.tick(roomSeconds * 1000 - 1);
    assert.equal((await respond(here(), true)).content, 'Thử lại sau 1 giây.');
    t.mock.timers.tick(1);
    await respond(here());
    t.mock.timers.tick((userSeconds - roomSeconds) * 1000);
    await respond(elsewhere());
  });
}
