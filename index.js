/*
 * ===================================================================
 * بوت برودكاست التحكم v1.6.1 — Production Build
 * ===================================================================
 * 
 * حقوق النشر © 2026 Ahmed Amine(2.7m)
 * ديسكورد: https://discord.com/users/580414690472230962
 * https://discord.gg/x2QqPMP9WB
 * 
 * ===================================================================
 */

// ================================================================
// 1. استيراد المكتبات
// ================================================================
require('dotenv').config(); // [FIX-1] تحميل .env

const db = require('pro.db');
const fs = require('fs');
const path = require('path');
const chalk = require('chalk');

const {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    ButtonBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    PermissionFlagsBits,
    ButtonStyle,
    ActivityType,
    PresenceUpdateStatus,
    DiscordAPIError,
    ChannelType   // [FIX-7]
} = require('discord.js');

// ================================================================
// 2. الشعار
// ================================================================
console.log(chalk.cyan(`
╔═══════════════════════════════════════════════════════════════════════════════╗
║                                                                               ║
║   ██████╗ ██████╗  █████╗  ██████╗ ██████╗  ██████╗ █████╗ ███████╗████████╗  ║
║   ██╔══██╗██╔══██╗██╔══██╗██╔════╝██╔═══██╗██╔════╝██╔══██╗██╔════╝╚══██╔══╝  ║
║   ██████╔╝██████╔╝███████║██║     ██║   ██║██║     ███████║███████╗   ██║     ║
║   ██╔══██╗██╔══██║██╔══██║██║     ██║   ██║██║     ██╔══██║██║     ██║   ██║     ║
║   ██████╔╝██║  ██║██║  ██║╚██████╗╚██████╔╝╚██████╗██║  ██║███████║   ██║     ║
║   ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝ ╚══════╝   ╚═╝     ║
║                                                                               ║
║            BroadCast Controle                                                 ║
║            Advanced Multi-Bot Smart Broadcast System                          ║
║                        Version V1.6.1                                         ║
║                                                                               ║
║   © 2024 Ahmed Amine(2.7m)                                                    ║
║   https://discord.com/users/580414690472230962                                ║
║   https://discord.gg/x2QqPMP9WB                                               ║
║                                                                               ║
╚═══════════════════════════════════════════════════════════════════════════════╝
`));

// ================================================================
// 3. التحقق من BOT_TOKEN وتحميل الإعدادات [FIX-1]
// ================================================================
const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) {
    console.error(chalk.red('✗ BOT_TOKEN not found in .env file'));
    console.log(chalk.yellow('→ Create .env file and add: BOT_TOKEN=Your_Token_Here'));
    process.exit(1);
}

let config;
try {
    config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));

    // التحقق من القيم الضرورية
    if (!config.owner?.id || config.owner.id === 'YOUR_OWNER_ID_HERE') {
        console.error(chalk.red('✗ Please set owner.id in config.json'));
        process.exit(1);
    }
    if (!config.guild?.id || config.guild.id === 'YOUR_GUILD_ID_HERE') {
        console.error(chalk.red('✗ Please set guild.id in config.json'));
        process.exit(1);
    }
    console.log(chalk.green('✓ Configuration loaded'));
} catch (error) {
    console.error(chalk.red('✗ Error loading config.json:'), error.message);
    process.exit(1);
}

// ================================================================
// 4. الثوابت
// ================================================================
const MSG = {
    noPermission:           '**عذراً، لا تملك الصلاحيات الكافية**',
    noTokens:               '**لا توجد توكنات بوتات مساعدة في هذا السيرفر**',
    broadcastCancelled:     '**✓ تم إلغاء عملية البرودكاست**',
    broadcastComplete:      '**✓ اكتملت عملية البرودكاست!**',
    adminOnly:              '**هذا الأمر متاح فقط للمشرفين (Administrator)**',
    ownerOnly:              '**هذا الأمر متاح فقط لمالك البوت**',
    mainBotCannotSend:      '**لا يمكن إضافة توكن البوت الرئيسي — هو المنظّم فقط**',
    broadcastAlreadyRunning:'**يوجد برودكاست قيد التشغيل، انتظر حتى ينتهي**',
    noMembers:              '**لم يتم العثور على أعضاء مستهدفين**',
    messageTooLong:         '**الرسالة تتجاوز 2000 حرف**'
};

const COLORS = {
    primary: '#2f3136',
    success: '#00ff00',
    error:   '#ff0000',
    warning: '#ffff00',
    info:    '#00ffff'
};

const BCAST = {
    minDelay:              4000,
    maxDelay:              8000,
    batchSize:             15,
    batchRestMin:          20000,
    batchRestMax:          30000,
    safetyErrorThreshold:  5,
    safetyRestDuration:    45000,
    membersPerBot:         500,
    panelUpdateInterval:   5000,
    healthCheckInterval:   1800000
};

// ================================================================
// 5. دوال قاعدة البيانات الآمنة
// ================================================================
function safeDelete(key) {
    try { if (db.has(key)) { db.delete(key); return true; } } catch (e) { /* ignore */ }
    return false;
}
function safeGet(key, def = null) {
    try { const v = db.get(key); return (v !== undefined && v !== null) ? v : def; } catch { return def; }
}
function safeSet(key, value) {
    try { db.set(key, value); return true; } catch (e) { console.error(chalk.red(`✗ DB set error [${key}]:`), e.message); return false; }
}

// ================================================================
// 6. دوال مساعدة
// ================================================================
const delay = ms => new Promise(r => setTimeout(r, ms));
const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const formatNumber = n => n.toLocaleString('en-US');
const truncateToken = t => (!t || t.length < 10) ? '***' : `${t.substring(0,6)}...${t.substring(t.length-4)}`;

function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function formatDuration(ms) {
    const s = Math.floor(ms / 1000), m = Math.floor(s / 60), h = Math.floor(m / 60);
    if (h > 0) return `${h}س ${m % 60}د ${s % 60}ث`;
    if (m > 0) return `${m}د ${s % 60}ث`;
    return `${s}ث`;
}

// ================================================================
// 7. Embed Builders
// ================================================================
function createSuccessEmbed(desc) {
    return new EmbedBuilder().setDescription(`✅ ${desc}`).setColor(COLORS.success).setTimestamp();
}
function createErrorEmbed(desc) {
    return new EmbedBuilder().setDescription(`❌ ${desc}`).setColor(COLORS.error).setTimestamp();
}
function createWarningEmbed(desc) {
    return new EmbedBuilder().setDescription(`⚠️ ${desc}`).setColor(COLORS.warning).setTimestamp();
}
function createInfoEmbed(title, desc) {
    return new EmbedBuilder()
        .setTitle(title).setDescription(desc).setColor(COLORS.primary).setTimestamp()
        .setFooter({ text: `${config.owner.name} © ${new Date().getFullYear()}`, iconURL: global.mainClient?.user?.displayAvatarURL() });
}

function createBroadcastPanelEmbed(stats) {
    const elapsed = Date.now() - stats.startTime;
    const total = stats.totalSent + stats.totalFailed + stats.totalSkipped;
    const rate = total > 0 ? ((stats.totalSent / total) * 100).toFixed(1) : '0.0';

    let desc = [
        `**📊 الإحصائيات**`,
        `├ 👥 المستهدفون: **${formatNumber(stats.totalMembers)}**`,
        `├ ✅ مُرسل: **${formatNumber(stats.totalSent)}**`,
        `├ ❌ فشل: **${formatNumber(stats.totalFailed)}**`,
        `├ ⏭ خاص مغلق: **${formatNumber(stats.totalSkipped)}**`,
        `├ 📈 النجاح: **${rate}%**`,
        `├ ⏱ الوقت: **${formatDuration(elapsed)}**`,
        `└ 📋 الطابور: **${formatNumber(stats.queue.length)}**`,
        ``,
        `**🤖 البوتات المساعدة:**`
    ].join('\n');

    for (const b of stats.bots) {
        desc += `\n${b.status} **${b.tag}** — ${formatNumber(b.sent)} ✅ | ${formatNumber(b.failed)} ❌ | ${formatNumber(b.skipped)} ⏭`;
    }

    return new EmbedBuilder().setTitle('📢 لوحة تحكم البرودكاست').setDescription(desc).setColor(COLORS.info).setTimestamp();
}

