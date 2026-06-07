import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  GuildMember,
  TextChannel,
  ChatInputCommandInteraction,
  EmbedBuilder,
} from "discord.js";
import { modEmbed, errorEmbed, successEmbed, infoEmbed, warningEmbed } from "../utils/embeds.js";
import { EMOJIS, COLORS, FOOTER_TEXT } from "../constants.js";
import { sendLog } from "../utils/logger.js";
import { db } from "@workspace/db";
import { warnings } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

async function notifyUser(member: GuildMember, title: string, description: string) {
  try {
    await member.send({
      embeds: [new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle(title)
        .setDescription(description)
        .setFooter({ text: "Wagner • Layout Systems" })
        .setTimestamp()]
    });
  } catch { /* DMs disabled */ }
}

// ─── /ban ─────────────────────────────────────────────────────────────────────
export const banCommand = {
  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Banir um membro permanentemente do servidor")
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true))
    .addStringOption(o => o.setName("motivo").setDescription("Motivo").setRequired(false))
    .addIntegerOption(o => o.setName("dias").setDescription("Dias de mensagens a apagar (0-7)").setMinValue(0).setMaxValue(7).setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getMember("usuario") as GuildMember;
    const reason = interaction.options.getString("motivo") ?? "Sem motivo";
    const days = interaction.options.getInteger("dias") ?? 0;
    if (!target?.bannable) { await interaction.reply({ embeds: [errorEmbed("Erro", "Não posso banir este usuário.")], ephemeral: true }); return; }
    await notifyUser(target, `${EMOJIS.MZ_ModIcons} Você foi banido`, `Banido de **${interaction.guild?.name}**.\n\n**Motivo:** ${reason}`);
    await target.ban({ reason, deleteMessageSeconds: days * 86400 });
    await interaction.reply({ embeds: [modEmbed("Membro Banido", target.id, interaction.user.id, reason)] });
    await sendLog(interaction.guild!, "ban", target.id, interaction.user.id, reason);
  },
};

// ─── /unban ───────────────────────────────────────────────────────────────────
export const unbanCommand = {
  data: new SlashCommandBuilder()
    .setName("unban")
    .setDescription("Remover o banimento de um usuario")
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addStringOption(o => o.setName("userid").setDescription("ID do usuário").setRequired(true))
    .addStringOption(o => o.setName("motivo").setDescription("Motivo").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const userId = interaction.options.getString("userid", true);
    const reason = interaction.options.getString("motivo") ?? "Sem motivo";
    try {
      await interaction.guild?.members.unban(userId, reason);
      await interaction.reply({ embeds: [successEmbed("Banimento Removido", `${EMOJIS.purple_5} \`${userId}\` desbanido.\n**Motivo:** ${reason}`)] });
      await sendLog(interaction.guild!, "unban", userId, interaction.user.id, reason);
    } catch { await interaction.reply({ embeds: [errorEmbed("Erro", "Usuário não está banido.")], ephemeral: true }); }
  },
};

// ─── /kick ────────────────────────────────────────────────────────────────────
export const kickCommand = {
  data: new SlashCommandBuilder()
    .setName("kick")
    .setDescription("Expulsar um membro do servidor")
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true))
    .addStringOption(o => o.setName("motivo").setDescription("Motivo").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getMember("usuario") as GuildMember;
    const reason = interaction.options.getString("motivo") ?? "Sem motivo";
    if (!target?.kickable) { await interaction.reply({ embeds: [errorEmbed("Erro", "Não posso expulsar este usuário.")], ephemeral: true }); return; }
    await notifyUser(target, `${EMOJIS.FK_warning} Você foi expulso`, `Expulso de **${interaction.guild?.name}**.\n\n**Motivo:** ${reason}`);
    await target.kick(reason);
    await interaction.reply({ embeds: [modEmbed("Membro Expulso", target.id, interaction.user.id, reason)] });
    await sendLog(interaction.guild!, "kick", target.id, interaction.user.id, reason);
  },
};

