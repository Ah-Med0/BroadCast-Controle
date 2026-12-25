/*
 * ===================================================================
 * BroadCast Controle v1.6.1 — Production Build
 * ===================================================================
 * 
 * Copyright © 2026 Ahmed Amine(2.7m)
 * Discord: https://discord.com/users/580414690472230962
 * https://discord.gg/x2QqPMP9WB
 * 
 * ===================================================================
 */

// ================================================================
// 1. Import libraries
// ================================================================
require('dotenv').config(); // [FIX-1] Load .env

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
// 2. Banner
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
// 3. Validate BOT_TOKEN and load configuration [FIX-1]
// ================================================================
const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) {
    console.error(chalk.red('✗ BOT_TOKEN not found in .env file'));
    console.log(chalk.yellow('→ Create .env file and add: BOT_TOKEN=Your_Token_Here'));
    process.exit(1);
}

function normalizeGuildIds(guildConfig) {
    const raw = [];
    if (Array.isArray(guildConfig?.ids)) raw.push(...guildConfig.ids);
    if (typeof guildConfig?.id === 'string') raw.push(guildConfig.id);

    const out = [];
    for (const value of raw) {
        if (typeof value !== 'string') continue;
        const id = value.trim();
        if (!id || id === 'YOUR_GUILD_ID_HERE') continue;
        if (!out.includes(id)) out.push(id);
    }
    return out;
}

let config;
let ALLOWED_GUILD_IDS = new Set();
try {
    config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));

    // Validate required values
    if (!config.owner?.id || config.owner.id === 'YOUR_OWNER_ID_HERE') {
        console.error(chalk.red('✗ Please set owner.id in config.json'));
        process.exit(1);
    }

    const allowedIds = normalizeGuildIds(config.guild);
    if (allowedIds.length === 0) {
        console.error(chalk.red('✗ Please set at least one guild ID in config.json (guild.ids)'));
        process.exit(1);
    }
    config.guild = { ...(config.guild || {}), ids: allowedIds };
    ALLOWED_GUILD_IDS = new Set(allowedIds);
    console.log(chalk.green(`✓ Configuration loaded — ${allowedIds.length} allowed server(s)`));
} catch (error) {
    console.error(chalk.red('✗ Error loading config.json:'), error.message);
    process.exit(1);
}

function isAllowedGuild(guildId) {
    return Boolean(guildId && ALLOWED_GUILD_IDS.has(guildId));
}

// ================================================================
// 4. Constants
// ================================================================
const MSG = {
    noPermission:           '**Sorry, you do not have enough permissions**',
    noTokens:               '**There are no helper bot tokens yet**',
    broadcastCancelled:     '**✓ Broadcast cancelled**',
    broadcastComplete:      '**✓ Broadcast completed!**',
    adminOnly:              '**This command is available to administrators only (Administrator)**',
    ownerOnly:              '**This command is available to the bot owner only**',
    mainBotCannotSend:      '**The main bot token cannot be added — it is the orchestrator only**',
    broadcastAlreadyRunning:'**A broadcast is already running, wait for it to finish**',
    noMembers:              '**No target members found**',
    messageTooLong:         '**The message exceeds 2000 characters**'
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
// 5. Safe database helpers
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

const SHARED_TOKENS_KEY = 'shared_tokens';
const SHARED_TOKENS_MIGRATION_KEY = 'shared_tokens_migrated_v1';

function normalizeTokenList(list) {
    const out = [];
    if (!Array.isArray(list)) return out;
    for (const value of list) {
        if (typeof value !== 'string') continue;
        const token = value.trim();
        if (token && !out.includes(token)) out.push(token);
    }
    return out;
}

function getSharedTokens() {
    return normalizeTokenList(safeGet(SHARED_TOKENS_KEY, []));
}

function saveSharedTokens(tokens) {
    return safeSet(SHARED_TOKENS_KEY, normalizeTokenList(tokens));
}

// Migrate legacy per-server tokens (tokens_<guildId>) into one shared store
function migrateLegacyTokens() {
    if (safeGet(SHARED_TOKENS_MIGRATION_KEY, false)) return;
    const merged = getSharedTokens();
    let readOk = true;
    try {
        const allData = db.fetchAll();
        if (allData && typeof allData === 'object') {
            for (const key of Object.keys(allData)) {
                if (!key.startsWith('tokens_')) continue;
                merged.push(...normalizeTokenList(allData[key]));
            }
        }
    } catch (e) {
        readOk = false;
        console.error(chalk.yellow('⚠ Failed reading legacy tokens:'), e.message);
    }
    if (!readOk) return;
    saveSharedTokens(merged);
    safeSet(SHARED_TOKENS_MIGRATION_KEY, true);
    if (merged.length) console.log(chalk.blue(`→ Migrated ${merged.length} shared helper bot token(s)`));
}

// ================================================================
// 6. Helper functions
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
    if (h > 0) return `${h}h ${m % 60}m ${s % 60}s`;
    if (m > 0) return `${m}m ${s % 60}s`;
    return `${s}s`;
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
        `**📊 Statistics**`,
        `├ 👥 Targets: **${formatNumber(stats.totalMembers)}**`,
        `├ ✅ Sent: **${formatNumber(stats.totalSent)}**`,
        `├ ❌ Failed: **${formatNumber(stats.totalFailed)}**`,
        `├ ⏭ Closed DMs: **${formatNumber(stats.totalSkipped)}**`,
        `├ 📈 Success: **${rate}%**`,
        `├ ⏱ Time: **${formatDuration(elapsed)}**`,
        `└ 📋 Queue: **${formatNumber(stats.queue.length)}**`,
        ``,
        `**🤖 Helper Bots:**`
    ].join('\n');

    for (const b of stats.bots) {
        desc += `\n${b.status} **${b.tag}** — ${formatNumber(b.sent)} ✅ | ${formatNumber(b.failed)} ❌ | ${formatNumber(b.skipped)} ⏭`;
    }

    return new EmbedBuilder().setTitle('📢 Broadcast Control Panel').setDescription(desc).setColor(COLORS.info).setTimestamp();
}

