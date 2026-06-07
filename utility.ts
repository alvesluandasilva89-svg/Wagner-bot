import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { errorEmbed, successEmbed, infoEmbed } from "../utils/embeds.js";
import { EMOJIS, COLORS, FOOTER_TEXT, BOT_VERSION, SUPPORT_LINK } from "../constants.js";
import { db } from "@workspace/db";
import { premiumUsers, warnings } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export const helpCommand = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Ver todos os comandos do Wagner"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.Purple} WAGNER • CENTRAL DE COMANDOS`)
      .setDescription(
        `> *O bot mais completo e poderoso do Brasil.*\n> Desenvolvido pela **Layout Systems** 🟣\n\n` +
        `${EMOJIS.purple_4} **Versão:** \`${BOT_VERSION}\` • **Total:** \`50+\` comandos`
      )
      .addFields(
        {
          name: `${EMOJIS.Builder} 🧠 INTELIGÊNCIA ARTIFICIAL`,
          value: [
            "`/criar_servidor` — Cria servidor completo com IA",
            "`/templates` — Ver 20 templates disponíveis",
            "`/modelo_rp` — Modelo Roleplay",
            "`/modelo_comunidade` — Modelo Comunidade",
            "`/apagar_estrutura` — Apaga toda a estrutura",
          ].join("\n"),
          inline: false,
        },
        {
          name: `${EMOJIS.MZ_ModIcons} 🛡️ MODERAÇÃO (20 cmds)`,
          value: [
            "`/ban` `/unban` `/kick` `/mute` `/unmute`",
            "`/warn` `/unwarn` `/warnings` `/limpar` `/purge`",
            "`/lock` `/unlock` `/slowmode` `/anunciar`",
            "`/antispam` `/antiflood` `/logs` `/verificar`",
            "`/roleall` `/config_mod`",
          ].join("\n"),
          inline: false,
        },
        {
          name: `${EMOJIS.channels} 🏗️ ESTRUTURA (10 cmds)`,
          value: [
            "`/criar_categoria` `/criar_canal_texto` `/criar_canal_voz`",
            "`/criar_cargo` `/editar_canal` `/editar_cargo`",
            "`/deletar` `/cargo_dar` `/cargo_remover`",
            "`/auto_reaction` `/remove_reaction`",
          ].join("\n"),
          inline: false,
        },
        {
          name: `${EMOJIS.planet} 🛠️ UTILIDADES`,
          value: [
            "`/info` `/serv_info` `/serv_icon` `/serv_banner`",
            "`/avatar` `/perfil` `/sorteio` `/lembrete` `/pesquisar`",
          ].join("\n"),
          inline: false,
        },
        {
          name: `${EMOJIS.giftbox} 👑 PREMIUM (4 cmds)`,
          value: [
            "`/premium` — Ver planos e benefícios",
            "`/dar_premium` — Dar Premium (Dono)",
            "`/tirar_premium` — Remover Premium (Dono)",
            "`/dm` — Mensagem em massa (Dono)",
          ].join("\n"),
          inline: false,
        },
        {
          name: `${EMOJIS.Discord} 🔗 LINKS`,
          value: `[Suporte Oficial](${SUPPORT_LINK}) • [Adicionar Wagner](https://discord.com/oauth2/authorize?client_id=${process.env.DISCORD_CLIENT_ID}&permissions=8&scope=bot%20applications.commands)`,
          inline: false,
        }
      )
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};

export const infoCommand = {
  data: new SlashCommandBuilder()
    .setName("info")
    .setDescription("Informacoes tecnicas sobre o Bot Wagner"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const client = interaction.client;
    const uptime = process.uptime();
    const hours = Math.floor(uptime / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);
    const memUsage = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);

    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.Purple} WAGNER • INFORMAÇÕES TÉCNICAS`)
      .setDescription(`> *O bot mais poderoso e completo do Brasil.*\n> Desenvolvido pela **Layout Systems** 🟣`)
      .addFields(
        { name: `${EMOJIS.Discord} Bot`, value: `**Wagner**\n\`v${BOT_VERSION}\``, inline: true },
        { name: `${EMOJIS.servidor_comunidade} Servidores`, value: `**${client.guilds.cache.size}**`, inline: true },
        { name: `${EMOJIS.ping} Latência`, value: `**${client.ws.ping}ms**`, inline: true },
        { name: `${EMOJIS.setting} Uptime`, value: `**${hours}h ${minutes}m ${seconds}s**`, inline: true },
        { name: `${EMOJIS.Builder} Memória`, value: `**${memUsage} MB**`, inline: true },
        { name: `${EMOJIS.Developer} Criador`, value: `**Kovalsydev**`, inline: true },
        { name: `${EMOJIS.purple_3} Empresa`, value: `**Layout Systems**`, inline: true },
        { name: `${EMOJIS.hydroxSecurity} Segurança`, value: `✅ **Ativa**`, inline: true },
        { name: `${EMOJIS.bot} Status`, value: `🟢 **Online 24/7**`, inline: true },
      )
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};

