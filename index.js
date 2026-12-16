require("dotenv").config();
const db = require("pro.db");
const fs = require("fs");
const path = require("path");
const chalk = require("chalk");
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
  ChannelType
} = require("discord.js");
console.log(chalk.cyan("\n╔═══════════════════════════════════════════════════════════════════════════════╗\n║                                                                               ║\n║   ██████╗ ██████╗  █████╗  ██████╗ ██████╗  ██████╗ █████╗ ███████╗████████╗  ║\n║   ██╔══██╗██╔══██╗██╔══██╗██╔════╝██╔═══██╗██╔════╝██╔══██╗██╔════╝╚══██╔══╝  ║\n║   ██████╔╝██████╔╝███████║██║     ██║   ██║██║     ███████║███████╗   ██║     ║\n║   ██╔══██╗██╔══██╗██╔══██║██║     ██║   ██║██║     ██╔══██║╚════██║   ██║     ║\n║   ██████╔╝██║  ██║██║  ██║╚██████╗╚██████╔╝╚██████╗██║  ██║███████║   ██║     ║\n║   ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚═════╝  ╚═════╝╚═╝  ╚═╝╚══════╝   ╚═╝     ║\n║                                                                               ║\n║            BroadCast Controle                                                 ║\n║            Advanced Multi-Bot Smart Broadcast System                          ║\n║                        Version V1.6.1                                         ║\n║                                                                               ║\n║   © 2024 Ahmed Amine(2.7m)                                                    ║\n║   https://discord.com/users/580414690472230962                                ║\n║   https://discord.gg/x2QqPMP9WB                                               ║\n║                                                                               ║\n╚═══════════════════════════════════════════════════════════════════════════════╝\n"));
const BOT_TOKEN = process.env.BOT_TOKEN;
if (!BOT_TOKEN) {
  console.error(chalk.red("✗ BOT_TOKEN not found in .env file"));
  console.log(chalk.yellow("→ Create .env file and add: BOT_TOKEN=Your_Token_Here"));
  process.exit(1);
}
let config;
try {
  config = JSON.parse(fs.readFileSync(path.join(__dirname, "config.json"), "utf8"));
  if (!config.owner?.id || config.owner.id === "YOUR_OWNER_ID_HERE") {
    console.error(chalk.red("✗ Please set owner.id in config.json"));
    process.exit(1);
  }
  if (!config.guild?.id || config.guild.id === "YOUR_GUILD_ID_HERE") {
    console.error(chalk.red("✗ Please set guild.id in config.json"));
    process.exit(1);
  }
  console.log(chalk.green("✓ Configuration loaded"));
} catch (a0_0x38edb5) {
  console.error(chalk.red("✗ Error loading config.json:"), a0_0x38edb5.message);
  process.exit(1);
}
const MSG = {
  noPermission: "**عذراً، لا تملك الصلاحيات الكافية**",
  noTokens: "**لا توجد توكنات بوتات مساعدة في هذا السيرفر**",
  broadcastCancelled: "**✓ تم إلغاء عملية البرودكاست**",
  broadcastComplete: "**✓ اكتملت عملية البرودكاست!**",
  adminOnly: "**هذا الأمر متاح فقط للمشرفين (Administrator)**",
  ownerOnly: "**هذا الأمر متاح فقط لمالك البوت**",
  mainBotCannotSend: "**لا يمكن إضافة توكن البوت الرئيسي — هو المنظّم فقط**",
  broadcastAlreadyRunning: "**يوجد برودكاست قيد التشغيل، انتظر حتى ينتهي**",
  noMembers: "**لم يتم العثور على أعضاء مستهدفين**",
  messageTooLong: "**الرسالة تتجاوز 2000 حرف**"
};
const COLORS = {
  primary: "#2f3136",
  success: "#00ff00",
  error: "#ff0000",
  warning: "#ffff00",
  info: "#00ffff"
};
const BCAST = {
  minDelay: 4000,
  maxDelay: 8000,
  batchSize: 15,
  batchRestMin: 20000,
  batchRestMax: 30000,
  safetyErrorThreshold: 5,
  safetyRestDuration: 45000,
  membersPerBot: 500,
  panelUpdateInterval: 5000,
  healthCheckInterval: 1800000
};
function safeDelete(_0x486618) {
  try {
    if (db.has(_0x486618)) {
      db.delete(_0x486618);
      return true;
    }
  } catch (_0x28c4d3) {}
  return false;
}
function safeGet(_0xf704b6, _0x3181a3 = null) {
  try {
    const _0xd52f4a = db.get(_0xf704b6);
    if (_0xd52f4a !== undefined && _0xd52f4a !== null) {
      return _0xd52f4a;
    } else {
      return _0x3181a3;
    }
  } catch {
    return _0x3181a3;
  }
}
function safeSet(_0x395983, _0x472715) {
  try {
    db.set(_0x395983, _0x472715);
    return true;
  } catch (_0x286324) {
    console.error(chalk.red("✗ DB set error [" + _0x395983 + "]:"), _0x286324.message);
    return false;
  }
}
const delay = _0x176163 => new Promise(_0x50bac4 => setTimeout(_0x50bac4, _0x176163));
const randomBetween = (_0x5e1a3e, _0x14bb47) => Math.floor(Math.random() * (_0x14bb47 - _0x5e1a3e + 1)) + _0x5e1a3e;
const formatNumber = _0xb12f => _0xb12f.toLocaleString("en-US");
const truncateToken = _0x546f1d => !_0x546f1d || _0x546f1d.length < 10 ? "***" : _0x546f1d.substring(0, 6) + "..." + _0x546f1d.substring(_0x546f1d.length - 4);
function shuffleArray(_0x122037) {
  const _0x598687 = [..._0x122037];
  for (let _0x1d9123 = _0x598687.length - 1; _0x1d9123 > 0; _0x1d9123--) {
    const _0xfd0021 = Math.floor(Math.random() * (_0x1d9123 + 1));
    [_0x598687[_0x1d9123], _0x598687[_0xfd0021]] = [_0x598687[_0xfd0021], _0x598687[_0x1d9123]];
  }
  return _0x598687;
}
function formatDuration(_0x14f661) {
  const _0x548891 = Math.floor(_0x14f661 / 1000);
  const _0x47c2cd = Math.floor(_0x548891 / 60);
  const _0x33c437 = Math.floor(_0x47c2cd / 60);
  if (_0x33c437 > 0) {
    return _0x33c437 + "h " + _0x47c2cd % 60 + "m " + _0x548891 % 60 + "s";
  }
  if (_0x47c2cd > 0) {
    return _0x47c2cd + "m " + _0x548891 % 60 + "s";
  }
  return _0x548891 + "s";
}
function createSuccessEmbed(_0x2b5ce4) {
  return new EmbedBuilder().setDescription("✅ " + _0x2b5ce4).setColor(COLORS.success).setTimestamp();
}
function createErrorEmbed(_0xed0f23) {
  return new EmbedBuilder().setDescription("❌ " + _0xed0f23).setColor(COLORS.error).setTimestamp();
}
function createWarningEmbed(_0x4f4c30) {
  return new EmbedBuilder().setDescription("⚠️ " + _0x4f4c30).setColor(COLORS.warning).setTimestamp();
}
function createInfoEmbed(_0x7dd245, _0x1f178e) {
  return new EmbedBuilder().setTitle(_0x7dd245).setDescription(_0x1f178e).setColor(COLORS.primary).setTimestamp().setFooter({
    text: config.owner.name + " © " + new Date().getFullYear(),
    iconURL: global.mainClient?.user?.displayAvatarURL()
  });
}
function createBroadcastPanelEmbed(_0x3c0fc5) {
  const _0x18446d = Date.now() - _0x3c0fc5.startTime;
  const _0x4ed825 = _0x3c0fc5.totalSent + _0x3c0fc5.totalFailed + _0x3c0fc5.totalSkipped;
  const _0x536c93 = _0x4ed825 > 0 ? (_0x3c0fc5.totalSent / _0x4ed825 * 100).toFixed(1) : "0.0";
  let _0x5e4376 = ["**📊 الإحصائيات**", "├ 👥 Targets: **" + formatNumber(_0x3c0fc5.totalMembers) + "**", "├ ✅ Sent: **" + formatNumber(_0x3c0fc5.totalSent) + "**", "├ ❌ Failed: **" + formatNumber(_0x3c0fc5.totalFailed) + "**", "├ ⏭ DMs Closed: **" + formatNumber(_0x3c0fc5.totalSkipped) + "**", "├ 📈 Success: **" + _0x536c93 + "%**", "├ ⏱ Elapsed: **" + formatDuration(_0x18446d) + "**", "└ 📋 Queue: **" + formatNumber(_0x3c0fc5.queue.length) + "**", "", "**🤖 Helper Bots:**"].join("\n");
  for (const _0x484b60 of _0x3c0fc5.bots) {
    _0x5e4376 += "\n" + _0x484b60.status + " **" + _0x484b60.tag + "** — " + formatNumber(_0x484b60.sent) + " ✅ | " + formatNumber(_0x484b60.failed) + " ❌ | " + formatNumber(_0x484b60.skipped) + " ⏭";
  }
  return new EmbedBuilder().setTitle("📢 Broadcast Control Panel").setDescription(_0x5e4376).setColor(COLORS.info).setTimestamp();
}
function createFinalSummaryEmbed(_0x4bac86) {
  const _0x174839 = Date.now() - _0x4bac86.startTime;
  const _0x5dcaab = _0x4bac86.totalSent + _0x4bac86.totalFailed + _0x4bac86.totalSkipped;
  const _0x400009 = _0x5dcaab > 0 ? (_0x4bac86.totalSent / _0x5dcaab * 100).toFixed(1) : "0.0";
  const _0x5deadd = parseFloat(_0x400009) >= 80 ? COLORS.success : parseFloat(_0x400009) >= 50 ? COLORS.warning : COLORS.error;
  const _0x35c4b9 = ["✅ **" + MSG.broadcastComplete + "**", "", "**📊 النتيجة النهائية:**", "├ 👥 Targets: **" + formatNumber(_0x4bac86.totalMembers) + "**", "├ ✅ Succeeded: **" + formatNumber(_0x4bac86.totalSent) + "**", "├ ❌ Failed: **" + formatNumber(_0x4bac86.totalFailed) + "**", "├ ⏭ DMs Closed: **" + formatNumber(_0x4bac86.totalSkipped) + "**", "├ 📈 Success: **" + _0x400009 + "%**", "└ ⏱ Duration: **" + formatDuration(_0x174839) + "**"].join("\n");
  return new EmbedBuilder().setTitle("📊 Final Broadcast Report").setDescription(_0x35c4b9).setColor(_0x5deadd).setTimestamp();
}
class BotPool {
  constructor() {
    this.bots = new Map();
    this.initialized = false;
  }
  async initialize() {
    console.log(chalk.blue("→ Initializing helper bots..."));
    await delay(3000);
    this.initialized = true;
    const _0x4ef137 = db.fetchAll();
    if (!_0x4ef137 || typeof _0x4ef137 !== "object") {
      return;
    }
    const _0x1c21ff = new Set();
    let _0x2a61c5 = 0;
    let _0x3e571e = 0;
    for (const _0x2aceb3 of Object.keys(_0x4ef137)) {
      if (!_0x2aceb3.startsWith("tokens_")) {
        continue;
      }
      const _0x49001a = _0x2aceb3.replace("tokens_", "");
      const _0x4efe9a = _0x4ef137[_0x2aceb3];
      if (!Array.isArray(_0x4efe9a)) {
        continue;
      }
      for (const _0x139184 of _0x4efe9a) {
        if (_0x1c21ff.has(_0x139184)) {
          continue;
        }
        _0x1c21ff.add(_0x139184);
        await delay(2000);
        const _0x452198 = await this.addBot(_0x139184, _0x49001a);
        if (_0x452198.success) {
          _0x2a61c5++;
          console.log(chalk.green("  ✓ " + _0x452198.tag));
        } else {
          _0x3e571e++;
          console.log(chalk.red("  ✗ " + truncateToken(_0x139184)));
        }
      }
    }
    console.log(chalk.green("✓ " + _0x2a61c5 + " bot(s) active" + (_0x3e571e ? " | " + _0x3e571e + " failed" : "")));
  }
  async activatePendingBots(_0x1ced49) {
    const _0x136630 = safeGet("tokens_" + _0x1ced49, []);
    let _0x2ea6f1 = 0;
    for (const _0x5d6a1a of _0x136630) {
      if (this.bots.has(_0x5d6a1a)) {
        continue;
      }
      await delay(2000);
      const _0x211d33 = await this.addBot(_0x5d6a1a, _0x1ced49);
      if (_0x211d33.success) {
        _0x2ea6f1++;
      }
    }
    return _0x2ea6f1;
  }
  async addBot(_0x35d66a, _0xaf6725) {
    if (this.bots.has(_0x35d66a)) {
      return {
        success: true,
        tag: this.bots.get(_0x35d66a).tag,
        alreadyExists: true
      };
    }
    if (_0x35d66a === BOT_TOKEN) {
      return {
        success: false,
        error: "main_bot_token"
      };
    }
    try {
      const _0x3c5c73 = {
        intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildPresences, GatewayIntentBits.DirectMessages]
      };
      const _0x56c170 = new Client(_0x3c5c73);
      await _0x56c170.login(_0x35d66a);
      _0x56c170.user.setStatus(PresenceUpdateStatus.Idle);
      const _0x19c70f = {
        client: _0x56c170,
        guildId: _0xaf6725,
        tag: _0x56c170.user.tag,
        id: _0x56c170.user.id,
        username: _0x56c170.user.username,
        discriminator: _0x56c170.user.discriminator,
        status: "online",
        addedAt: Date.now()
      };
      this.bots.set(_0x35d66a, _0x19c70f);
      _0x56c170.on("disconnect", () => {
        _0x19c70f.status = "disconnected";
      });
      _0x56c170.on("ready", () => {
        _0x19c70f.status = "online";
      });
      const _0x21bf19 = {
        success: true,
        tag: _0x56c170.user.tag,
        id: _0x56c170.user.id
      };
      return _0x21bf19;
    } catch (_0x369e39) {
      const _0x49b6ce = {
        success: false,
        error: _0x369e39.message
      };
      return _0x49b6ce;
    }
  }
  async removeBot(_0x102281) {
    const _0x2714d8 = this.bots.get(_0x102281);
    if (!_0x2714d8) {
      return {
        success: false,
        error: "not found"
      };
    }
    try {
      _0x2714d8.client.destroy();
    } catch {}
    this.bots.delete(_0x102281);
    console.log(chalk.yellow("→ Bot removed: " + _0x2714d8.tag));
    const _0xb37f22 = {
      success: true,
      tag: _0x2714d8.tag
    };
    return _0xb37f22;
  }
  getTokenById(_0x400e72) {
    for (const [_0x40bf09, _0x5da372] of this.bots) {
      if (_0x5da372.id === _0x400e72) {
        return _0x40bf09;
      }
    }
    return null;
  }
  getActiveBots() {
    return [...this.bots.values()].filter(_0x3acb35 => _0x3acb35.status === "online").map(_0x3a4135 => ({
      ..._0x3a4135
    }));
  }
  getBot(_0x2aa851) {
    return this.bots.get(_0x2aa851) || null;
  }
  getCount() {
    return this.bots.size;
  }
  async healthCheck() {
    console.log(chalk.blue("→ Periodic bot health check..."));
    let _0x489e78 = 0;
    for (const [_0x1415d7, _0xa662f] of this.bots) {
      try {
        if (!_0xa662f.client?.ws || _0xa662f.client.ws.ping <= 0) {
          try {
            _0xa662f.client.destroy();
          } catch {}
          const _0x377508 = {
            intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildPresences, GatewayIntentBits.DirectMessages]
          };
          const _0xb3ff1e = new Client(_0x377508);
          await _0xb3ff1e.login(_0x1415d7);
          _0xb3ff1e.user.setStatus(PresenceUpdateStatus.Idle);
          _0xa662f.client = _0xb3ff1e;
          _0xa662f.status = "online";
          _0x489e78++;
        }
      } catch {
        _0xa662f.status = "offline";
      }
    }
    console.log(chalk.green("✓ Health check complete — " + this.getActiveBots().length + "/" + this.getCount() + " active" + (_0x489e78 ? " (" + _0x489e78 + " restored)" : "")));
  }
  async destroyAll() {
    for (const [, _0xd4abb5] of this.bots) {
      try {
        _0xd4abb5.client.destroy();
      } catch {}
    }
    this.bots.clear();
    console.log(chalk.yellow("→ All bot connections closed"));
  }
}
const a0_0x52002a = {
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildPresences, GatewayIntentBits.DirectMessages]
};
const mainClient = new Client(a0_0x52002a);
global.mainClient = mainClient;
const botPool = new BotPool();
const broadcastState = {
  isRunning: false,
  queue: [],
  totalSent: 0,
  totalFailed: 0,
  totalSkipped: 0,
  totalMembers: 0,
  startTime: null,
  bots: [],
  controlMsg: null,
  channel: null,
  updater: null,
  guildId: null
};
function isBroadcasting() {
  return broadcastState.isRunning;
}
function acquireLock() {
  if (broadcastState.isRunning) {
    return false;
  }
  broadcastState.isRunning = true;
  return true;
}
function releaseLock() {
  broadcastState.isRunning = false;
  broadcastState.queue = [];
  broadcastState.totalSent = 0;
  broadcastState.totalFailed = 0;
  broadcastState.totalSkipped = 0;
  broadcastState.totalMembers = 0;
  broadcastState.startTime = null;
  broadcastState.bots = [];
  broadcastState.controlMsg = null;
  broadcastState.channel = null;
  broadcastState.guildId = null;
  if (broadcastState.updater) {
    clearInterval(broadcastState.updater);
    broadcastState.updater = null;
  }
}
process.on("uncaughtException", _0x22100a => console.error(chalk.red("🚨 Uncaught:"), _0x22100a));
process.on("unhandledRejection", _0x24bd89 => {
  if (_0x24bd89 instanceof DiscordAPIError) {
    console.error(chalk.red("🚨 Discord API [" + _0x24bd89.code + "]:"), _0x24bd89.message);
  } else {
    console.error(chalk.red("🚨 Rejection:"), _0x24bd89);
  }
});
let memberFetchLock = false;
async function fetchMembersWithRetry(_0x957650, _0x1c6fb8 = 6) {
  let _0x349f26;
  for (let _0x2bd2f7 = 1; _0x2bd2f7 <= _0x1c6fb8; _0x2bd2f7++) {
    while (memberFetchLock) {
      await delay(2500);
    }
    memberFetchLock = true;
    try {
      console.log(chalk.blue("→ Fetching members (" + _0x2bd2f7 + "/" + _0x1c6fb8 + ")..."));
      await _0x957650.members.fetch();
      console.log(chalk.green("✓ Members fetched"));
      return;
    } catch (_0x55faa6) {
      _0x349f26 = _0x55faa6;
      const _0x703ba1 = _0x55faa6.message || "";
      const _0xb84526 = _0x703ba1.match(/Retry after (\d+(?:\.\d+)?)/i);
      if (_0xb84526) {
        const _0x1a15eb = Math.min(parseFloat(_0xb84526[1]) * 1000 * _0x2bd2f7 + 3000, 90000);
        console.log(chalk.yellow("→ Rate limit, waiting " + (_0x1a15eb / 1000).toFixed(0) + "s"));
        await delay(_0x1a15eb);
      } else if (_0x55faa6.code === 429 || _0x55faa6.status === 429) {
        const _0x48b97c = Math.min((_0x55faa6.retryAfter || 10) * 1000 * _0x2bd2f7, 60000);
        await delay(_0x48b97c);
      } else if (_0x703ba1.includes("rate limited") || _0x703ba1.includes("opcode 8")) {
        await delay(Math.min(_0x2bd2f7 * 15000, 60000));
      } else {
        throw _0x55faa6;
      }
    } finally {
      memberFetchLock = false;
    }
  }
  throw _0x349f26;
}
async function getBroadcastMembers(_0x1f648e, _0xdac901 = false) {
  let _0x4dbda3 = mainClient.guilds.cache.get(_0x1f648e);
  if (!_0x4dbda3) {
    for (const _0x531670 of botPool.getActiveBots()) {
      _0x4dbda3 = _0x531670.client.guilds.cache.get(_0x1f648e);
      if (_0x4dbda3) {
        break;
      }
    }
    if (!_0x4dbda3) {
      throw new Error("Bot is not in the server");
    }
  }
  if (_0x4dbda3.members.cache.size < _0x4dbda3.memberCount) {
    await fetchMembersWithRetry(_0x4dbda3);
  }
  const _0x4b5b24 = _0xdac901 ? _0x2f4dd7 => !_0x2f4dd7.user.bot && _0x2f4dd7.presence && ["online", "idle", "dnd"].includes(_0x2f4dd7.presence.status) : _0x14dcc9 => !_0x14dcc9.user.bot;
  return [..._0x4dbda3.members.cache.filter(_0x4b5b24).values()];
}
async function runWorker(_0xaf849b, _0x30c6c0, _0x59fbc5) {
  let _0x41be8a = 0;
  let _0x169bee = 0;
  let _0x2e5270 = 0;
  let _0x2d5023 = 0;
  while (broadcastState.queue.length > 0 && broadcastState.isRunning) {
    const _0x117f1c = broadcastState.queue.shift();
    if (!_0x117f1c) {
      continue;
    }
    try {
      const _0x574c3e = await _0xaf849b.users.fetch(_0x117f1c.id);
      await _0x574c3e.send("<@" + _0x117f1c.id + "> " + _0x30c6c0);
      _0x41be8a++;
      _0x2d5023 = 0;
      broadcastState.totalSent++;
      if (broadcastState.bots[_0x59fbc5]) {
        broadcastState.bots[_0x59fbc5].sent = _0x41be8a;
        broadcastState.bots[_0x59fbc5].status = "🟢 Active";
      }
      if (_0x41be8a % BCAST.batchSize === 0) {
        if (broadcastState.bots[_0x59fbc5]) {
          broadcastState.bots[_0x59fbc5].status = "🟡 Resting";
        }
        await delay(randomBetween(BCAST.batchRestMin, BCAST.batchRestMax));
        if (broadcastState.bots[_0x59fbc5]) {
          broadcastState.bots[_0x59fbc5].status = "🟢 Active";
        }
      }
      await delay(randomBetween(BCAST.minDelay, BCAST.maxDelay));
    } catch (_0x58a33b) {
      const _0xbb0f99 = _0x58a33b.code || _0x58a33b.status;
      if (_0xbb0f99 === 50007 || _0xbb0f99 === 0) {
        _0x2e5270++;
        broadcastState.totalSkipped++;
        _0x2d5023 = 0;
      } else if (_0xbb0f99 === 429) {
        const _0x11f94d = _0x58a33b.retryAfter ? _0x58a33b.retryAfter * 1000 : 10000;
        if (broadcastState.bots[_0x59fbc5]) {
          broadcastState.bots[_0x59fbc5].status = "🟡 Rate Limited";
        }
        await delay(_0x11f94d);
        broadcastState.queue.unshift(_0x117f1c);
        if (broadcastState.bots[_0x59fbc5]) {
          broadcastState.bots[_0x59fbc5].status = "🟢 Active";
        }
        continue;
      } else if (_0xbb0f99 === 10013) {
        _0x169bee++;
        broadcastState.totalFailed++;
      } else if (_0xbb0f99 === 50001 || _0xbb0f99 === 50013) {
        _0x169bee++;
        broadcastState.totalFailed++;
        if (broadcastState.bots[_0x59fbc5]) {
          broadcastState.bots[_0x59fbc5].status = "🔴 Banned";
        }
        console.log(chalk.red("✗ " + _0xaf849b.user?.tag + " banned, stopping worker"));
        break;
      } else {
        _0x169bee++;
        broadcastState.totalFailed++;
        _0x2d5023++;
      }
      if (broadcastState.bots[_0x59fbc5]) {
        broadcastState.bots[_0x59fbc5].failed = _0x169bee;
        broadcastState.bots[_0x59fbc5].skipped = _0x2e5270;
      }
      if (_0x2d5023 >= BCAST.safetyErrorThreshold) {
        if (broadcastState.bots[_0x59fbc5]) {
          broadcastState.bots[_0x59fbc5].status = "🔴 Safety Mode";
        }
        await delay(BCAST.safetyRestDuration);
        _0x2d5023 = 0;
        if (broadcastState.bots[_0x59fbc5]) {
          broadcastState.bots[_0x59fbc5].status = "🟢 Active";
        }
      }
    }
  }
  if (broadcastState.bots[_0x59fbc5]) {
    const _0x4a5d5a = broadcastState.bots[_0x59fbc5].status;
    if (_0x4a5d5a !== "🔴 Banned") {
      broadcastState.bots[_0x59fbc5].status = "💤 Done";
    }
  }
  const _0x4bbabd = {
    sent: _0x41be8a,
    failed: _0x169bee,
    skipped: _0x2e5270
  };
  return _0x4bbabd;
}
async function updateControlPanel() {
  if (!broadcastState.controlMsg) {
    return;
  }
  try {
    await broadcastState.controlMsg.edit({
      embeds: [createBroadcastPanelEmbed({
        ...broadcastState
      })],
      components: [buildStopBroadcastRow(broadcastState.guildId)]
    });
  } catch {
    if (broadcastState.updater) {
      clearInterval(broadcastState.updater);
    }
  }
}
function buildStopBroadcastRow(_0x39bdc5) {
  return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("stop_broadcast_" + _0x39bdc5).setLabel("⏹ Stop Broadcast").setStyle(ButtonStyle.Danger));
}
async function startBroadcastExecution(_0x36cf05, _0x5170dd, _0x4ffe9b = false, _0x4f2502) {
  if (!acquireLock()) {
    return sendReply(_0x4f2502, {
      embeds: [createErrorEmbed(MSG.broadcastAlreadyRunning)]
    });
  }
  try {
    let _0x3e7999 = botPool.getActiveBots();
    if (_0x3e7999.length === 0) {
      const _0x59bbf7 = await botPool.activatePendingBots(_0x36cf05);
      if (_0x59bbf7 > 0) {
        _0x3e7999 = botPool.getActiveBots();
      }
    }
    if (_0x3e7999.length === 0) {
      await sendReply(_0x4f2502, {
        embeds: [createErrorEmbed("**No active helper bots**\nUse `+set-tokens` to add tokens")]
      });
      releaseLock();
      return;
    }
    let _0x18d90d;
    try {
      _0x18d90d = await getBroadcastMembers(_0x36cf05, _0x4ffe9b);
    } catch (_0x51c467) {
      await sendReply(_0x4f2502, {
        embeds: [createErrorEmbed("⚠️ **خطأ في جلب الأعضاء:**\n" + _0x51c467.message)]
      });
      releaseLock();
      return;
    }
    if (_0x18d90d.length === 0) {
      await sendReply(_0x4f2502, {
        embeds: [createWarningEmbed(MSG.noMembers)]
      });
      releaseLock();
      return;
    }
    const _0xb9b198 = Math.ceil(_0x18d90d.length / BCAST.membersPerBot);
    if (_0x3e7999.length < _0xb9b198) {
      await sendReply(_0x4f2502, {
        embeds: [createWarningEmbed("**تنبيه: عدد البوتات غير كافٍ**\n\n" + ("👥 الأعضاء: **" + formatNumber(_0x18d90d.length) + "**\n") + ("🤖 موصى به: **" + _0xb9b198 + "** بوت\n") + ("✅ متاح: **" + _0x3e7999.length + "** بوت\n\n") + "سيتم المتابعة لكن قد تكون البوتات أبطأ")]
      });
    }
    broadcastState.queue = shuffleArray(_0x18d90d);
    broadcastState.totalMembers = broadcastState.queue.length;
    broadcastState.totalSent = 0;
    broadcastState.totalFailed = 0;
    broadcastState.totalSkipped = 0;
    broadcastState.startTime = Date.now();
    broadcastState.guildId = _0x36cf05;
    const _0x45955a = _0x4f2502.channel || (await _0x4f2502.author?.createDM());
    broadcastState.channel = _0x45955a;
    broadcastState.bots = _0x3e7999.map(_0x42e4a8 => ({
      tag: _0x42e4a8.tag,
      id: _0x42e4a8.id,
      sent: 0,
      failed: 0,
      skipped: 0,
      status: "🟢 Active"
    }));
    const _0x631abb = {
      ...broadcastState
    };
    const _0x33c4df = createBroadcastPanelEmbed(_0x631abb);
    broadcastState.controlMsg = await _0x45955a.send({
      embeds: [_0x33c4df],
      components: [buildStopBroadcastRow(_0x36cf05)]
    });
    console.log(chalk.blue("→ Starting broadcast for " + broadcastState.totalMembers + " members with " + _0x3e7999.length + " bots"));
    broadcastState.updater = setInterval(updateControlPanel, BCAST.panelUpdateInterval);
    await Promise.all(_0x3e7999.map((_0x46d924, _0x17596f) => runWorker(_0x46d924.client, _0x5170dd, _0x17596f)));
    clearInterval(broadcastState.updater);
    broadcastState.updater = null;
    await broadcastState.controlMsg.edit({
      embeds: [createFinalSummaryEmbed({
        ...broadcastState
      })],
      components: []
    });
    console.log(chalk.green("✓ Broadcast complete — ✅" + broadcastState.totalSent + " ❌" + broadcastState.totalFailed + " ⏭" + broadcastState.totalSkipped));
  } catch (_0x43d7d2) {
    console.error(chalk.red("✗ Broadcast engine error:"), _0x43d7d2.message);
    try {
      const _0x2aa9d1 = createErrorEmbed("حدث خطأ غير متوقع:\n" + _0x43d7d2.message);
      const _0x5acc68 = {
        embeds: [_0x2aa9d1],
        components: []
      };
      const _0x4dd389 = {
        embeds: [_0x2aa9d1]
      };
      if (broadcastState.controlMsg) {
        await broadcastState.controlMsg.edit(_0x5acc68);
      } else if (broadcastState.channel) {
        await broadcastState.channel.send(_0x4dd389);
      }
    } catch {}
  } finally {
    safeDelete("broadcast_message_" + _0x36cf05);
    safeDelete("broadcast_type_" + _0x36cf05);
    safeDelete("broadcast_tokens_" + _0x36cf05);
    safeDelete("broadcast_reply_" + _0x36cf05);
    safeDelete("online_broadcast_message_" + _0x36cf05);
    safeDelete("online_broadcast_type_" + _0x36cf05);
    safeDelete("online_broadcast_tokens_" + _0x36cf05);
    safeDelete("online_broadcast_reply_" + _0x36cf05);
    releaseLock();
  }
}
function isInteraction(_0x31f4aa) {
  return _0x31f4aa && (typeof _0x31f4aa.isButton === "function" || typeof _0x31f4aa.isStringSelectMenu === "function");
}
async function sendReply(_0x6b2f5a, _0x5dd927) {
  try {
    if (isInteraction(_0x6b2f5a)) {
      if (_0x6b2f5a.deferred || _0x6b2f5a.replied) {
        return _0x6b2f5a.editReply(_0x5dd927);
      }
      return _0x6b2f5a.reply(_0x5dd927);
    }
    return _0x6b2f5a.reply(_0x5dd927);
  } catch {
    try {
      return _0x6b2f5a.channel?.send(_0x5dd927);
    } catch {}
  }
}
function checkOwner(_0x175a04) {
  try {
    const __m = _0x175a04.member || _0x175a04.guild?.members?.cache?.get(_0x175a04.author?.id);
    if (__m?.permissions?.has(PermissionFlagsBits.Administrator)) {
      return true;
    }
  } catch (__e) {}
  if (_0x175a04.author.id !== config.owner.id) {
    _0x175a04.reply({
      embeds: [createErrorEmbed(MSG.ownerOnly)]
    });
    return false;
  }
  return true;
}
function checkAdmin(_0x1be31b) {
  if (!_0x1be31b.member?.permissions.has(PermissionFlagsBits.Administrator)) {
    _0x1be31b.reply({
      embeds: [createErrorEmbed(MSG.adminOnly)]
    });
    return false;
  }
  return true;
}
async function handleSetTokens(_0x3991ef, _0x27dfb2) {
  if (!checkOwner(_0x3991ef)) {
    return;
  }
  if (_0x27dfb2.length === 0) {
    return _0x3991ef.reply({
      embeds: [createErrorEmbed("Please enter the tokens")]
    });
  }
  const _0x4d3b10 = _0x3991ef.guild.id;
  const _0x129836 = _0x27dfb2.filter(_0x3a088c => {
    if (_0x3a088c === BOT_TOKEN) {
      _0x3991ef.channel.send({
        embeds: [createErrorEmbed(MSG.mainBotCannotSend)]
      });
      return false;
    }
    return _0x3a088c.trim() !== "";
  });
  if (!_0x129836.length) {
    return _0x3991ef.reply({
      embeds: [createErrorEmbed("All tokens are invalid")]
    });
  }
  let _0x3686a0 = safeGet("tokens_" + _0x4d3b10, []);
  _0x129836.forEach(_0x4e6184 => {
    if (!_0x3686a0.includes(_0x4e6184)) {
      _0x3686a0.push(_0x4e6184);
    }
  });
  safeSet("tokens_" + _0x4d3b10, _0x3686a0);
  const _0x549295 = await _0x3991ef.reply({
    embeds: [createInfoEmbed("🔄 Verifying", "Processing " + _0x129836.length + " token(s)...")]
  });
  let _0x4ff088 = 0;
  let _0x522d56 = 0;
  for (const _0x7c864d of _0x129836) {
    const _0x360a81 = await botPool.addBot(_0x7c864d, _0x4d3b10);
    if (_0x360a81.success) {
      _0x4ff088++;
      const _0x14b1a2 = new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel("🔗 Invite Bot").setStyle(ButtonStyle.Link).setURL("https://discord.com/api/oauth2/authorize?client_id=" + _0x360a81.id + "&permissions=8&scope=bot"));
      await _0x3991ef.channel.send({
        embeds: [createInfoEmbed("✅ Bot Added Successfully", "**Name:** " + _0x360a81.tag + "\n**ID:** " + _0x360a81.id)],
        components: [_0x14b1a2]
      });
      console.log(chalk.green("✓ Bot added: " + _0x360a81.tag));
    } else {
      _0x522d56++;
      if (_0x360a81.error !== "main_bot_token") {
        await _0x3991ef.channel.send({
          embeds: [createErrorEmbed("فشل التوكن `" + truncateToken(_0x7c864d) + "`:\n" + _0x360a81.error)]
        });
      }
    }
  }
  await _0x549295.edit({
    embeds: [createSuccessEmbed("✅ نجح: **" + _0x4ff088 + "** | ❌ فشل: **" + _0x522d56 + "** | الإجمالي: **" + _0x3686a0.length + "**")]
  });
}
function handleListTokens(_0x5981d9) {
  if (!checkOwner(_0x5981d9)) {
    return;
  }
  const _0x55362a = _0x5981d9.guild.id;
  const _0x1efeba = safeGet("tokens_" + _0x55362a, []);
  if (!_0x1efeba?.length) {
    return _0x5981d9.reply({
      embeds: [createErrorEmbed(MSG.noTokens)]
    });
  }
  const _0x3c9e79 = botPool.getActiveBots();
  let _0xf136da = "📊 Total: " + _0x1efeba.length + " | 🟢 Active: " + _0x3c9e79.length + " | 🔴 Offline: " + (_0x1efeba.length - _0x3c9e79.length) + "\n\n**Active Bots:**";
  for (const _0xc969e3 of _0x3c9e79) {
    _0xf136da += "\n🟢 **" + _0xc969e3.tag + "** (`" + _0xc969e3.id + "`)";
  }
  for (const _0x208ed1 of _0x1efeba) {
    const _0x51aa5b = botPool.bots.get(_0x208ed1);
    if (!_0x51aa5b || _0x51aa5b.status !== "online") {
      _0xf136da += "\n🔴 `" + truncateToken(_0x208ed1) + "` (غير نشط)";
    }
  }
  _0x5981d9.reply({
    embeds: [createInfoEmbed("🤖 Bot List", _0xf136da).setColor(COLORS.info)]
  });
}
async function handleDeleteToken(_0x5cbd0d, _0x33e484) {
  if (!checkOwner(_0x5cbd0d)) {
    return;
  }
  if (!_0x33e484) {
    return _0x5cbd0d.reply({
      embeds: [createErrorEmbed("Please enter the token or bot ID\nExample: `+delete-token <ID_or_token>`")]
    });
  }
  const _0x3776e4 = _0x5cbd0d.guild.id;
  let _0x5d901d = safeGet("tokens_" + _0x3776e4, []);
  if (!_0x5d901d?.length) {
    return _0x5cbd0d.reply({
      embeds: [createErrorEmbed(MSG.noTokens)]
    });
  }
  let _0x362a55 = null;
  if (botPool.bots.has(_0x33e484)) {
    _0x362a55 = _0x33e484;
  } else {
    const _0x278093 = botPool.getTokenById(_0x33e484);
    if (_0x278093) {
      _0x362a55 = _0x278093;
    } else {
      _0x362a55 = _0x5d901d.find(_0x3b20bc => _0x3b20bc === _0x33e484 || _0x3b20bc.includes(_0x33e484)) || null;
    }
  }
  if (!_0x362a55) {
    return _0x5cbd0d.reply({
      embeds: [createErrorEmbed("No matching bot found\nUse `+list-tokens` to view")]
    });
  }
  await botPool.removeBot(_0x362a55);
  _0x5d901d = _0x5d901d.filter(_0xb19f8a => _0xb19f8a !== _0x362a55);
  safeSet("tokens_" + _0x3776e4, _0x5d901d);
  _0x5cbd0d.reply({
    embeds: [createSuccessEmbed("تم الحذف ✓ — متبقٍ: **" + _0x5d901d.length + "**")]
  });
}
async function handleEditToken(_0x526835, _0x3e5377) {
  if (!checkOwner(_0x526835)) {
    return;
  }
  if (_0x3e5377.length < 2) {
    return _0x526835.reply({
      embeds: [createErrorEmbed("Example: `+edit-token <old_or_ID> <new>`")]
    });
  }
  const [_0x33d744, _0x428efd] = _0x3e5377;
  if (_0x428efd === BOT_TOKEN) {
    return _0x526835.reply({
      embeds: [createErrorEmbed(MSG.mainBotCannotSend)]
    });
  }
  const _0x2f73ac = _0x526835.guild.id;
  let _0x24a87b = safeGet("tokens_" + _0x2f73ac, []);
  let _0x1a9fc2 = null;
  if (botPool.bots.has(_0x33d744)) {
    _0x1a9fc2 = _0x33d744;
  } else {
    _0x1a9fc2 = botPool.getTokenById(_0x33d744) || _0x24a87b.find(_0x549a5d => _0x549a5d === _0x33d744) || null;
  }
  if (!_0x1a9fc2) {
    return _0x526835.reply({
      embeds: [createErrorEmbed("Old token not found")]
    });
  }
  const _0x49e952 = botPool.bots.get(_0x1a9fc2);
  await botPool.removeBot(_0x1a9fc2);
  const _0x554a40 = await botPool.addBot(_0x428efd, _0x2f73ac);
  if (!_0x554a40.success) {
    await botPool.addBot(_0x1a9fc2, _0x2f73ac);
    return _0x526835.reply({
      embeds: [createErrorEmbed("فشل التوكن الجديد: " + _0x554a40.error)]
    });
  }
  const _0x161576 = _0x24a87b.indexOf(_0x1a9fc2);
  if (_0x161576 !== -1) {
    _0x24a87b[_0x161576] = _0x428efd;
  } else {
    _0x24a87b.push(_0x428efd);
  }
  safeSet("tokens_" + _0x2f73ac, _0x24a87b);
  _0x526835.reply({
    embeds: [createSuccessEmbed("تم التعديل ✓\n🔄 من: **" + (_0x49e952?.tag || truncateToken(_0x1a9fc2)) + "**\n🆕 إلى: **" + _0x554a40.tag + "**")]
  });
}
async function handleCheckTokens(_0x25385f) {
  if (!checkOwner(_0x25385f)) {
    return;
  }
  const _0x160eff = _0x25385f.guild.id;
  let _0xf1205e = safeGet("tokens_" + _0x160eff, []);
  if (!_0xf1205e?.length) {
    return _0x25385f.reply({
      embeds: [createErrorEmbed(MSG.noTokens)]
    });
  }
  const _0x49b460 = await _0x25385f.reply({
    embeds: [createInfoEmbed("🔍 Checking", "Checking **" + _0xf1205e.length + "** token(s)...")]
  });
  let _0xc61ce5 = 0;
  let _0x385a94 = 0;
  const _0x354a20 = [];
  for (let _0x4700c8 = _0xf1205e.length - 1; _0x4700c8 >= 0; _0x4700c8--) {
    const _0x2e742e = _0xf1205e[_0x4700c8];
    const _0x325466 = botPool.bots.get(_0x2e742e);
    if (_0x325466?.status === "online") {
      _0xc61ce5++;
      continue;
    }
    try {
      await new Promise((_0x13321f, _0x4e166b) => {
        const _0x1615df = {
          intents: [GatewayIntentBits.Guilds]
        };
        const _0x112d35 = new Client(_0x1615df);
        const _0x5b060d = setTimeout(() => {
          _0x112d35.destroy().catch(() => {});
          _0x4e166b(new Error("timeout"));
        }, 15000);
        _0x112d35.once("ready", () => {
          clearTimeout(_0x5b060d);
          _0x112d35.destroy().catch(() => {}).finally(_0x13321f);
        });
        _0x112d35.login(_0x2e742e).catch(_0x4e166b);
      });
      await botPool.addBot(_0x2e742e, _0x160eff);
      _0xc61ce5++;
    } catch {
      _0x385a94++;
      _0x354a20.push(_0x2e742e);
      _0xf1205e.splice(_0x4700c8, 1);
      botPool.removeBot(_0x2e742e).catch(() => {});
    }
  }
  safeSet("tokens_" + _0x160eff, _0xf1205e);
  let _0x32cbed = "✅ Valid: **" + _0xc61ce5 + "** | ❌ Invalid: **" + _0x385a94 + "** | Remaining: **" + _0xf1205e.length + "**";
  if (_0x354a20.length) {
    _0x32cbed += "\n\n**Removed:**\n" + _0x354a20.map(_0x29e58b => "- `" + truncateToken(_0x29e58b) + "`").join("\n");
  }
  await _0x49b460.edit({
    embeds: [createSuccessEmbed(_0x32cbed)]
  });
  if (_0x385a94) {
    console.log(chalk.yellow("→ Removed " + _0x385a94 + " invalid token(s)"));
  }
}
async function handleSetName(_0x165be7, _0x147c43) {
  if (!checkOwner(_0x165be7)) {
    return;
  }
  if (!_0x147c43) {
    return _0x165be7.reply({
      embeds: [createErrorEmbed("Please enter the new name")]
    });
  }
  const _0x350ea1 = _0x165be7.guild.id;
  const _0x5bdc88 = botPool.getActiveBots();
  if (!_0x5bdc88.length) {
    return _0x165be7.reply({
      embeds: [createErrorEmbed(MSG.noTokens)]
    });
  }
  const _0x20a161 = createInfoEmbed("✏️ Change Bot Names", "> Select bots to rename\n\n⚠️ Discord allows username changes only twice per hour");
  const _0x396443 = new StringSelectMenuBuilder().setCustomId("name_change_menu").setPlaceholder("🤖 Select Bots").setMinValues(1).addOptions([{
    label: "✏️ All Bots",
    description: "Change all bot names",
    value: "name_all",
    emoji: "📝"
  }]);
  for (const _0x16d8ba of _0x5bdc88.slice(0, 24)) {
    if (_0x396443.options.length >= 25) {
      break;
    }
    const _0x4060a6 = {
      label: "🤖 " + _0x16d8ba.tag,
      description: "تغيير اسم " + _0x16d8ba.tag,
      value: "name_id_" + _0x16d8ba.id,
      emoji: "✏️"
    };
    _0x396443.addOptions([_0x4060a6]);
  }
  await _0x165be7.reply({
    components: [new ActionRowBuilder().addComponents(_0x396443)],
    embeds: [_0x20a161]
  });
  safeSet("new_name_" + _0x350ea1, _0x147c43);
}
async function __handleAvatarCommand(__msg) {
  try {
    if (!checkOwner(__msg)) {
      return;
    }
    const __prefix = config && config.bot && config.bot.prefix || "+";
    const __content = __msg.content || "";
    const __args = __content.slice(__prefix.length).trim().split(/\s+/).slice(1).filter(Boolean);
    const __urlArg = __args.find(a => /^https?:\/\/\S+$/i.test(a)) || null;
    const __att = __msg.attachments && __msg.attachments.size ? __msg.attachments.first() : null;
    const __gid = __msg.guild && __msg.guild.id || config && config.guild && config.guild.id;
    let __bots = botPool.getActiveBots().filter(b => !__gid || b.guildId === __gid);
    if (!__bots.length) {
      __bots = botPool.getActiveBots();
    }
    if (!__bots.length) {
      return __msg.reply({
        embeds: [createErrorEmbed("**No active helper bots**\nUse `+set-tokens` to add tokens")]
      }).catch(() => {});
    }
    const __menu = new StringSelectMenuBuilder().setCustomId("avatar_change_menu").setPlaceholder("🤖 اختر التوكنات").setMinValues(1);
    __menu.addOptions([{
      label: "🖼️ جميع التوكنات",
      description: "تغيير صورة كل التوكنات (" + __bots.length + ")",
      value: "avatar_all",
      emoji: "🖼️"
    }]);
    for (const __b of __bots.slice(0, 24)) {
      if (__menu.options.length >= 25) {
        break;
      }
      const __tag = String(__b.tag || __b.username || __b.id);
      __menu.addOptions([{
        label: "🤖 " + __tag.slice(0, 95),
        description: "تغيير صورة " + __tag.slice(0, 88),
        value: "avatar_id_" + __b.id,
        emoji: "🖼️"
      }]);
    }
    const __sent = await __msg.reply({
      embeds: [createInfoEmbed("🖼️ تغيير صورة التوكنات", "> اختر توكناً واحداً أو جميع التوكنات\n\n⚠️ Discord allows avatar changes only twice per hour per bot")],
      components: [new ActionRowBuilder().addComponents(__menu)]
    });
    let __interaction;
    try {
      __interaction = await __sent.awaitMessageComponent({
        filter: i => i.user.id === __msg.author.id,
        time: 120000
      });
    } catch (__e) {
      return __sent.edit({
        embeds: [createErrorEmbed("انتهت مهلة الاختيار، أعد تشغيل الأمر")],
        components: []
      }).catch(() => {});
    }
    await __interaction.deferUpdate().catch(() => {});
    let __selected;
    if (__interaction.values[0] === "avatar_all") {
      __selected = __bots;
    } else {
      const __ids = __interaction.values.map(v => v.replace("avatar_id_", ""));
      __selected = __ids.map(id => __bots.find(b => String(b.id) === id)).filter(Boolean);
    }
    if (!__selected.length) {
      return __interaction.editReply({
        embeds: [createErrorEmbed("لم يتم العثور على التوكنات المختارة")],
        components: []
      }).catch(() => {});
    }
    const __fetchBuf = async url => {
      const r = await fetch(url);
      if (!r.ok) {
        throw new Error("HTTP " + r.status);
      }
      const b = Buffer.from(await r.arrayBuffer());
      if (!b.length) {
        throw new Error("ملف فارغ");
      }
      if (b.length > 10485760) {
        throw new Error("الصورة أكبر من 10MB");
      }
      return b;
    };
    let __buf = null;
    try {
      if (__att) {
        __buf = await __fetchBuf(__att.url);
      } else if (__urlArg) {
        __buf = await __fetchBuf(__urlArg);
      }
    } catch (__e) {
      return __interaction.editReply({
        embeds: [createErrorEmbed("تعذر تحميل الصورة: " + __e.message)],
        components: []
      }).catch(() => {});
    }
    if (!__buf) {
      await __interaction.editReply({
        content: "📷 أرسل الآن صورة (مرفق) أو رابط صورة مباشر خلال 60 ثانية — سيُستعمل للتوكنات المختارة",
        components: []
      }).catch(() => {});
      try {
        const __collected = await __msg.channel.awaitMessages({
          filter: m => m.author.id === __msg.author.id && (m.attachments.size > 0 || /^https?:\/\/\S+$/i.test((m.content || "").trim())),
          max: 1,
          time: 60000,
          errors: ["time"]
        });
        const __m2 = __collected.first();
        const __a2 = __m2.attachments.size ? __m2.attachments.first() : null;
        __buf = await __fetchBuf(__a2 ? __a2.url : __m2.content.trim());
        __m2.delete().catch(() => {});
      } catch (__e) {
        return __interaction.editReply({
          embeds: [createErrorEmbed("انتهت مهلة إرسال الصورة")],
          components: []
        }).catch(() => {});
      }
    }
    await __interaction.editReply({
      content: "⏳ جارٍ تغيير الصورة لـ " + __selected.length + " توكن...",
      components: []
    }).catch(() => {});
    let __ok = 0;
    const __fails = [];
    for (const __b of __selected) {
      try {
        await __b.client.user.setAvatar(__buf);
        __ok++;
      } catch (__e) {
        __fails.push("**" + (__b.tag || __b.id) + "**: " + String(__e.message || __e).slice(0, 160));
      }
    }
    const __lines = ["اكتملت العملية — نجح: " + __ok + " | فشل: " + __fails.length];
    if (__fails.length) {
      __lines.push("", ...__fails.slice(0, 8));
    }
    return __interaction.editReply({
      embeds: [__fails.length ? createWarningEmbed(__lines.join("\n")) : createSuccessEmbed(__lines.join("\n"))],
      components: []
    }).catch(() => {});
  } catch (__e) {
    try {
      await __msg.reply({
        embeds: [createErrorEmbed("حدث خطأ: " + String(__e.message || __e).slice(0, 300))]
      });
    } catch (___) {}
  }
}
function handleServerCommand(_0x610ece) {
  {
    try {
      const __c = _0x610ece.content || "";
      const __p = config && config.bot && config.bot.prefix || "+";
      if (__c === __p + "set-avatar" || __c.startsWith(__p + "set-avatar ") || __c === __p + "تغيير-الصورة" || __c.startsWith(__p + "تغيير-الصورة ")) {
        __handleAvatarCommand(_0x610ece);
        return;
      }
    } catch (__e) {}
  }
  const {
    prefix: _0x2938a6
  } = config.bot;
  const _0x58b983 = _0x610ece.content;
  if (_0x58b983 === _0x2938a6 + "help" || _0x58b983 === _0x2938a6 + "المساعدة") {
    if (!checkAdmin(_0x610ece)) {
      return;
    }
    return _0x610ece.reply({
      embeds: [createHelpEmbed()]
    });
  }
  if (_0x58b983 === _0x2938a6 + "ping") {
    if (!checkAdmin(_0x610ece)) {
      return;
    }
    return replyPing(_0x610ece);
  }
  if (_0x58b983.startsWith(_0x2938a6 + "set-tokens") || _0x58b983.startsWith(_0x2938a6 + "إضافة-توكنات")) {
    return handleSetTokens(_0x610ece, _0x58b983.split(/\s+/).slice(1).filter(Boolean));
  }
  if (_0x58b983 === _0x2938a6 + "list-tokens" || _0x58b983 === _0x2938a6 + "التوكنات") {
    return handleListTokens(_0x610ece);
  }
  if (_0x58b983.startsWith(_0x2938a6 + "delete-token") || _0x58b983.startsWith(_0x2938a6 + "حذف-توكن")) {
    return handleDeleteToken(_0x610ece, _0x58b983.split(" ").slice(1).join(" "));
  }
  if (_0x58b983.startsWith(_0x2938a6 + "edit-token") || _0x58b983.startsWith(_0x2938a6 + "تعديل-توكن")) {
    return handleEditToken(_0x610ece, _0x58b983.split(" ").slice(1));
  }
  if (_0x58b983 === _0x2938a6 + "check-tokens" || _0x58b983 === _0x2938a6 + "فحص-التوكنات") {
    return handleCheckTokens(_0x610ece);
  }
  if (_0x58b983 === _0x2938a6 + "clear-tokens" || _0x58b983 === _0x2938a6 + "حذف-التوكنات") {
    if (!checkOwner(_0x610ece)) {
      return;
    }
    return handleClearTokensMenu(_0x610ece);
  }
  if (_0x58b983.startsWith(_0x2938a6 + "set-name") || _0x58b983.startsWith(_0x2938a6 + "تغيير-الاسم")) {
    return handleSetName(_0x610ece, _0x58b983.split(" ").slice(1).join(" "));
  }
  if (_0x58b983 === _0x2938a6 + "stats" || _0x58b983 === _0x2938a6 + "الإحصائيات") {
    if (!checkOwner(_0x610ece)) {
      return;
    }
    return replyStats(_0x610ece);
  }
  if (_0x58b983.startsWith(_0x2938a6 + "bc") || _0x58b983.startsWith(_0x2938a6 + "بث")) {
    if (!checkAdmin(_0x610ece)) {
      return;
    }
    return setupBroadcastMenu(_0x610ece, _0x58b983.split(" ").slice(1).join(" "), false);
  }
  if (_0x58b983.startsWith(_0x2938a6 + "obc") || _0x58b983.startsWith(_0x2938a6 + "بث-اونلاين")) {
    if (!checkAdmin(_0x610ece)) {
      return;
    }
    return setupBroadcastMenu(_0x610ece, _0x58b983.split(" ").slice(1).join(" "), true);
  }
}
function handleDmCommand(_0x2d5e6b) {
  {
    try {
      const __c = _0x2d5e6b.content || "";
      const __p = config && config.bot && config.bot.prefix || "+";
      if (__c === __p + "set-avatar" || __c.startsWith(__p + "set-avatar ") || __c === __p + "تغيير-الصورة" || __c.startsWith(__p + "تغيير-الصورة ")) {
        __handleAvatarCommand(_0x2d5e6b);
        return;
      }
    } catch (__e) {}
  }
  if (_0x2d5e6b.author.id !== config.owner.id) {
    return _0x2d5e6b.reply({
      embeds: [createErrorEmbed(MSG.ownerOnly)]
    });
  }
  const {
    prefix: _0x16227e
  } = config.bot;
  const _0x55c37a = _0x2d5e6b.content;
  if (_0x55c37a === _0x16227e + "ping") {
    return replyPing(_0x2d5e6b);
  }
  if (_0x55c37a === _0x16227e + "help" || _0x55c37a === _0x16227e + "المساعدة") {
    return _0x2d5e6b.reply({
      embeds: [createHelpEmbed()]
    });
  }
  if (_0x55c37a === _0x16227e + "stats" || _0x55c37a === _0x16227e + "الإحصائيات") {
    return replyStats(_0x2d5e6b);
  }
  if (_0x55c37a === _0x16227e + "list-tokens" || _0x55c37a === _0x16227e + "التوكنات") {
    return handleListTokens(_0x2d5e6b);
  }
  if (_0x55c37a.startsWith(_0x16227e + "bc") || _0x55c37a.startsWith(_0x16227e + "بث")) {
    const _0x4d7649 = _0x55c37a.split(" ").slice(1).join(" ");
    if (!_0x4d7649) {
      return _0x2d5e6b.reply({
        embeds: [createErrorEmbed("Please enter the message")]
      });
    }
    if (_0x4d7649.length > 2000) {
      return _0x2d5e6b.reply({
        embeds: [createErrorEmbed(MSG.messageTooLong)]
      });
    }
    return startBroadcastExecution(config.guild.id, _0x4d7649, false, _0x2d5e6b);
  }
  if (_0x55c37a.startsWith(_0x16227e + "obc") || _0x55c37a.startsWith(_0x16227e + "بث-اونلاين")) {
    const _0x177771 = _0x55c37a.split(" ").slice(1).join(" ");
    if (!_0x177771) {
      return _0x2d5e6b.reply({
        embeds: [createErrorEmbed("Please enter the message")]
      });
    }
    if (_0x177771.length > 2000) {
      return _0x2d5e6b.reply({
        embeds: [createErrorEmbed(MSG.messageTooLong)]
      });
    }
    return startBroadcastExecution(config.guild.id, _0x177771, true, _0x2d5e6b);
  }
}
function replyPing(_0x823ecd) {
  const _0xd70210 = mainClient.ws.ping;
  const _0x1e2120 = _0xd70210 > 200 ? "🔴" : _0xd70210 > 100 ? "🟡" : "🟢";
  return _0x823ecd.reply({
    embeds: [new EmbedBuilder().setTitle(_0x1e2120 + " البينغ").setDescription("**" + _0xd70210 + "ms**").setColor(_0xd70210 > 200 ? COLORS.error : _0xd70210 > 100 ? COLORS.warning : COLORS.success).setTimestamp()]
  });
}
function replyStats(_0x2d06de) {
  const _0x45fe70 = botPool.getActiveBots();
  const _0x2942a9 = safeGet("tokens_" + (_0x2d06de.guild?.id || config.guild.id), []).length;
  const _0x563c92 = ["**📊 الإحصائيات**", "🤖 Bots: **" + _0x45fe70.length + "** active / **" + _0x2942a9 + "** total", "🟢 الحالة: **متصّل ✅**", "👥 Members: **" + formatNumber(_0x2d06de.guild?.memberCount || 0) + "**", "📶 Ping: **" + mainClient.ws.ping + "ms**", "⚡ Uptime: **" + formatDuration(process.uptime() * 1000) + "**"].join("\n");
  return _0x2d06de.reply({
    embeds: [createInfoEmbed("📊 Statistics", _0x563c92)]
  });
}
async function setupBroadcastMenu(_0x2c690e, _0x40a69e, _0x45900e) {
  if (!_0x40a69e) {
    return _0x2c690e.reply({
      embeds: [createErrorEmbed("Please enter the message")]
    });
  }
  if (_0x40a69e.length > 2000) {
    return _0x2c690e.reply({
      embeds: [createErrorEmbed(MSG.messageTooLong + "\n" + _0x40a69e.length + " حرف")]
    });
  }
  const _0x2a3c48 = _0x2c690e.guild.id;
  const _0x28ea6a = _0x45900e ? "online_broadcast" : "broadcast";
  const _0x2d0a7d = safeGet("tokens_" + _0x2a3c48, []);
  if (!_0x2d0a7d?.length) {
    return _0x2c690e.reply({
      embeds: [createErrorEmbed(MSG.noTokens)]
    });
  }
  let _0x301c4b = botPool.getActiveBots();
  if (!_0x301c4b.length) {
    const _0x3e6fc6 = await botPool.activatePendingBots(_0x2a3c48);
    if (_0x3e6fc6) {
      _0x301c4b = botPool.getActiveBots();
    }
  }
  if (!_0x301c4b.length) {
    return _0x2c690e.reply({
      embeds: [createErrorEmbed("**No active bots**\nUse `+check-tokens` to check them")]
    });
  }
  let _0x2612b3;
  try {
    _0x2612b3 = await getBroadcastMembers(_0x2a3c48, _0x45900e);
  } catch (_0x1ffa33) {
    return _0x2c690e.reply({
      embeds: [createErrorEmbed("خطأ في جلب الأعضاء:\n" + _0x1ffa33.message)]
    });
  }
  if (!_0x2612b3.length) {
    return _0x2c690e.reply({
      embeds: [createWarningEmbed(MSG.noMembers)]
    });
  }
  const _0x536510 = Math.ceil(_0x2612b3.length / BCAST.membersPerBot);
  const _0x58c99e = _0x45900e ? "🟢 Broadcast to Online Members" : "📢 Smart Safe Broadcast";
  const _0x190672 = createInfoEmbed(_0x58c99e, "> اختر البوتات للبرودكاست\n👥 الأعضاء: **" + formatNumber(_0x2612b3.length) + "** | 🤖 نشط: **" + _0x301c4b.length + "**\n" + (_0x301c4b.length < _0x536510 ? "⚠️ يُنصح بـ **" + _0x536510 + "** بوت للإرسال الآمن" : "✅ عدد البوتات مناسب"));
  const _0x1732ee = _0x45900e ? "obcast_all" : "bcast_all";
  const _0x17bf5a = new StringSelectMenuBuilder().setCustomId(_0x45900e ? "online_broadcast_menu" : "broadcast_menu").setPlaceholder("🤖 Select Bots").setMinValues(1).addOptions([{
    label: "🚀 All Bots",
    description: "Use all active bots",
    value: _0x1732ee,
    emoji: "📢"
  }]);
  for (const _0x2c889b of _0x301c4b.slice(0, 24)) {
    if (_0x17bf5a.options.length >= 25) {
      break;
    }
    const _0x1155f0 = _0x45900e ? "obcast_id_" + _0x2c889b.id : "bcast_id_" + _0x2c889b.id;
    const _0xc112a9 = {
      label: "🤖 " + _0x2c889b.tag,
      description: "استخدام " + _0x2c889b.tag,
      value: _0x1155f0,
      emoji: "📤"
    };
    _0x17bf5a.addOptions([_0xc112a9]);
  }
  const _0x2c7da4 = await _0x2c690e.reply({
    components: [new ActionRowBuilder().addComponents(_0x17bf5a)],
    embeds: [_0x190672]
  });
  safeSet(_0x28ea6a + "_message_" + _0x2a3c48, _0x40a69e);
  safeSet(_0x28ea6a + "_reply_" + _0x2a3c48, _0x2c7da4.id);
}
async function handleClearTokensMenu(_0x406837) {
  const _0x12567c = _0x406837.guild.id;
  const _0x3fe113 = safeGet("tokens_" + _0x12567c, []);
  if (!_0x3fe113?.length) {
    return _0x406837.reply({
      embeds: [createErrorEmbed(MSG.noTokens)]
    });
  }
  const _0x3dfe04 = botPool.getActiveBots();
  const _0x4f0dba = new StringSelectMenuBuilder().setCustomId("remove_tokens_menu").setPlaceholder("🤖 Select Bots to Remove").setMinValues(1).addOptions([{
    label: "🗑️ Remove All",
    description: "Remove all tokens",
    value: "remove_all",
    emoji: "⚠️"
  }]);
  for (const _0x770655 of _0x3dfe04.slice(0, 24)) {
    if (_0x4f0dba.options.length >= 25) {
      break;
    }
    const _0x318e9d = {
      label: "🤖 " + _0x770655.tag,
      description: "حذف " + _0x770655.tag,
      value: "remove_id_" + _0x770655.id,
      emoji: "❌"
    };
    _0x4f0dba.addOptions([_0x318e9d]);
  }
  _0x406837.reply({
    components: [new ActionRowBuilder().addComponents(_0x4f0dba)],
    embeds: [createInfoEmbed("🗑️ Remove Bots", "> Select the bots to remove")]
  });
}
const __origCreateHelpEmbed = createHelpEmbed;
createHelpEmbed = function () {
  const __e = __origCreateHelpEmbed.apply(this, arguments);
  try {
    const __p = config && config.bot && config.bot.prefix || "+";
    const __d = __e && __e.data ? __e.data.description || "" : "";
    if (__d && !__d.includes("set-avatar")) {
      const __line = "Change bot names";
      const __add = "\n`" + __p + "set-avatar [image URL]` — Change bot avatar(s) via menu (one or all)";
      const __nd = __d.includes(__line) ? __d.replace(__line, __line + __add) : __d + __add;
      __e.setDescription(__nd);
    }
  } catch (__err) {}
  return __e;
};
function createHelpEmbed() {
  const _0x526512 = config.bot.prefix;
  const _0x285eb6 = ("\n**🤖 Bot Management:**\n`" + _0x526512 + "set-tokens <tokens>` — Add tokens\n`" + _0x526512 + "list-tokens` — View bots and their status\n`" + _0x526512 + "delete-token <ID>` — Remove a bot\n`" + _0x526512 + "edit-token <ID> <جديد>` — Edit a token\n`" + _0x526512 + "check-tokens` — Check token validity\n`" + _0x526512 + "clear-tokens` — Delete via menu\n`" + _0x526512 + "set-name <اسم>` — Change bot names\n\n**📢 Broadcast Commands:**\n`" + _0x526512 + "bc <رسالة>` — Broadcast to all members\n`" + _0x526512 + "obc <رسالة>` — Broadcast to online members only\n\n**ℹ️ General:**\n`" + _0x526512 + "ping` — Bot latency\n`" + _0x526512 + "stats` — Statistics\n`" + _0x526512 + "help` — This menu\n\n**📱 Works via DM even if the bot is banned from the server**\n    ").trim();
  return createInfoEmbed("📚 Command List", _0x285eb6).setThumbnail(mainClient.user?.displayAvatarURL() || null).addFields({
    name: "👑 Owner",
    value: config.owner.name,
    inline: true
  }, {
    name: "🤖 Version",
    value: "v1.6.1",
    inline: true
  }, {
    name: "📦 djs",
    value: "v14",
    inline: true
  });
}
mainClient.on("ready", async () => {
  console.log(chalk.green("✓ Logged in as: " + chalk.bold(mainClient.user.tag)));
  console.log(chalk.blue("→ ID: " + mainClient.user.id + " | Servers: " + mainClient.guilds.cache.size));
  mainClient.user.setStatus(config.bot.status);
  mainClient.user.setActivity(config.bot.activity.name, {
    type: ActivityType[config.bot.activity.type]
  });
  await botPool.initialize();
  console.log(chalk.green("✓ Bot is ready!"));
  console.log(chalk.gray("─".repeat(50)));
});
mainClient.on("messageCreate", async _0x1f8a2f => {
  if (_0x1f8a2f.author.bot) {
    return;
  }
  if (!_0x1f8a2f.content.startsWith(config.bot.prefix)) {
    return;
  }
  if (_0x1f8a2f.channel.type === ChannelType.DM) {
    handleDmCommand(_0x1f8a2f);
  } else {
    handleServerCommand(_0x1f8a2f);
  }
});
mainClient.on("interactionCreate", async _0x3c6a8f => {
  if (_0x3c6a8f.isStringSelectMenu()) {
    await handleSelectMenu(_0x3c6a8f);
  } else if (_0x3c6a8f.isButton()) {
    await handleButton(_0x3c6a8f);
  }
});
async function handleSelectMenu(_0x33d25a) {
  const _0x339211 = _0x33d25a.customId;
  if (_0x339211 === "remove_tokens_menu") {
    return handleRemoveSelection(_0x33d25a);
  }
  if (_0x339211 === "name_change_menu") {
    return handleNameSelection(_0x33d25a);
  }
  if (_0x339211 === "broadcast_menu") {
    return handleBroadcastSelection(_0x33d25a, false);
  }
  if (_0x339211 === "online_broadcast_menu") {
    return handleBroadcastSelection(_0x33d25a, true);
  }
}
async function handleBroadcastSelection(_0x2ea7c5, _0x2a8f6c) {
  const _0x16b7d2 = _0x2ea7c5.guildId;
  const _0x136c29 = _0x2a8f6c ? "online_broadcast" : "broadcast";
  const _0x3cc38e = safeGet(_0x136c29 + "_message_" + _0x16b7d2);
  if (!_0x3cc38e) {
    return _0x2ea7c5.update({
      embeds: [createErrorEmbed("Session expired, please re-run the command")],
      components: []
    });
  }
  const _0xacb2bd = createInfoEmbed(_0x2a8f6c ? "🟢 Confirm Online Broadcast" : "📢 Confirm Broadcast", "**الرسالة:**\n```\n" + _0x3cc38e + "\n```");
  const _0x357c26 = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(_0x2a8f6c ? "confirm_obc_send" : "confirm_bc_send").setLabel("📤 Send").setStyle(ButtonStyle.Success), new ButtonBuilder().setCustomId(_0x2a8f6c ? "confirm_obc_cancel" : "confirm_bc_cancel").setLabel("❌ Cancel").setStyle(ButtonStyle.Danger));
  const _0x30998f = {
    embeds: [_0xacb2bd],
    components: [_0x357c26]
  };
  await _0x2ea7c5.update(_0x30998f);
  const _0x1195af = _0x2a8f6c ? "obcast_all" : "bcast_all";
  if (_0x2ea7c5.values[0] === _0x1195af) {
    safeSet(_0x136c29 + "_type_" + _0x16b7d2, "all");
  } else {
    const _0x549c7d = _0x2a8f6c ? "obcast_id_" : "bcast_id_";
    const _0x1e5d44 = _0x2ea7c5.values.map(_0x5d0f28 => _0x5d0f28.replace(_0x549c7d, ""));
    const _0x37e64d = _0x1e5d44.map(_0x4d7bac => botPool.getTokenById(_0x4d7bac)).filter(Boolean);
    safeSet(_0x136c29 + "_tokens_" + _0x16b7d2, _0x37e64d);
    safeSet(_0x136c29 + "_type_" + _0x16b7d2, "selected");
  }
}
async function handleRemoveSelection(_0x3780c9) {
  if (_0x3780c9.values[0] === "remove_all") {
    await _0x3780c9.update({
      embeds: [createWarningEmbed("Removing all...")],
      components: []
    });
    await botPool.destroyAll();
    safeDelete("tokens_" + _0x3780c9.guildId);
    await _0x3780c9.editReply({
      embeds: [createSuccessEmbed("All bots removed ✓")]
    });
    return;
  }
  const _0x5bc1ff = _0x3780c9.values.map(_0xbccaba => _0xbccaba.replace("remove_id_", ""));
  await _0x3780c9.update({
    embeds: [createWarningEmbed("جاري حذف " + _0x5bc1ff.length + " بوت...")],
    components: []
  });
  let _0x4416b8 = safeGet("tokens_" + _0x3780c9.guildId, []);
  let _0x49b996 = 0;
  for (const _0x23fa07 of _0x5bc1ff) {
    const _0x4ee809 = botPool.getTokenById(_0x23fa07);
    if (_0x4ee809) {
      const _0x379740 = await botPool.removeBot(_0x4ee809);
      if (_0x379740.success) {
        _0x4416b8 = _0x4416b8.filter(_0x1a17cd => _0x1a17cd !== _0x4ee809);
        _0x49b996++;
        await _0x3780c9.channel.send({
          embeds: [createSuccessEmbed("تم حذف **" + _0x379740.tag + "** ✓")]
        });
      }
    }
  }
  safeSet("tokens_" + _0x3780c9.guildId, _0x4416b8);
  await _0x3780c9.editReply({
    embeds: [createSuccessEmbed("تم حذف " + _0x49b996 + " بوت ✓ — متبقٍ: " + _0x4416b8.length)]
  });
}
async function handleNameSelection(_0x38683a) {
  const _0x78cb14 = _0x38683a.guildId;
  const _0x56ea18 = safeGet("new_name_" + _0x78cb14);
  if (!_0x56ea18) {
    return _0x38683a.update({
      embeds: [createErrorEmbed("Session expired, please re-run the command")],
      components: []
    });
  }
  await _0x38683a.update({
    embeds: [createWarningEmbed("Changing names...\n⚠️ Only twice per hour allowed")],
    components: []
  });
  let _0x384234;
  if (_0x38683a.values[0] === "name_all") {
    _0x384234 = botPool.getActiveBots().slice(0, 2);
  } else {
    const _0x14bab0 = _0x38683a.values.map(_0x4cc7b5 => _0x4cc7b5.replace("name_id_", ""));
    _0x384234 = _0x14bab0.map(_0x14d54f => {
      const _0x2ff864 = botPool.getTokenById(_0x14d54f);
      if (_0x2ff864) {
        return botPool.getBot(_0x2ff864);
      } else {
        return null;
      }
    }).filter(Boolean).slice(0, 2);
  }
  let _0x4b8934 = 0;
  let _0x41eeb4 = 0;
  for (const _0x5099f4 of _0x384234) {
    try {
      await _0x5099f4.client.user.setUsername(_0x56ea18);
      _0x4b8934++;
    } catch (_0x45b2bc) {
      _0x41eeb4++;
      await _0x38683a.channel.send({
        embeds: [createErrorEmbed("فشل تغيير اسم **" + _0x5099f4.tag + "**: " + _0x45b2bc.message)]
      });
    }
  }
  await _0x38683a.editReply({
    embeds: [createSuccessEmbed("اكتمل ✓ — نجح: " + _0x4b8934 + " | فشل: " + _0x41eeb4)]
  });
}
async function handleButton(_0xa86095) {
  const _0x4668e4 = _0xa86095.customId;
  const _0x3dd241 = _0xa86095.guildId;
  if (_0x4668e4.startsWith("stop_broadcast_")) {
    const _0x5e5af0 = _0x4668e4.replace("stop_broadcast_", "");
    if (broadcastState.isRunning && broadcastState.guildId === _0x5e5af0) {
      broadcastState.isRunning = false;
      await _0xa86095.update({
        embeds: [createWarningEmbed("**⏹ Stopping broadcast...**\nWill stop after current messages are sent")],
        components: []
      });
    } else {
      await _0xa86095.reply({
        embeds: [createErrorEmbed("No active broadcast at the moment")],
        ephemeral: true
      });
    }
    return;
  }
  if (_0x4668e4 === "confirm_bc_cancel" || _0x4668e4 === "confirm_obc_cancel") {
    await _0xa86095.update({
      embeds: [createErrorEmbed(MSG.broadcastCancelled)],
      components: []
    });
    ["broadcast", "online_broadcast"].forEach(_0x4c8a7c => {
      ["message", "tokens", "type", "reply"].forEach(_0x4d67b6 => safeDelete(_0x4c8a7c + "_" + _0x4d67b6 + "_" + _0x3dd241));
    });
    return;
  }
  if (_0x4668e4 === "confirm_bc_send") {
    const _0x40d027 = safeGet("broadcast_message_" + _0x3dd241);
    if (!_0x40d027) {
      return _0xa86095.update({
        embeds: [createErrorEmbed("Session expired")],
        components: []
      });
    }
    let _0x223d15;
    if (safeGet("broadcast_type_" + _0x3dd241) === "all") {
      _0x223d15 = safeGet("tokens_" + _0x3dd241, []);
    } else {
      _0x223d15 = safeGet("broadcast_tokens_" + _0x3dd241, []);
    }
    if (!_0x223d15?.length) {
      return _0xa86095.update({
        embeds: [createErrorEmbed(MSG.noTokens)],
        components: []
      });
    }
    await _0xa86095.update({
      embeds: [createInfoEmbed("📢 Starting Broadcast", "Preparing...")],
      components: []
    });
    return startBroadcastExecution(_0x3dd241, _0x40d027, false, _0xa86095);
  }
  if (_0x4668e4 === "confirm_obc_send") {
    const _0x4ed2a9 = safeGet("online_broadcast_message_" + _0x3dd241);
    if (!_0x4ed2a9) {
      return _0xa86095.update({
        embeds: [createErrorEmbed("Session expired")],
        components: []
      });
    }
    let _0x2a0d00;
    if (safeGet("online_broadcast_type_" + _0x3dd241) === "all") {
      _0x2a0d00 = safeGet("tokens_" + _0x3dd241, []);
    } else {
      _0x2a0d00 = safeGet("online_broadcast_tokens_" + _0x3dd241, []);
    }
    if (!_0x2a0d00?.length) {
      return _0xa86095.update({
        embeds: [createErrorEmbed(MSG.noTokens)],
        components: []
      });
    }
    await _0xa86095.update({
      embeds: [createInfoEmbed("🟢 Starting Online Broadcast", "Preparing...")],
      components: []
    });
    return startBroadcastExecution(_0x3dd241, _0x4ed2a9, true, _0xa86095);
  }
}
setInterval(() => {
  if (!mainClient.user) {
    return;
  }
  const _0x1f6206 = new Date();
  const _0x33aa94 = String(_0x1f6206.getHours()).padStart(2, "0") + ":" + String(_0x1f6206.getMinutes()).padStart(2, "0");
  console.log(chalk.gray("[" + _0x33aa94 + "] ✅ Online | 🏰 " + mainClient.guilds.cache.size + " | 📶 " + mainClient.ws.ping + "ms | 🤖 " + botPool.getActiveBots().length + "/" + botPool.getCount()));
}, 300000);
setInterval(async () => {
  if (botPool.initialized) {
    await botPool.healthCheck();
  }
}, BCAST.healthCheckInterval);
mainClient.login(BOT_TOKEN).catch(_0x5d6450 => {
  console.error(chalk.red("✗ Login failed:"), _0x5d6450.message);
  console.log(chalk.yellow("→ Check BOT_TOKEN in .env file"));
  process.exit(1);
});
async function shutdown(_0x1b3eaf) {
  console.log(chalk.yellow("\n→ Signal " + _0x1b3eaf + " — shutting down..."));
  if (broadcastState.isRunning) {
    broadcastState.isRunning = false;
  }
  await delay(1000);
  await botPool.destroyAll();
  mainClient.destroy();
  process.exit(0);
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
console.log(chalk.green("✓ Bot loaded — Production v1.6.1"));
console.log(chalk.blue("→ Type " + config.bot.prefix + "help for assistance"));
console.log(chalk.gray("─".repeat(50)));
const a0_0xb217ef = {
  client: mainClient,
  config: config,
  botPool: botPool
};
module.exports = a0_0xb217ef;