function createFinalSummaryEmbed(stats) {
    const elapsed = Date.now() - stats.startTime;
    const total = stats.totalSent + stats.totalFailed + stats.totalSkipped;
    const rate = total > 0 ? ((stats.totalSent / total) * 100).toFixed(1) : '0.0';
    const color = parseFloat(rate) >= 80 ? COLORS.success : (parseFloat(rate) >= 50 ? COLORS.warning : COLORS.error);

    const desc = [
        `✅ **${MSG.broadcastComplete}**`,
        ``,
        `**📊 Final Result:**`,
        `├ 👥 Targets: **${formatNumber(stats.totalMembers)}**`,
        `├ ✅ Sent: **${formatNumber(stats.totalSent)}**`,
        `├ ❌ Failed: **${formatNumber(stats.totalFailed)}**`,
        `├ ⏭ Closed DMs: **${formatNumber(stats.totalSkipped)}**`,
        `├ 📈 Success: **${rate}%**`,
        `└ ⏱ Duration: **${formatDuration(elapsed)}**`
    ].join('\n');

    return new EmbedBuilder().setTitle('📊 Final Broadcast Report').setDescription(desc).setColor(color).setTimestamp();
}

// ================================================================
// 8. BotPool — helper bot manager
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

        migrateLegacyTokens();
        const tokens = getSharedTokens();
        let ok = 0, fail = 0;

        for (const token of tokens) {
            await delay(2000);
            const r = await this.addBot(token);
            if (r.success) { ok++; console.log(chalk.green(`  ✓ ${r.tag}`)); }
            else           { fail++; console.log(chalk.red(`  ✗ ${truncateToken(token)}`)); }
        }
        console.log(chalk.green(`✓ ${ok} bot(s) active` + (fail ? ` | ${fail} failed` : '')));
    }

    async activatePendingBots() {
        const tokens = getSharedTokens();
        let count = 0;
        for (const token of tokens) {
            if (this.bots.has(token)) continue;
            await delay(2000);
            const r = await this.addBot(token);
            if (r.success) count++;
        }
        return count;
    }

    async addBot(token) {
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
                client, token,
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
        if (!entry) return { success: false, error: 'Not found' };
        try { entry.client.destroy(); } catch { /* ignore */ }
        this.bots.delete(token);
        console.log(chalk.yellow(`→ Bot removed: ${entry.tag}`));
        return { success: true, tag: entry.tag };
    }

    // [FIX-5] Lookup by bot ID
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
    getBotById(botId) {
        const token = this.getTokenById(botId);
        return token ? this.getBot(token) : null;
    }
    getCount()    { return this.bots.size; }

    async healthCheck() {
        console.log(chalk.blue('→ Periodic bot health check...'));
        let restored = 0;
        for (const [token, entry] of this.bots) {
            try {
                // Do not replace the connection of a bot that is currently broadcasting
                if (botLocks.has(entry.id)) continue;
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
// 9. Main bot and global state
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

// Every active broadcast has its own state; several broadcasts can run concurrently
// as long as the same helper bot is not used by more than one broadcast.
const activeBroadcasts = new Map(); // broadcastId -> state
const botLocks = new Map();         // botId -> { broadcastId, guildId }
const broadcastSessions = new Map(); // sessionId -> pending selection session

let broadcastSeq = 0;
let sessionSeq = 0;

function nextBroadcastId(guildId) {
    return `${guildId}-${Date.now().toString(36)}-${++broadcastSeq}`;
}

function nextSessionId() {
    return `${Date.now().toString(36)}-${++sessionSeq}`;
}

function isBotBusy(botId) {
    return botLocks.has(String(botId));
}

function isBotInGuild(bot, guildId) {
    return Boolean(bot?.client?.guilds?.cache?.has(guildId));
}

function getActiveBotsInGuild(guildId) {
    return botPool.getActiveBots().filter(b => isBotInGuild(b, guildId));
}

function getAvailableActiveBotsForGuild(guildId) {
    return getActiveBotsInGuild(guildId).filter(b => !isBotBusy(b.id));
}

function describeAbsentBots(botEntries, guildId) {
    const label = getGuildLabel(guildId);
    return botEntries.map(bot => `🤖 **${bot.tag}** (\`${bot.id}\`) — not a member of this server: ${label}`);
}

function getGuildLabel(guildId) {
    if (!guildId) return 'Unknown';
    const guild = mainClient.guilds.cache.get(guildId);
    return guild ? `${guild.name} (${guildId})` : `${guildId}`;
}

function describeBusyBots(botEntries, currentGuildId) {
    const lines = [];
    for (const bot of botEntries) {
        const lock = botLocks.get(String(bot.id));
        if (!lock) continue;
        const broadcast = activeBroadcasts.get(lock.broadcastId);
        const guildId = broadcast?.guildId || lock.guildId;
        let location;
        if (!guildId) {
            location = 'another broadcast';
        } else if (guildId === currentGuildId) {
            location = `the current server: ${getGuildLabel(guildId)}`;
        } else {
            location = `another server: ${getGuildLabel(guildId)}`;
        }
        lines.push(`🤖 **${bot.tag}** (\`${bot.id}\`) — currently busy in a broadcast in ${location}`);
    }
    return lines;
}

function releaseBotLocks(broadcastId, botIds) {
    for (const botId of botIds) {
        const lock = botLocks.get(String(botId));
        if (lock?.broadcastId === broadcastId) botLocks.delete(String(botId));
    }
}

function isBroadcasting() {
    return activeBroadcasts.size > 0;
}

// ================================================================
// 10. Global error handling
// ================================================================
process.on('uncaughtException',    e => console.error(chalk.red('🚨 Uncaught:'), e));
process.on('unhandledRejection',   e => {
    if (e instanceof DiscordAPIError) console.error(chalk.red(`🚨 Discord API [${e.code}]:`), e.message);
    else console.error(chalk.red('🚨 Rejection:'), e);
});

// ================================================================
// 11. Fetching members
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
        if (!guild) throw new Error('The bot is not a member of this server');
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
// 12. Broadcast engine
// ================================================================
function isClosedDmError(err) {
    const codes = [err?.code, err?.rawError?.code, err?.status].map(v => Number(v));
    const text = String(err?.message || '');
    return codes.includes(50007)
        || codes.includes(0)
        || /cannot send messages to this user/i.test(text)
        || /cannot send messages to this user/i.test(String(err?.rawError?.message || ''));
}

async function runWorker(client, message, workerIdx, state) {
    let sent = 0, failed = 0, skipped = 0, errStreak = 0;

    while (state.queue.length > 0 && state.isRunning) {
        const member = state.queue.shift();
        if (!member) continue;

        try {
            const user = await client.users.fetch(member.id);
            await user.send(`<@${member.id}> ${message}`);
            sent++;
            errStreak = 0;
            state.totalSent++;
            if (state.bots[workerIdx]) {
                state.bots[workerIdx].sent = sent;
                state.bots[workerIdx].status = '🟢 Active';
            }

            // Rest after every batchSize messages
            if (sent % BCAST.batchSize === 0) {
                if (state.bots[workerIdx]) state.bots[workerIdx].status = '🟡 Cooldown';
                await delay(randomBetween(BCAST.batchRestMin, BCAST.batchRestMax));
                if (state.bots[workerIdx]) state.bots[workerIdx].status = '🟢 Active';
            }

            await delay(randomBetween(BCAST.minDelay, BCAST.maxDelay));

        } catch (err) {
            const code = Number(err?.code ?? err?.status ?? err?.rawError?.code);

            if (isClosedDmError(err)) {
                // Closed DMs
                skipped++; state.totalSkipped++; errStreak = 0;
            } else if (code === 429) {
                // Rate limit — put the member back in the queue
                const wait = err.retryAfter ? err.retryAfter * 1000 : 10000;
                if (state.bots[workerIdx]) state.bots[workerIdx].status = '🟡 Rate Limit';
                await delay(wait);
                state.queue.unshift(member);
                if (state.bots[workerIdx]) state.bots[workerIdx].status = '🟢 Active';
                continue;
            } else if (code === 10013) {
                // Unknown user
                failed++; state.totalFailed++;
            } else if (code === 50001 || code === 50013) {
                // Bot is banned from the server
                failed++; state.totalFailed++;
                if (state.bots[workerIdx]) state.bots[workerIdx].status = '🔴 Banned';
                console.log(chalk.red(`✗ ${client.user?.tag} banned, stopping worker`));
                break;
            } else {
                failed++; state.totalFailed++; errStreak++;
            }

            if (state.bots[workerIdx]) {
                state.bots[workerIdx].failed = failed;
                state.bots[workerIdx].skipped = skipped;
            }

            // Safety mode after repeated errors
            if (errStreak >= BCAST.safetyErrorThreshold) {
                if (state.bots[workerIdx]) state.bots[workerIdx].status = '🔴 Safety Mode';
                await delay(BCAST.safetyRestDuration);
                errStreak = 0;
                if (state.bots[workerIdx]) state.bots[workerIdx].status = '🟢 Active';
            }
        }
    }

    if (state.bots[workerIdx]) {
        const s = state.bots[workerIdx].status;
        if (s !== '🔴 Banned') state.bots[workerIdx].status = '💤 Finished';
    }

    return { sent, failed, skipped };
}

async function updateControlPanel(state) {
    if (!state.controlMsg) return;
    try {
        await state.controlMsg.edit({
            embeds: [createBroadcastPanelEmbed({ ...state })],
            components: [buildStopBroadcastRow(state.id)] // [FIX-8] Keep the button until the end
        });
    } catch { if (state.updater) clearInterval(state.updater); }
}

// [FIX-8] Build the stop button row — tied to the broadcast ID itself
function buildStopBroadcastRow(broadcastId) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(`stop_broadcast:${broadcastId}`)
            .setLabel('⏹ Stop Broadcast')
            .setStyle(ButtonStyle.Danger)
    );
}

async function startBroadcastExecution({ broadcastId, guildId, msgContent, onlineOnly = false, bots, ctx }) {
    const botIds = bots.map(b => b.id);
    const state = {
        id:           broadcastId,
        guildId,
        isRunning:    true,
        queue:        [],
        totalSent:    0,
        totalFailed:  0,
        totalSkipped: 0,
        totalMembers: 0,
        startTime:    Date.now(),
        bots:         bots.map(b => ({ tag: b.tag, id: b.id, sent: 0, failed: 0, skipped: 0, status: '🟢 Active' })),
        controlMsg:   null,
        channel:      null,
        updater:      null
    };
    activeBroadcasts.set(broadcastId, state);

    try {
        if (!isAllowedGuild(guildId)) {
            await sendReply(ctx, { embeds: [createErrorEmbed('This server is not allowed for the bot')] });
            return;
        }

        const absentBots = bots.filter(b => !isBotInGuild(b, guildId));
        if (absentBots.length) {
            await sendReply(ctx, { embeds: [createErrorEmbed(
                `**Cannot start the broadcast — some selected bots are not members of this server**\n\n` +
                describeAbsentBots(absentBots, guildId).join('\n')
            )] });
            return;
        }

        let members;
        try { members = await getBroadcastMembers(guildId, onlineOnly); }
        catch (err) {
            await sendReply(ctx, { embeds: [createErrorEmbed(`⚠️ **Error fetching members:**\n${err.message}`)] });
            return;
        }

        if (members.length === 0) {
            await sendReply(ctx, { embeds: [createWarningEmbed(MSG.noMembers)] });
            return;
        }

        const recommended = Math.ceil(members.length / BCAST.membersPerBot);
        if (bots.length < recommended) {
            await sendReply(ctx, { embeds: [createWarningEmbed(
                `**Warning: not enough bots**\n\n` +
                `👥 Members: **${formatNumber(members.length)}**\n` +
                `🤖 Recommended: **${recommended}** bots\n` +
                `✅ Available: **${bots.length}** bots\n\n` +
                `Continuing anyway, but the bots may be slower`
            )] });
        }

        state.queue        = shuffleArray(members);
        state.totalMembers = state.queue.length;
        state.startTime    = Date.now();

        const channel = ctx.channel || await ctx.author?.createDM();
        state.channel = channel;

        const initialEmbed = createBroadcastPanelEmbed({ ...state });

        // [FIX-8] Send with the stop button
        state.controlMsg = await channel.send({
            embeds: [initialEmbed],
            components: [buildStopBroadcastRow(broadcastId)]
        });

        console.log(chalk.blue(`→ Starting broadcast ${broadcastId} for ${state.totalMembers} members with ${bots.length} bots`));

        state.updater = setInterval(() => updateControlPanel(state), BCAST.panelUpdateInterval);

        await Promise.all(bots.map((bot, i) => runWorker(bot.client, msgContent, i, state)));

        clearInterval(state.updater); state.updater = null;

        // Send the final report without the stop button
        await state.controlMsg.edit({ embeds: [createFinalSummaryEmbed({ ...state })], components: [] });

        console.log(chalk.green(`✓ Broadcast complete (${broadcastId}) — ✅${state.totalSent} ❌${state.totalFailed} ⏭${state.totalSkipped}`));

    } catch (err) {
        console.error(chalk.red('✗ Broadcast engine error:'), err.message);
        try {
            const errEmbed = createErrorEmbed(`An unexpected error occurred:\n${err.message}`);
            if (state.controlMsg)  await state.controlMsg.edit({ embeds: [errEmbed], components: [] });
            else if (state.channel) await state.channel.send({ embeds: [errEmbed] });
        } catch { /* ignore */ }
    } finally {
        if (state.updater) { clearInterval(state.updater); state.updater = null; }
        state.isRunning = false;
        activeBroadcasts.delete(broadcastId);
        releaseBotLocks(broadcastId, botIds);
    }
}

// ================================================================
// 13. Reply helpers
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
// 14. Permission checks
// ================================================================
function checkOwner(message) {
    // [PATCH] Server administrators pass too; otherwise only the owner passes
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
// 15. Token management
// ================================================================
async function handleSetTokens(message, tokens) {
    if (!checkOwner(message)) return;
    if (tokens.length === 0) return message.reply({ embeds: [createErrorEmbed('Please provide tokens')] });

    // [FIX-1] Compare against BOT_TOKEN
    const validTokens = tokens.filter(t => {
        if (t === BOT_TOKEN) {
            message.channel.send({ embeds: [createErrorEmbed(MSG.mainBotCannotSend)] });
            return false;
        }
        return t.trim() !== '';
    });

    if (!validTokens.length) return message.reply({ embeds: [createErrorEmbed('All tokens are invalid')] });

    const existing = getSharedTokens();
    validTokens.forEach(t => { if (!existing.includes(t)) existing.push(t); });
    saveSharedTokens(existing);

    const procMsg = await message.reply({ embeds: [createInfoEmbed('🔄 Verifying', `Processing ${validTokens.length} token(s)...`)] });

    let ok = 0, fail = 0;
    for (const token of validTokens) {
        const r = await botPool.addBot(token);
        if (r.success) {
            ok++;
            const inviteRow = new ActionRowBuilder().addComponents(
                new ButtonBuilder().setLabel('🔗 Invite Bot').setStyle(ButtonStyle.Link)
                    .setURL(`https://discord.com/api/oauth2/authorize?client_id=${r.id}&permissions=8&scope=bot`)
            );
            await message.channel.send({ embeds: [createInfoEmbed('✅ Bot added', `**Name:** ${r.tag}\n**ID:** ${r.id}`)], components: [inviteRow] });
            console.log(chalk.green(`✓ Bot added: ${r.tag}`));
        } else {
            fail++;
            if (r.error !== 'main_bot_token')
                await message.channel.send({ embeds: [createErrorEmbed(`Token failed \`${truncateToken(token)}\`:\n${r.error}`)] });
        }
    }

    await procMsg.edit({ embeds: [createSuccessEmbed(`✅ Success: **${ok}** | ❌ Failed: **${fail}** | Total: **${existing.length}**`)] });
}

function handleListTokens(message) {
    if (!checkOwner(message)) return;
    const tokens = getSharedTokens();
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    const active = botPool.getActiveBots();
    let desc = `📊 Total: ${tokens.length} | 🟢 Online: ${active.length} | 🔴 Offline: ${tokens.length - active.length}\n\n**Active Bots:**`;
    for (const b of active) {
        desc += isBotBusy(b.id)
            ? `\n⏳ **${b.tag}** (\`${b.id}\`) — busy`
            : `\n🟢 **${b.tag}** (\`${b.id}\`)`;
    }

    for (const t of tokens) {
        const entry = botPool.bots.get(t);
        if (!entry || entry.status !== 'online') desc += `\n🔴 \`${truncateToken(t)}\` (offline)`;
    }

    message.reply({ embeds: [createInfoEmbed('🤖 Bot List', desc).setColor(COLORS.info)] });
}

// [FIX-5] Fix bot deletion logic
async function handleDeleteToken(message, query) {
    if (!checkOwner(message)) return;
    if (!query) return message.reply({ embeds: [createErrorEmbed('Please provide a token or bot ID\nExample: `+delete-token <ID_or_token>`')] });

    let tokens = getSharedTokens();
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    let foundToken = null;

    // First: match a direct token
    if (botPool.bots.has(query)) {
        foundToken = query;
    } else {
        // Second: search by bot ID [FIX-5]
        const byId = botPool.getTokenById(query);
        if (byId) {
            foundToken = byId;
        } else {
            // Third: partial token match
            foundToken = tokens.find(t => t === query || t.includes(query)) || null;
        }
    }

    if (!foundToken) return message.reply({ embeds: [createErrorEmbed('No matching bot found\nUse `+list-tokens` to view the list')] });

    const entry = botPool.getBot(foundToken);
    if (entry && isBotBusy(entry.id)) {
        return message.reply({ embeds: [createErrorEmbed(`Cannot delete **${entry.tag}** because it is currently broadcasting`)] });
    }

    await botPool.removeBot(foundToken);
    tokens = tokens.filter(t => t !== foundToken);
    saveSharedTokens(tokens);

    message.reply({ embeds: [createSuccessEmbed(`Deleted ✓ — remaining: **${tokens.length}**`)] });
}

async function handleEditToken(message, args) {
    if (!checkOwner(message)) return;
    if (args.length < 2) return message.reply({ embeds: [createErrorEmbed('Example: `+edit-token <old_token_or_ID> <new_token>`')] });

    const [oldQuery, newToken] = args;
    if (newToken === BOT_TOKEN) return message.reply({ embeds: [createErrorEmbed(MSG.mainBotCannotSend)] }); // [FIX-1]

    let tokens = getSharedTokens();

    // [FIX-5] Same fixed lookup logic
    let oldToken = null;
    if (botPool.bots.has(oldQuery)) {
        oldToken = oldQuery;
    } else {
        oldToken = botPool.getTokenById(oldQuery) || tokens.find(t => t === oldQuery) || null;
    }

    if (!oldToken) return message.reply({ embeds: [createErrorEmbed('Old token not found')] });

    const oldEntry = botPool.bots.get(oldToken);
    if (oldEntry && isBotBusy(oldEntry.id)) {
        return message.reply({ embeds: [createErrorEmbed(`Cannot edit **${oldEntry?.tag || truncateToken(oldToken)}** because it is currently broadcasting`)] });
    }

    await botPool.removeBot(oldToken);
    const r = await botPool.addBot(newToken);

    if (!r.success) {
        await botPool.addBot(oldToken);
        return message.reply({ embeds: [createErrorEmbed(`New token failed: ${r.error}`)] });
    }

    const idx = tokens.indexOf(oldToken);
    if (idx !== -1) tokens[idx] = newToken; else tokens.push(newToken);
    saveSharedTokens(tokens);

    message.reply({ embeds: [createSuccessEmbed(`Updated ✓\n🔄 From: **${oldEntry?.tag || truncateToken(oldToken)}**\n🆕 To: **${r.tag}**`)] });
}

// [FIX-4] Fix race condition in handleCheckTokens
async function handleCheckTokens(message) {
    if (!checkOwner(message)) return;
    let tokens = getSharedTokens();
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    const statusMsg = await message.reply({ embeds: [createInfoEmbed('🔍 Checking', `Checking **${tokens.length}** token(s)...`)] });
    let ok = 0, bad = 0;
    const removed = [];

    for (let i = tokens.length - 1; i >= 0; i--) {
        const token = tokens[i];
        const poolEntry = botPool.bots.get(token);
        if (poolEntry?.status === 'online' || (poolEntry && isBotBusy(poolEntry.id))) { ok++; continue; }

        // [FIX-4] Wait for the ready event before destroy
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
            await botPool.addBot(token);
            ok++;
        } catch {
            bad++;
            removed.push(token);
            tokens.splice(i, 1);
            botPool.removeBot(token).catch(() => {});
        }
    }

    saveSharedTokens(tokens);

    let res = `✅ Valid: **${ok}** | ❌ Invalid: **${bad}** | Remaining: **${tokens.length}**`;
    if (removed.length) res += `\n\n**Removed:**\n${removed.map(t => `- \`${truncateToken(t)}\``).join('\n')}`;

    await statusMsg.edit({ embeds: [createSuccessEmbed(res)] });
    if (bad) console.log(chalk.yellow(`→ Removed ${bad} invalid token(s)`));
}

async function handleSetName(message, newName) {
    if (!checkOwner(message)) return;
    if (!newName) return message.reply({ embeds: [createErrorEmbed('Please provide the new name')] });

    const guildId = message.guild.id;
    const active = botPool.getActiveBots();
    if (!active.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    const embed = createInfoEmbed('✏️ Change Bot Names',
        '> Select the bots whose names you want to change\n\n⚠️ Discord allows name changes only twice per hour');

    const menu = new StringSelectMenuBuilder()
        .setCustomId('name_change_menu')
        .setPlaceholder('🤖 Select bots')
        .setMinValues(1)
        .addOptions([{ label: '✏️ All Bots', description: 'Change the names of all bots', value: 'name_all', emoji: '📝' }]);

    // [FIX-2] Use bot ID instead of token + [FIX-10] slice(0,24)
    for (const bot of active.slice(0, 24)) {
        if (menu.options.length >= 25) break;
        menu.addOptions([{ label: `🤖 ${bot.tag}`, description: `Rename ${bot.tag}`, value: `name_id_${bot.id}`, emoji: '✏️' }]);
    }

    await message.reply({ components: [new ActionRowBuilder().addComponents(menu)], embeds: [embed] });
    safeSet(`new_name_${guildId}`, newName);
}

// [PATCH] Change bot avatars — one bot or all, from an attachment, URL argument, or later reply
async function handleSetAvatar(message, args) {
    if (!checkOwner(message)) return;

    const guildId = message.guild?.id || config.guild.ids[0];
    const active = botPool.getActiveBots();
    if (!active.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    // The image may be attached to the command or provided as a URL argument
    const attachment = message.attachments?.size ? message.attachments.first() : null;
    const urlArg = (args || '').match(/https?:\/\/\S+/i)?.[0] || null;
    const imageUrl = attachment?.url || urlArg;

    const embed = createInfoEmbed('🖼️ Change Bot Avatars',
        '> Select the bots whose avatars you want to change\n\n⚠️ Discord allows avatar changes only twice per hour per bot');

    const menu = new StringSelectMenuBuilder()
        .setCustomId('avatar_change_menu')
        .setPlaceholder('🤖 Select bots')
        .setMinValues(1)
        .addOptions([{ label: '🖼️ All Bots', description: 'Change the avatars of all bots', value: 'avatar_all', emoji: '🖼️' }]);

    for (const bot of active.slice(0, 24)) {
        if (menu.options.length >= 25) break;
        menu.addOptions([{ label: `🤖 ${bot.tag}`, description: `Change avatar of ${bot.tag}`, value: `avatar_id_${bot.id}`, emoji: '🖼️' }]);
    }

    await message.reply({ components: [new ActionRowBuilder().addComponents(menu)], embeds: [embed] });
    safeSet(`new_avatar_${guildId}`, { url: imageUrl, authorId: message.author.id });
}

// ================================================================
// 16. Server command handler
// ================================================================
function handleServerCommand(message) {
    const { prefix } = config.bot;
    const c = message.content;

    if (c === `${prefix}help`) { if (!checkAdmin(message)) return; return message.reply({ embeds: [createHelpEmbed()] }); }
    if (c === `${prefix}ping`) { if (!checkAdmin(message)) return; return replyPing(message); }

    if (c.startsWith(`${prefix}set-tokens`))   return handleSetTokens(message, c.split(/\s+/).slice(1).filter(Boolean));
    if (c === `${prefix}list-tokens`)          return handleListTokens(message);
    if (c.startsWith(`${prefix}delete-token`)) return handleDeleteToken(message, c.split(' ').slice(1).join(' '));
    if (c.startsWith(`${prefix}edit-token`))   return handleEditToken(message, c.split(' ').slice(1));
    if (c === `${prefix}check-tokens`)         return handleCheckTokens(message);
    if (c === `${prefix}clear-tokens`)         { if (!checkOwner(message)) return; return handleClearTokensMenu(message); }
    if (c.startsWith(`${prefix}set-name`))     return handleSetName(message, c.split(' ').slice(1).join(' '));
    if (c.startsWith(`${prefix}set-avatar`))   return handleSetAvatar(message, c.split(' ').slice(1).join(' '));

    if (c === `${prefix}stats`) { if (!checkOwner(message)) return; return replyStats(message); }

    if (c.startsWith(`${prefix}bc`))  { if (!checkAdmin(message)) return; return setupBroadcastMenu(message, c.split(' ').slice(1).join(' '), false); }
    if (c.startsWith(`${prefix}obc`)) { if (!checkAdmin(message)) return; return setupBroadcastMenu(message, c.split(' ').slice(1).join(' '), true); }
}

// Helper functions for repeated commands
function replyPing(message) {
    const p = mainClient.ws.ping;
    const emoji = p > 200 ? '🔴' : (p > 100 ? '🟡' : '🟢');
    return message.reply({ embeds: [new EmbedBuilder().setTitle(`${emoji} Ping`).setDescription(`**${p}ms**`).setColor(p > 200 ? COLORS.error : (p > 100 ? COLORS.warning : COLORS.success)).setTimestamp()] });
}

function replyStats(message) {
    const active = botPool.getActiveBots();
    const total = getSharedTokens().length;
    const busyCount = active.filter(b => isBotBusy(b.id)).length;
    const desc = [
        '**📊 Statistics**',
        `🤖 Bots: **${active.length}** online / **${total}** total`,
        `⏳ Busy bots: **${busyCount}** | 📡 Active broadcasts: **${activeBroadcasts.size}**`,
        `🟢 Status: **Connected ✅**`,
        `👥 Members: **${formatNumber(message.guild?.memberCount || 0)}**`,
        `📶 Ping: **${mainClient.ws.ping}ms**`,
        `⚡ Uptime: **${formatDuration(process.uptime() * 1000)}**`
    ].join('\n');
    return message.reply({ embeds: [createInfoEmbed('📊 Statistics', desc)] });
}

// ================================================================
// 17. Broadcast menu setup
// ================================================================
function buildBroadcastSelectionView(session, warningText = null) {
    const inGuild = getActiveBotsInGuild(session.guildId);
    const available = inGuild.filter(b => !isBotBusy(b.id));
    const title = session.onlineOnly ? '🟢 Online Members Broadcast' : '📢 Smart & Safe Broadcast';
    const lines = [];
    if (warningText) lines.push(warningText, '');
    lines.push('> Select the bots for the broadcast', `🤖 Available in this server: **${available.length}**`);
    if (!available.length) {
        lines.push('', inGuild.length
            ? '⚠️ **No bots available right now — all bots in this server are busy.**'
            : '⚠️ **There are no active helper bots in this server.**');
    }

    const embed = createInfoEmbed(title, lines.join('\n'));
    if (warningText || !available.length) embed.setColor(COLORS.warning);

    const components = [];
    if (available.length) {
        const menu = new StringSelectMenuBuilder()
            .setCustomId(`bcast_select:${session.id}`)
            .setPlaceholder('🤖 Select available bots')
            .setMinValues(1)
            .addOptions([{ label: '🚀 All Available Bots', description: 'Use all bots available right now', value: 'all', emoji: '📢' }]);

        for (const bot of available.slice(0, 24)) {
            if (menu.options.length >= 25) break;
            menu.addOptions([{ label: `🤖 ${bot.tag}`, description: `Use ${bot.tag}`, value: `id_${bot.id}`, emoji: '📤' }]);
        }
        components.push(new ActionRowBuilder().addComponents(menu));
    }

    return { embeds: [embed], components };
}

async function setupBroadcastMenu(message, args, onlineOnly) {
    if (!isAllowedGuild(message.guildId)) return;
    if (!args) return message.reply({ embeds: [createErrorEmbed('Please write a message')] });
    if (args.length > 2000) return message.reply({ embeds: [createErrorEmbed(`${MSG.messageTooLong}\n${args.length} characters`)] });

    const guildId = message.guild.id;

    const tokens = getSharedTokens();
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    let active = botPool.getActiveBots();
    if (!active.length) {
        const n = await botPool.activatePendingBots();
        if (n) active = botPool.getActiveBots();
    }
    if (!active.length) return message.reply({ embeds: [createErrorEmbed('**No active bots**\nUse `+check-tokens` to check them')] });

    const inGuild = getActiveBotsInGuild(guildId);
    const available = inGuild.filter(b => !isBotBusy(b.id));
    if (!available.length) {
        if (!inGuild.length) {
            return message.reply({ embeds: [createWarningEmbed(
                `**There are no helper bots in this server**\n\n` +
                `Current server: ${getGuildLabel(guildId)}\n` +
                `Add the helper bots to this server and try again.`
            )] });
        }
        const busyLines = describeBusyBots(inGuild, guildId);
        return message.reply({ embeds: [createWarningEmbed(`**All bots in this server are currently busy**\n\n${busyLines.join('\n')}`)] });
    }

    let members;
    try { members = await getBroadcastMembers(guildId, onlineOnly); }
    catch (err) { return message.reply({ embeds: [createErrorEmbed(`Error fetching members:\n${err.message}`)] }); }

    if (!members.length) return message.reply({ embeds: [createWarningEmbed(MSG.noMembers)] });

    const now = Date.now();
    for (const [sid, s] of broadcastSessions) {
        if (now - s.createdAt > 30 * 60 * 1000) broadcastSessions.delete(sid);
    }

    const session = {
        id: nextSessionId(),
        guildId,
        onlineOnly,
        message: args,
        selectedBotIds: [],
        createdAt: now
    };
    broadcastSessions.set(session.id, session);

    const recommended = Math.ceil(members.length / BCAST.membersPerBot);
    const view = buildBroadcastSelectionView(session);
    view.embeds[0].setDescription(
        `> Select the bots for the broadcast\n👥 Members: **${formatNumber(members.length)}** | 🤖 Available: **${available.length}**\n` +
        (available.length < recommended ? `⚠️ **${recommended}** bots are recommended for safe delivery` : `✅ Number of bots is suitable`)
    );
    await message.reply(view);
}

async function handleBroadcastSelection(interaction, sessionId) {
    const session = broadcastSessions.get(sessionId);
    if (!session || session.guildId !== interaction.guildId) {
        return interaction.update({ embeds: [createErrorEmbed('This session has expired, run the command again')], components: [] });
    }

    let selectedIds;
    if (interaction.values.includes('all')) {
        selectedIds = getAvailableActiveBotsForGuild(session.guildId).slice(0, 24).map(b => String(b.id));
    } else {
        selectedIds = interaction.values.filter(v => v.startsWith('id_')).map(v => v.slice(3));
    }

    const entries = selectedIds.map(id => botPool.getBotById(id)).filter(Boolean);
    if (!entries.length) {
        session.selectedBotIds = [];
        return interaction.update(buildBroadcastSelectionView(session, '⚠️ **The selected bots are no longer available**\nPlease select again.'));
    }

    session.selectedBotIds = entries.map(e => String(e.id));
    const selectedText = entries.map(e => `🤖 **${e.tag}**`).join('\n');
    const confirmEmbed = createInfoEmbed(
        session.onlineOnly ? '🟢 Confirm Online Broadcast' : '📢 Confirm Broadcast',
        `**Message:**\n\`\`\`\n${session.message}\n\`\`\`\n**Selected Bots:**\n${selectedText}`
    );
    const confirmRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`bcast_confirm:${session.id}`).setLabel('📤 Send').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`bcast_cancel:${session.id}`).setLabel('❌ Cancel').setStyle(ButtonStyle.Danger)
    );
    await interaction.update({ embeds: [confirmEmbed], components: [confirmRow] });
}

