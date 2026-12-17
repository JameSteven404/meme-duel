import test from 'node:test';
import assert from 'node:assert/strict';
import { ChannelType, PermissionFlagsBits as P, PermissionsBitField } from 'discord.js';
import config from '../server.json' with { type: 'json' };
import panels from '../panels.json' with { type: 'json' };
import { checkChannels } from '../audit.mjs';

const everyone = {}, me = {};
const guild = { roles: { everyone }, members: { me } };
const { creator, interface: controls, lounge } = config.voice;
function fixture() {
  const channels = new Map();
  function add(id, type, expected, ...grants) {
    const permissions = new PermissionsBitField([P.ViewChannel, ...grants]);
    channels.set(id, { guildId: config.guildId, type, permissions, permissionsFor(who) {
      assert.equal(who, expected);
      return permissions;
    } });
  }
  add(creator, ChannelType.GuildVoice, everyone, P.Connect);
  add(controls, ChannelType.GuildText, everyone, P.ReadMessageHistory);
  add(lounge, ChannelType.GuildVoice, everyone, P.Connect, P.SendMessages);
  for (const id of [config.channels.general, config.channels.playtest, ...config.languages.map(l => l.channel)]) {
    add(id, ChannelType.GuildText, me, P.SendMessages, P.SendPolls);
  }
  return channels;
}

test('audit checks the same TempVoice and Jockie destinations as the public panel', () => {
  const general = panels.find(p => p.channel === config.channels.general);
  for (const id of [creator, controls, lounge]) assert.ok(general.description.includes('<#' + id + '>'));
  assert.deepEqual(checkChannels(guild, fixture()), {
    'tempvoice-create': true, 'tempvoice-controls': true, 'music-lounge': true, 'chat-posts': true,
  });
});

test('audit reports missing channels, incorrect types and absent permissions separately', () => {
  for (const [label, change] of [
    ['tempvoice-create', m => m.delete(creator)],
    ['tempvoice-create', m => m.get(creator).permissions.remove(P.Connect)],
    ['tempvoice-controls', m => m.get(controls).permissions.remove(P.ReadMessageHistory)],
    ['music-lounge', m => m.get(lounge).permissions.remove(P.SendMessages)],
    ['music-lounge', m => m.get(lounge).type = ChannelType.GuildText],
    ['chat-posts', m => m.get(config.channels.general).guildId = 'other'],
    ['chat-posts', m => m.get(config.languages.at(-1).channel).permissions.remove(P.SendPolls)],
  ]) {
    const channels = fixture();
    change(channels);
    const checks = checkChannels(guild, channels);
    assert.deepEqual(Object.keys(checks).filter(key => !checks[key]), [label]);
  }
});