function createFinalSummaryEmbed(stats) {
    const elapsed = Date.now() - stats.startTime;
    const total = stats.totalSent + stats.totalFailed + stats.totalSkipped;
    const rate = total > 0 ? ((stats.totalSent / total) * 100).toFixed(1) : '0.0';
    const color = parseFloat(rate) >= 80 ? COLORS.success : (parseFloat(rate) >= 50 ? COLORS.warning : COLORS.error);

    const desc = [
        `✅ **${MSG.broadcastComplete}**`,
        ``,
        `**📊 النتيجة النهائية:**`,
        `├ 👥 المستهدفون: **${formatNumber(stats.totalMembers)}**`,
        `├ ✅ نجح: **${formatNumber(stats.totalSent)}**`,
        `├ ❌ فشل: **${formatNumber(stats.totalFailed)}**`,
        `├ ⏭ خاص مغلق: **${formatNumber(stats.totalSkipped)}**`,
        `├ 📈 النجاح: **${rate}%**`,
        `└ ⏱ المدة: **${formatDuration(elapsed)}**`
    ].join('\n');

    return new EmbedBuilder().setTitle('📊 تقرير البرودكاست النهائي').setDescription(desc).setColor(color).setTimestamp();
}

// ================================================================
// 8. BotPool — مدير البوتات المساعدة
// ================================================================
class BotPool {
    constructor() {
        this.bots = new Map(); // token → botInfo
        this.initialized = false;
    }

    async initialize() {
        console.log(chalk.blue('→ Initializing helper bots...'));
        await delay(3000);
        this.initialized = true;

        const allData = db.fetchAll();
        if (!allData || typeof allData !== 'object') return;

        const processed = new Set();
        let ok = 0, fail = 0;

        for (const key of Object.keys(allData)) {
            if (!key.startsWith('tokens_')) continue;
            const guildId = key.replace('tokens_', '');
            const tokens = allData[key];
            if (!Array.isArray(tokens)) continue;

            for (const token of tokens) {
                if (processed.has(token)) continue;
                processed.add(token);
                await delay(2000);
                const r = await this.addBot(token, guildId);
                if (r.success) { ok++; console.log(chalk.green(`  ✓ ${r.tag}`)); }
                else           { fail++; console.log(chalk.red(`  ✗ ${truncateToken(token)}`)); }
            }
        }
        console.log(chalk.green(`✓ ${ok} bot(s) active` + (fail ? ` | ${fail} failed` : '')));
    }

    async activatePendingBots(guildId) {
        const tokens = safeGet(`tokens_${guildId}`, []);
        let count = 0;
        for (const token of tokens) {
            if (this.bots.has(token)) continue;
            await delay(2000);
            const r = await this.addBot(token, guildId);
            if (r.success) count++;
        }
        return count;
    }

    async addBot(token, guildId) {
        if (this.bots.has(token)) return { success: true, tag: this.bots.get(token).tag, alreadyExists: true };
        if (token === BOT_TOKEN) return { success: false, error: 'main_bot_token' }; // [FIX-1]

        try {
            const client = new Client({
                intents: [
                    GatewayIntentBits.Guilds,
                    GatewayIntentBits.GuildMembers,
                    GatewayIntentBits.GuildPresences,
                    GatewayIntentBits.DirectMessages
                ]
            });

            await client.login(token);
            client.user.setStatus(PresenceUpdateStatus.Idle);

            const info = {
                client, guildId,
                tag:          client.user.tag,
                id:           client.user.id,
                username:     client.user.username,
                discriminator:client.user.discriminator,
                status:       'online',
                addedAt:      Date.now()
            };
            this.bots.set(token, info);

            client.on('disconnect', () => { info.status = 'disconnected'; });
            client.on('ready', ()    => { info.status = 'online'; });

            return { success: true, tag: client.user.tag, id: client.user.id };
        } catch (err) {
            return { success: false, error: err.message };
        }
    }

    async removeBot(token) {
        const entry = this.bots.get(token);
        if (!entry) return { success: false, error: 'غير موجود' };
        try { entry.client.destroy(); } catch { /* ignore */ }
        this.bots.delete(token);
        console.log(chalk.yellow(`→ Bot removed: ${entry.tag}`));
        return { success: true, tag: entry.tag };
    }

    // [FIX-5] البحث بالـ bot ID
    getTokenById(botId) {
        for (const [token, entry] of this.bots) {
            if (entry.id === botId) return token;
        }
        return null;
    }

    getActiveBots() {
        return [...this.bots.values()]
            .filter(e => e.status === 'online')
            .map(e => ({ ...e }));
    }

    getBot(token) { return this.bots.get(token) || null; }
    getCount()    { return this.bots.size; }

    async healthCheck() {
        console.log(chalk.blue('→ Periodic bot health check...'));
        let restored = 0;
        for (const [token, entry] of this.bots) {
            try {
                if (!entry.client?.ws || entry.client.ws.ping <= 0) {
                    try { entry.client.destroy(); } catch { /* ignore */ }
                    const c = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildPresences, GatewayIntentBits.DirectMessages] });
                    await c.login(token);
                    c.user.setStatus(PresenceUpdateStatus.Idle);
                    entry.client = c; entry.status = 'online'; restored++;
                }
            } catch { entry.status = 'offline'; }
        }
        console.log(chalk.green(`✓ Health check complete — ${this.getActiveBots().length}/${this.getCount()} active` + (restored ? ` (${restored} restored)` : '')));
    }

    async destroyAll() {
        for (const [, entry] of this.bots) {
            try { entry.client.destroy(); } catch { /* ignore */ }
        }
        this.bots.clear();
        console.log(chalk.yellow('→ All bot connections closed'));
    }
}

// ================================================================
// 9. البوت الرئيسي والحالة العامة
// ================================================================
const mainClient = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildPresences,
        GatewayIntentBits.DirectMessages
    ]
});

global.mainClient = mainClient;
const botPool = new BotPool();

const broadcastState = {
    isRunning:    false,
    queue:        [],
    totalSent:    0,
    totalFailed:  0,
    totalSkipped: 0,
    totalMembers: 0,
    startTime:    null,
    bots:         [],
    controlMsg:   null,
    channel:      null,
    updater:      null,
    guildId:      null
};

function isBroadcasting()    { return broadcastState.isRunning; }
function acquireLock()        { if (broadcastState.isRunning) return false; broadcastState.isRunning = true; return true; }
function releaseLock() {
    broadcastState.isRunning = false;
    broadcastState.queue = []; broadcastState.totalSent = 0; broadcastState.totalFailed = 0;
    broadcastState.totalSkipped = 0; broadcastState.totalMembers = 0; broadcastState.startTime = null;
    broadcastState.bots = []; broadcastState.controlMsg = null; broadcastState.channel = null; broadcastState.guildId = null;
    if (broadcastState.updater) { clearInterval(broadcastState.updater); broadcastState.updater = null; }
}

// ================================================================
// 10. معالجة الأخطاء العامة
// ================================================================
process.on('uncaughtException',    e => console.error(chalk.red('🚨 Uncaught:'), e));
process.on('unhandledRejection',   e => {
    if (e instanceof DiscordAPIError) console.error(chalk.red(`🚨 Discord API [${e.code}]:`), e.message);
    else console.error(chalk.red('🚨 Rejection:'), e);
});

// ================================================================
// 11. جلب الأعضاء
// ================================================================
let memberFetchLock = false;