async function handleBroadcastConfirm(interaction, sessionId) {
    const session = broadcastSessions.get(sessionId);
    if (!session || session.guildId !== interaction.guildId) {
        return interaction.update({ embeds: [createErrorEmbed('This session has expired, run the command again')], components: [] });
    }

    const selectedIds = session.selectedBotIds || [];
    if (!selectedIds.length) {
        return interaction.update(buildBroadcastSelectionView(session, '⚠️ **No bot was selected**\nPlease select again.'));
    }

    const allEntries = selectedIds.map(id => botPool.getBotById(id));
    const entries = allEntries.filter(e => e && e.status === 'online');
    if (entries.length !== selectedIds.length) {
        session.selectedBotIds = [];
        return interaction.update(buildBroadcastSelectionView(session, '⚠️ **Some selected bots are no longer online or available**\nPlease select again.'));
    }

    const absent = entries.filter(e => !isBotInGuild(e, session.guildId));
    if (absent.length) {
        const absentLines = describeAbsentBots(absent, session.guildId);
        session.selectedBotIds = [];
        const warning = `⚠️ **Cannot start the broadcast — some selected bots are not members of this server**\n\n${absentLines.join('\n')}\n\nPlease select other bots from the menu.`;
        return interaction.update(buildBroadcastSelectionView(session, warning));
    }

    const busy = entries.filter(e => isBotBusy(e.id));
    if (busy.length) {
        const busyLines = describeBusyBots(busy, interaction.guildId);
        session.selectedBotIds = [];
        const warning = `⚠️ **Cannot start the broadcast — some selected bots are busy**\n\n${busyLines.join('\n')}\n\nPlease select other bots from the menu.`;
        return interaction.update(buildBroadcastSelectionView(session, warning));
    }

    const bots = entries;
    const broadcastId = nextBroadcastId(session.guildId);

    // Atomically reserve all selected bots before any await
    for (const bot of bots) {
        botLocks.set(String(bot.id), { broadcastId, guildId: session.guildId });
    }
    broadcastSessions.delete(session.id);

    try {
        await interaction.update({
            embeds: [createInfoEmbed(session.onlineOnly ? '🟢 Starting Online Broadcast' : '📢 Starting Broadcast', 'Preparing...')],
            components: []
        });
    } catch { /* ignore */ }

    await startBroadcastExecution({
        broadcastId,
        guildId: session.guildId,
        msgContent: session.message,
        onlineOnly: session.onlineOnly,
        bots,
        ctx: interaction
    });
}

