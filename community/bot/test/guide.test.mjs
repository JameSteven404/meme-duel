import test from 'node:test';
import assert from 'node:assert/strict';
import { MessageFlags, MessagePayload, Options } from 'discord.js';
import { commands, handle, isSocialChat, welcome } from '../guide.mjs';
import config from '../server.json' with { type: 'json' };

const { guildId, channels: c, rulesId, startId, languages } = config;
const publicIds = [startId, rulesId, ...Object.values(c), ...languages.map(l => l.channel)];
const link = id => '<#' + id + '>';
const client = { options: Options.createDefault() };
const serialize = payload => MessagePayload.create({ client }, payload).resolveBody().body;

async function ask(commandName, locale, overrides = {}) {
  const replies = [];
  const handled = await handle({
    commandName, locale, guildId, channelId: startId, user: { id: '1' },
    member: { isCommunicationDisabled: () => true },
    options: { getString: () => null },
    async reply(payload) { replies.push(serialize(payload)); }, ...overrides,
  });
  if (!handled) {
    assert.deepEqual(replies, []);
    return null;
  }
  assert.equal(replies.length, 1);
  const [body] = replies;
  assert.equal(body.flags, MessageFlags.Ephemeral);
  if (commandName === 'help') assert.equal(body.components[0].components[0].custom_id, 'md:roles:v1');
  assert.deepEqual(body.allowed_mentions.parse, []);
  assert.ok(body.content.length > 0 && body.content.length <= 2000);
  assert.doesNotMatch(body.content, /@everyone|@here|mod-alerts|undefined/);
  for (const [, id] of body.content.matchAll(/<#(\d+)>/g)) assert.ok(publicIds.includes(id));
  return body.content;
}

test('welcome is bilingual, keeps the original role button and fits Discord limits', () => {
  const body = serialize(welcome);
  assert.deepEqual(body.allowed_mentions.parse, []);
  const [embed] = body.embeds;
  const fields = embed.fields.map(f => f.name + '\n' + f.value).join('\n');
  assert.match(fields, /Read only · Chỉ đọc/);
  assert.match(fields, /Chat · Trò chuyện/);
  assert.match(fields, /IP.*mã phòng/);
  for (const id of [rulesId, startId, c.releases, c.githubUpdates, c.general, c.playtest, languages[0].channel, languages[1].channel])
    assert.ok(fields.includes(link(id)));
  assert.ok(embed.fields.every(f => f.name.length <= 256 && f.value.length <= 1024));
  assert.ok(fields.length + embed.title.length + embed.description.length <= 6000);
  assert.equal(body.components[0].components[0].custom_id, 'md:roles:v1');
  assert.match(embed.description, /\/roles/);
});

test('guide commands stay private even when chat is restricted, with EN fallback and manual language selection', async () => {
  assert.deepEqual(commands.map(c => c.name), ['help', 'server', 'rules', 'where']);
  for (const command of commands) {
    assert.ok(command.description_localizations.vi);
    assert.deepEqual(command.options[0].choices.map(c => c.value), ['en', 'vi']);
    const en = await ask(command.name, 'en-US');
    const vi = await ask(command.name, 'vi');
    assert.match(en, /room codes/);
    assert.match(vi, /mã phòng/);
    assert.equal(await ask(command.name, 'ja'), en);
    for (const language of ['en', 'vi']) {
      const options = { getString: key => key === 'language' ? language : null };
      assert.equal(await ask(command.name, language === 'vi' ? 'en-US' : 'vi', { options }), language === 'vi' ? vi : en);
    }
    for (const patch of [{ guildId: null }, { guildId: 'other' }, { user: { id: '1', bot: true } }])
      assert.equal(await ask(command.name, 'vi', patch), null);
  }
  for (const name of ['roles', 'card', 'deck', 'duel', 'poll', '__proto__']) assert.equal(await ask(name, 'vi'), null);
});

test('quick start distinguishes public posts and private commands, rules point to the official channel', async () => {
  for (const locale of ['vi', 'en-US']) {
    const help = await ask('help', locale);
    for (const name of ['roles', 'rules', 'server', 'where', 'card', 'deck', 'duel', 'poll']) assert.ok(help.includes('/' + name));
    assert.match(help, /Public posts|Đăng công khai/);
    assert.match(help, /Only you|Chỉ bạn/);
    assert.ok(help.includes(link(c.general)) && help.includes(link(c.playtest)));
    const rules = await ask('rules', locale);
    assert.ok(rules.includes(link(rulesId)) && rules.includes(link(c.releases)));
    assert.match(rules, /spam/);
    assert.match(rules, /moderator|điều hành viên/);
  }
});

test('directory covers exactly the public channels and /where agrees with posting policy', async () => {
  assert.equal(new Set(publicIds).size, 22);
  for (const locale of ['vi', 'en-US']) {
    const directory = await ask('server', locale);
    for (const id of publicIds) assert.ok(directory.includes(link(id)));
    assert.match(directory, /Read only|Chỉ đọc/);
    assert.match(directory, /Language chats|Kênh ngôn ngữ/);
  }
  for (const channelId of [startId, rulesId, c.announcements, c.releases, c.githubUpdates, c.bugs, c.cards, c.sourcesAndText, c.dev, 'unknown']) {
    assert.equal(isSocialChat(channelId), false);
    const where = await ask('where', 'en-US', { channelId });
    assert.match(where, /read only|regular message|unavailable/);
    assert.ok(!where.includes(link('unknown')));
  }
  for (const channelId of [c.general, c.playtest, ...languages.map(l => l.channel)]) {
    assert.equal(isSocialChat(channelId), true);
    assert.match(await ask('where', 'vi', { channelId }), /Đây là kênh chat/);
  }
});
