// Wagner AI Engine v4.0 — Motor Contextual de Criação de Servidores
// Gera estruturas ÚNICAS baseadas no prompt exato do usuário

export interface ServerRole {
  name: string;
  color: number;
  hoist: boolean;
  position: number;
  permissions: bigint;
  mentionable: boolean;
}
export interface ServerChannel {
  name: string;
  type: "text" | "voice";
  topic?: string;
  viewableByEveryone: boolean;
}
export interface ServerPlan {
  theme: string;
  description: string;
  roles: ServerRole[];
  categories: { name: string; channels: ServerChannel[] }[];
  summary: string;
}

const PERMS = {
  NONE: 0n,
  ADMIN: 8n,
  MOD_BASIC: (1n<<10n)|(1n<<11n)|(1n<<13n)|(1n<<16n)|(1n<<22n)|(1n<<26n)|(1n<<28n),
  ALL: (1n<<10n)|(1n<<11n)|(1n<<12n)|(1n<<13n)|(1n<<14n)|(1n<<15n)|(1n<<16n)|(1n<<20n)|(1n<<21n)|(1n<<22n)|(1n<<26n)|(1n<<28n),
};

const KNOWN_GAMES = [
  { pattern: /\b(valorant|valo)\b/i, name: "Valorant", short: "valorant" },
  { pattern: /\b(minecraft|mine(?!craft)|mc)\b/i, name: "Minecraft", short: "mc" },
  { pattern: /\b(free.?fire|freefire|\bff\b)\b/i, name: "Free Fire", short: "ff" },
  { pattern: /\b(cs.?go|cs2|counter.?strike|csgo)\b/i, name: "CS2", short: "cs2" },
  { pattern: /\b(fortnite|fort)\b/i, name: "Fortnite", short: "fortnite" },
  { pattern: /\b(lol|league.?of.?legends)\b/i, name: "League of Legends", short: "lol" },
  { pattern: /\b(roblox)\b/i, name: "Roblox", short: "roblox" },
  { pattern: /\b(apex.?legends|apex)\b/i, name: "Apex Legends", short: "apex" },
  { pattern: /\b(genshin)\b/i, name: "Genshin Impact", short: "genshin" },
  { pattern: /\b(pubg)\b/i, name: "PUBG", short: "pubg" },
  { pattern: /\b(overwatch|ow2)\b/i, name: "Overwatch 2", short: "ow2" },
  { pattern: /\b(rust)\b/i, name: "Rust", short: "rust" },
  { pattern: /\b(gta)\b/i, name: "GTA", short: "gta" },
  { pattern: /\b(r6|rainbow.?six)\b/i, name: "Rainbow Six", short: "r6" },
  { pattern: /\b(brawl.?stars|brawlstars)\b/i, name: "Brawl Stars", short: "brawl" },
  { pattern: /\b(clash.?royale|clashroyale)\b/i, name: "Clash Royale", short: "clash" },
  { pattern: /\b(tibia)\b/i, name: "Tibia", short: "tibia" },
  { pattern: /\b(pokemon|pokémon)\b/i, name: "Pokémon", short: "pokemon" },
  { pattern: /\b(lost.?ark|lostark)\b/i, name: "Lost Ark", short: "lostark" },
  { pattern: /\b(wow|world.?of.?warcraft)\b/i, name: "World of Warcraft", short: "wow" },
];

const KNOWN_ANIMES = [
  { pattern: /\b(naruto|boruto)\b/i, name: "Naruto" },
  { pattern: /\b(one.?piece)\b/i, name: "One Piece" },
  { pattern: /\b(demon.?slayer|kimetsu)\b/i, name: "Demon Slayer" },
  { pattern: /\b(attack.?on.?titan|aot|shingeki)\b/i, name: "Attack on Titan" },
  { pattern: /\b(dragon.?ball|dbz|dbs)\b/i, name: "Dragon Ball" },
  { pattern: /\b(jjk|jujutsu)\b/i, name: "Jujutsu Kaisen" },
  { pattern: /\b(boku.?no.?hero|mha|bnha)\b/i, name: "My Hero Academia" },
  { pattern: /\b(bleach)\b/i, name: "Bleach" },
  { pattern: /\b(fairy.?tail)\b/i, name: "Fairy Tail" },
  { pattern: /\b(spy.?family)\b/i, name: "Spy x Family" },
  { pattern: /\b(chainsaw.?man)\b/i, name: "Chainsaw Man" },
  { pattern: /\b(re.?zero)\b/i, name: "Re:Zero" },
  { pattern: /\b(sword.?art|sao)\b/i, name: "Sword Art Online" },
  { pattern: /\b(hunter.?x.?hunter|hxh)\b/i, name: "Hunter x Hunter" },
  { pattern: /\b(black.?clover)\b/i, name: "Black Clover" },
];

// ─── DETECÇÃO DE TEMA ─────────────────────────────────────────────────────────
function detectTheme(p: string): string {
  if (/\b(rp|roleplay|role.?play|rpg|personagem|aventura|fantasia|medieval|magia|dragão|dragao|mago|erpg|narrativa)\b/.test(p)) return "rp";
  if (/\b(game|games|gamer|gaming|jog[ao]|jogos|competit|torneio|esport|fps|moba|mmorpg)\b/.test(p) || KNOWN_GAMES.some(g => g.pattern.test(p))) return "gaming";
  if (/\b(escola|school|faculdade|universidade|estudo|aluno|professor|aula|educac|educação|campus|colegio)\b/.test(p)) return "escola";
  if (/\b(empresa|corporat|negócio|negocio|trabalho|profissional|escritório|business|startup|agência|agencia)\b/.test(p)) return "empresa";
  if (/\b(loja|shop|store|vend[ae]|produto|cliente|compra|ecomm|mercad|boutique)\b/.test(p)) return "loja";
  if (/\b(stream|streamer|youtube|twitch|content|criador|creator|canal\s*do|influencer)\b/.test(p)) return "streaming";
  if (/\b(anime|mangá|manga|otaku|japones|japonês|cosplay|weeb|waifu|kawaii)\b/.test(p) || KNOWN_ANIMES.some(a => a.pattern.test(p))) return "anime";
  if (/\b(music|musica|música|band|artista|cantor|dj|beat|studio|produc|baile|pagode|sertanejo|funk|rap|rock)\b/.test(p)) return "musica";
  if (/\b(culinaria|culinária|gastronomia|receita|comida|cozinha|chef|food|restaurante|confeitaria|bolo|doce)\b/.test(p)) return "culinaria";
  if (/\b(programação|programacao|dev|developer|código|codigo|python|javascript|typescript|react|software|tech|tecnologia|hack)\b/.test(p)) return "programacao";
  if (/\b(fitness|academia|treino|musculação|musculacao|gym|exercicio|saúde|saude|nutrição|nutricao)\b/.test(p)) return "fitness";
  if (/\b(fotografia|foto|camera|fotografo|photo|photographer|lightroom|edição|edicao)\b/.test(p)) return "fotografia";
  if (/\b(arte|art|desenho|design|criativo|pintura|ilustr|pintor|artista|graffiti|aquarela)\b/.test(p)) return "arte";
  if (/\b(sport|esporte|futebol|basquete|vôlei|natacao|atletism|time|torcida|flamengo|corinthians|palmeiras)\b/.test(p)) return "esporte";
  if (/\b(cla|clan|clã|guild|guilda|comunidade|community|social|amig|geral|chat|bate.?papo)\b/.test(p)) return "comunidade";
  return "comunidade";
}

// ─── CONTEXTO ─────────────────────────────────────────────────────────────────
interface ParsedContext {
  gameName: string | null;
  gameShort: string | null;
  animeName: string | null;
  hasClans: boolean;
  hasCompetitive: boolean;
  hasMature: boolean;
  hasSurvival: boolean;
  hasRaid: boolean;
  hasBuild: boolean;
  customKeywords: string[];
}