// ================================================================
// 18. Token removal menu
// ================================================================
async function handleClearTokensMenu(message) {
    const tokens = getSharedTokens();
    if (!tokens?.length) return message.reply({ embeds: [createErrorEmbed(MSG.noTokens)] });

    const active = botPool.getActiveBots();
    const menu = new StringSelectMenuBuilder()
        .setCustomId('remove_tokens_menu')
        .setPlaceholder('🤖 Select bots to remove')
        .setMinValues(1)
        .addOptions([{ label: '🗑️ Remove All', description: 'Delete all tokens', value: 'remove_all', emoji: '⚠️' }]);

    // [FIX-2] Use bot ID + [FIX-10] slice(0,24)
    for (const bot of active.slice(0, 24)) {
        if (menu.options.length >= 25) break;
        menu.addOptions([{ label: `🤖 ${bot.tag}`, description: `Remove ${bot.tag}`, value: `remove_id_${bot.id}`, emoji: '❌' }]);
    }

    message.reply({
        components: [new ActionRowBuilder().addComponents(menu)],
        embeds: [createInfoEmbed('🗑️ Remove Bots', '> Select the bots to remove')]
    });
}

// ================================================================
// 19. Help card
// ================================================================
function createHelpEmbed() {
    const p = config.bot.prefix;
    const desc = `
**🤖 Bot Management:**
\`${p}set-tokens <tokens>\` — Add helper bot tokens
\`${p}list-tokens\` — List bots and their status
\`${p}delete-token <ID>\` — Delete a bot
\`${p}edit-token <ID> <new>\` — Replace a token
\`${p}check-tokens\` — Validate tokens
\`${p}clear-tokens\` — Remove bots via menu
\`${p}set-name <name>\` — Change bot names
\`${p}set-avatar [image URL]\` — Change bot avatars (one or all)

**📢 Broadcast Commands:**
\`${p}bc <message>\` — Broadcast to all server members
\`${p}obc <message>\` — Broadcast to online members only

**ℹ️ General:**
\`${p}ping\` — Check latency
\`${p}stats\` — Show statistics
\`${p}help\` — Show this menu
    `.trim();

    return createInfoEmbed('📚 Command List', desc)
        .setThumbnail(mainClient.user?.displayAvatarURL() || null)
        .addFields(
            { name: '👑 Owner',    value: config.owner.name, inline: true },
            { name: '🤖 Version',  value: 'v1.6.1', inline: true },          // [FIX-3]
            { name: '📦 djs',      value: 'v14',  inline: true }
        );
}