async function fetchMembersWithRetry(guild, maxRetries = 6) {
    let lastError;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        while (memberFetchLock) await delay(2500);
        memberFetchLock = true;
        try {
            console.log(chalk.blue(`→ Fetching members (${attempt}/${maxRetries})...`));
            await guild.members.fetch();
            console.log(chalk.green(`✓ Members fetched`));
            return;
        } catch (err) {
            lastError = err;
            const msg = err.message || '';
            const retryMatch = msg.match(/Retry after (\d+(?:\.\d+)?)/i);

            if (retryMatch) {
                const wait = Math.min(parseFloat(retryMatch[1]) * 1000 * attempt + 3000, 90000);
                console.log(chalk.yellow(`→ Rate limit, waiting ${(wait/1000).toFixed(0)}s`));
                await delay(wait);
            } else if (err.code === 429 || err.status === 429) {
                const wait = Math.min((err.retryAfter || 10) * 1000 * attempt, 60000);
                await delay(wait);
            } else if (msg.includes('rate limited') || msg.includes('opcode 8')) {
                await delay(Math.min(15000 * attempt, 60000));
            } else {
                throw err;
            }
        } finally {
            memberFetchLock = false;
        }
    }
    throw lastError;
}

async function getBroadcastMembers(guildId, onlineOnly = false) {
    let guild = mainClient.guilds.cache.get(guildId);
    if (!guild) {
        for (const bot of botPool.getActiveBots()) {
            guild = bot.client.guilds.cache.get(guildId);
            if (guild) break;
        }
        if (!guild) throw new Error('البوت غير موجود في السيرفر');
    }

    if (guild.members.cache.size < guild.memberCount) {
        await fetchMembersWithRetry(guild);
    }

    const filter = onlineOnly
        ? m => !m.user.bot && m.presence && ['online','idle','dnd'].includes(m.presence.status)
        : m => !m.user.bot;

    return [...guild.members.cache.filter(filter).values()];
}

// ================================================================
// 12. محرك البث
// ================================================================
async function runWorker(client, message, workerIdx) {
    let sent = 0, failed = 0, skipped = 0, errStreak = 0;

    while (broadcastState.queue.length > 0 && broadcastState.isRunning) {
        const member = broadcastState.queue.shift();
        if (!member) continue;

        try {
            const user = await client.users.fetch(member.id);
            await user.send(`<@${member.id}> ${message}`);
            sent++;
            errStreak = 0;
            broadcastState.totalSent++;
            if (broadcastState.bots[workerIdx]) {
                broadcastState.bots[workerIdx].sent = sent;
                broadcastState.bots[workerIdx].status = '🟢 نشط';
            }

            // استراحة كل batchSize رسالة
            if (sent % BCAST.batchSize === 0) {
                if (broadcastState.bots[workerIdx]) broadcastState.bots[workerIdx].status = '🟡 استراحة';
                await delay(randomBetween(BCAST.batchRestMin, BCAST.batchRestMax));
                if (broadcastState.bots[workerIdx]) broadcastState.bots[workerIdx].status = '🟢 نشط';
            }

            await delay(randomBetween(BCAST.minDelay, BCAST.maxDelay));

        } catch (err) {
            const code = err.code || err.status;

            if (code === 50007 || code === 0) {
                // خاص مغلق
                skipped++; broadcastState.totalSkipped++; errStreak = 0;
            } else if (code === 429) {
                // Rate limit — ضع العضو مرة أخرى في الطابور
                const wait = err.retryAfter ? err.retryAfter * 1000 : 10000;
                if (broadcastState.bots[workerIdx]) broadcastState.bots[workerIdx].status = '🟡 Rate Limit';
                await delay(wait);
                broadcastState.queue.unshift(member);
                if (broadcastState.bots[workerIdx]) broadcastState.bots[workerIdx].status = '🟢 نشط';
                continue;
            } else if (code === 10013) {
                // مستخدم غير موجود
                failed++; broadcastState.totalFailed++;
            } else if (code === 50001 || code === 50013) {
                // البوت محظور من السيرفر
                failed++; broadcastState.totalFailed++;
                if (broadcastState.bots[workerIdx]) broadcastState.bots[workerIdx].status = '🔴 محظور';
                console.log(chalk.red(`✗ ${client.user?.tag} banned, stopping worker`));
                break;
            } else {
                failed++; broadcastState.totalFailed++; errStreak++;
            }

            if (broadcastState.bots[workerIdx]) {
                broadcastState.bots[workerIdx].failed = failed;
                broadcastState.bots[workerIdx].skipped = skipped;
            }

            // وضع الأمان عند تراكم الأخطاء
            if (errStreak >= BCAST.safetyErrorThreshold) {
                if (broadcastState.bots[workerIdx]) broadcastState.bots[workerIdx].status = '🔴 وضع الأمان';
                await delay(BCAST.safetyRestDuration);
                errStreak = 0;
                if (broadcastState.bots[workerIdx]) broadcastState.bots[workerIdx].status = '🟢 نشط';
            }
        }
    }

    if (broadcastState.bots[workerIdx]) {
        const s = broadcastState.bots[workerIdx].status;
        if (s !== '🔴 محظور') broadcastState.bots[workerIdx].status = '💤 منتهي';
    }

    return { sent, failed, skipped };
}

async function updateControlPanel() {
    if (!broadcastState.controlMsg) return;
    try {
        await broadcastState.controlMsg.edit({
            embeds: [createBroadcastPanelEmbed({ ...broadcastState })],
            components: [buildStopBroadcastRow(broadcastState.guildId)] // [FIX-8] الزر يبقى حتى النهاية
        });
    } catch { if (broadcastState.updater) clearInterval(broadcastState.updater); }
}

// [FIX-8] بناء صف زر الإيقاف
function buildStopBroadcastRow(guildId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`stop_broadcast_${guildId}`)
            .setLabel('⏹ إيقاف البرودكاست')
            .setStyle(ButtonStyle.Danger)
    );
}

async function startBroadcastExecution(guildId, msgContent, onlineOnly = false, ctx) {
    if (!acquireLock()) {
        return sendReply(ctx, { embeds: [createErrorEmbed(MSG.broadcastAlreadyRunning)] });
    }

    try {
        let activeBots = botPool.getActiveBots();
        if (activeBots.length === 0) {
            const activated = await botPool.activatePendingBots(guildId);
            if (activated > 0) activeBots = botPool.getActiveBots();
        }
        if (activeBots.length === 0) {
            await sendReply(ctx, { embeds: [createErrorEmbed('**لا توجد بوتات مساعدة نشطة**\nاستخدم `+set-tokens` لإضافة توكنات')] });
            releaseLock(); return;
        }

        let members;
        try { members = await getBroadcastMembers(guildId, onlineOnly); }
        catch (err) {
            await sendReply(ctx, { embeds: [createErrorEmbed(`⚠️ **خطأ في جلب الأعضاء:**\n${err.message}`)] });
            releaseLock(); return;
        }

        if (members.length === 0) {
            await sendReply(ctx, { embeds: [createWarningEmbed(MSG.noMembers)] });
            releaseLock(); return;
        }

        const recommended = Math.ceil(members.length / BCAST.membersPerBot);
        if (activeBots.length < recommended) {
            await sendReply(ctx, { embeds: [createWarningEmbed(
                `**تنبيه: عدد البوتات غير كافٍ**\n\n` +
                `👥 الأعضاء: **${formatNumber(members.length)}**\n` +
                `🤖 موصى به: **${recommended}** بوت\n` +
                `✅ متاح: **${activeBots.length}** بوت\n\n` +
                `سيتم المتابعة لكن قد تكون البوتات أبطأ`
            )] });
        }

        broadcastState.queue       = shuffleArray(members);
        broadcastState.totalMembers= broadcastState.queue.length;
        broadcastState.totalSent   = 0; broadcastState.totalFailed = 0; broadcastState.totalSkipped = 0;
        broadcastState.startTime   = Date.now();
        broadcastState.guildId     = guildId;

        const channel = ctx.channel || await ctx.author?.createDM();
        broadcastState.channel = channel;

        broadcastState.bots = activeBots.map(b => ({ tag: b.tag, id: b.id, sent: 0, failed: 0, skipped: 0, status: '🟢 نشط' }));

        const initialEmbed = createBroadcastPanelEmbed({ ...broadcastState });

        // [FIX-8] أرسل مع زر الإيقاف
        broadcastState.controlMsg = await channel.send({
            embeds: [initialEmbed],
            components: [buildStopBroadcastRow(guildId)]
        });

        console.log(chalk.blue(`→ Starting broadcast for ${broadcastState.totalMembers} members with ${activeBots.length} bots`));

        broadcastState.updater = setInterval(updateControlPanel, BCAST.panelUpdateInterval);

        await Promise.all(activeBots.map((bot, i) => runWorker(bot.client, msgContent, i)));

        clearInterval(broadcastState.updater); broadcastState.updater = null;

        // أرسل التقرير النهائي بدون زر الإيقاف
        await broadcastState.controlMsg.edit({ embeds: [createFinalSummaryEmbed({ ...broadcastState })], components: [] });

        console.log(chalk.green(`✓ Broadcast complete — ✅${broadcastState.totalSent} ❌${broadcastState.totalFailed} ⏭${broadcastState.totalSkipped}`));

    } catch (err) {
        console.error(chalk.red('✗ Broadcast engine error:'), err.message);
        try {
            const errEmbed = createErrorEmbed(`حدث خطأ غير متوقع:\n${err.message}`);
            if (broadcastState.controlMsg)  await broadcastState.controlMsg.edit({ embeds: [errEmbed], components: [] });
            else if (broadcastState.channel) await broadcastState.channel.send({ embeds: [errEmbed] });
        } catch { /* ignore */ }
    } finally {
        safeDelete(`broadcast_message_${guildId}`);       safeDelete(`broadcast_type_${guildId}`);
        safeDelete(`broadcast_tokens_${guildId}`);        safeDelete(`broadcast_reply_${guildId}`);
        safeDelete(`online_broadcast_message_${guildId}`);safeDelete(`online_broadcast_type_${guildId}`);
        safeDelete(`online_broadcast_tokens_${guildId}`); safeDelete(`online_broadcast_reply_${guildId}`);
        releaseLock();
    }
}

