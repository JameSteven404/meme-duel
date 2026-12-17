import test from 'node:test';
import assert from 'node:assert/strict';
import { updatePanels } from '../panels.mjs';
import panels from '../panels.json' with { type: 'json' };

test('fixed panels refuse unexpected authors before editing and ignore unchanged posts', async () => {
  let changed = false, invalid = false, edits = 0;
  const guild = { id: 'guild', members: { me: {} }, channels: { fetch: async id => {
    const row = panels.find(p => p.channel === id);
    const embed = { footer: { text: 'Meme Duel  •  ' + row.name }, title: row.title, description: row.description, toJSON: () => ({}) };
    if (changed && row === panels[0]) embed.title = 'old';
    return { guildId: guild.id, name: row.name, type: 0, permissionsFor: () => ({ has: () => true }),
      messages: { fetch: async () => ({ id: row.message, channelId: id, embeds: [embed],
        author: { id: invalid && row === panels.at(-1) ? 'other' : 'app' },
        edit: async body => { edits++; assert.deepEqual(body.allowedMentions.parse, []); return body; },
      }) } };
  } } };
  assert.equal(new Set(panels.map(p => p.message)).size, 8);
  assert.equal(await updatePanels(guild, 'app'), 0);
  invalid = changed = true;
  await assert.rejects(updatePanels(guild, 'app'), /Unexpected panel/);
  assert.equal(edits, 0);
  invalid = false;
  assert.equal(await updatePanels(guild, 'app'), 1);
  assert.equal(edits, 1);
});