// ================================================================
// 20. Main bot events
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

    // [FIX-7] Use ChannelType.DM — commands only inside allowed servers
    if (message.channel.type === ChannelType.DM) return;
    if (!isAllowedGuild(message.guildId)) return;
    handleServerCommand(message);
});

// ================================================================
// 21. Unified interaction handler
// ================================================================
mainClient.on('interactionCreate', async interaction => {
    if (!isAllowedGuild(interaction.guildId)) return;
    if (interaction.isStringSelectMenu()) await handleSelectMenu(interaction);
    else if (interaction.isButton())         await handleButton(interaction);
});

// ================================================================
// 22. Select menu handler
// ================================================================
async function handleSelectMenu(interaction) {
    const id = interaction.customId;
    if (id === 'remove_tokens_menu')   return handleRemoveSelection(interaction);
    if (id === 'name_change_menu')     return handleNameSelection(interaction);
    if (id === 'avatar_change_menu')   return handleAvatarSelection(interaction);
    if (id.startsWith('bcast_select:')) return handleBroadcastSelection(interaction, id.slice('bcast_select:'.length));
}

async function handleRemoveSelection(interaction) {
    if (interaction.values[0] === 'remove_all') {
        const busy = botPool.getActiveBots().filter(b => isBotBusy(b.id));
        if (busy.length) {
            const busyLines = describeBusyBots(busy, interaction.guildId);
            return interaction.update({
                embeds: [createErrorEmbed(`**Cannot remove all bots — some of them are currently busy**\n\n${busyLines.join('\n')}`)],
                components: []
            });
        }
        await interaction.update({ embeds: [createWarningEmbed('Removing all bots...')], components: [] });
        await botPool.destroyAll();
        saveSharedTokens([]);
        await interaction.editReply({ embeds: [createSuccessEmbed('All bots removed ✓')] });
        return;
    }

    // [FIX-2] Extract IDs then remove
    const idsToRemove = interaction.values.map(v => v.replace('remove_id_', ''));
    await interaction.update({ embeds: [createWarningEmbed(`Removing ${idsToRemove.length} bot(s)...`)], components: [] });

    let tokens = getSharedTokens();
    let count = 0, skippedBusy = 0;

    for (const botId of idsToRemove) {
        const token = botPool.getTokenById(botId); // [FIX-2]
        const entry = token ? botPool.getBot(token) : null;
        if (entry && isBotBusy(entry.id)) {
            skippedBusy++;
            await interaction.channel.send({ embeds: [createErrorEmbed(`Skipped **${entry.tag}** because it is currently broadcasting`)] }).catch(() => {});
            continue;
        }
        if (token) {
            const r = await botPool.removeBot(token);
            if (r.success) {
                tokens = tokens.filter(t => t !== token);
                count++;
                await interaction.channel.send({ embeds: [createSuccessEmbed(`Removed **${r.tag}** ✓`)] });
            }
        }
    }

    saveSharedTokens(tokens);
    let result = `Removed ${count} bot(s) ✓ — remaining: ${tokens.length}`;
    if (skippedBusy) result += ` | skipped ${skippedBusy} busy`;
    await interaction.editReply({ embeds: [createSuccessEmbed(result)] });
}

