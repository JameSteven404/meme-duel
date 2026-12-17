import { ChannelType, PermissionFlagsBits as P } from 'discord.js';
import config from './server.json' with { type: 'json' };

// Test the baseline @everyone role. Member-specific grants and application
// behavior still need a real member session. No chat or voice data is read.
export function checkChannels(guild, channels) {
  const { creator, interface: controls, lounge } = config.voice;
  const { general, playtest } = config.channels;
  const text = ChannelType.GuildText, voice = ChannelType.GuildVoice;
  const member = guild.roles.everyone, bot = guild.members.me;
  function can(id, type, who, ...permissions) {
    const ch = channels.get(id);
    return Boolean(ch && ch.guildId === config.guildId && ch.type === type && who &&
      ch.permissionsFor(who)?.has([P.ViewChannel, ...permissions], false));
  }
  return {
    'tempvoice-create': can(creator, voice, member, P.Connect),
    'tempvoice-controls': can(controls, text, member, P.ReadMessageHistory),
    'music-lounge': can(lounge, voice, member, P.Connect, P.SendMessages),
    'chat-posts': [general, playtest, ...config.languages.map(row => row.channel)]
      .every(id => can(id, text, bot, P.SendMessages, P.SendPolls)),
  };
}