// ================================================================
// 13. دوال الرد
// ================================================================
function isInteraction(o) {
    return o && (typeof o.isButton === 'function' || typeof o.isStringSelectMenu === 'function');
}
async function sendReply(ctx, opts) {
    try {
        if (isInteraction(ctx)) {
            if (ctx.deferred || ctx.replied) return ctx.editReply(opts);
            return ctx.reply(opts);
        }
        return ctx.reply(opts);
    } catch { try { return ctx.channel?.send(opts); } catch { /* ignore */ } }
}

// ================================================================
// 14. التحقق من الصلاحيات
// ================================================================
function checkOwner(message) {
    // [PATCH] من عنده Administrator داخل السيرفر يمر أيضاً — في الـ DM لا يوجد member فيبقى الـ Owner فقط
    const member = message.member || message.guild?.members?.cache?.get(message.author?.id);
    if (member?.permissions.has(PermissionFlagsBits.Administrator)) return true;

    if (message.author.id !== config.owner.id) {
        message.reply({ embeds: [createErrorEmbed(MSG.ownerOnly)] });
        return false;
    }
    return true;
}
function checkAdmin(message) {
    if (!message.member?.permissions.has(PermissionFlagsBits.Administrator)) {
        message.reply({ embeds: [createErrorEmbed(MSG.adminOnly)] });
        return false;
    }
    return true;
}

// ================================================================
// 15. إدارة التوكنات
// ================================================================
async function handleSetTokens(message, tokens) {
    if (!checkOwner(message)) return;
    if (tokens.length === 0) return message.reply({ embeds: [createErrorEmbed('يرجى إدخال التوكنات')] });

    const guildId = message.guild.id;

    // [FIX-1] استخدم BOT_TOKEN للمقارنة
    const validTokens = tokens.filter(t => {
        if (t === BOT_TOKEN) {
            message.channel.send({ embeds: [createErrorEmbed(MSG.mainBotCannotSend)] });
            return false;
        }
        return t.trim() !== '';
    });

    if (!validTokens.length) return message.reply({ embeds: [createErrorEmbed('جميع التوكنات غير صالحة')] });

    let existing = safeGet(`tokens_${guildId}`, []);
    validTokens.forEach(t => { if (!existing.includes(t)) existing.push(t); });
    safeSet(`tokens_${guildId}`, existing);

    const procMsg = await message.reply({ embeds: [createInfoEmbed('🔄 جاري التحقق', `معالجة ${validTokens.length} توكن...`)] });

    let ok = 0, fail = 0;
    for (const token of validTokens) {
        const r = await botPool.addBot(token, guildId);
        if (r.success) {
            ok++;
            const inviteRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setLabel('🔗 دعوة البوت').setStyle(ButtonStyle.Link)
                    .setURL(`https://discord.com/api/oauth2/authorize?client_id=${r.id}&permissions=8&scope=bot`)
            );
            await message.channel.send({ embeds: [createInfoEmbed('✅ تمت إضافة البوت', `**الاسم:** ${r.tag}\n**ID:** ${r.id}`)], components: [inviteRow] });
            console.log(chalk.green(`✓ Bot added: ${r.tag}`));
        } else {
            fail++;
            if (r.error !== 'main_bot_token')
                await message.channel.send({ embeds: [createErrorEmbed(`فشل التوكن \`${truncateToken(token)}\`:\n${r.error}`)] });
        }
    }

    await procMsg.edit({ embeds: [createSuccessEmbed(`✅ نجح: **${ok}** | ❌ فشل: **${fail}** | الإجمالي: **${existing.length}**`)] });
}

function handleListTokens(message) {
    if (!checkOwner(message)) return;
    const guildId = message.guild.id;
    const tokens = safeGet(`tokens_${guildId}`, []);
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    const active = botPool.getActiveBots();
    let desc = `📊 الإجمالي: ${tokens.length} | 🟢 نشط: ${active.length} | 🔴 معطّل: ${tokens.length - active.length}\n\n**البوتات النشطة:**`;
    for (const b of active) desc += `\n🟢 **${b.tag}** (\`${b.id}\`)`;

    for (const t of tokens) {
        const entry = botPool.bots.get(t);
        if (!entry || entry.status !== 'online') desc += `\n🔴 \`${truncateToken(t)}\` (غير نشط)`;
    }

    message.reply({ embeds: [createInfoEmbed('🤖 قائمة البوتات', desc).setColor(COLORS.info)] });
}

// [FIX-5] إصلاح منطق حذف البوت
async function handleDeleteToken(message, query) {
    if (!checkOwner(message)) return;
    if (!query) return message.reply({ embeds: [createErrorEmbed('يرجى إدخال التوكن أو معرف البوت\nمثال: `+delete-token <ID_أو_token>`')] });

    const guildId = message.guild.id;
    let tokens = safeGet(`tokens_${guildId}`, []);
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    let foundToken = null;

    // أولاً: البحث كـ token مباشر
    if (botPool.bots.has(query)) {
        foundToken = query;
    } else {
        // ثانياً: البحث بالـ bot ID [FIX-5]
        const byId = botPool.getTokenById(query);
        if (byId) {
            foundToken = byId;
        } else {
            // ثالثاً: مطابقة جزئية للتوكن
            foundToken = tokens.find(t => t === query || t.includes(query)) || null;
        }
    }

    if (!foundToken) return message.reply({ embeds: [createErrorEmbed('لم يُعثر على بوت مطابق\nاستخدم `+list-tokens` للعرض')] });

    await botPool.removeBot(foundToken);
    tokens = tokens.filter(t => t !== foundToken);
    safeSet(`tokens_${guildId}`, tokens);

    message.reply({ embeds: [createSuccessEmbed(`تم الحذف ✓ — متبقٍ: **${tokens.length}**`)] });
}