// ─── /mute ────────────────────────────────────────────────────────────────────
export const muteCommand = {
  data: new SlashCommandBuilder()
    .setName("mute")
    .setDescription("Silenciar um membro temporariamente (timeout)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true))
    .addIntegerOption(o => o.setName("minutos").setDescription("Duração em minutos (1-10080)").setMinValue(1).setMaxValue(10080).setRequired(true))
    .addStringOption(o => o.setName("motivo").setDescription("Motivo").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getMember("usuario") as GuildMember;
    const minutes = interaction.options.getInteger("minutos", true);
    const reason = interaction.options.getString("motivo") ?? "Sem motivo";
    if (!target) { await interaction.reply({ embeds: [errorEmbed("Erro", "Usuário não encontrado.")], ephemeral: true }); return; }
    await target.timeout(minutes * 60 * 1000, reason);
    await notifyUser(target, `${EMOJIS.aviso} Você foi silenciado`, `Silenciado em **${interaction.guild?.name}** por **${minutes} min**.\n\n**Motivo:** ${reason}`);
    await interaction.reply({ embeds: [modEmbed("Membro Silenciado", target.id, interaction.user.id, reason, [{ name: "⏱️ Duração", value: `${minutes} min` }])] });
    await sendLog(interaction.guild!, "mute", target.id, interaction.user.id, reason);
  },
};

// ─── /unmute ──────────────────────────────────────────────────────────────────
export const unmuteCommand = {
  data: new SlashCommandBuilder()
    .setName("unmute")
    .setDescription("Remover silenciamento de um membro")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getMember("usuario") as GuildMember;
    if (!target) { await interaction.reply({ embeds: [errorEmbed("Erro", "Usuário não encontrado.")], ephemeral: true }); return; }
    await target.timeout(null);
    await interaction.reply({ embeds: [successEmbed("Silenciamento Removido", `${EMOJIS.purple_5} <@${target.id}> pode falar novamente.`)] });
    await sendLog(interaction.guild!, "unmute", target.id, interaction.user.id, "Silenciamento removido");
  },
};

// ─── /warn ────────────────────────────────────────────────────────────────────
export const warnCommand = {
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Advertir um membro com registro no banco de dados")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true))
    .addStringOption(o => o.setName("motivo").setDescription("Motivo do aviso").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getMember("usuario") as GuildMember;
    const reason = interaction.options.getString("motivo", true);
    if (!target) { await interaction.reply({ embeds: [errorEmbed("Erro", "Usuário não encontrado.")], ephemeral: true }); return; }
    await db.insert(warnings).values({ guildId: interaction.guildId!, userId: target.id, moderatorId: interaction.user.id, reason });
    const total = await db.select().from(warnings).where(and(eq(warnings.guildId, interaction.guildId!), eq(warnings.userId, target.id)));
    await notifyUser(target, `${EMOJIS.aviso} Você recebeu um aviso`, `Aviso em **${interaction.guild?.name}**.\n\n**Motivo:** ${reason}\n**Total:** ${total.length}`);
    await interaction.reply({ embeds: [modEmbed("Aviso Aplicado", target.id, interaction.user.id, reason, [{ name: "📊 Total de Avisos", value: `${total.length}` }])] });
    await sendLog(interaction.guild!, "warn", target.id, interaction.user.id, reason);
  },
};

// ─── /unwarn ──────────────────────────────────────────────────────────────────
export const unwarnCommand = {
  data: new SlashCommandBuilder()
    .setName("unwarn")
    .setDescription("Remover o ultimo aviso de um membro")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getMember("usuario") as GuildMember;
    if (!target) { await interaction.reply({ embeds: [errorEmbed("Erro", "Usuário não encontrado.")], ephemeral: true }); return; }
    const last = await db.select().from(warnings).where(and(eq(warnings.guildId, interaction.guildId!), eq(warnings.userId, target.id))).orderBy(desc(warnings.createdAt)).limit(1);
    if (!last.length) { await interaction.reply({ embeds: [errorEmbed("Sem Avisos", "Este usuário não tem avisos.")], ephemeral: true }); return; }
    await db.delete(warnings).where(eq(warnings.id, last[0].id));
    await interaction.reply({ embeds: [successEmbed("Aviso Removido", `${EMOJIS.purple_5} Último aviso de <@${target.id}> removido.`)] });
  },
};

