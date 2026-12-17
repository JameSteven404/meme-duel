import { MessageFlags } from 'discord.js';
import config from './server.json' with { type: 'json' };

const { channels: c, startId, rulesId, languages } = config;
const languageIds = languages.map(l => l.channel);
const chatIds = new Set([c.general, c.playtest, ...languageIds]);
const readOnly = [startId, rulesId, c.announcements, c.releases, c.githubUpdates];
const feedback = [c.bugs, c.cards, c.sourcesAndText, c.dev];
const featuredChats = [c.general, c.playtest, ...languages.filter(l => ['en', 'vi'].includes(l.locale)).map(l => l.channel)];
const link = id => '<#' + id + '>';
const links = ids => ids.map(link).join(' · ');
const home = 'https://jamesteven404.github.io/meme-duel/';
const repo = 'https://github.com/JameSteven404/meme-duel';

export const isSocialChat = id => chatIds.has(id);
export function chatHint(vi) {
  const chats = links([c.general, c.playtest]);
  return vi ? `Dùng **/duel** và **/poll** tại ${chats} hoặc kênh ngôn ngữ trong **/server**.`
    : `Use **/duel** and **/poll** in ${chats} or a language chat listed in **/server**.`;
}

function safety(vi) {
  return vi ? 'Che IP, mã phòng và thông tin cá nhân cả trong ảnh và log. Không chia sẻ mật khẩu hay token.'
    : 'Hide IPs, room codes and personal details, including in screenshots and logs. Never share passwords or tokens.';
}

function rules(vi) {
  return [
    (vi ? '**Nội quy đầy đủ**' : '**Full community rules**') + ' · ' + link(rulesId),
    vi ? 'Tôn trọng nhau. Góp ý về nước đi, tránh công kích người chơi. Không spam, quấy rối hay gọi hàng loạt.'
      : 'Respect each other. Discuss the play without attacking the player. No spam, harassment or mass mentions.',
    safety(vi),
    vi ? 'Chỉ gửi lời mời LAN riêng cho người quen cùng mạng. Tải game từ ' + link(c.releases) + '.'
      : 'Share LAN invites privately with trusted players on your network. Download from ' + link(c.releases) + '.',
    vi ? 'Dùng **/report** báo riêng cho điều hành viên. Đính kèm liên kết tin nhắn. Bot gửi kèm ID của bạn.'
      : 'Use **/report** to send a moderator a message link privately. Your Discord ID is included.',
  ].join('\n');
}

function directory(vi) {
  return [
    (vi ? '**Chỉ đọc**' : '**Read only**') + ' · ' + links(readOnly),
    vi ? `**Trò chuyện** · ${link(c.general)} hỏi luật · ${link(c.playtest)} thử LAN`
      : `**Chat** · ${link(c.general)} game questions · ${link(c.playtest)} LAN tests`,
    (vi ? '**Kênh ngôn ngữ**' : '**Language chats**') + ' · ' + links(languageIds),
    vi ? `**Góp ý đúng chủ đề** · ${link(c.bugs)} báo lỗi · ${link(c.cards)} ý tưởng lá bài`
      : `**Feedback chats** · ${link(c.bugs)} bugs · ${link(c.cards)} card ideas`,
    vi ? `${link(c.sourcesAndText)} nguồn và bản dịch · ${link(c.dev)} phát triển`
      : `${link(c.sourcesAndText)} sources and translations · ${link(c.dev)} development`,
    chatHint(vi),
    vi ? 'Thiếu kênh? Mở **Kênh & Vai trò** trong Discord. Dùng **/roles** để đổi vai trò.'
      : 'Missing a chat? Open **Channels & Roles** in Discord. Use **/roles** to change roles.',
    safety(vi),
    `[Game & Studio](${home}) · [GitHub Issues](${repo}/issues)`,
  ].join('\n');
}

function where(vi, id) {
  let status = vi ? 'Kênh này không hỗ trợ đăng qua bot.' : 'Bot posts are unavailable here.';
  if (readOnly.includes(id)) status = vi ? 'Kênh này chỉ đọc.' : 'This channel is read only.';
  if (feedback.includes(id)) status = vi ? 'Gửi góp ý tại đây bằng tin nhắn thường.' : 'Post feedback here as a regular message.';
  if (isSocialChat(id)) status = vi ? 'Đây là kênh chat. Bạn có thể dùng lệnh công khai nếu có quyền gửi.'
    : 'This is a chat. You can use public commands here with the required permissions.';
  return [status, chatHint(vi), safety(vi)].join('\n');
}