export const servInfoCommand = {
  data: new SlashCommandBuilder()
    .setName("serv_info")
    .setDescription("Ver informacoes detalhadas do servidor"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const guild = interaction.guild!;
    const owner = await guild.fetchOwner();
    const channels = guild.channels.cache;
    const textChannels = channels.filter(c => c.type === 0).size;
    const voiceChannels = channels.filter(c => c.type === 2).size;
    const categories = channels.filter(c => c.type === 4).size;

    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.servidor_comunidade} ${guild.name}`)
      .setDescription(`> Informações detalhadas do servidor`)
      .setThumbnail(guild.iconURL({ size: 256 }) ?? null)
      .addFields(
        { name: `${EMOJIS.discord1} ID`, value: `\`${guild.id}\``, inline: true },
        { name: `${EMOJIS.purple_3} Dono`, value: `<@${owner.id}>`, inline: true },
        { name: `${EMOJIS.ping} Membros`, value: `**${guild.memberCount}**`, inline: true },
        { name: `${EMOJIS.chat} Canais Texto`, value: `**${textChannels}**`, inline: true },
        { name: `${EMOJIS.channels} Canais Voz`, value: `**${voiceChannels}**`, inline: true },
        { name: `${EMOJIS.Builder} Categorias`, value: `**${categories}**`, inline: true },
        { name: `${EMOJIS.mod_purple} Cargos`, value: `**${guild.roles.cache.size}**`, inline: true },
        { name: `${EMOJIS.Booster} Boost`, value: `**Nível ${guild.premiumTier}** (${guild.premiumSubscriptionCount ?? 0} boosts)`, inline: true },
        { name: `${EMOJIS.purple_5} Criado em`, value: `<t:${Math.floor(guild.createdAt.getTime() / 1000)}:R>`, inline: true },
      )
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};

export const servIconCommand = {
  data: new SlashCommandBuilder()
    .setName("serv_icon")
    .setDescription("Ver o icone do servidor em alta resolucao"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const guild = interaction.guild!;
    const icon = guild.iconURL({ size: 4096 });
    if (!icon) { await interaction.reply({ embeds: [errorEmbed("Sem Ícone", "Este servidor não tem ícone.")], ephemeral: true }); return; }

    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.search} Ícone de ${guild.name}`)
      .setImage(icon)
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export const servBannerCommand = {
  data: new SlashCommandBuilder()
    .setName("serv_banner")
    .setDescription("Ver o banner do servidor em alta resolucao"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const guild = interaction.guild!;
    const banner = guild.bannerURL({ size: 4096 });
    if (!banner) { await interaction.reply({ embeds: [errorEmbed("Sem Banner", "Este servidor não tem banner.")], ephemeral: true }); return; }

    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.search} Banner de ${guild.name}`)
      .setImage(banner)
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export const sorteioCommand = {
  data: new SlashCommandBuilder()
    .setName("sorteio")
    .setDescription("Criar um sorteio com temporizador")
    .addStringOption(o => o.setName("premio").setDescription("Prêmio do sorteio").setRequired(true))
    .addIntegerOption(o => o.setName("minutos").setDescription("Duração em minutos").setMinValue(1).setRequired(true))
    .addIntegerOption(o => o.setName("ganhadores").setDescription("Número de ganhadores").setMinValue(1).setMaxValue(10).setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const prize = interaction.options.getString("premio", true);
    const minutes = interaction.options.getInteger("minutos", true);
    const winners = interaction.options.getInteger("ganhadores") ?? 1;
    const endTime = Math.floor(Date.now() / 1000) + minutes * 60;

    const embed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setTitle(`${EMOJIS.r_gift2} SORTEIO — ${prize}`)
      .setDescription(
        `Reaja com 🎉 para participar!\n\n` +
        `${EMOJIS.giftbox} **Prêmio:** ${prize}\n` +
        `${EMOJIS.purple_4} **Ganhadores:** ${winners}\n` +
        `${EMOJIS.ping} **Termina:** <t:${endTime}:R>\n` +
        `${EMOJIS.StaffIcon_Orange} **Criador:** <@${interaction.user.id}>`
      )
      .setFooter({ text: `${FOOTER_TEXT} • Termina em ${minutes} min` })
      .setTimestamp(new Date(endTime * 1000));

    const msg = await interaction.reply({ embeds: [embed], fetchReply: true });
    if ("react" in msg) await msg.react("🎉");

    setTimeout(async () => {
      try {
        const message = await interaction.fetchReply();
        if (!("reactions" in message)) return;
        const reaction = message.reactions.cache.get("🎉");
        if (!reaction) return;
        const users = (await reaction.users.fetch()).filter(u => !u.bot);
        if (!users.size) {
          await interaction.editReply({ embeds: [errorEmbed("Sorteio Encerrado", "Ninguém participou.")] });
          return;
        }
        const arr = [...users.values()];
        const selected = arr.sort(() => Math.random() - 0.5).slice(0, Math.min(winners, arr.length));
        const mentions = selected.map(u => `<@${u.id}>`).join(", ");

        const winEmbed = new EmbedBuilder()
          .setColor(COLORS.GOLD)
          .setTitle(`${EMOJIS.r_gift2} SORTEIO ENCERRADO — ${prize}`)
          .setDescription(`**Parabéns aos ganhadores!** 🎊\n\n🏆 **${mentions}**\n\n*Wagner • Layout Systems*`)
          .setFooter({ text: FOOTER_TEXT })
          .setTimestamp();

        await interaction.editReply({ embeds: [winEmbed] });
        await interaction.followUp({ content: `🎉 Parabéns ${mentions}! Ganharam **${prize}**!` });
      } catch { /* expired */ }
    }, minutes * 60 * 1000);
  },
};

