import { ChannelType, MessageFlags, OverwriteType, PermissionFlagsBits as P, Routes } from 'discord.js';
import config from './server.json' with { type: 'json' };

const guild = '1583004490683129859';
const alerts = '1583009461184757881';
const moderator = '1583008298083291166';
const bot = config.appId;
const quiet = { parse: [], replied_user: false };
const privateFlags = { flags: MessageFlags.Ephemeral };
const describe = (description, vi) => ({ description, description_localizations: { vi } });
export const commands = [
  {
    name: 'report', ...describe('Privately report an incident here or elsewhere in Meme Duel',
      'Báo riêng sự việc ở kênh này hoặc nơi khác trong Meme Duel'),
    options: [
      { name: 'reason', type: 3, required: true, min_length: 3, max_length: 500,
        ...describe('What happened? Do not include personal data.', 'Việc gì đã xảy ra? Đừng ghi thông tin cá nhân.') },
      { name: 'link', type: 3, max_length: 120,
        ...describe('Copy a Discord channel or message link from this server', 'Dán liên kết kênh hoặc tin nhắn Discord của máy chủ này') },
      { name: 'channel', type: 7,
        ...describe('Instead of a link, pick a channel. Defaults to here.', 'Chọn kênh nếu không dùng liên kết. Mặc định là kênh này.') },
    ],
  },
  { name: 'mod', ...describe('Staff only · Report delivery status and review checklist',
    'Chủ máy chủ và Moderator · Trạng thái nhận báo cáo và các bước xử lý') },
];

const snowflake = id => typeof id === 'string' && /^[1-9]\d{16,19}$/.test(id) && BigInt(id) < 2n ** 64n;
function reportBody({ options, channelId, user }) {
  const value = options.getString('reason');
  if (typeof value !== 'string' || value.length > 500) return;
  const reason = value.normalize('NFKC').replace(/[\p{C}\s]+/gu, ' ').trim()
    .replace(/@/g, '＠').replace(/\x60/g, '’').replace(/</g, '‹').replace(/>/g, '›');
  if (reason.length < 3 || reason.length > 500 || !/[\p{L}\p{N}]/u.test(reason)) return;
  const link = options.getString('link');
  const channel = options.getChannel('channel');
  let location = channel?.id ?? channelId;
  let message;
  if (link != null) {
    if (channel || typeof link !== 'string' || link.length > 120) return;
    const parts = /^https:\/\/(?:(?:ptb|canary)\.)?discord\.com\/channels\/(\d+)\/(\d+)(?:\/(\d+))?\/?$/.exec(link);
    if (!parts || parts[1] !== guild) return;
    [, , location, message] = parts;
  } else if (channel && channel.guildId !== guild) return;
  if (!snowflake(location) || (message && !snowflake(message))) return;
  const url = 'https://discord.com/channels/' + guild + '/' + location + (message ? '/' + message : '');
  return '**Báo cáo mới · New report**\nID người gửi / Reporter ID: ' + user.id +
    '\nVị trí / Location: <' + url + '>\nLý do / Reason:\n\x60\x60\x60\n' + reason + '\n\x60\x60\x60';
}

function bits(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) throw Error('Missing permissions');
  return BigInt(value);
}

async function memberRoles(rest, id) {
  const member = await rest.get(Routes.guildMember(guild, id));
  if (member.user?.id !== id || !Array.isArray(member.roles)) throw Error('Missing member');
  return member.roles;
}

// Read raw snapshots to avoid cached roles, cached channel overwrites and message history.
// Discord applies @everyone, combined role overwrites, then the individual overwrite.
async function inbox(rest, server, audit = false) {
  const roles = new Map(server.roles.map(role => [role.id, role]));
  const ids = await memberRoles(rest, bot);
  let permissions = bits(roles.get(guild)?.permissions);
  for (const id of ids) permissions |= bits(roles.get(id)?.permissions);
  if (permissions & P.Administrator || server.owner_id === bot) return false;

  const room = await rest.get(Routes.channel(alerts));
  if (room?.id !== alerts || room.guild_id !== guild || room.name !== 'mod-alerts' ||
      room.type !== ChannelType.GuildText || !Array.isArray(room.permission_overwrites)) return false;
  const seen = new Set();
  let everyone, personal, allow = 0n, deny = 0n;
  for (const entry of room.permission_overwrites) {
    const { id, type } = entry;
    if (!snowflake(id) || seen.has(id)) return false;
    seen.add(id);
    const a = bits(entry.allow), d = bits(entry.deny);
    if (a & d) return false;
    if (type === OverwriteType.Role) {
      if (id === guild) {
        if (!(d & P.ViewChannel)) return false;
        everyone = { a, d };
        continue;
      }
      const role = roles.get(id);
      const staff = id === moderator && role?.managed === false;
      const ownRole = ids.includes(id) && role?.managed && role.tags?.bot_id === bot;
      if (a & P.ViewChannel && !staff && !ownRole) return false;
      if (ids.includes(id)) { allow |= a; deny |= d; }
    } else if (type === OverwriteType.Member) {
      if (a & P.ViewChannel && id !== bot && id !== server.owner_id) return false;
      if (id === bot) personal = { a, d };
    } else return false;
  }
  if (!everyone) return false;
  permissions = (permissions & ~everyone.d) | everyone.a;
  permissions = (permissions & ~deny) | allow;
  if (personal) permissions = (permissions & ~personal.d) | personal.a;
  const needed = P.ViewChannel | P.SendMessages;
  return (permissions & needed) === needed && (!audit || !(permissions & P.ReadMessageHistory));
}