async function handleEditToken(message, args) {
    if (!checkOwner(message)) return;
    if (args.length < 2) return message.reply({ embeds: [createErrorEmbed('المثال: `+edit-token <قديم_أو_ID> <جديد>`')] });

    const [oldQuery, newToken] = args;
    if (newToken === BOT_TOKEN) return message.reply({ embeds: [createErrorEmbed(MSG.mainBotCannotSend)] }); // [FIX-1]

    const guildId = message.guild.id;
    let tokens = safeGet(`tokens_${guildId}`, []);

    // [FIX-5] نفس المنطق المُصلح
    let oldToken = null;
    if (botPool.bots.has(oldQuery)) {
        oldToken = oldQuery;
    } else {
        oldToken = botPool.getTokenById(oldQuery) || tokens.find(t => t === oldQuery) || null;
    }

    if (!oldToken) return message.reply({ embeds: [createErrorEmbed('لم يُعثر على التوكن القديم')] });

    const oldEntry = botPool.bots.get(oldToken);
    await botPool.removeBot(oldToken);
    const r = await botPool.addBot(newToken, guildId);

    if (!r.success) {
        await botPool.addBot(oldToken, guildId);
        return message.reply({ embeds: [createErrorEmbed(`فشل التوكن الجديد: ${r.error}`)] });
    }

    const idx = tokens.indexOf(oldToken);
    if (idx !== -1) tokens[idx] = newToken; else tokens.push(newToken);
    safeSet(`tokens_${guildId}`, tokens);

    message.reply({ embeds: [createSuccessEmbed(`تم التعديل ✓\n🔄 من: **${oldEntry?.tag || truncateToken(oldToken)}**\n🆕 إلى: **${r.tag}**`)] });
}