async function handleNameSelection(interaction) {
    const guildId = interaction.guildId;
    const newName = safeGet(`new_name_${guildId}`);
    if (!newName) return interaction.update({ embeds: [createErrorEmbed('This session has expired, run the command again')], components: [] });

    await interaction.update({ embeds: [createWarningEmbed('Changing names...\n⚠️ Only twice per hour')], components: [] });

    let bots;
    if (interaction.values[0] === 'name_all') {
        bots = botPool.getActiveBots().slice(0, 2);
    } else {
        // [FIX-2] Extract IDs
        const ids = interaction.values.map(v => v.replace('name_id_', ''));
        bots = ids.map(id => {
            const token = botPool.getTokenById(id);
            return token ? botPool.getBot(token) : null;
        }).filter(Boolean).slice(0, 2); // Keep limit of 2 as before
    }

    let ok = 0, fail = 0;
    for (const bot of bots) {
        try {
            await bot.client.user.setUsername(newName);
            ok++;
        } catch (err) {
            fail++;
            await interaction.channel.send({ embeds: [createErrorEmbed(`Failed to rename **${bot.tag}**: ${err.message}`)] });
        }
    }

    await interaction.editReply({ embeds: [createSuccessEmbed(`Completed ✓ — success: ${ok} | failed: ${fail}`)] });
}