function parseContext(p: string): ParsedContext {
  let gameName: string | null = null;
  let gameShort: string | null = null;
  let animeName: string | null = null;
  for (const g of KNOWN_GAMES) { if (g.pattern.test(p)) { gameName = g.name; gameShort = g.short; break; } }
  for (const a of KNOWN_ANIMES) { if (a.pattern.test(p)) { animeName = a.name; break; } }
  return {
    gameName, gameShort, animeName,
    hasClans: /\b(clan|clã|cla|guilda|guild|equipe|time)\b/.test(p),
    hasCompetitive: /\b(competit|ranked|rank|torneio|campeonat|esport|profissional)\b/.test(p),
    hasMature: /\b(18\+|adulto|nsfw|dark|sombr)\b/.test(p),
    hasSurvival: /\b(survival|sobrevivência|sobrevivencia|pvp|hardcore)\b/.test(p),
    hasRaid: /\b(raid|guerra|war|pvp|batalha)\b/.test(p),
    hasBuild: /\b(build|construção|construcao|criativo|create|creative)\b/.test(p),
    customKeywords: p.split(/\s+/).filter(w => w.length > 2),
  };
}

// ─── CARGOS BASE ──────────────────────────────────────────────────────────────
function buildRoles(topRole: string, midRoles: string[], memberRole: string): ServerRole[] {
  return [
    { name: `👑 ${topRole}`, color: 0xFFD100, hoist: true, position: 10, permissions: PERMS.ADMIN, mentionable: false },
    { name: `⚡ Co-${topRole}`, color: 0xFF4500, hoist: true, position: 9, permissions: PERMS.ADMIN, mentionable: false },
    { name: `🛡️ Admin`, color: 0x7B2CBF, hoist: true, position: 8, permissions: PERMS.ALL, mentionable: true },
    { name: `🔨 Moderador`, color: 0x5A189A, hoist: true, position: 7, permissions: PERMS.MOD_BASIC, mentionable: true },
    { name: midRoles[0] ?? "⭐ Veterano", color: 0xFF6B00, hoist: true, position: 6, permissions: PERMS.NONE, mentionable: true },
    { name: midRoles[1] ?? "🏅 Intermediário", color: 0xE91E63, hoist: true, position: 5, permissions: PERMS.NONE, mentionable: true },
    { name: `🌟 ${memberRole}`, color: 0x4CAF50, hoist: true, position: 4, permissions: PERMS.NONE, mentionable: true },
    { name: `💎 Premium`, color: 0xFFD100, hoist: true, position: 3, permissions: PERMS.NONE, mentionable: true },
    { name: `🔰 Novato`, color: 0x607D8B, hoist: false, position: 2, permissions: PERMS.NONE, mentionable: false },
    { name: `🤖 Bot`, color: 0x263238, hoist: false, position: 1, permissions: PERMS.ALL, mentionable: false },
  ];
}

// ─── CATEGORIAS BASE ──────────────────────────────────────────────────────────
function infoCategory(extra: ServerChannel[] = []) {
  return {
    name: "📋 ━━━ INFORMAÇÕES",
    channels: [
      { name: "📋・regras", type: "text" as const, topic: "Leia as regras antes de participar", viewableByEveryone: true },
      { name: "📢・avisos", type: "text" as const, topic: "Avisos importantes", viewableByEveryone: true },
      { name: "🎉・novidades", type: "text" as const, topic: "Últimas novidades", viewableByEveryone: true },
      { name: "👋・boas-vindas", type: "text" as const, topic: "Bem-vindo!", viewableByEveryone: true },
      ...extra,
    ],
  };
}
function supportCategory() {
  return {
    name: "📩 ━━━ SUPORTE",
    channels: [
      { name: "❓・duvidas", type: "text" as const, topic: "Tire suas dúvidas", viewableByEveryone: true },
      { name: "🎫・tickets", type: "text" as const, topic: "Abra um ticket de suporte", viewableByEveryone: true },
      { name: "💡・sugestoes", type: "text" as const, topic: "Envie suas sugestões", viewableByEveryone: true },
    ],
  };
}
function staffCategory() {
  return {
    name: "🛡️ ━━━ STAFF",
    channels: [
      { name: "💬・staff-chat", type: "text" as const, topic: "Chat da equipe", viewableByEveryone: false },
      { name: "📋・logs-staff", type: "text" as const, topic: "Registros internos", viewableByEveryone: false },
      { name: "⚙️・config", type: "text" as const, topic: "Configurações", viewableByEveryone: false },
      { name: "🔇 Staff Voice", type: "voice" as const, viewableByEveryone: false },
    ],
  };
}
function vipCategory(custom: ServerChannel[] = []) {
  return {
    name: "👑 ━━━ VIP",
    channels: [
      { name: "💎・vip-chat", type: "text" as const, topic: "Área exclusiva VIP", viewableByEveryone: false },
      { name: "🎁・sorteios-vip", type: "text" as const, topic: "Sorteios exclusivos", viewableByEveryone: false },
      { name: "💎 Sala VIP", type: "voice" as const, viewableByEveryone: false },
      ...custom,
    ],
  };
}