// Reuse the delivery checks without creating a report or reading messages.
export async function checkInbox(rest) {
  const server = await rest.get(Routes.guild(guild));
  return server.id === guild && snowflake(server.owner_id) && inbox(rest, server, true);
}

function checklist(vi, ready) {
  if (vi) return [
    '**Nhận báo cáo · #mod-alerts** — ' + (ready ? 'Đã kiểm tra quyền, sẵn sàng.' : 'Tạm dừng. Kiểm tra quyền xem và gửi, cùng các ngoại lệ cho phép xem.'),
    '1. Nhận việc trong kênh kín. Ghi “Đang xem xét” và người phụ trách dưới báo cáo.',
    '2. Tự mở liên kết, kiểm tra ngữ cảnh và đối chiếu nội quy. Nếu thiếu bằng chứng, hỏi riêng người gửi.',
    '3. Bảo vệ danh tính người gửi. Chuyển ca nghiêm trọng cho chủ máy chủ. Chỉ người có thẩm quyền quyết định biện pháp.',
    '4. Ghi “Đã xử lý” hoặc “Chưa đủ căn cứ” kèm lý do trong kênh kín. Phản hồi riêng nếu phù hợp.',
    'Bot không đọc lịch sử và không tự phạt.',
  ].join('\n');
  return [
    '**Reports · #mod-alerts** — ' + (ready ? 'Permissions checked, ready.' : 'Paused. Check view, send and all view exceptions.'),
    '1. Claim the report in the private channel. Reply with “Reviewing” and the reviewer.',
    '2. Open the link yourself. Check context and rules. Ask the reporter privately if evidence is missing.',
    '3. Protect the reporter’s identity. Escalate serious cases to the owner. Authorized staff decide any action.',
    '4. Record “Resolved” or “Insufficient evidence” with a reason in the private channel. Follow up privately if appropriate.',
    'The bot neither reads history nor takes disciplinary action.',
  ].join('\n');
}

// Reserve synchronously, even across channels. Store only IDs and expiry times.
const cooldown = new Map();
let next = 0, sending = false;
export async function handle(interaction) {
  const { commandName, guildId, user, client, locale } = interaction;
  if (commandName !== 'report' && commandName !== 'mod') return false;
  const vi = locale === 'vi';
  const reply = async content => {
    await interaction.reply({ ...privateFlags, content, allowedMentions: { parse: [] } });
    return true;
  };
  const finish = async content => {
    await interaction.editReply({ content, allowedMentions: { parse: [] } });
    return true;
  };
  const unavailable = vi ? 'Không thể xác nhận. Hãy liên hệ riêng với điều hành viên.'
    : 'Unable to confirm. Please contact a moderator privately.';
  if (guildId !== guild || interaction.guild?.id !== guild || config.guildId !== guild ||
      config.moderatorId !== moderator || client?.user?.id !== bot || !snowflake(user?.id) || user.bot) {
    return reply(vi ? 'Chỉ dành cho thành viên Meme Duel.' : 'For Meme Duel members only.');
  }
  const report = commandName === 'report';
  let content;
  if (report) {
    content = reportBody(interaction);
    if (!content) return reply(vi ? 'Ghi lý do từ 3 đến 500 ký tự. Chọn một kênh hoặc dán một liên kết Discord của máy chủ này.'
      : 'Enter a reason (3–500 characters). Use either a channel or a Discord link from this server.');
    const now = Date.now();
    for (const [id, expiry] of cooldown) if (expiry <= now) cooldown.delete(id);
    const wait = Math.max(next, cooldown.get(user.id) ?? 0) - now;
    if (sending || wait > 0) {
      const seconds = Math.max(1, Math.ceil(wait / 1000));
      return reply(vi ? 'Thử lại sau ' + seconds + ' giây.' : 'Try again in ' + seconds + ' seconds.');
    }
    sending = true;
    next = now + 5000;
  }

  const rest = client.rest;
  let result, deferred = false;
  try {
    await interaction.deferReply(privateFlags);
    deferred = true;
    const server = await rest.get(Routes.guild(guild));
    if (server.id !== guild || !snowflake(server.owner_id)) throw Error('Unexpected guild');
    if (!report) {
      if (user.id !== server.owner_id) {
        const role = server.roles.find(r => r.id === moderator && r.managed === false);
        if (!role || !(await memberRoles(rest, user.id)).includes(moderator)) {
          return finish(vi ? 'Chỉ chủ máy chủ và Moderator được dùng lệnh này.' : 'Only the server owner and Moderators can use this command.');
        }
      }
      result = checklist(vi, await inbox(rest, server).catch(() => false));
    } else if (await inbox(rest, server)) {
      // Do not re-send after an ambiguous delivery error or a failed acknowledgement.
      cooldown.set(user.id, Date.now() + 120_000);
      const receipt = await rest.post(Routes.channelMessages(alerts), { body: {
        content, allowed_mentions: quiet, flags: MessageFlags.SuppressEmbeds,
        nonce: interaction.id, enforce_nonce: true,
      } });
      if (receipt?.channel_id !== alerts || !snowflake(receipt.id)) throw Error('Unconfirmed delivery');
      result = vi ? 'Đã chuyển riêng cho điều hành viên. Mã báo cáo ' + receipt.id
        : 'Sent privately to moderators. Report ID ' + receipt.id;
    } else result = unavailable;
  } catch {
    if (!deferred) return true;
    result = unavailable;
  } finally {
    if (report) sending = false;
  }
  return finish(result);
}