// [PATCH] Avatar selection handler — same pattern as handleNameSelection
async function handleAvatarSelection(interaction) {
    const guildId = interaction.guildId || config.guild.ids[0];
    const pending = safeGet(`new_avatar_${guildId}`);
    if (!pending) return interaction.update({ embeds: [createErrorEmbed('This session has expired, run the command again')], components: [] });

    // All bots are shared between allowed servers
    const pool = botPool.getActiveBots();

    let bots;
    if (interaction.values[0] === 'avatar_all') {
        bots = pool;
    } else {
        const ids = interaction.values.map(v => v.replace('avatar_id_', ''));
        bots = ids.map(id => pool.find(b => String(b.id) === id)).filter(Boolean);
    }
    if (!bots.length) {
        safeDelete(`new_avatar_${guildId}`);
        return interaction.update({ embeds: [createErrorEmbed('Selected bots not found')], components: [] });
    }

    await interaction.update({ embeds: [createWarningEmbed('Preparing the image...\n⚠️ Only twice per hour per bot')], components: [] });

    const fetchImageBuffer = async (url) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (!buf.length) throw new Error('Empty file');
        if (buf.length > 10 * 1024 * 1024) throw new Error('Image is larger than 10MB');
        return buf;
    };

    let buffer = null;
    try {
        if (pending.url) {
            buffer = await fetchImageBuffer(pending.url);
        } else {
            // No image attached to the command: ask the invoker in the same channel
            await interaction.editReply({ embeds: [createWarningEmbed('📷 Send an image (attachment) or a direct image URL within 60 seconds — it will be used for the selected bots')], components: [] });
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
        const text = pending.url ? `Failed to download the image: ${err.message}` : 'Timed out waiting for the image';
        return interaction.editReply({ embeds: [createErrorEmbed(text)], components: [] }).catch(() => {});
    }

    await interaction.editReply({ embeds: [createWarningEmbed(`Changing avatars for ${bots.length} bot(s)...`)], components: [] }).catch(() => {});

    let ok = 0, fail = 0;
    for (const bot of bots) {
        try {
            await bot.client.user.setAvatar(buffer);
            ok++;
        } catch (err) {
            fail++;
            await interaction.channel.send({ embeds: [createErrorEmbed(`Failed to change avatar of **${bot.tag}**: ${err.message}`)] }).catch(() => {});
        }
    }

    safeDelete(`new_avatar_${guildId}`);
    await interaction.editReply({ embeds: [createSuccessEmbed(`Completed ✓ — success: ${ok} | failed: ${fail}`)] });
}