// [FIX-4] إصلاح race condition في handleCheckTokens
async function handleCheckTokens(message) {
    if (!checkOwner(message)) return;
    const guildId = message.guild.id;
    let tokens = safeGet(`tokens_${guildId}`, []);
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    const statusMsg = await message.reply({ embeds: [createInfoEmbed('🔍 جاري الفحص', `فحص **${tokens.length}** توكن...`)] });
    let ok = 0, bad = 0;
    const removed = [];

    for (let i = tokens.length - 1; i >= 0; i--) {
        const token = tokens[i];
        const poolEntry = botPool.bots.get(token);
        if (poolEntry?.status === 'online') { ok++; continue; }

        // [FIX-4] انتظر حدث ready قبل destroy
        try {
            await new Promise((resolve, reject) => {
                const c = new Client({ intents: [GatewayIntentBits.Guilds] });
                const timeout = setTimeout(() => {
                    c.destroy().catch(() => {});
                    reject(new Error('timeout'));
                }, 15000);
                c.once('ready', () => {
                    clearTimeout(timeout);
                    c.destroy().catch(() => {}).finally(resolve);
                });
                c.login(token).catch(reject);
            });
            await botPool.addBot(token, guildId);
            ok++;
        } catch {
            bad++;
            removed.push(token);
            tokens.splice(i, 1);
            botPool.removeBot(token).catch(() => {});
        }
    }

    safeSet(`tokens_${guildId}`, tokens);

    let res = `✅ صالح: **${ok}** | ❌ غير صالح: **${bad}** | متبقٍ: **${tokens.length}**`;
    if (removed.length) res += `\n\n**محذوف:**\n${removed.map(t => `- \`${truncateToken(t)}\``).join('\n')}`;

    await statusMsg.edit({ embeds: [createSuccessEmbed(res)] });
    if (bad) console.log(chalk.yellow(`→ Removed ${bad} invalid token(s)`));
}

async function handleSetName(message, newName) {
    if (!checkOwner(message)) return;
    if (!newName) return message.reply({ embeds: [createErrorEmbed('يرجى إدخال الاسم الجديد')] });

    const guildId = message.guild.id;
    const active = botPool.getActiveBots();
    if (!active.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    const embed = createInfoEmbed('✏️ تغيير أسماء البوتات',
        '> اختر البوتات لتغيير أسمائها\n\n⚠️ Discord يسمح بتغيير الاسم مرتين فقط كل ساعة');

    const menu = new StringSelectMenuBuilder()
        .setCustomId('name_change_menu')
        .setPlaceholder('🤖 اختر البوتات')
        .setMinValues(1)
        .addOptions([{ label: '✏️ جميع البوتات', description: 'تغيير أسماء كل البوتات', value: 'name_all', emoji: '📝' }]);

    // [FIX-2] استخدام bot ID بدلاً من التوكن + [FIX-10] slice(0,24)
    for (const bot of active.slice(0, 24)) {
        if (menu.options.length >= 25) break;
        menu.addOptions([{ label: `🤖 ${bot.tag}`, description: `تغيير اسم ${bot.tag}`, value: `name_id_${bot.id}`, emoji: '✏️' }]);
    }

    await message.reply({ components: [new ActionRowBuilder().addComponents(menu)], embeds: [embed] });
    safeSet(`new_name_${guildId}`, newName);
}

// [PATCH] تغيير صورة التوكنات — توكن واحد أو الجميع، الصورة من مرفق أو رابط في الأمر أو رد لاحق
async function handleSetAvatar(message, args) {
    if (!checkOwner(message)) return;

    const guildId = message.guild?.id || config.guild.id;
    let active = botPool.getActiveBots().filter(b => b.guildId === guildId);
    if (!active.length) active = botPool.getActiveBots();
    if (!active.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    // الصورة قد تكون مرفقة مع الأمر أو رابطاً ضمن وسيطاته
    const attachment = message.attachments?.size ? message.attachments.first() : null;
    const urlArg = (args || '').match(/https?:\/\/\S+/i)?.[0] || null;
    const imageUrl = attachment?.url || urlArg;

    const embed = createInfoEmbed('🖼️ تغيير صور البوتات',
        '> اختر البوتات لتغيير صورتها\n\n⚠️ Discord يسمح بتغيير الصورة مرتين فقط كل ساعة لكل بوت');

    const menu = new StringSelectMenuBuilder()
        .setCustomId('avatar_change_menu')
        .setPlaceholder('🤖 اختر البوتات')
        .setMinValues(1)
        .addOptions([{ label: '🖼️ جميع البوتات', description: 'تغيير صور كل البوتات', value: 'avatar_all', emoji: '🖼️' }]);

    for (const bot of active.slice(0, 24)) {
        if (menu.options.length >= 25) break;
        menu.addOptions([{ label: `🤖 ${bot.tag}`, description: `تغيير صورة ${bot.tag}`, value: `avatar_id_${bot.id}`, emoji: '🖼️' }]);
    }

    await message.reply({ components: [new ActionRowBuilder().addComponents(menu)], embeds: [embed] });
    safeSet(`new_avatar_${guildId}`, { url: imageUrl, authorId: message.author.id });
}

// ================================================================
// 16. معالجات أوامر السيرفر و DM
// ================================================================
function handleServerCommand(message) {
    const { prefix } = config.bot;
    const c = message.content;

    if (c === `${prefix}help`     || c === `${prefix}المساعدة`) { if (!checkAdmin(message)) return; return message.reply({ embeds: [createHelpEmbed()] }); }
    if (c === `${prefix}ping`)                                   { if (!checkAdmin(message)) return; return replyPing(message); }

    if (c.startsWith(`${prefix}set-tokens`)       || c.startsWith(`${prefix}إضافة-توكنات`))  return handleSetTokens(message, c.split(/\s+/).slice(1).filter(Boolean));
    if (c === `${prefix}list-tokens`              || c === `${prefix}التوكنات`)              return handleListTokens(message);
    if (c.startsWith(`${prefix}delete-token`)    || c.startsWith(`${prefix}حذف-توكن`))      return handleDeleteToken(message, c.split(' ').slice(1).join(' '));
    if (c.startsWith(`${prefix}edit-token`)      || c.startsWith(`${prefix}تعديل-توكن`))    return handleEditToken(message, c.split(' ').slice(1));
    if (c === `${prefix}check-tokens`            || c === `${prefix}فحص-التوكنات`)          return handleCheckTokens(message);
    if (c === `${prefix}clear-tokens`            || c === `${prefix}حذف-التوكنات`)          { if (!checkOwner(message)) return; return handleClearTokensMenu(message); }
    if (c.startsWith(`${prefix}set-name`)        || c.startsWith(`${prefix}تغيير-الاسم`))  return handleSetName(message, c.split(' ').slice(1).join(' '));
    if (c.startsWith(`${prefix}set-avatar`)      || c.startsWith(`${prefix}تغيير-الصورة`)) return handleSetAvatar(message, c.split(' ').slice(1).join(' '));

    if (c === `${prefix}stats` || c === `${prefix}الإحصائيات`) { if (!checkOwner(message)) return; return replyStats(message); }

    if (c.startsWith(`${prefix}bc`)  || c.startsWith(`${prefix}بث`))           { if (!checkAdmin(message)) return; return setupBroadcastMenu(message, c.split(' ').slice(1).join(' '), false); }
    if (c.startsWith(`${prefix}obc`) || c.startsWith(`${prefix}بث-اونلاين`))  { if (!checkAdmin(message)) return; return setupBroadcastMenu(message, c.split(' ').slice(1).join(' '), true); }
}

function handleDmCommand(message) {
    if (message.author.id !== config.owner.id) return message.reply({ embeds: [createErrorEmbed(MSG.ownerOnly)] });
    const { prefix } = config.bot;
    const c = message.content;

    if (c === `${prefix}ping`)                                               return replyPing(message);
    if (c === `${prefix}help` || c === `${prefix}المساعدة`)                 return message.reply({ embeds: [createHelpEmbed()] });
    if (c === `${prefix}stats` || c === `${prefix}الإحصائيات`)              return replyStats(message);
    if (c === `${prefix}list-tokens` || c === `${prefix}التوكنات`)          return handleListTokens(message);
    if (c.startsWith(`${prefix}set-avatar`) || c.startsWith(`${prefix}تغيير-الصورة`)) return handleSetAvatar(message, c.split(' ').slice(1).join(' '));

    if (c.startsWith(`${prefix}bc`) || c.startsWith(`${prefix}بث`)) {
        const args = c.split(' ').slice(1).join(' ');
        if (!args) return message.reply({ embeds: [createErrorEmbed('يرجى كتابة الرسالة')] });
        if (args.length > 2000) return message.reply({ embeds: [createErrorEmbed(MSG.messageTooLong)] });
        return startBroadcastExecution(config.guild.id, args, false, message);
    }
    if (c.startsWith(`${prefix}obc`) || c.startsWith(`${prefix}بث-اونلاين`)) {
        const args = c.split(' ').slice(1).join(' ');
        if (!args) return message.reply({ embeds: [createErrorEmbed('يرجى كتابة الرسالة')] });
        if (args.length > 2000) return message.reply({ embeds: [createErrorEmbed(MSG.messageTooLong)] });
        return startBroadcastExecution(config.guild.id, args, true, message);
    }
}

// دوال مساعدة للأوامر المكررة
function replyPing(message) {
    const p = mainClient.ws.ping;
    const emoji = p > 200 ? '🔴' : (p > 100 ? '🟡' : '🟢');
    return message.reply({ embeds: [new EmbedBuilder().setTitle(`${emoji} البينغ`).setDescription(`**${p}ms**`).setColor(p > 200 ? COLORS.error : (p > 100 ? COLORS.warning : COLORS.success)).setTimestamp()] });
}

function replyStats(message) {
    const active = botPool.getActiveBots();
    const total = safeGet(`tokens_${message.guild?.id || config.guild.id}`, []).length;
    const desc = [
        '**📊 الإحصائيات**',
        `🤖 البوتات: **${active.length}** نشط / **${total}** إجمالي`,
        `🟢 الحالة: **متصّل ✅**`,
        `👥 الأعضاء: **${formatNumber(message.guild?.memberCount || 0)}**`,
        `📶 البينغ: **${mainClient.ws.ping}ms**`,
        `⚡ التشغيل: **${formatDuration(process.uptime() * 1000)}**`
    ].join('\n');
    return message.reply({ embeds: [createInfoEmbed('📊 الإحصائيات', desc)] });
}

// ================================================================
// 17. إعداد قائمة البث
// ================================================================
async function setupBroadcastMenu(message, args, onlineOnly) {
    if (!args) return message.reply({ embeds: [createErrorEmbed('يرجى كتابة الرسالة')] });
    if (args.length > 2000) return message.reply({ embeds: [createErrorEmbed(`${MSG.messageTooLong}\n${args.length} حرف`)] });

    const guildId = message.guild.id;
    const prefix = onlineOnly ? 'online_broadcast' : 'broadcast';

    const tokens = safeGet(`tokens_${guildId}`, []);
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    let active = botPool.getActiveBots();
    if (!active.length) {
        const n = await botPool.activatePendingBots(guildId);
        if (n) active = botPool.getActiveBots();
    }
    if (!active.length) return message.reply({ embeds: [createErrorEmbed('**لا توجد بوتات نشطة**\nاستخدم `+check-tokens` لفحصها')] });

    let members;
    try { members = await getBroadcastMembers(guildId, onlineOnly); }
    catch (err) { return message.reply({ embeds: [createErrorEmbed(`خطأ في جلب الأعضاء:\n${err.message}`)] }); }

    if (!members.length) return message.reply({ embeds: [createWarningEmbed(MSG.noMembers)] });

    const recommended = Math.ceil(members.length / BCAST.membersPerBot);
    const title = onlineOnly ? '🟢 برودكاست للأعضاء المتصلين' : '📢 البرودكاست الذكي والآمن';
    const embed = createInfoEmbed(title,
        `> اختر البوتات للبرودكاست\n👥 الأعضاء: **${formatNumber(members.length)}** | 🤖 نشط: **${active.length}**\n` +
        (active.length < recommended ? `⚠️ يُنصح بـ **${recommended}** بوت للإرسال الآمن` : `✅ عدد البوتات مناسب`)
    );

    // [FIX-6] قيم واضحة ومميزة لكلا النوعين
    const allValue = onlineOnly ? 'obcast_all' : 'bcast_all';

    const menu = new StringSelectMenuBuilder()
        .setCustomId(onlineOnly ? 'online_broadcast_menu' : 'broadcast_menu')
        .setPlaceholder('🤖 اختر البوتات')
        .setMinValues(1)
        .addOptions([{ label: '🚀 جميع البوتات', description: 'استخدام كل البوتات النشطة', value: allValue, emoji: '📢' }]);

    // [FIX-2] استخدام bot ID بدلاً من التوكن + [FIX-10] slice(0,24)
    for (const bot of active.slice(0, 24)) {
        if (menu.options.length >= 25) break;
        const val = onlineOnly ? `obcast_id_${bot.id}` : `bcast_id_${bot.id}`;
        menu.addOptions([{ label: `🤖 ${bot.tag}`, description: `استخدام ${bot.tag}`, value: val, emoji: '📤' }]);
    }

    const reply = await message.reply({ components: [new ActionRowBuilder().addComponents(menu)], embeds: [embed] });
    safeSet(`${prefix}_message_${guildId}`, args);
    safeSet(`${prefix}_reply_${guildId}`, reply.id);
}

// ================================================================
// 18. قائمة حذف التوكنات
// ================================================================
async function handleClearTokensMenu(message) {
    const guildId = message.guild.id;
    const tokens = safeGet(`tokens_${guildId}`, []);
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    const active = botPool.getActiveBots();
    const menu = new StringSelectMenuBuilder()
        .setCustomId('remove_tokens_menu')
        .setPlaceholder('🤖 اختر البوتات للحذف')
        .setMinValues(1)
        .addOptions([{ label: '🗑️ حذف الكل', description: 'حذف جميع التوكنات', value: 'remove_all', emoji: '⚠️' }]);

    // [FIX-2] استخدام bot ID + [FIX-10] slice(0,24)
    for (const bot of active.slice(0, 24)) {
        if (menu.options.length >= 25) break;
        menu.addOptions([{ label: `🤖 ${bot.tag}`, description: `حذف ${bot.tag}`, value: `remove_id_${bot.id}`, emoji: '❌' }]);
    }

    message.reply({
        components: [new ActionRowBuilder().addComponents(menu)],
        embeds: [createInfoEmbed('🗑️ حذف البوتات', '> اختر البوتات المراد حذفها')]
    });
}

// ================================================================
// 19. بطاقة المساعدة
// ================================================================
function createHelpEmbed() {
    const p = config.bot.prefix;
    const desc = `