// ─── /warnings ────────────────────────────────────────────────────────────────
export const warningsCommand = {
  data: new SlashCommandBuilder()
    .setName("warnings")
    .setDescription("Ver todos os avisos de um membro")
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getMember("usuario") as GuildMember;
    if (!target) { await interaction.reply({ embeds: [errorEmbed("Erro", "Usuário não encontrado.")], ephemeral: true }); return; }
    const userWarnings = await db.select().from(warnings).where(and(eq(warnings.guildId, interaction.guildId!), eq(warnings.userId, target.id)));
    if (!userWarnings.length) { await interaction.reply({ embeds: [infoEmbed("Sem Avisos", `${EMOJIS.purple_5} <@${target.id}> não tem avisos.`)] }); return; }
    const fields = userWarnings.map((w, i) => ({
      name: `${EMOJIS.aviso} Aviso #${i + 1}`,
      value: `**Motivo:** ${w.reason}\n**Mod:** <@${w.moderatorId}>\n**Data:** <t:${Math.floor(w.createdAt.getTime() / 1000)}:R>`,
      inline: false,
    }));
    await interaction.reply({ embeds: [infoEmbed(`Avisos de ${target.user.username}`, `Total: **${userWarnings.length}**`, fields)] });
  },
};

// ─── /limpar ──────────────────────────────────────────────────────────────────
export const limparCommand = {
  data: new SlashCommandBuilder()
    .setName("limpar")
    .setDescription("Limpar mensagens recentes do canal")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName("quantidade").setDescription("Quantidade (1-100)").setMinValue(1).setMaxValue(100).setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const amount = interaction.options.getInteger("quantidade", true);
    const deleted = await (interaction.channel as TextChannel).bulkDelete(amount, true);
    await interaction.reply({ embeds: [successEmbed("Mensagens Limpas", `${EMOJIS.MZ_ModIcons} **${deleted.size}** mensagens apagadas.`)], ephemeral: true });
    await sendLog(interaction.guild!, "purge", interaction.user.id, interaction.user.id, `${deleted.size} msgs apagadas em <#${interaction.channelId}>`);
  },
};

// ─── /lock ────────────────────────────────────────────────────────────────────
export const lockCommand = {
  data: new SlashCommandBuilder()
    .setName("lock")
    .setDescription("Trancar um canal (impedir mensagens)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption(o => o.setName("motivo").setDescription("Motivo").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const channel = interaction.channel as TextChannel;
    const reason = interaction.options.getString("motivo") ?? "Sem motivo";
    await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, { SendMessages: false });
    await interaction.reply({ embeds: [warningEmbed("Canal Trancado", `${EMOJIS.hydroxSecurity} Canal **trancado**.\n**Motivo:** ${reason}`)] });
  },
};

// ─── /unlock ──────────────────────────────────────────────────────────────────
export const unlockCommand = {
  data: new SlashCommandBuilder()
    .setName("unlock")
    .setDescription("Destrancar um canal")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const channel = interaction.channel as TextChannel;
    await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, { SendMessages: null });
    await interaction.reply({ embeds: [successEmbed("Canal Destrancado", `${EMOJIS.channels} Canal aberto novamente.`)] });
  },
};

// ─── /slowmode ────────────────────────────────────────────────────────────────
export const slowmodeCommand = {
  data: new SlashCommandBuilder()
    .setName("slowmode")
    .setDescription("Configurar o modo lento do canal")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addIntegerOption(o => o.setName("segundos").setDescription("Segundos (0 = desativar)").setMinValue(0).setMaxValue(21600).setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const seconds = interaction.options.getInteger("segundos", true);
    const channel = interaction.channel as TextChannel;
    await channel.setRateLimitPerUser(seconds);
    await interaction.reply({ embeds: [successEmbed("Slowmode", `${EMOJIS.setting} ${seconds === 0 ? "Slowmode **desativado**." : `Slowmode definido: **${seconds}s**.`}`)] });
  },
};

