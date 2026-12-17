import { PermissionFlagsBits as P } from 'discord.js';
import panels from './panels.json' with { type: 'json' };

// Edit only known messages from this application. Never post a replacement
// when a channel is renamed, a message is missing or its author is different.
export async function updatePanels(guild, appId) {
  const edits = [];
  for (const { name, channel, message, title, description } of panels) {
    const ch = await guild.channels.fetch(channel);
    if (ch?.guildId !== guild.id || ch.name !== name || ch.type !== 0 ||
        !ch.permissionsFor(guild.members.me)?.has([P.ViewChannel, P.SendMessages, P.EmbedLinks, P.ReadMessageHistory])) {
      throw Error('Unexpected panel destination');
    }
    const current = await ch.messages.fetch({ message, force: true });
    const previous = current.embeds[0];
    if (current.author.id !== appId || current.id !== message || current.channelId !== channel ||
        previous?.footer?.text !== 'Meme Duel  •  ' + name) throw Error('Unexpected panel');
    if (title !== previous.title || description !== previous.description) edits.push(async () => {
      const result = await current.edit({
        embeds: [{ ...previous.toJSON(), title, description }], allowedMentions: { parse: [] },
      });
      if (result.embeds[0]?.description !== description || result.embeds[0]?.title !== title) throw Error('Unconfirmed panel edit');
    });
  }
  for (const edit of edits) await edit();
  return edits.length;
}