function help(vi) {
  return [
    (vi ? '**Bắt đầu · Chỉ đọc**' : '**Start here · Read only**') + ' · ' + links(readOnly),
    vi ? '**Chỉ bạn thấy**' : '**Only you can see these replies**',
    vi ? '**/roles** chọn ngôn ngữ và vai trò · **/rules** nội quy · **/server** danh sách kênh · **/where** hỏi chỗ chat'
      : '**/roles** languages and roles · **/rules** community rules · **/server** channel list · **/where** chat access',
    vi ? '**/card** Q15 tra lá bài · **/deck** meo xem bộ mẫu' : '**/card** Q15 looks up a card · **/deck** meo shows a preset deck',
    vi ? '**/report** báo riêng vi phạm cho điều hành viên, kèm ID người gửi.' : '**/report** sends staff a private report with your ID.',
    vi ? '**TempVoice** · Vào ➕ Creator Channel để tạo phòng tạm. Dùng **/voice** để chỉnh phòng.'
      : '**TempVoice** · Join ➕ Creator Channel for a temporary room. Use **/voice** to manage it.',
    vi ? '**Jockie Music** · Vào Music Lounge. Gõ **m!play tên bài**, **m!skip** hoặc **m!leave** trong chat của phòng.'
      : '**Jockie Music** · Join Music Lounge. Type **m!play track name**, **m!skip** or **m!leave** in its chat.',
    vi ? '**Đăng công khai**' : '**Public posts**',
    chatHint(vi),
    vi ? 'Tìm bạn cùng mạng LAN và cùng phiên bản game, hoặc mở bình chọn có 2–4 đáp án nếu có quyền.'
      : 'Find someone on the same LAN and game version, or start a poll with 2–4 choices if permitted.',
    safety(vi),
  ].join('\n');
}

const roleButton = { type: 2, style: 1, custom_id: 'md:roles:v1', label: 'Languages & roles · Ngôn ngữ và vai trò' };
const pages = { help, server: directory, rules, where };
export const commands = [
  ['help', 'Quick start and commands', 'Hướng dẫn nhanh và các lệnh'],
  ['server', 'Find chats, downloads and contributor links', 'Tìm kênh chat, bản tải và nơi đóng góp'],
  ['rules', 'Community rules and LAN safety', 'Nội quy cộng đồng và an toàn khi chơi LAN'],
  ['where', 'Check where you can chat or post a poll or duel', 'Xem nơi trò chuyện, bình chọn và tìm đối thủ'],
].map(([name, description, vi]) => ({
  name, description, description_localizations: { vi },
  options: [{ type: 3, name: 'language', description: 'Guide language', description_localizations: { vi: 'Ngôn ngữ hướng dẫn' },
    choices: [{ name: 'English', value: 'en' }, { name: 'Tiếng Việt', value: 'vi' }] }],
}));

export async function handle(interaction) {
  const { guildId, user, commandName, channelId } = interaction;
  if (!Object.hasOwn(pages, commandName) || guildId !== config.guildId || !user?.id || user.bot) return false;
  const vi = (interaction.options.getString('language') ?? interaction.locale) === 'vi';
  await interaction.reply({
    content: pages[commandName](vi, channelId), flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] },
    components: commandName === 'help' ? [{ type: 1, components: [roleButton] }] : [],
  });
  return true;
}

export const welcome = {
  embeds: [{
    color: 0x58efc4, title: 'Welcome to Meme Duel · Chào mừng bạn đến với Meme Duel',
    description: 'Choose your languages and roles below. Change them anytime with **/roles**.\nChọn ngôn ngữ và vai trò bên dưới. Dùng **/roles** để đổi bất cứ lúc nào.',
    fields: [
      { name: 'Read only · Chỉ đọc', value: links(readOnly) },
      { name: 'Voice · Phòng thoại', value: '<#1583035842245689438> TempVoice · Tạo phòng tạm\n<#1583035843478822994> Room controls · Điều khiển phòng\n<#1583031676081143899> Jockie Music · **m!play**' },
      { name: 'Chat · Trò chuyện', value: links(featuredChats)
        + '\n**/server** · All channels · Tất cả các kênh' },
      { name: 'Play fair · Chơi đẹp', value: 'Be kind. No spam or mass mentions. · Tôn trọng nhau. Không spam hay gọi hàng loạt.\n' + safety(false) + '\n' + safety(true) },
      { name: 'Private help · Hướng dẫn riêng', value: '**/help** · **/rules** · **/where** · **/card** Q15 · **/deck** meo\n**/report** → Staff only · Báo riêng cho điều hành viên' },
      { name: 'Public posts · Đăng công khai', value: chatHint(false) + '\n' + chatHint(true) },
    ],
  }],
  components: [{ type: 1, components: [
    roleButton,
    { type: 2, style: 5, url: home, label: 'Play · Chơi' },
    { type: 2, style: 5, url: repo, label: 'GitHub' },
  ] }], allowedMentions: { parse: [] },
};