**🤖 إدارة البوتات:**
\`${p}set-tokens <tokens>\` — إضافة توكنات
\`${p}list-tokens\` — عرض البوتات وحالتها
\`${p}delete-token <ID>\` — حذف بوت
\`${p}edit-token <ID> <جديد>\` — تعديل توكن
\`${p}check-tokens\` — فحص صحة التوكنات
\`${p}clear-tokens\` — حذف عبر قائمة
\`${p}set-name <اسم>\` — تغيير أسماء البوتات
\`${p}set-avatar [image URL]\` — تغيير صور البوتات (واحد أو الكل)

**📢 أوامر البرودكاست:**
\`${p}bc <رسالة>\` — برودكاست لجميع الأعضاء
\`${p}obc <رسالة>\` — برودكاست للمتصلين فقط

**ℹ️ عامة:**
\`${p}ping\` — سرعة الاستجابة
\`${p}stats\` — الإحصائيات
\`${p}help\` — هذه القائمة

**📱 تعمل عبر DM حتى لو كان البوت محظوراً من السيرفر**
    `.trim();

    return createInfoEmbed('📚 قائمة الأوامر', desc)
        .setThumbnail(mainClient.user?.displayAvatarURL() || null)
        .addFields(
            { name: '👑 المالك',    value: config.owner.name, inline: true },
            { name: '🤖 الإصدار',  value: 'v1.6.1', inline: true },          // [FIX-3]
            { name: '📦 djs',       value: 'v14',  inline: true }
        );
}

// ================================================================
// 20. أحداث البوت الرئيسي
// ================================================================
mainClient.on('ready', async () => {
    console.log(chalk.green(`✓ Logged in as: ${chalk.bold(mainClient.user.tag)}`));
    console.log(chalk.blue(`→ ID: ${mainClient.user.id} | Servers: ${mainClient.guilds.cache.size}`));
    mainClient.user.setStatus(config.bot.status);
    mainClient.user.setActivity(config.bot.activity.name, { type: ActivityType[config.bot.activity.type] });
    await botPool.initialize();
    console.log(chalk.green('✓ Bot is ready!'));
    console.log(chalk.gray('─'.repeat(50)));
});

mainClient.on('messageCreate', async message => {
    if (message.author.bot) return;
    if (!message.content.startsWith(config.bot.prefix)) return;

    // [FIX-7] استخدام ChannelType.DM
    if (message.channel.type === ChannelType.DM) handleDmCommand(message);
    else handleServerCommand(message);
});

// ================================================================
// 21. معالج التفاعلات الموحد
// ================================================================
mainClient.on('interactionCreate', async interaction => {
    if (interaction.isStringSelectMenu()) await handleSelectMenu(interaction);
    else if (interaction.isButton())         await handleButton(interaction);
});

// ================================================================
// 22. معالج القوائم
// ================================================================
async function handleSelectMenu(interaction) {
    const id = interaction.customId;
    if (id === 'remove_tokens_menu')   return handleRemoveSelection(interaction);
    if (id === 'name_change_menu')     return handleNameSelection(interaction);
    if (id === 'avatar_change_menu')   return handleAvatarSelection(interaction);
    if (id === 'broadcast_menu')       return handleBroadcastSelection(interaction, false);
    if (id === 'online_broadcast_menu')return handleBroadcastSelection(interaction, true);
}

async function handleBroadcastSelection(interaction, onlineOnly) {
    const guildId = interaction.guildId;
    const prefix = onlineOnly ? 'online_broadcast' : 'broadcast';
    const msg = safeGet(`${prefix}_message_${guildId}`);

    if (!msg) return interaction.update({ embeds: [createErrorEmbed('انتهت الجلسة، أعد الأمر')], components: [] });

    const confirmEmbed = createInfoEmbed(
        onlineOnly ? '🟢 تأكيد برودكاست الأونلاين' : '📢 تأكيد البرودكاست',
        `**الرسالة:**\n\`\`\`\n${msg}\n\`\`\``
    );
    const confirmRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(onlineOnly ? 'confirm_obc_send' : 'confirm_bc_send').setLabel('📤 إرسال').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(onlineOnly ? 'confirm_obc_cancel' : 'confirm_bc_cancel').setLabel('❌ إلغاء').setStyle(ButtonStyle.Danger)
    );
    await interaction.update({ embeds: [confirmEmbed], components: [confirmRow] });

    // [FIX-6] التحقق الصحيح من "الكل"
    const allValue = onlineOnly ? 'obcast_all' : 'bcast_all';
    if (interaction.values[0] === allValue) {
        safeSet(`${prefix}_type_${guildId}`, 'all');
    } else {
        // [FIX-2] استخراج IDs ثم تحويلها لتوكنات
        const prefix2 = onlineOnly ? 'obcast_id_' : 'bcast_id_';
        const ids = interaction.values.map(v => v.replace(prefix2, ''));
        const selectedTokens = ids.map(id => botPool.getTokenById(id)).filter(Boolean);
        safeSet(`${prefix}_tokens_${guildId}`, selectedTokens);
        safeSet(`${prefix}_type_${guildId}`, 'selected');
    }
}

async function handleRemoveSelection(interaction) {
    if (interaction.values[0] === 'remove_all') {
        await interaction.update({ embeds: [createWarningEmbed('جاري حذف الكل...')], components: [] });
        await botPool.destroyAll();
        safeDelete(`tokens_${interaction.guildId}`);
        await interaction.editReply({ embeds: [createSuccessEmbed('تم حذف جميع البوتات ✓')] });
        return;
    }

    // [FIX-2] استخراج ID ثم حذف
    const idsToRemove = interaction.values.map(v => v.replace('remove_id_', ''));
    await interaction.update({ embeds: [createWarningEmbed(`جاري حذف ${idsToRemove.length} بوت...`)], components: [] });

    let tokens = safeGet(`tokens_${interaction.guildId}`, []);
    let count = 0;

    for (const botId of idsToRemove) {
        const token = botPool.getTokenById(botId); // [FIX-2]
        if (token) {
            const r = await botPool.removeBot(token);
            if (r.success) {
                tokens = tokens.filter(t => t !== token);
                count++;
                await interaction.channel.send({ embeds: [createSuccessEmbed(`تم حذف **${r.tag}** ✓`)] });
            }
        }
    }

    safeSet(`tokens_${interaction.guildId}`, tokens);
    await interaction.editReply({ embeds: [createSuccessEmbed(`تم حذف ${count} بوت ✓ — متبقٍ: ${tokens.length}`)] });
}

async function handleNameSelection(interaction) {
    const guildId = interaction.guildId;
    const newName = safeGet(`new_name_${guildId}`);
    if (!newName) return interaction.update({ embeds: [createErrorEmbed('انتهت الجلسة، أعد الأمر')], components: [] });

    await interaction.update({ embeds: [createWarningEmbed('جاري تغيير الأسماء...\n⚠️ مرتين فقط كل ساعة')], components: [] });

    let bots;
    if (interaction.values[0] === 'name_all') {
        bots = botPool.getActiveBots().slice(0, 2);
    } else {
        // [FIX-2] استخراج IDs
        const ids = interaction.values.map(v => v.replace('name_id_', ''));
        bots = ids.map(id => {
            const token = botPool.getTokenById(id);
            return token ? botPool.getBot(token) : null;
        }).filter(Boolean).slice(0, 2); // حد 2 كما كان
    }

    let ok = 0, fail = 0;
    for (const bot of bots) {
        try {
            await bot.client.user.setUsername(newName);
            ok++;
        } catch (err) {
            fail++;
            await interaction.channel.send({ embeds: [createErrorEmbed(`فشل تغيير اسم **${bot.tag}**: ${err.message}`)] });
        }
    }

    await interaction.editReply({ embeds: [createSuccessEmbed(`اكتمل ✓ — نجح: ${ok} | فشل: ${fail}`)] });
}