// ─── BUILDERS ─────────────────────────────────────────────────────────────────
function buildGamingPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const g = ctx.gameName ?? "Gaming";
  const gs = ctx.gameShort ?? "game";
  const extra: ServerChannel[] = [];

  if (ctx.hasClans) extra.push(
    { name: `⚔️・clan-${gs}`, type: "text", topic: `Área do Clan de ${g}`, viewableByEveryone: true },
    { name: `🏆・ranking-clan`, type: "text", topic: "Ranking de clans", viewableByEveryone: true },
  );
  if (ctx.hasCompetitive) extra.push(
    { name: `📊・estatisticas-${gs}`, type: "text", topic: `Stats competitivos de ${g}`, viewableByEveryone: true },
    { name: `🎯・recrutamento`, type: "text", topic: "Recrutamento de times", viewableByEveryone: true },
  );
  if (ctx.hasBuild) extra.push(
    { name: `🏗️・builds-${gs}`, type: "text", topic: "Compartilhe suas builds", viewableByEveryone: true },
    { name: `📸・screenshots`, type: "text", topic: "Fotos do jogo", viewableByEveryone: true },
  );
  if (ctx.hasSurvival) extra.push(
    { name: `💪・survival-${gs}`, type: "text", topic: "Dicas de sobrevivência", viewableByEveryone: true },
  );

  const voices: ServerChannel[] = [
    { name: `🎮 ${g} — Sala 1`, type: "voice", viewableByEveryone: true },
    { name: `🎮 ${g} — Sala 2`, type: "voice", viewableByEveryone: true },
    { name: `🎮 ${g} — Sala 3`, type: "voice", viewableByEveryone: true },
    { name: `🔇 AFK`, type: "voice", viewableByEveryone: true },
  ];
  if (ctx.hasCompetitive) voices.push({ name: `🏆 Ranked — ${g}`, type: "voice", viewableByEveryone: true });
  if (ctx.hasClans) voices.push({ name: `⚔️ Reunião Clan`, type: "voice", viewableByEveryone: true });

  return {
    theme: `${g}${ctx.hasCompetitive ? " Esports" : ""}${ctx.hasClans ? " + Clan" : ""}`,
    description: `Servidor de ${g}${ctx.hasCompetitive ? " Competitivo" : ""}${ctx.hasClans ? " com sistema de Clan" : ""} — profissional e organizado`,
    roles: buildRoles("Dono", [`🏆 Pro Player ${g}`, `🎯 ${ctx.hasCompetitive ? "Competitivo" : "Veterano"}`], "Membro"),
    categories: [
      infoCategory([{ name: `📅・eventos-${gs}`, type: "text", topic: `Torneios e eventos de ${g}`, viewableByEveryone: true }]),
      {
        name: `💬 ━━━ GERAL`,
        channels: [
          { name: `💬・${gs}-chat`, type: "text", topic: `Chat geral de ${g}`, viewableByEveryone: true },
          { name: `🎮・off-topic`, type: "text", topic: "Assuntos fora do jogo", viewableByEveryone: true },
          { name: `😂・memes-${gs}`, type: "text", topic: `Memes de ${g}`, viewableByEveryone: true },
          { name: `🎬・clips-${gs}`, type: "text", topic: `Clips e highlights de ${g}`, viewableByEveryone: true },
          { name: `📸・midia-${gs}`, type: "text", topic: "Fotos e vídeos", viewableByEveryone: true },
        ],
      },
      {
        name: `⚔️ ━━━ ${g.toUpperCase()}`,
        channels: [
          { name: `🎮・partidas-${gs}`, type: "text", topic: `Organizar partidas de ${g}`, viewableByEveryone: true },
          { name: `🏆・ranking-${gs}`, type: "text", topic: "Rankings e resultados", viewableByEveryone: true },
          { name: `🔫・${gs}-dicas`, type: "text", topic: `Guias e dicas de ${g}`, viewableByEveryone: true },
          ...extra,
        ],
      },
      { name: "🔴 ━━━ VOICE", channels: voices },
      ...(isPremium ? [vipCategory()] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor de ${g}${ctx.hasCompetitive ? " competitivo" : ""}${ctx.hasClans ? " com Clan" : ""} — ${extra.length + 3} canais especializados`,
  };
}

function buildRpPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const isMedieval = /\b(medieval|fantasia|magia|dragão|dragao|elfo|elfos|anao|anão|reino|castelo|cavaleiro|mago|bruxa)\b/i.test(p);
  const isSciFi = /\b(sci.?fi|futurist|naves|espacial|space|cyber|punk|robô|robo|galáxia|galaxia|futuro)\b/i.test(p);
  const isModern = /\b(moderno|modern|cidade|urbano|contemporan|realista|atual)\b/i.test(p);
  const isMythology = /\b(mitologia|mitológico|grego|romano|nórdico|nordico|zeus|thor|poseidon|olimpo)\b/i.test(p);
  const isPirate = /\b(pirata|pirate|navio|mar|oceano|ilha|tesouro|corsario)\b/i.test(p);

  let setting: string, locations: string[], emoji: string;

  if (isPirate) {
    setting = "Pirata"; emoji = "🏴‍☠️";
    locations = ["🏝️ Ilha Principal", "⚓ Porto dos Piratas", "🌊 Mar Aberto", "💰 Caverna do Tesouro"];
  } else if (isMythology) {
    setting = "Mitológico"; emoji = "⚡";
    locations = ["🏛️ Monte Olimpo", "🌊 Poseidon's Realm", "⚡ Campo de Batalha", "🌙 Mundo Sombrio"];
  } else if (isSciFi) {
    setting = "Sci-Fi"; emoji = "🚀";
    locations = ["🚀 Estação Espacial", "🤖 Lab de IA", "⚡ Zona de Guerra", "🏙️ Metrópole Neon"];
  } else if (isModern) {
    setting = "Moderno"; emoji = "🏙️";
    locations = ["🏙️ Centro da Cidade", "🏫 Universidade", "🌃 Beco das Sombras", "🏠 Bairro Residencial"];
  } else {
    setting = "Medieval"; emoji = "⚔️";
    locations = ["🏰 Cidade Central", "🌲 Floresta Sombria", "⛰️ Montanhas do Norte", "🌊 Porto dos Ventos"];
  }

  return {
    theme: `Roleplay ${setting}`,
    description: `Servidor de Roleplay ${setting} ${emoji} — imersivo, detalhado e profissional`,
    roles: buildRoles("Mestre", [`🧙 Narrador`, `🏅 Veterano`], "Aventureiro"),
    categories: [
      infoCategory([
        { name: "🗺️・lore-do-mundo", type: "text", topic: "História e lore do universo", viewableByEveryone: true },
        { name: `${emoji}・${setting.toLowerCase()}-informacoes`, type: "text", topic: `Informações do mundo ${setting}`, viewableByEveryone: true },
      ]),
      {
        name: `🌍 ━━━ ${locations[0].split(" ").slice(1).join(" ").toUpperCase()}`,
        channels: [
          { name: `${emoji}・${locations[0].split(" ").pop()?.toLowerCase()}-rp`, type: "text", topic: `RP em ${locations[0]}`, viewableByEveryone: true },
          { name: "🏪・mercado", type: "text", topic: "Trocas e comércio", viewableByEveryone: true },
          { name: "💬・off-topic", type: "text", topic: "Fora do personagem (OOC)", viewableByEveryone: true },
        ],
      },
      {
        name: `⚔️ ━━━ ${locations[1].split(" ").slice(1).join(" ").toUpperCase()}`,
        channels: [
          { name: `🌿・${locations[1].split(" ").pop()?.toLowerCase()}-rp`, type: "text", topic: locations[1], viewableByEveryone: true },
          { name: "⚔️・batalhas-duelos", type: "text", topic: "Duelos e combates", viewableByEveryone: true },
          { name: "💎・recompensas", type: "text", topic: "Itens e recompensas", viewableByEveryone: false },
        ],
      },
      {
        name: "📜 ━━━ GUILDA",
        channels: [
          { name: "📝・ficha-personagem", type: "text", topic: "Envie sua ficha aqui", viewableByEveryone: true },
          { name: "📋・missoes-ativas", type: "text", topic: "Missões disponíveis", viewableByEveryone: true },
          { name: "🏆・conquistas", type: "text", topic: "Hall da fama", viewableByEveryone: true },
          { name: "🎲・dados-rng", type: "text", topic: "Role seus dados", viewableByEveryone: true },
          { name: "📖・bestiario", type: "text", topic: "Inimigos e criaturas", viewableByEveryone: true },
        ],
      },
      {
        name: "🔊 ━━━ VOICE IMERSIVO",
        channels: [
          { name: `${emoji} ${setting} — Sala Principal`, type: "voice", viewableByEveryone: true },
          { name: `⚔️ Sala de Batalha`, type: "voice", viewableByEveryone: true },
          { name: `🎵 Ambiente Sonoro`, type: "voice", viewableByEveryone: true },
          { name: `📖 Narração`, type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory([{ name: "👑・sala-do-mestre", type: "text" as const, topic: "Área VIP do Mestre", viewableByEveryone: false }])] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor de Roleplay ${setting} com ${locations.length} locações, ficha de personagem, sistema de guilda e batalhas`,
  };
}

function buildStreamingPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const platform = /\b(youtube|yt)\b/i.test(p) ? "YouTube" : /\b(twitch)\b/i.test(p) ? "Twitch" : /\b(kick)\b/i.test(p) ? "Kick" : "Streaming";
  const creator = /\b(\w+)\s+(canal|channel|stream|comunidade)\b/i.exec(p)?.[1] ?? "Criador";

  return {
    theme: `Streaming / ${platform}`,
    description: `Servidor para criador de conteúdo no ${platform} — organizado e profissional`,
    roles: buildRoles("Criador", [`🎬 Moderador`, `⭐ Inscrito VIP`], "Espectador"),
    categories: [
      infoCategory([{ name: "📅・agenda-lives", type: "text", topic: "Agenda de streams", viewableByEveryone: true }]),
      {
        name: "🎬 ━━━ COMUNIDADE",
        channels: [
          { name: "💬・geral", type: "text", topic: "Chat da comunidade", viewableByEveryone: true },
          { name: "🎮・jogos", type: "text", topic: "Jogos da stream", viewableByEveryone: true },
          { name: "😂・memes", type: "text", topic: "Memes e humor", viewableByEveryone: true },
          { name: "🎬・clips-destaque", type: "text", topic: "Melhores momentos", viewableByEveryone: true },
          { name: "🔔・notificacoes", type: "text", topic: "Alertas de ao vivo", viewableByEveryone: true },
        ],
      },
      {
        name: `🔴 ━━━ ${platform.toUpperCase()}`,
        channels: [
          { name: "📺・ao-vivo-chat", type: "text", topic: "Chat durante a live", viewableByEveryone: true },
          { name: "🎯・requests", type: "text", topic: "Pedidos para a stream", viewableByEveryone: true },
          { name: "🏆・raids-subs", type: "text", topic: "Alerts de raids e inscrições", viewableByEveryone: true },
          { name: "💬・feedback-creator", type: "text", topic: "Feedback para o criador", viewableByEveryone: true },
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: `🎮 Gaming com ${platform}`, type: "voice", viewableByEveryone: true },
          { name: "💬 Conversa Geral", type: "voice", viewableByEveryone: true },
          { name: "🎵 Music Room", type: "voice", viewableByEveryone: true },
          { name: "🔇 AFK", type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory([{ name: "🎁・beneficios-apoiadores", type: "text" as const, topic: "Benefícios de apoiadores", viewableByEveryone: false }])] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor de ${platform} com agenda de lives, área de comunidade e sistema de VIPs`,
  };
}

function buildAnimePlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const anime = ctx.animeName ?? "Anime";
  const slug = anime.toLowerCase().replace(/\s/g, "-");

  return {
    theme: anime === "Anime" ? "Anime & Manga" : anime,
    description: `Servidor dedicado a ${anime} e cultura otaku — completo e acolhedor`,
    roles: buildRoles("Sensei", [`🌸 Senpai`, `⭐ Otaku`], "Nakama"),
    categories: [
      infoCategory([{ name: `🎌・${slug}-info`, type: "text", topic: `Informações sobre ${anime}`, viewableByEveryone: true }]),
      {
        name: "🌸 ━━━ GERAL",
        channels: [
          { name: "💬・geral-otaku", type: "text", topic: "Chat geral", viewableByEveryone: true },
          { name: `🎌・${slug}-chat`, type: "text", topic: `Discussões sobre ${anime}`, viewableByEveryone: true },
          { name: "📸・fanarts", type: "text", topic: "Compartilhe suas artes", viewableByEveryone: true },
          { name: "😂・memes-anime", type: "text", topic: "Memes de anime", viewableByEveryone: true },
          { name: "🛍️・merch-figures", type: "text", topic: "Figuras e mercadorias", viewableByEveryone: true },
        ],
      },
      {
        name: `📺 ━━━ ${anime.toUpperCase()}`,
        channels: [
          { name: `📺・${slug}-episodios`, type: "text", topic: `Discussão de episódios`, viewableByEveryone: true },
          { name: `⚠️・${slug}-spoilers`, type: "text", topic: "Área de spoilers (por sua conta!)", viewableByEveryone: true },
          { name: "🎭・cosplay", type: "text", topic: "Fotos de cosplay", viewableByEveryone: true },
          { name: "🎵・openings-osts", type: "text", topic: "Músicas do anime", viewableByEveryone: true },
          { name: `🎮・${slug}-game`, type: "text", topic: `Jogos do universo ${anime}`, viewableByEveryone: true },
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: `🎌 ${anime} Watch Party`, type: "voice", viewableByEveryone: true },
          { name: "💬 Conversa Geral", type: "voice", viewableByEveryone: true },
          { name: "🎵 Anime OST Room", type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory()] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor de ${anime} com área de episódios, fanarts, spoilers e comunidade otaku`,
  };
}

function buildEmpresaPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const dept = /\b(marketing)\b/i.test(p) ? "Marketing" : /\b(tech|ti|tecnologia)\b/i.test(p) ? "Tecnologia" : /\b(financeiro|finance)\b/i.test(p) ? "Financeiro" : null;

  return {
    theme: "Empresa / Corporativo",
    description: "Servidor corporativo profissional — comunicação e gestão de equipes",
    roles: [
      { name: "👔 CEO", color: 0xFFD100, hoist: true, position: 10, permissions: PERMS.ADMIN, mentionable: false },
      { name: "💼 Diretor", color: 0xFF4500, hoist: true, position: 9, permissions: PERMS.ADMIN, mentionable: false },
      { name: "🏢 Gerente", color: 0x7B2CBF, hoist: true, position: 8, permissions: PERMS.ALL, mentionable: true },
      { name: "🛡️ Supervisor", color: 0x5A189A, hoist: true, position: 7, permissions: PERMS.MOD_BASIC, mentionable: true },
      { name: "⭐ Sênior", color: 0xFF6B00, hoist: true, position: 6, permissions: PERMS.NONE, mentionable: true },
      { name: "💻 Colaborador", color: 0x4CAF50, hoist: true, position: 5, permissions: PERMS.NONE, mentionable: true },
      { name: "🎓 Trainee", color: 0x607D8B, hoist: true, position: 4, permissions: PERMS.NONE, mentionable: true },
      { name: "💎 VIP", color: 0xFFD100, hoist: true, position: 3, permissions: PERMS.NONE, mentionable: true },
      { name: "👤 Visitante", color: 0x455A64, hoist: false, position: 2, permissions: PERMS.NONE, mentionable: false },
      { name: "🤖 Sistema", color: 0x263238, hoist: false, position: 1, permissions: PERMS.ALL, mentionable: false },
    ],
    categories: [
      infoCategory([{ name: "🗓️・agenda-reunioes", type: "text", topic: "Agenda de reuniões", viewableByEveryone: true }]),
      {
        name: "💼 ━━━ OPERAÇÕES",
        channels: [
          { name: "💬・comunicados", type: "text", topic: "Comunicados oficiais", viewableByEveryone: true },
          { name: "📊・projetos-andamento", type: "text", topic: "Acompanhamento de projetos", viewableByEveryone: true },
          { name: "📈・metas-resultados", type: "text", topic: "Métricas e KPIs", viewableByEveryone: true },
          { name: "💡・ideias-inovacao", type: "text", topic: "Brainstorming e inovação", viewableByEveryone: true },
        ],
      },
      {
        name: "🏢 ━━━ DEPARTAMENTOS",
        channels: [
          { name: "💻・tecnologia-ti", type: "text", topic: "Equipe de TI e desenvolvimento", viewableByEveryone: true },
          { name: "📣・marketing-vendas", type: "text", topic: "Marketing e vendas", viewableByEveryone: true },
          { name: "💰・financeiro", type: "text", topic: "Financeiro e contábil", viewableByEveryone: true },
          { name: "👥・rh-people", type: "text", topic: "Recursos Humanos", viewableByEveryone: true },
          ...(dept ? [{ name: `📌・${dept.toLowerCase()}-especial`, type: "text" as const, topic: `Área de ${dept}`, viewableByEveryone: true }] : []),
        ],
      },
      {
        name: "🔊 ━━━ REUNIÕES",
        channels: [
          { name: "🏢 Sala de Reunião A", type: "voice", viewableByEveryone: true },
          { name: "🏢 Sala de Reunião B", type: "voice", viewableByEveryone: true },
          { name: "💼 Diretoria", type: "voice", viewableByEveryone: false },
          { name: "☕ Copa / Informal", type: "voice", viewableByEveryone: true },
        ],
      },
      supportCategory(),
      {
        name: "👔 ━━━ BOARD",
        channels: [
          { name: "👔・board-privado", type: "text", topic: "Decisões estratégicas", viewableByEveryone: false },
          { name: "📋・auditoria-logs", type: "text", topic: "Auditoria interna", viewableByEveryone: false },
          { name: "🔇 Reunião Board", type: "voice", viewableByEveryone: false },
        ],
      },
    ],
    summary: "Servidor Corporativo com departamentos, reuniões e hierarquia empresarial profissional",
  };
}

function buildComunidadePlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  // Extrair tópico principal do prompt
  const stopWords = /\b(servidor|de|um|uma|para|com|o|a|os|as|e|do|da|dos|das|no|na|nos|nas|meu|minha|nosso|nossa|quero|criar|fazer|discord|bot|geral|social|chat|bate.?papo|papo)\b/gi;
  const cleaned = p.replace(stopWords, " ").replace(/\s+/g, " ").trim();
  const topicWords = cleaned.split(/\s+/).filter(w => w.length > 3);
  const mainTopic = topicWords[0] ?? null;
  const themeName = mainTopic
    ? mainTopic.charAt(0).toUpperCase() + mainTopic.slice(1)
    : "Comunidade";

  const chatName = mainTopic ? `${mainTopic}-chat` : "geral";
  const topicChannel = mainTopic ? `💬・${chatName}` : "💬・geral";

  return {
    theme: mainTopic ? `Comunidade — ${themeName}` : "Comunidade Social",
    description: `Servidor de comunidade ${mainTopic ? `focado em ${themeName}` : "social e acolhedor"} — organizado e ativo`,
    roles: buildRoles("Dono", [`🌟 Veterano`, `⭐ Ativo`], "Membro"),
    categories: [
      infoCategory(),
      {
        name: `💬 ━━━ ${themeName.toUpperCase()}`,
        channels: [
          { name: topicChannel, type: "text", topic: `Chat principal de ${themeName}`, viewableByEveryone: true },
          { name: "🤝・apresentacoes", type: "text", topic: "Se apresente para a comunidade", viewableByEveryone: true },
          { name: "😂・memes-humor", type: "text", topic: "Memes e diversão", viewableByEveryone: true },
          { name: "📸・midia-fotos", type: "text", topic: "Fotos e vídeos", viewableByEveryone: true },
          { name: "🎵・musica-beats", type: "text", topic: "Compartilhe músicas", viewableByEveryone: true },
          ...(mainTopic ? [{ name: `📚・${mainTopic}-dicas`, type: "text" as const, topic: `Dicas sobre ${themeName}`, viewableByEveryone: true }] : []),
        ],
      },
      {
        name: "🎉 ━━━ ENTRETENIMENTO",
        channels: [
          { name: "🎉・eventos-atividades", type: "text", topic: "Eventos e atividades", viewableByEveryone: true },
          { name: "🏆・sorteios", type: "text", topic: "Sorteios da comunidade", viewableByEveryone: true },
          { name: "🎮・jogos-bot", type: "text", topic: "Jogos com bot", viewableByEveryone: true },
          ...(mainTopic ? [{ name: `🌟・${mainTopic}-destaque`, type: "text" as const, topic: `Destaque de ${themeName}`, viewableByEveryone: true }] : []),
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: `💬 ${themeName} — Sala 1`, type: "voice", viewableByEveryone: true },
          { name: `💬 ${themeName} — Sala 2`, type: "voice", viewableByEveryone: true },
          { name: "🎵 Música", type: "voice", viewableByEveryone: true },
          { name: "🔇 AFK", type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory()] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor de ${themeName} completo com entretenimento, voice e área de suporte`,
  };
}

function buildEscolaPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const isUniversity = /\b(faculdade|universidade|campus|graduacao|graduação)\b/i.test(p);
  const subject = /\b(matematica|matematica|física|fisica|química|quimica|biologia|historia|portugues|inglês|ingles)\b/i.exec(p)?.[0] ?? null;

  return {
    theme: isUniversity ? "Faculdade / Universidade" : "Escola / Colégio",
    description: `Servidor ${isUniversity ? "universitário" : "escolar"} organizado — estudos e socialização`,
    roles: [
      { name: isUniversity ? "🎓 Reitor" : "🎓 Diretor", color: 0xFFD100, hoist: true, position: 10, permissions: PERMS.ADMIN, mentionable: false },
      { name: isUniversity ? "👨‍💼 Decano" : "👨‍💼 Coordenador", color: 0xFF4500, hoist: true, position: 9, permissions: PERMS.ADMIN, mentionable: false },
      { name: "🛡️ Moderador", color: 0x7B2CBF, hoist: true, position: 8, permissions: PERMS.ALL, mentionable: true },
      { name: isUniversity ? "📚 Professor(a)" : "📚 Professor(a)", color: 0x5A189A, hoist: true, position: 7, permissions: PERMS.MOD_BASIC, mentionable: true },
      { name: "🌟 Monitor", color: 0xFF6B00, hoist: true, position: 6, permissions: PERMS.NONE, mentionable: true },
      { name: "🎖️ Veterano", color: 0xE91E63, hoist: true, position: 5, permissions: PERMS.NONE, mentionable: true },
      { name: isUniversity ? "📖 Aluno(a)" : "📖 Aluno(a)", color: 0x4CAF50, hoist: true, position: 4, permissions: PERMS.NONE, mentionable: true },
      { name: "💎 VIP", color: 0xFFD100, hoist: true, position: 3, permissions: PERMS.NONE, mentionable: true },
      { name: isUniversity ? "🔰 Calouro" : "🔰 Novato", color: 0x607D8B, hoist: false, position: 2, permissions: PERMS.NONE, mentionable: false },
      { name: "🤖 Bot", color: 0x263238, hoist: false, position: 1, permissions: PERMS.ALL, mentionable: false },
    ],
    categories: [
      infoCategory([{ name: "🗓️・calendario-academico", type: "text", topic: "Datas e eventos acadêmicos", viewableByEveryone: true }]),
      {
        name: "🏫 ━━━ SOCIAL",
        channels: [
          { name: "💬・bate-papo-geral", type: "text", topic: "Chat dos alunos", viewableByEveryone: true },
          { name: "😂・humor-memes", type: "text", topic: "Diversão e memes", viewableByEveryone: true },
          { name: "📸・fotos-momentos", type: "text", topic: "Fotos e momentos", viewableByEveryone: true },
          { name: "🎮・games-off", type: "text", topic: "Jogos e entretenimento", viewableByEveryone: true },
        ],
      },
      {
        name: "📚 ━━━ ESTUDOS",
        channels: [
          { name: "📐・matematica", type: "text", topic: "Matemática e exatas", viewableByEveryone: true },
          { name: "🔬・ciencias-bio-quim", type: "text", topic: "Física, Química e Biologia", viewableByEveryone: true },
          { name: "📝・portugues-redacao", type: "text", topic: "Língua Portuguesa e Redação", viewableByEveryone: true },
          { name: "🌍・historia-geografia", type: "text", topic: "História e Geografia", viewableByEveryone: true },
          { name: "💻・tecnologia-info", type: "text", topic: "Informática e programação", viewableByEveryone: true },
          { name: "📖・materiais-apostilas", type: "text", topic: "Materiais de estudo", viewableByEveryone: true },
          ...(subject ? [{ name: `⭐・${subject.toLowerCase()}-foco`, type: "text" as const, topic: `Foco em ${subject}`, viewableByEveryone: true }] : []),
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: "📚 Sala de Estudos 1", type: "voice", viewableByEveryone: true },
          { name: "📚 Sala de Estudos 2", type: "voice", viewableByEveryone: true },
          { name: "🎓 Auditório", type: "voice", viewableByEveryone: true },
          { name: "💬 Recreio", type: "voice", viewableByEveryone: true },
        ],
      },
      supportCategory(),
      {
        name: "👨‍🏫 ━━━ PROFESSORES",
        channels: [
          { name: "👨‍🏫・sala-professores", type: "text", topic: "Área exclusiva", viewableByEveryone: false },
          { name: "📋・registros-academicos", type: "text", topic: "Registros acadêmicos", viewableByEveryone: false },
          { name: "🔇 Reunião Pedagógica", type: "voice", viewableByEveryone: false },
        ],
      },
    ],
    summary: `Servidor ${isUniversity ? "Universitário" : "Escolar"} com salas por matéria, área de professores e suporte acadêmico`,
  };
}

function buildLojaPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const product = /\b(roupa|roupas|moda|fashion|vestuario)\b/i.test(p) ? "Moda" :
    /\b(electronic|eletronico|tech)\b/i.test(p) ? "Eletrônicos" :
    /\b(jogo|game|card)\b/i.test(p) ? "Games" :
    /\b(cosmético|cosmetico|beleza|beauty)\b/i.test(p) ? "Beleza" : null;

  return {
    theme: `Loja${product ? ` de ${product}` : ""} / E-commerce`,
    description: `Servidor de loja${product ? ` de ${product}` : ""} — atendimento e comunidade de clientes`,
    roles: buildRoles("Proprietário", [`💎 VIP Premium`, `⭐ Cliente Fiel`], "Cliente"),
    categories: [
      infoCategory([{ name: "🛍️・catalogo-produtos", type: "text", topic: "Catálogo completo de produtos", viewableByEveryone: true }]),
      {
        name: "🛒 ━━━ LOJA",
        channels: [
          { name: "💬・chat-clientes", type: "text", topic: "Chat da comunidade", viewableByEveryone: true },
          { name: "⭐・avaliacoes-reviews", type: "text", topic: "Avaliações de produtos", viewableByEveryone: true },
          { name: "🎁・promocoes-ofertas", type: "text", topic: "Promoções exclusivas", viewableByEveryone: true },
          { name: "📦・pedidos-status", type: "text", topic: "Acompanhe seus pedidos", viewableByEveryone: true },
          ...(product ? [{ name: `🏷️・${product.toLowerCase()}-lancamentos`, type: "text" as const, topic: `Lançamentos de ${product}`, viewableByEveryone: true }] : []),
        ],
      },
      {
        name: "💎 ━━━ VIP CLIENTES",
        channels: [
          { name: "👑・vip-exclusivo", type: "text", topic: "Ofertas exclusivas para VIPs", viewableByEveryone: false },
          { name: "🎁・sorteios-clientes", type: "text", topic: "Sorteios para clientes fiéis", viewableByEveryone: false },
          { name: "⚡・acesso-antecipado", type: "text", topic: "Acesso antecipado a produtos", viewableByEveryone: false },
        ],
      },
      supportCategory(),
      {
        name: "🔧 ━━━ GESTÃO",
        channels: [
          { name: "📊・vendas-relatorios", type: "text", topic: "Registro de vendas", viewableByEveryone: false },
          { name: "📦・estoque-controle", type: "text", topic: "Controle de estoque", viewableByEveryone: false },
          { name: "👔・equipe-interna", type: "text", topic: "Chat da equipe", viewableByEveryone: false },
        ],
      },
    ],
    summary: `Servidor de Loja${product ? ` de ${product}` : ""} com catálogo, VIP, suporte e gestão interna`,
  };
}

function buildMusicaPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const genre = /\b(rock|metal)\b/i.test(p) ? "Rock/Metal" :
    /\b(funk|rap|hip.?hop)\b/i.test(p) ? "Funk/Rap" :
    /\b(eletrônica|eletronica|eletro|techno|house|edm)\b/i.test(p) ? "Eletrônica" :
    /\b(sertanejo)\b/i.test(p) ? "Sertanejo" :
    /\b(pagode|samba)\b/i.test(p) ? "Pagode/Samba" :
    /\b(jazz|blues)\b/i.test(p) ? "Jazz/Blues" : null;

  return {
    theme: genre ? `Música — ${genre}` : "Música & Entretenimento",
    description: `Servidor musical${genre ? ` focado em ${genre}` : ""} — compartilhe paixão pela música`,
    roles: buildRoles("Produtor", [`🎵 DJ`, `🌟 Fã VIP`], "Ouvinte"),
    categories: [
      infoCategory(),
      {
        name: "🎵 ━━━ MÚSICA",
        channels: [
          { name: "💬・geral-musica", type: "text", topic: "Chat geral musical", viewableByEveryone: true },
          { name: "🎵・compartilhe-musicas", type: "text", topic: "Compartilhe suas músicas favoritas", viewableByEveryone: true },
          { name: "🎤・letra-cifra", type: "text", topic: "Letras e cifras", viewableByEveryone: true },
          { name: "🎹・producao-beats", type: "text", topic: "Produção musical e beats", viewableByEveryone: true },
          { name: "📻・pedidos-radio", type: "text", topic: "Pedidos para o bot de música", viewableByEveryone: true },
          ...(genre ? [{ name: `🎸・${genre.toLowerCase().replace(/\//g, "-").replace(/\s/g, "-")}`, type: "text" as const, topic: `Foco em ${genre}`, viewableByEveryone: true }] : []),
        ],
      },
      {
        name: "🎸 ━━━ GÊNEROS",
        channels: [
          { name: "🎸・rock-metal", type: "text", topic: "Rock e Metal", viewableByEveryone: true },
          { name: "🎤・funk-rap-hiphop", type: "text", topic: "Funk, Rap e Hip-Hop", viewableByEveryone: true },
          { name: "🎶・pop-eletronica", type: "text", topic: "Pop e Eletrônica", viewableByEveryone: true },
          { name: "🌿・mpb-sertanejo-pagode", type: "text", topic: "MPB, Sertanejo e Pagode", viewableByEveryone: true },
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: "🎵 Sala de Música 1", type: "voice", viewableByEveryone: true },
          { name: "🎵 Sala de Música 2", type: "voice", viewableByEveryone: true },
          { name: "🎙️ Estúdio ao Vivo", type: "voice", viewableByEveryone: true },
          { name: "🔇 AFK", type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory()] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor Musical${genre ? ` de ${genre}` : ""} com canais por gênero, produção, rádio e equipe`,
  };
}

function buildCulinariaPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const style = /\b(gourmet|alta.?gastronomia|fine.?dining)\b/i.test(p) ? "Gourmet" :
    /\b(vegano|vegan|vegetariano)\b/i.test(p) ? "Vegano" :
    /\b(confeitaria|bolo|doce|sobremesa|patisserie)\b/i.test(p) ? "Confeitaria" :
    /\b(fitness|saudavel|saudável|diet|dieta)\b/i.test(p) ? "Fit" : "Geral";

  return {
    theme: `Culinária${style !== "Geral" ? ` ${style}` : ""} / Gastronomia`,
    description: `Servidor culinário${style !== "Geral" ? ` ${style}` : ""} — receitas, dicas e comunidade foodie`,
    roles: buildRoles("Chef Master", [`⭐ Chef Sênior`, `🍽️ Cozinheiro Pro`], "Aprendiz"),
    categories: [
      infoCategory([{ name: "📅・agenda-eventos-gast", type: "text", topic: "Eventos gastronômicos", viewableByEveryone: true }]),
      {
        name: `🍕 ━━━ CULINÁRIA ${style.toUpperCase()}`,
        channels: [
          { name: "💬・geral-foodies", type: "text", topic: "Chat geral da comunidade", viewableByEveryone: true },
          { name: "📖・receitas-do-dia", type: "text", topic: "Compartilhe receitas", viewableByEveryone: true },
          { name: "📸・fotos-pratos", type: "text", topic: "Fotos de pratos criados", viewableByEveryone: true },
          { name: "💡・dicas-tecnicas", type: "text", topic: "Dicas e técnicas culinárias", viewableByEveryone: true },
          { name: "🛒・ingredientes-compras", type: "text", topic: "Onde comprar ingredientes", viewableByEveryone: true },
        ],
      },
      {
        name: "🍽️ ━━━ ESPECIALIDADES",
        channels: [
          { name: "🥗・pratos-saudaveis", type: "text", topic: "Pratos saudáveis e fitness", viewableByEveryone: true },
          { name: "🎂・sobremesas-doces", type: "text", topic: "Sobremesas e confeitaria", viewableByEveryone: true },
          { name: "🌮・comidas-mundo", type: "text", topic: "Gastronomia internacional", viewableByEveryone: true },
          { name: "🔥・churrasco-grill", type: "text", topic: "Churrasco e grelhados", viewableByEveryone: true },
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: "👨‍🍳 Cozinha ao Vivo", type: "voice", viewableByEveryone: true },
          { name: "💬 Bate-Papo", type: "voice", viewableByEveryone: true },
          { name: "🔇 AFK", type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory([{ name: "👨‍🍳・receitas-exclusivas-vip", type: "text" as const, topic: "Receitas exclusivas Premium", viewableByEveryone: false }])] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor de Culinária${style !== "Geral" ? ` ${style}` : ""} com receitas, dicas, especialidades e comunidade gastronômica`,
  };
}

function buildProgramacaoPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const lang = /\b(python)\b/i.test(p) ? "Python" :
    /\b(javascript|js)\b/i.test(p) ? "JavaScript" :
    /\b(typescript|ts)\b/i.test(p) ? "TypeScript" :
    /\b(java)\b/i.test(p) ? "Java" :
    /\b(c\+\+|cpp)\b/i.test(p) ? "C++" :
    /\b(rust)\b/i.test(p) ? "Rust" :
    /\b(react)\b/i.test(p) ? "React" :
    /\b(mobile|flutter|react.?native)\b/i.test(p) ? "Mobile" : null;

  return {
    theme: lang ? `Dev — ${lang}` : "Programação & Tecnologia",
    description: `Servidor de desenvolvimento${lang ? ` em ${lang}` : ""} — código, projetos e comunidade dev`,
    roles: buildRoles("Arquiteto", [`💻 Dev Sênior`, `⭐ Developer`], "Devzinho"),
    categories: [
      infoCategory([{ name: "📌・recursos-links", type: "text", topic: "Links e recursos úteis", viewableByEveryone: true }]),
      {
        name: `💻 ━━━ PROGRAMAÇÃO${lang ? ` — ${lang.toUpperCase()}` : ""}`,
        channels: [
          { name: "💬・dev-chat", type: "text", topic: "Chat geral dos devs", viewableByEveryone: true },
          { name: "❓・ajuda-duvidas", type: "text", topic: "Tire suas dúvidas de código", viewableByEveryone: true },
          { name: "📸・code-review", type: "text", topic: "Revisão de código", viewableByEveryone: true },
          { name: "🚀・projetos-portfolio", type: "text", topic: "Mostre seus projetos", viewableByEveryone: true },
          { name: "🎯・vagas-freelance", type: "text", topic: "Vagas e freelances", viewableByEveryone: true },
          ...(lang ? [{ name: `📚・${lang.toLowerCase()}-dicas`, type: "text" as const, topic: `Dicas e tutoriais de ${lang}`, viewableByEveryone: true }] : []),
        ],
      },
      {
        name: "🛠️ ━━━ LINGUAGENS",
        channels: [
          { name: "🐍・python", type: "text", topic: "Python e Data Science", viewableByEveryone: true },
          { name: "⚡・javascript-ts", type: "text", topic: "JavaScript e TypeScript", viewableByEveryone: true },
          { name: "☕・java-kotlin", type: "text", topic: "Java e Kotlin", viewableByEveryone: true },
          { name: "🦀・rust-cpp", type: "text", topic: "Rust e C++", viewableByEveryone: true },
          { name: "📱・mobile-dev", type: "text", topic: "Desenvolvimento Mobile", viewableByEveryone: true },
          { name: "🤖・ia-machinelearning", type: "text", topic: "IA e Machine Learning", viewableByEveryone: true },
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: "💻 Dev Room 1", type: "voice", viewableByEveryone: true },
          { name: "💻 Dev Room 2", type: "voice", viewableByEveryone: true },
          { name: "🎙️ Pair Programming", type: "voice", viewableByEveryone: true },
          { name: "🔇 AFK", type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory()] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor Dev${lang ? ` de ${lang}` : ""} com canais por linguagem, projetos, vagas e comunidade técnica`,
  };
}

function buildFitnessPlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const focus = /\b(musculação|musculacao|bodybuilding)\b/i.test(p) ? "Musculação" :
    /\b(crossfit)\b/i.test(p) ? "CrossFit" :
    /\b(yoga|pilates)\b/i.test(p) ? "Yoga/Pilates" :
    /\b(corrida|running|atletism)\b/i.test(p) ? "Corrida" : "Fitness";

  return {
    theme: focus === "Fitness" ? "Fitness & Saúde" : `Fitness — ${focus}`,
    description: `Servidor de ${focus === "Fitness" ? "fitness e saúde" : focus} — treinos, nutrição e motivação`,
    roles: buildRoles("Coach", [`💪 Atleta Pro`, `⭐ Dedicado`], "Iniciante"),
    categories: [
      infoCategory([{ name: "📅・desafios-semana", type: "text", topic: "Desafios semanais", viewableByEveryone: true }]),
      {
        name: `💪 ━━━ ${focus.toUpperCase()}`,
        channels: [
          { name: "💬・fitness-chat", type: "text", topic: "Chat geral da comunidade", viewableByEveryone: true },
          { name: "🏋️・treinos-do-dia", type: "text", topic: "Treinos e séries", viewableByEveryone: true },
          { name: "📸・progresso-fotos", type: "text", topic: "Fotos de progresso", viewableByEveryone: true },
          { name: "💡・dicas-treino", type: "text", topic: "Dicas de treino", viewableByEveryone: true },
          { name: "🔥・motivacao", type: "text", topic: "Frases e motivação", viewableByEveryone: true },
        ],
      },
      {
        name: "🥗 ━━━ NUTRIÇÃO",
        channels: [
          { name: "🥗・dieta-alimentacao", type: "text", topic: "Dietas e alimentação saudável", viewableByEveryone: true },
          { name: "💊・suplementacao", type: "text", topic: "Suplementos e informações", viewableByEveryone: true },
          { name: "🍳・receitas-fit", type: "text", topic: "Receitas fitness", viewableByEveryone: true },
          { name: "📊・calculos-macro", type: "text", topic: "Cálculo de macros e calorias", viewableByEveryone: true },
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: "💪 Treino em Grupo", type: "voice", viewableByEveryone: true },
          { name: "💬 Conversa Geral", type: "voice", viewableByEveryone: true },
          { name: "🔇 AFK", type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory([{ name: "🏆・treinos-premium", type: "text" as const, topic: "Treinos exclusivos Premium", viewableByEveryone: false }])] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor de ${focus === "Fitness" ? "Fitness" : focus} com treinos, nutrição, progresso e motivação`,
  };
}

function buildArtePlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const artType = /\b(digital)\b/i.test(p) ? "Digital" :
    /\b(aquarela|watercolor)\b/i.test(p) ? "Aquarela" :
    /\b(manga|quadrinho|hq)\b/i.test(p) ? "Mangá/HQ" :
    /\b(graffiti|street.?art)\b/i.test(p) ? "Street Art" :
    /\b(design|ui|ux)\b/i.test(p) ? "Design" : "Geral";

  return {
    theme: artType === "Geral" ? "Arte & Criatividade" : `Arte — ${artType}`,
    description: `Servidor de arte${artType !== "Geral" ? ` ${artType}` : ""} — criatividade, feedback e comunidade`,
    roles: buildRoles("Maestro", [`🎨 Artista Sênior`, `✏️ Ilustrador`], "Aprendiz"),
    categories: [
      infoCategory(),
      {
        name: "🎨 ━━━ GALERIA",
        channels: [
          { name: "💬・arte-chat", type: "text", topic: "Chat dos artistas", viewableByEveryone: true },
          { name: "🖼️・galeria-geral", type: "text", topic: "Poste suas obras", viewableByEveryone: true },
          { name: "✏️・wip-em-progresso", type: "text", topic: "Obras em andamento", viewableByEveryone: true },
          { name: "💬・feedback-critica", type: "text", topic: "Peça feedback", viewableByEveryone: true },
          { name: "🎨・referencias-inspo", type: "text", topic: "Referências e inspirações", viewableByEveryone: true },
        ],
      },
      {
        name: "🖌️ ━━━ ESTILOS",
        channels: [
          { name: "💻・arte-digital", type: "text", topic: "Arte digital e ilustração", viewableByEveryone: true },
          { name: "✏️・desenho-tradicional", type: "text", topic: "Desenho tradicional", viewableByEveryone: true },
          { name: "🎭・design-grafico", type: "text", topic: "Design gráfico e UI/UX", viewableByEveryone: true },
          { name: "📸・fotografia-edit", type: "text", topic: "Fotografia e edição", viewableByEveryone: true },
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: "🎨 Sala de Criação", type: "voice", viewableByEveryone: true },
          { name: "💬 Conversa", type: "voice", viewableByEveryone: true },
          { name: "🔇 AFK", type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory()] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor de Arte${artType !== "Geral" ? ` ${artType}` : ""} com galeria, estilos, feedback e comunidade criativa`,
  };
}

function buildEsportePlan(ctx: ParsedContext, isPremium: boolean, p: string): ServerPlan {
  const sport = /\b(futebol|soccer)\b/i.test(p) ? "Futebol" :
    /\b(basquete|basketball|nba)\b/i.test(p) ? "Basquete" :
    /\b(vôlei|volei|volleyball)\b/i.test(p) ? "Vôlei" :
    /\b(natacao|natação|swimming)\b/i.test(p) ? "Natação" :
    /\b(tenis|tênis|tennis)\b/i.test(p) ? "Tênis" :
    /\b(mma|ufc|lutaslv)\b/i.test(p) ? "MMA/UFC" : "Esportes";

  const team = /\b(flamengo|fla)\b/i.test(p) ? "Flamengo" :
    /\b(corinthians|timao|timão)\b/i.test(p) ? "Corinthians" :
    /\b(palmeiras)\b/i.test(p) ? "Palmeiras" :
    /\b(santos)\b/i.test(p) ? "Santos" :
    /\b(sao.paulo|são.paulo)\b/i.test(p) ? "São Paulo" : null;

  return {
    theme: `${sport}${team ? ` — ${team}` : ""}`,
    description: `Servidor de ${sport}${team ? ` do ${team}` : ""} — debates, resultados e comunidade esportiva`,
    roles: buildRoles("Capitão", [`⭐ Torcedor VIP`, `🏆 Atleta`], "Torcedor"),
    categories: [
      infoCategory([{ name: "📅・agenda-jogos", type: "text", topic: "Agenda de jogos e eventos", viewableByEveryone: true }]),
      {
        name: `⚽ ━━━ ${sport.toUpperCase()}${team ? ` — ${team.toUpperCase()}` : ""}`,
        channels: [
          { name: "💬・debate-esportivo", type: "text", topic: "Debates esportivos", viewableByEveryone: true },
          { name: "📊・resultados-tabela", type: "text", topic: "Resultados e classificação", viewableByEveryone: true },
          { name: "📸・fotos-midia", type: "text", topic: "Fotos e vídeos", viewableByEveryone: true },
          { name: "😂・memes-esporte", type: "text", topic: "Memes esportivos", viewableByEveryone: true },
          ...(team ? [{ name: `❤️・${team.toLowerCase()}-fans`, type: "text" as const, topic: `Área dos torcedores do ${team}`, viewableByEveryone: true }] : []),
        ],
      },
      {
        name: "🏆 ━━━ COMPETIÇÕES",
        channels: [
          { name: "🏆・campeonatos", type: "text", topic: "Campeonatos e torneios", viewableByEveryone: true },
          { name: "🎯・escalacoes", type: "text", topic: "Escalações e táticas", viewableByEveryone: true },
          { name: "💰・apostas-bolao", type: "text", topic: "Bolão e apostas amigáveis", viewableByEveryone: true },
        ],
      },
      {
        name: "🔊 ━━━ VOICE",
        channels: [
          { name: `⚽ ${sport} — Sala 1`, type: "voice", viewableByEveryone: true },
          { name: `⚽ ${sport} — Sala 2`, type: "voice", viewableByEveryone: true },
          { name: "🎵 Música", type: "voice", viewableByEveryone: true },
          { name: "🔇 AFK", type: "voice", viewableByEveryone: true },
        ],
      },
      ...(isPremium ? [vipCategory()] : []),
      supportCategory(),
      staffCategory(),
    ],
    summary: `Servidor de ${sport}${team ? ` do ${team}` : ""} com debates, resultados, escalações e comunidade esportiva`,
  };
}

// ─── FUNÇÃO PRINCIPAL ─────────────────────────────────────────────────────────
export function generateServerPlan(prompt: string, isPremium: boolean): ServerPlan {
  const p = prompt.toLowerCase().trim();
  const theme = detectTheme(p);
  const ctx = parseContext(p);

  let plan: ServerPlan;
  switch (theme) {
    case "gaming":      plan = buildGamingPlan(ctx, isPremium, p); break;
    case "rp":          plan = buildRpPlan(ctx, isPremium, p); break;
    case "streaming":   plan = buildStreamingPlan(ctx, isPremium, p); break;
    case "anime":       plan = buildAnimePlan(ctx, isPremium, p); break;
    case "empresa":     plan = buildEmpresaPlan(ctx, isPremium, p); break;
    case "escola":      plan = buildEscolaPlan(ctx, isPremium, p); break;
    case "loja":        plan = buildLojaPlan(ctx, isPremium, p); break;
    case "musica":      plan = buildMusicaPlan(ctx, isPremium, p); break;
    case "culinaria":   plan = buildCulinariaPlan(ctx, isPremium, p); break;
    case "programacao": plan = buildProgramacaoPlan(ctx, isPremium, p); break;
    case "fitness":     plan = buildFitnessPlan(ctx, isPremium, p); break;
    case "arte":        plan = buildArtePlan(ctx, isPremium, p); break;
    case "esporte":     plan = buildEsportePlan(ctx, isPremium, p); break;
    default:            plan = buildComunidadePlan(ctx, isPremium, p);
  }

  if (isPremium && !plan.categories.some(c => c.name.includes("VIP"))) {
    plan.categories.splice(plan.categories.length - 2, 0, vipCategory());
  }

  return plan;
}

export function getThinkingMessages(): string[] {
  return [
    "Lendo e interpretando seu prompt...",
    "Detectando tema, subtema e contexto...",
    "Gerando hierarquia de cargos personalizada...",
    "Criando categorias únicas para seu servidor...",
    "Planejando canais especializados...",
    "Configurando permissões e sistemas...",
    "Finalizando plano completo do servidor...",
  ];
}

export const SERVER_TEMPLATES = [
  { id: "valorant competitivo com clan", name: "🔫 Valorant Esports", desc: "FPS competitivo com sistema de rank, clan e torneios", tags: "valorant, fps, ranked" },
  { id: "minecraft survival com build e clan", name: "⛏️ Minecraft Survival", desc: "Builds, survival, eventos e sistema de clan", tags: "mc, survival, build" },
  { id: "free fire mobile com clan", name: "🔥 Free Fire / Mobile", desc: "Mobile gaming com sistema de clan e ranked", tags: "ff, mobile, clan" },
  { id: "roleplay medieval fantasia magia", name: "⚔️ Roleplay Medieval", desc: "RPG medieval com lore, ficha de personagem e guilda", tags: "rpg, medieval, fantasia" },
  { id: "roleplay sci-fi futurista espacial", name: "🚀 Roleplay Sci-Fi", desc: "RPG futurista com naves, IA e guerras espaciais", tags: "rpg, sci-fi, space" },
  { id: "roleplay moderno urbano cidade", name: "🏙️ Roleplay Moderno", desc: "RP urbano e realista com múltiplas locações", tags: "rp, moderno, urbano" },
  { id: "anime naruto", name: "🎌 Naruto", desc: "Servidor dedicado ao universo Naruto e Boruto", tags: "naruto, boruto, anime" },
  { id: "anime one piece", name: "🏴‍☠️ One Piece", desc: "Servidor de One Piece — piratas, frutas e lore", tags: "onepiece, anime, pirata" },
  { id: "streaming youtube twitch", name: "🎬 Streaming / YouTube", desc: "Para criadores com agenda de lives e comunidade", tags: "youtube, twitch, stream" },
  { id: "escola faculdade estudo", name: "📚 Escola / Faculdade", desc: "Servidor educacional com salas por matéria", tags: "estudo, escola, aluno" },
  { id: "empresa startup corporativo", name: "💼 Empresa / Startup", desc: "Servidor corporativo com departamentos", tags: "trabalho, empresa, reunião" },
  { id: "loja ecommerce produto", name: "🛒 Loja Online", desc: "Servidor de loja com catálogo e suporte ao cliente", tags: "venda, produto, loja" },
  { id: "musica dj producao", name: "🎵 Música / DJ", desc: "Comunidade musical com canais por gênero", tags: "música, dj, produção" },
  { id: "culinaria gastronomia receita", name: "🍕 Culinária / Gastronomia", desc: "Servidor foodie com receitas e dicas culinárias", tags: "comida, receita, chef" },
  { id: "programacao developer codigo", name: "💻 Programação / Dev", desc: "Comunidade tech com canais por linguagem", tags: "code, dev, tech" },
  { id: "fitness academia treino", name: "💪 Fitness / Academia", desc: "Servidor fitness com treinos e nutrição", tags: "gym, saúde, fitness" },
  { id: "arte digital design", name: "🎨 Arte & Design", desc: "Comunidade criativa com galeria e feedback", tags: "arte, design, criativo" },
  { id: "futebol esporte time", name: "⚽ Esportes", desc: "Debates, resultados e comunidade esportiva", tags: "futebol, sport, time" },
  { id: "comunidade social amigos geral", name: "🌍 Comunidade Social", desc: "Servidor de amizades e socialização geral", tags: "geral, amigos, social" },
  { id: "genshin impact gacha anime", name: "⚡ Genshin / Gacha", desc: "Servidor de jogos gacha com eventos e tier lists", tags: "genshin, gacha, anime" },
];
