import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import { successEmbed, errorEmbed } from "../utils/embeds.js";
import { EMOJIS, COLORS, FOOTER_TEXT, SUPPORT_LINK, OWNER_USERNAME } from "../constants.js";
import { db } from "@workspace/db";
import { premiumUsers, knownUsers } from "@workspace/db";
import { eq } from "drizzle-orm";

function isOwner(username: string): boolean {
  return username.toLowerCase() === OWNER_USERNAME.toLowerCase();
}

const PLANS: Record<string, { label: string; days: number | null; price: string; emoji: string; badge: string }> = {
  semanal: { label: "Semanal", days: 7, price: "R$ 10,00", emoji: "📦", badge: "🔵" },
  mensal: { label: "Mensal", days: 30, price: "R$ 30,00", emoji: "🌟", badge: "🟣" },
  anual: { label: "Anual", days: 365, price: "R$ 70,00", emoji: "💎", badge: "🟡" },
  vitalicio: { label: "Vitalício", days: null, price: "Consultar", emoji: "♾️", badge: "🔴" },
};

export const premiumCommand = {
  data: new SlashCommandBuilder()
    .setName("premium")
    .setDescription("Ver os planos e beneficios exclusivos do Wagner Premium"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const existing = await db.select().from(premiumUsers).where(eq(premiumUsers.userId, interaction.user.id)).limit(1);
    const hasPremium = existing.length > 0 && existing[0].active;
    const planInfo = hasPremium ? PLANS[existing[0].plan] : null;

    const statusLine = hasPremium
      ? `> ${EMOJIS.giftbox} Você tem o plano **${planInfo?.emoji} ${planInfo?.label}** ativo! Obrigado por apoiar! 💜`
      : `> ${EMOJIS.Purple} Eleve seu servidor ao próximo nível com o **Wagner Premium**`;

    const embed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setTitle(`${EMOJIS.giftbox} ━━━ WAGNER PREMIUM ━━━ ${EMOJIS.giftbox}`)
      .setDescription(
        statusLine + `\n\n` +
        `${EMOJIS.purple_3} *Desenvolvido com dedicação pela **Layout Systems***\n\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
      )
      .addFields(
        {
          name: `📦 SEMANAL — R$ 10,00`,
          value: [
            `> ${EMOJIS.purple_5} **7 dias** de acesso`,
            `> ${EMOJIS.purple_5} **5 criações/dia** com IA`,
            `> ${EMOJIS.purple_5} Área VIP automática`,
            `> ${EMOJIS.purple_5} Suporte básico`,
          ].join("\n"),
          inline: true,
        },
        {
          name: `🌟 MENSAL — R$ 30,00`,
          value: [
            `> ${EMOJIS.purple_5} **30 dias** de acesso`,
            `> ${EMOJIS.purple_5} **5 criações/dia** com IA`,
            `> ${EMOJIS.purple_5} Badge Premium no \`/perfil\``,
            `> ${EMOJIS.purple_5} Suporte prioritário`,
          ].join("\n"),
          inline: true,
        },
        {
          name: `\u200b`,
          value: `\u200b`,
          inline: true,
        },
        {
          name: `💎 ANUAL — R$ 70,00`,
          value: [
            `> ${EMOJIS.purple_5} **365 dias** de acesso`,
            `> ${EMOJIS.purple_5} **5 criações/dia** com IA Premium`,
            `> ${EMOJIS.purple_5} Badge Anual exclusivo`,
            `> ${EMOJIS.purple_5} Suporte **24h**`,
            `> ${EMOJIS.purple_5} Economia de **80%** vs semanal`,
          ].join("\n"),
          inline: true,
        },
        {
          name: `\u200b`,
          value: `\u200b`,
          inline: true,
        },
        {
          name: `\u200b`,
          value: `\u200b`,
          inline: true,
        },
        {
          name: `${EMOJIS.Level_Perks} BENEFÍCIOS PREMIUM`,
          value: [
            `${EMOJIS.purple_4} **5 criações/dia** de servidor com IA (free: 3)`,
            `${EMOJIS.purple_4} **IA Avançada** — servidores únicos e detalhados`,
            `${EMOJIS.purple_4} **Área VIP** criada automaticamente no servidor`,
            `${EMOJIS.purple_4} **Badge Premium** visível no \`/perfil\``,
            `${EMOJIS.purple_4} **Backup automático** do servidor`,
            `${EMOJIS.purple_4} **Suporte prioritário** direto com a equipe`,
          ].join("\n"),
          inline: false,
        },
      )
      .setFooter({ text: `${FOOTER_TEXT} • Clique em Comprar para adquirir o Premium` })
      .setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel("💜 Comprar Premium")
        .setURL(SUPPORT_LINK)
        .setStyle(ButtonStyle.Link),
      new ButtonBuilder()
        .setLabel("📋 Ver Comandos")
        .setURL(`${SUPPORT_LINK}`)
        .setStyle(ButtonStyle.Link),
    );

    await interaction.reply({ embeds: [embed], components: [row] });
  },
};