// ================================================================
// 23. Button handler
// ================================================================
async function handleButton(interaction) {
    const id = interaction.customId;

    // [FIX-8] Stop broadcast button — tied to the broadcast ID
    if (id.startsWith('stop_broadcast:')) {
        const broadcastId = id.slice('stop_broadcast:'.length);
        const state = activeBroadcasts.get(broadcastId);
        if (state && state.isRunning && state.guildId === interaction.guildId) {
            state.isRunning = false;
            await interaction.update({
                embeds: [createWarningEmbed('**⏹ Stopping the broadcast...**\nIt will stop after the current messages finish')],
                components: []
            });
        } else {
            await interaction.reply({ embeds: [createErrorEmbed('There is no active broadcast right now')], ephemeral: true });
        }
        return;
    }

    // Cancel broadcast
    if (id.startsWith('bcast_cancel:')) {
        const sessionId = id.slice('bcast_cancel:'.length);
        const session = broadcastSessions.get(sessionId);
        if (session && session.guildId === interaction.guildId) broadcastSessions.delete(sessionId);
        await interaction.update({ embeds: [createErrorEmbed(MSG.broadcastCancelled)], components: [] });
        return;
    }

    // Confirm broadcast
    if (id.startsWith('bcast_confirm:')) {
        return handleBroadcastConfirm(interaction, id.slice('bcast_confirm:'.length));
    }
}

// ================================================================
// 24. Periodic tasks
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
// 25. Login
// ================================================================
migrateLegacyTokens();
mainClient.login(BOT_TOKEN).catch(err => { // [FIX-1]
    console.error(chalk.red('✗ Login failed:'), err.message);
    console.log(chalk.yellow('→ Check BOT_TOKEN in .env file'));
    process.exit(1);
});

// ================================================================
// 26. Graceful shutdown
// ================================================================
async function shutdown(sig) {
    console.log(chalk.yellow(`\n→ Signal ${sig} — shutting down...`));
    for (const state of activeBroadcasts.values()) state.isRunning = false;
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