export const perfilCommand = {
  data: new SlashCommandBuilder()
    .setName("perfil")
    .setDescription("Ver o perfil completo de um usuario")
    .addUserOption(o => o.setName("usuario").setDescription("Usuário (padrão: você)").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = (interaction.options.getMember("usuario") ?? interaction.member) as import("discord.js").GuildMember;
    const premium = await db.select().from(premiumUsers).where(eq(premiumUsers.userId, target.id)).limit(1);
    const userWarnings = await db.select().from(warnings).where(and(eq(warnings.guildId, interaction.guildId!), eq(warnings.userId, target.id)));

    const isPremium = premium.length > 0 && premium[0].active;
    const premiumBadge = isPremium
      ? `${EMOJIS.giftbox} **PREMIUM** — ${premium[0].plan}`
      : "🔰 Gratuito";

    const embed = new EmbedBuilder()
      .setColor(isPremium ? COLORS.GOLD : COLORS.PRIMARY)
      .setTitle(`${EMOJIS.Purple} ${target.user.username}`)
      .setThumbnail(target.user.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: `${EMOJIS.Discord} Tag`, value: `\`${target.user.tag}\``, inline: true },
        { name: `${EMOJIS.purple_3} ID`, value: `\`${target.id}\``, inline: true },
        { name: `${EMOJIS.Level_Perks} Plano`, value: premiumBadge, inline: true },
        { name: `${EMOJIS.servidor_comunidade} Entrou`, value: `<t:${Math.floor((target.joinedAt?.getTime() ?? Date.now()) / 1000)}:R>`, inline: true },
        { name: `${EMOJIS.purple_4} Conta criada`, value: `<t:${Math.floor(target.user.createdAt.getTime() / 1000)}:R>`, inline: true },
        { name: `${EMOJIS.aviso} Avisos`, value: `**${userWarnings.length}**`, inline: true },
      )
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};

export const avatarCommand = {
  data: new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Ver o avatar de um usuario em alta resolucao")
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const user = interaction.options.getUser("usuario") ?? interaction.user;
    const avatar = user.displayAvatarURL({ size: 4096 });

    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.search} Avatar de ${user.username}`)
      .setImage(avatar)
      .setDescription(`[Abrir em tamanho completo](${avatar})`)
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export const pesquisarCommand = {
  data: new SlashCommandBuilder()
    .setName("pesquisar")
    .setDescription("Pesquisar algo no Google, Wikipedia e YouTube")
    .addStringOption(o => o.setName("query").setDescription("O que pesquisar").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const query = interaction.options.getString("query", true);
    const encoded = encodeURIComponent(query);
    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.search} Pesquisa: ${query}`)
      .setDescription(
        `[🔍 Google](https://www.google.com/search?q=${encoded})\n` +
        `[📖 Wikipedia](https://pt.wikipedia.org/w/index.php?search=${encoded})\n` +
        `[📹 YouTube](https://www.youtube.com/results?search_query=${encoded})`
      )
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();
    await interaction.reply({ embeds: [embed] });
  },
};

export const lembreteCommand = {
  data: new SlashCommandBuilder()
    .setName("lembrete")
    .setDescription("Criar um lembrete que sera enviado por DM")
    .addStringOption(o => o.setName("mensagem").setDescription("Mensagem do lembrete").setRequired(true))
    .addIntegerOption(o => o.setName("minutos").setDescription("Em quantos minutos?").setMinValue(1).setMaxValue(1440).setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const message = interaction.options.getString("mensagem", true);
    const minutes = interaction.options.getInteger("minutos", true);
    const remindAt = Math.floor(Date.now() / 1000) + minutes * 60;

    await interaction.reply({
      embeds: [successEmbed(
        "Lembrete Criado",
        `${EMOJIS.ping} Te lembrarei em **${minutes} minuto(s)**!\n\n**Mensagem:** ${message}\n**Horário:** <t:${remindAt}:R>`
      )],
    });

    setTimeout(async () => {
      try {
        await interaction.user.send({
          embeds: [new EmbedBuilder()
            .setColor(COLORS.PRIMARY)
            .setTitle(`${EMOJIS.ping} LEMBRETE!`)
            .setDescription(`Você pediu para ser lembrado:\n\n**${message}**`)
            .setFooter({ text: FOOTER_TEXT })
            .setTimestamp()]
        });
      } catch { /* DMs closed */ }
    }, minutes * 60 * 1000);
  },
};