// ─── /anunciar ────────────────────────────────────────────────────────────────
export const anunciarCommand = {
  data: new SlashCommandBuilder()
    .setName("anunciar")
    .setDescription("Fazer um anuncio oficial com embed")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addStringOption(o => o.setName("mensagem").setDescription("Mensagem do anúncio").setRequired(true))
    .addChannelOption(o => o.setName("canal").setDescription("Canal para enviar").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const message = interaction.options.getString("mensagem", true);
    const targetChannel = (interaction.options.getChannel("canal") ?? interaction.channel) as TextChannel;
    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.aviso} ANÚNCIO OFICIAL`)
      .setDescription(message)
      .addFields({ name: `${EMOJIS.StaffIcon_Orange} Anunciado por`, value: `<@${interaction.user.id}>`, inline: true })
      .setFooter({ text: "Wagner • Layout Systems" })
      .setTimestamp();
    await targetChannel.send({ content: "@everyone", embeds: [embed] });
    await interaction.reply({ embeds: [successEmbed("Anúncio Enviado", `Enviado em <#${targetChannel.id}>.`)], ephemeral: true });
  },
};

// ─── /verificar ───────────────────────────────────────────────────────────────
export const verifyCommand = {
  data: new SlashCommandBuilder()
    .setName("verificar")
    .setDescription("Verificar informacoes detalhadas de um membro")
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getMember("usuario") as GuildMember;
    if (!target) { await interaction.reply({ embeds: [errorEmbed("Erro", "Usuário não encontrado.")], ephemeral: true }); return; }
    const userWarnings = await db.select().from(warnings).where(and(eq(warnings.guildId, interaction.guildId!), eq(warnings.userId, target.id)));
    const roles = target.roles.cache.filter(r => r.id !== interaction.guildId).map(r => r.name).join(", ") || "Nenhum";
    await interaction.reply({ embeds: [infoEmbed(`${EMOJIS.search} ${target.user.username}`, "Informações do membro", [
      { name: `${EMOJIS.Purple} ID`, value: `\`${target.id}\``, inline: true },
      { name: `${EMOJIS.purple_3} Apelido`, value: target.nickname ?? "Nenhum", inline: true },
      { name: `${EMOJIS.channels} Entrou`, value: target.joinedAt ? `<t:${Math.floor(target.joinedAt.getTime() / 1000)}:R>` : "?", inline: true },
      { name: `${EMOJIS.discord1} Conta criada`, value: `<t:${Math.floor(target.user.createdAt.getTime() / 1000)}:R>`, inline: true },
      { name: `${EMOJIS.aviso} Avisos`, value: `**${userWarnings.length}**`, inline: true },
      { name: `${EMOJIS.Builder} Cargos`, value: roles.substring(0, 1000), inline: false },
    ])] });
  },
};

// ─── /roleall ─────────────────────────────────────────────────────────────────
export const roleallCommand = {
  data: new SlashCommandBuilder()
    .setName("roleall")
    .setDescription("Dar um cargo a todos os membros do servidor")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption(o => o.setName("cargo").setDescription("Cargo").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const role = interaction.options.getRole("cargo", true);
    await interaction.deferReply();
    const members = await interaction.guild!.members.fetch();
    let count = 0;
    for (const [, member] of members) {
      if (!member.roles.cache.has(role.id) && !member.user.bot) {
        await member.roles.add(role.id).catch(() => {});
        count++;
      }
    }
    await interaction.editReply({ embeds: [successEmbed("Cargo Atribuído", `${EMOJIS.Helper} **${count}** membros receberam <@&${role.id}>.`)] });
  },
};

// ─── /purge ───────────────────────────────────────────────────────────────────
export const purgeCommand = {
  data: new SlashCommandBuilder()
    .setName("purge")
    .setDescription("Apagar mensagens de um usuario especifico no canal")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true))
    .addIntegerOption(o => o.setName("quantidade").setDescription("Quantidade (1-100)").setMinValue(1).setMaxValue(100).setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const target = interaction.options.getUser("usuario", true);
    const amount = interaction.options.getInteger("quantidade", true);
    const channel = interaction.channel as TextChannel;
    const messages = await channel.messages.fetch({ limit: 100 });
    const toDelete = messages.filter(m => m.author.id === target.id).first(amount);
    if (!toDelete.length) { await interaction.reply({ embeds: [errorEmbed("Erro", "Nenhuma mensagem encontrada.")], ephemeral: true }); return; }
    await channel.bulkDelete(toDelete, true);
    await interaction.reply({ embeds: [successEmbed("Mensagens Apagadas", `${EMOJIS.MZ_ModIcons} **${toDelete.length}** msgs de <@${target.id}> removidas.`)], ephemeral: true });
  },
};