export const darPremiumCommand = {
  data: new SlashCommandBuilder()
    .setName("dar_premium")
    .setDescription("[DONO] Conceder Premium a um usuario")
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true))
    .addStringOption(o => o.setName("plano")
      .setDescription("Plano premium")
      .setRequired(true)
      .addChoices(
        { name: "📦 Semanal (7 dias)", value: "semanal" },
        { name: "🌟 Mensal (30 dias)", value: "mensal" },
        { name: "💎 Anual (365 dias)", value: "anual" },
        { name: "♾️ Vitalício (Para sempre)", value: "vitalicio" },
      )),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!isOwner(interaction.user.username)) {
      await interaction.reply({
        embeds: [errorEmbed("Acesso Negado", `${EMOJIS.hydroxSecurity} Exclusivo do Criador do Bot.\n> Somente **Kovalsydev** pode usar este comando.`)],
        ephemeral: true,
      });
      return;
    }

    const target = interaction.options.getUser("usuario", true);
    const planKey = interaction.options.getString("plano", true);
    const plan = PLANS[planKey];
    const expiresAt = plan.days ? new Date(Date.now() + plan.days * 86400 * 1000) : null;
    const isLifetime = plan.days === null;

    await db.insert(premiumUsers).values({
      userId: target.id,
      username: target.username,
      plan: planKey,
      expiresAt,
      isLifetime,
      grantedBy: interaction.user.id,
      active: true,
    }).onConflictDoUpdate({
      target: premiumUsers.userId,
      set: { plan: planKey, expiresAt, isLifetime, active: true, grantedBy: interaction.user.id },
    });

    const expiresText = isLifetime ? "**Nunca** ♾️" : `<t:${Math.floor((expiresAt!.getTime()) / 1000)}:F>`;

    try {
      const dmEmbed = new EmbedBuilder()
        .setColor(COLORS.GOLD)
        .setTitle(`${EMOJIS.giftbox} PARABÉNS! VOCÊ É PREMIUM!`)
        .setDescription(
          `Olá, **${target.username}**! Você recebeu o plano **${plan.label}** do Wagner! 🎉\n\n` +
          `${plan.emoji} **Plano:** ${plan.label}\n` +
          `${EMOJIS.ping} **Válido até:** ${expiresText}\n\n` +
          `> Obrigado por apoiar a **Layout Systems**! 💜\n\n${SUPPORT_LINK}`
        )
        .setFooter({ text: FOOTER_TEXT })
        .setTimestamp();
      await target.send({ embeds: [dmEmbed] });
    } catch { /* DMs closed */ }

    await interaction.reply({
      embeds: [successEmbed("Premium Concedido", `${EMOJIS.giftbox} <@${target.id}> recebeu o plano **${plan.emoji} ${plan.label}**!\n\n**Expira:** ${expiresText}`)],
    });
  },
};

export const tirarPremiumCommand = {
  data: new SlashCommandBuilder()
    .setName("tirar_premium")
    .setDescription("[DONO] Remover Premium de um usuario")
    .addUserOption(o => o.setName("usuario").setDescription("Usuário").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!isOwner(interaction.user.username)) {
      await interaction.reply({
        embeds: [errorEmbed("Acesso Negado", `${EMOJIS.hydroxSecurity} Exclusivo do Criador do Bot.`)],
        ephemeral: true,
      });
      return;
    }

    const target = interaction.options.getUser("usuario", true);
    await db.update(premiumUsers).set({ active: false }).where(eq(premiumUsers.userId, target.id));

    try {
      await target.send({
        embeds: [new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle(`${EMOJIS.aviso} SEU PREMIUM FOI REMOVIDO`)
          .setDescription(`Seu acesso Premium ao Wagner foi encerrado.\n\nQuer renovar? ${SUPPORT_LINK}`)
          .setFooter({ text: FOOTER_TEXT })
          .setTimestamp()]
      });
    } catch { /* DMs closed */ }

    await interaction.reply({
      embeds: [successEmbed("Premium Removido", `${EMOJIS.purple_5} Premium de <@${target.id}> removido.`)],
    });
  },
};

export const dmCommand = {
  data: new SlashCommandBuilder()
    .setName("dm")
    .setDescription("[DONO] Enviar mensagem para todos os usuarios registrados")
    .addStringOption(o => o.setName("mensagem").setDescription("Mensagem a enviar").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!isOwner(interaction.user.username)) {
      await interaction.reply({
        embeds: [errorEmbed("Acesso Negado", `${EMOJIS.hydroxSecurity} Exclusivo do Criador do Bot.`)],
        ephemeral: true,
      });
      return;
    }

    const message = interaction.options.getString("mensagem", true);
    await interaction.deferReply({ ephemeral: true });
    const users = await db.select().from(knownUsers);
    let sent = 0, failed = 0;

    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.aviso} COMUNICADO IMPORTANTE • WAGNER`)
      .setDescription(message)
      .addFields({ name: `${EMOJIS.Developer} De`, value: "**Equipe Layout Systems**", inline: true })
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();

    for (const user of users) {
      try {
        const u = await interaction.client.users.fetch(user.userId);
        await u.send({ embeds: [embed] });
        sent++;
      } catch { failed++; }
    }

    await interaction.editReply({
      embeds: [successEmbed("Mensagem Enviada", `${EMOJIS.purple_5} **${sent}** enviadas\n❌ **${failed}** falhas`)],
    });
  },
};