// [PATCH] معالج اختيار الصورة — نفس نمط handleNameSelection
async function handleAvatarSelection(interaction) {
    const guildId = interaction.guildId || config.guild.id;
    const pending = safeGet(`new_avatar_${guildId}`);
    if (!pending) return interaction.update({ embeds: [createErrorEmbed('انتهت الجلسة، أعد الأمر')], components: [] });

    // حلّ البوتات المختارة (الكل أو واحد) — تُصفّى على سيرفر الأمر إن أمكن
    let pool = botPool.getActiveBots().filter(b => b.guildId === guildId);
    if (!pool.length) pool = botPool.getActiveBots();

    let bots;
    if (interaction.values[0] === 'avatar_all') {
        bots = pool;
    } else {
        const ids = interaction.values.map(v => v.replace('avatar_id_', ''));
        bots = ids.map(id => pool.find(b => String(b.id) === id)).filter(Boolean);
    }
    if (!bots.length) {
        safeDelete(`new_avatar_${guildId}`);
        return interaction.update({ embeds: [createErrorEmbed('لم يتم العثور على البوتات المختارة')], components: [] });
    }

    await interaction.update({ embeds: [createWarningEmbed('جاري تجهيز الصورة...\n⚠️ مرتين فقط كل ساعة لكل بوت')], components: [] });

    const fetchImageBuffer = async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (!buf.length) throw new Error('ملف فارغ');
        if (buf.length > 10 * 1024 * 1024) throw new Error('الصورة أكبر من 10MB');
        return buf;
    };

    let buffer = null;
    try {
        if (pending.url) {
            buffer = await fetchImageBuffer(pending.url);
        } else {
            // لم تُرفق صورة مع الأمر: اطلبها من المنفّذ في نفس القناة
            await interaction.editReply({ embeds: [createWarningEmbed('📷 أرسل الآن صورة (مرفق) أو رابط صورة مباشر خلال 60 ثانية — سيُستعمل للبوتات المختارة')], components: [] });
            const collected = await interaction.channel.awaitMessages({
                filter: m => m.author.id === interaction.user.id && (m.attachments.size > 0 || /^https?:\/\/\S+$/i.test((m.content || '').trim())),
                max: 1, time: 60000, errors: ['time']
            });
            const replyMsg = collected.first();
            const att = replyMsg.attachments.size ? replyMsg.attachments.first() : null;
            buffer = await fetchImageBuffer(att ? att.url : replyMsg.content.trim());
            replyMsg.delete().catch(() => {});
        }
    } catch (err) {
        safeDelete(`new_avatar_${guildId}`);
        const text = pending.url ? `تعذر تحميل الصورة: ${err.message}` : 'انتهت مهلة إرسال الصورة';
        return interaction.editReply({ embeds: [createErrorEmbed(text)], components: [] }).catch(() => {});
    }

    await interaction.editReply({ embeds: [createWarningEmbed(`جارٍ تغيير الصور لـ ${bots.length} بوت...`)], components: [] }).catch(() => {});

    let ok = 0, fail = 0;
    for (const bot of bots) {
        try {
            await bot.client.user.setAvatar(buffer);
            ok++;
        } catch (err) {
            fail++;
            await interaction.channel.send({ embeds: [createErrorEmbed(`فشل تغيير صورة **${bot.tag}**: ${err.message}`)] }).catch(() => {});
        }
    }

    safeDelete(`new_avatar_${guildId}`);
    await interaction.editReply({ embeds: [createSuccessEmbed(`اكتمل ✓ — نجح: ${ok} | فشل: ${fail}`)] });
}

// ================================================================
// 23. معالج الأزرار
// ================================================================
async function handleButton(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;

    // [FIX-8] زر إيقاف البث
    if (id.startsWith('stop_broadcast_')) {
        const targetGuild = id.replace('stop_broadcast_', '');
        if (broadcastState.isRunning && broadcastState.guildId === targetGuild) {
            broadcastState.isRunning = false;
            await interaction.update({
                embeds: [createWarningEmbed('**⏹ جاري إيقاف البرودكاست...**\nسيتوقف بعد انتهاء الرسائل الحالية')],
                components: []
            });
        } else {
            await interaction.reply({ embeds: [createErrorEmbed('لا يوجد برودكاست نشط حالياً')], ephemeral: true });
        }
        return;
    }

    // إلغاء البث
    if (id === 'confirm_bc_cancel' || id === 'confirm_obc_cancel') {
        await interaction.update({ embeds: [createErrorEmbed(MSG.broadcastCancelled)], components: [] });
        ['broadcast','online_broadcast'].forEach(p => {
            ['message','tokens','type','reply'].forEach(k => safeDelete(`${p}_${k}_${guildId}`));
        });
        return;
    }

    // تأكيد البث العادي
    if (id === 'confirm_bc_send') {
        const msg = safeGet(`broadcast_message_${guildId}`);
        if (!msg) return interaction.update({ embeds: [createErrorEmbed('انتهت الجلسة')], components: [] });

        let tokens;
        if (safeGet(`broadcast_type_${guildId}`) === 'all') tokens = safeGet(`tokens_${guildId}`, []);
        else tokens = safeGet(`broadcast_tokens_${guildId}`, []);
        if (!tokens?.length) return interaction.update({ embeds: [createErrorEmbed(MSG.noTokens)], components: [] });

        await interaction.update({ embeds: [createInfoEmbed('📢 بدء البرودكاست', 'جاري التجهيز...')], components: [] });
        return startBroadcastExecution(guildId, msg, false, interaction);
    }

    // تأكيد بث الأونلاين
    if (id === 'confirm_obc_send') {
        const msg = safeGet(`online_broadcast_message_${guildId}`);
        if (!msg) return interaction.update({ embeds: [createErrorEmbed('انتهت الجلسة')], components: [] });

        let tokens;
        if (safeGet(`online_broadcast_type_${guildId}`) === 'all') tokens = safeGet(`tokens_${guildId}`, []);
        else tokens = safeGet(`online_broadcast_tokens_${guildId}`, []);
        if (!tokens?.length) return interaction.update({ embeds: [createErrorEmbed(MSG.noTokens)], components: [] });

        await interaction.update({ embeds: [createInfoEmbed('🟢 بدء برودكاست الأونلاين', 'جاري التجهيز...')], components: [] });
        return startBroadcastExecution(guildId, msg, true, interaction);
    }
}

// ================================================================
// 24. المهام الدورية
// ================================================================
setInterval(() => {
    if (!mainClient.user) return;
    const now = new Date();
    const t = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
    console.log(chalk.gray(`[${t}] ✅ Online | 🏰 ${mainClient.guilds.cache.size} | 📶 ${mainClient.ws.ping}ms | 🤖 ${botPool.getActiveBots().length}/${botPool.getCount()}`));
}, 300000);

setInterval(async () => {
    if (botPool.initialized) await botPool.healthCheck();
}, BCAST.healthCheckInterval);

// ================================================================
// 25. تسجيل الدخول
// ================================================================
mainClient.login(BOT_TOKEN).catch(err => { // [FIX-1]
    console.error(chalk.red('✗ Login failed:'), err.message);
    console.log(chalk.yellow('→ Check BOT_TOKEN in .env file'));
    process.exit(1);
});

// ================================================================
// 26. الإغلاق الآمن
// ================================================================
async function shutdown(sig) {
    console.log(chalk.yellow(`\n→ Signal ${sig} — shutting down...`));
    if (broadcastState.isRunning) broadcastState.isRunning = false;
    await delay(1000);
    await botPool.destroyAll();
    mainClient.destroy();
    process.exit(0);
}
process.on('SIGINT',  () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

console.log(chalk.green('✓ Bot loaded — Production v1.6.1'));
console.log(chalk.blue(`→ Type ${config.bot.prefix}help for assistance`));
console.log(chalk.gray('─'.repeat(50)));

module.exports = { client: mainClient, config, botPool };






