import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  PermissionFlagsBits,
  TextChannel,
} from "discord.js";
import { EMOJIS, COLORS, FOOTER_TEXT } from "../constants.js";
import { errorEmbed, successEmbed } from "../utils/embeds.js";
import { db } from "@workspace/db";
import { guildConfigs } from "@workspace/db";
import { eq } from "drizzle-orm";
import type { GuildConfig } from "@workspace/db";

type ConfigKey = keyof Pick<GuildConfig,
  "antispamEnabled" | "antifloodEnabled" | "antilinkEnabled" | "antiNukeEnabled" |
  "logsDeletedEnabled" | "logsWarnsEnabled"
>;

function statusIcon(val: boolean): string {
  return val ? "🟢" : "🔴";
}
function statusLabel(val: boolean): string {
  return val ? "ATIVO" : "INATIVO";
}

async function getConfig(guildId: string): Promise<GuildConfig> {
  const existing = await db.select().from(guildConfigs).where(eq(guildConfigs.guildId, guildId)).limit(1);
  if (existing.length) return existing[0];
  await db.insert(guildConfigs).values({ guildId });
  return (await db.select().from(guildConfigs).where(eq(guildConfigs.guildId, guildId)).limit(1))[0];
}

async function toggleConfig(guildId: string, key: ConfigKey, current: boolean): Promise<boolean> {
  const newVal = !current;
  await db.update(guildConfigs).set({ [key]: newVal } as Partial<GuildConfig>).where(eq(guildConfigs.guildId, guildId));
  return newVal;
}

function buildConfigEmbed(cfg: GuildConfig, guildName: string): EmbedBuilder {
  return new EmbedBuilder()
    .setColor(COLORS.PRIMARY)
    .setTitle(`${EMOJIS.hydroxSecurity} PAINEL DE CONFIGURAÇÕES — ${guildName.toUpperCase()}`)
    .setDescription(
      `> ${EMOJIS.setting} *Clique nos botões abaixo para ativar ou desativar cada sistema*\n` +
      `> ${EMOJIS.Purple} **Sistemas ativos = 🟢 | Inativos = 🔴**\n\n` +
      `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`
    )
    .addFields(
      {
        name: `${EMOJIS.MZ_ModIcons} PROTEÇÃO & SEGURANÇA`,
        value: [
          `${statusIcon(cfg.antispamEnabled)} **Anti-Spam** — ${statusLabel(cfg.antispamEnabled)}`,
          `${statusIcon(cfg.antifloodEnabled)} **Anti-Flood** — ${statusLabel(cfg.antifloodEnabled)}`,
          `${statusIcon(cfg.antilinkEnabled)} **Anti-Link** — ${statusLabel(cfg.antilinkEnabled)}`,
          `${statusIcon(cfg.antiNukeEnabled)} **Anti-Nuke** — ${statusLabel(cfg.antiNukeEnabled)}`,
        ].join("\n"),
        inline: true,
      },
      {
        name: `${EMOJIS.search} LOGS & REGISTROS`,
        value: [
          `${statusIcon(cfg.logsDeletedEnabled)} **Log Msgs Deletadas** — ${statusLabel(cfg.logsDeletedEnabled)}`,
          `${statusIcon(cfg.logsWarnsEnabled)} **Log Warns/Punições** — ${statusLabel(cfg.logsWarnsEnabled)}`,
          `${statusIcon(!!cfg.logsChannelId)} **Canal de Logs** — ${cfg.logsChannelId ? `<#${cfg.logsChannelId}>` : "Não definido"}`,
        ].join("\n"),
        inline: true,
      },
      {
        name: `${EMOJIS.setting} CONFIGURAÇÕES`,
        value: [
          `${EMOJIS.mod_purple} **Cargo Mod** — ${cfg.modRoleId ? `<@&${cfg.modRoleId}>` : "Não definido"}`,
          `${EMOJIS.channels} **Canal Boas-Vindas** — ${cfg.welcomeChannelId ? `<#${cfg.welcomeChannelId}>` : "Não definido"}`,
          `${EMOJIS.giftbox} **Sistema Tickets** — ${statusIcon(!!cfg.ticketCategoryId)} ${cfg.ticketCategoryId ? "Configurado" : "Não configurado"}`,
        ].join("\n"),
        inline: false,
      },
    )
    .setFooter({ text: `${FOOTER_TEXT} • Mudanças aplicadas em tempo real` })
    .setTimestamp();
}

function buildRows(cfg: GuildConfig): ActionRowBuilder<ButtonBuilder>[] {
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("cfg_antispam")
      .setLabel(`Anti-Spam ${cfg.antispamEnabled ? "✅" : "❌"}`)
      .setStyle(cfg.antispamEnabled ? ButtonStyle.Success : ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId("cfg_antiflood")
      .setLabel(`Anti-Flood ${cfg.antifloodEnabled ? "✅" : "❌"}`)
      .setStyle(cfg.antifloodEnabled ? ButtonStyle.Success : ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId("cfg_antilink")
      .setLabel(`Anti-Link ${cfg.antilinkEnabled ? "✅" : "❌"}`)
      .setStyle(cfg.antilinkEnabled ? ButtonStyle.Success : ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId("cfg_antinuke")
      .setLabel(`Anti-Nuke ${cfg.antiNukeEnabled ? "✅" : "❌"}`)
      .setStyle(cfg.antiNukeEnabled ? ButtonStyle.Success : ButtonStyle.Danger),
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("cfg_logdel")
      .setLabel(`Log Msgs Del ${cfg.logsDeletedEnabled ? "✅" : "❌"}`)
      .setStyle(cfg.logsDeletedEnabled ? ButtonStyle.Success : ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId("cfg_logwarn")
      .setLabel(`Log Warns ${cfg.logsWarnsEnabled ? "✅" : "❌"}`)
      .setStyle(cfg.logsWarnsEnabled ? ButtonStyle.Success : ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId("cfg_setlogs")
      .setLabel("📋 Definir Canal Logs")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId("cfg_setmod")
      .setLabel("🛡️ Definir Cargo Mod")
      .setStyle(ButtonStyle.Primary),
  );

  const row3 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("cfg_close")
      .setLabel("✖ Fechar Painel")
      .setStyle(ButtonStyle.Secondary),
  );

  return [row1, row2, row3];
}

export const configModCommand = {
  data: new SlashCommandBuilder()
    .setName("config_mod")
    .setDescription("Abrir painel completo de configuracoes de moderacao")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    let cfg = await getConfig(interaction.guildId!);
    const guildName = interaction.guild!.name;

    const reply = await interaction.reply({
      embeds: [buildConfigEmbed(cfg, guildName)],
      components: buildRows(cfg),
      fetchReply: true,
    });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: i => i.user.id === interaction.user.id,
      time: 300_000,
    });

    collector.on("collect", async (btn) => {
      await btn.deferUpdate();
      const guildId = interaction.guildId!;

      switch (btn.customId) {
        case "cfg_antispam":
          cfg.antispamEnabled = await toggleConfig(guildId, "antispamEnabled", cfg.antispamEnabled);
          break;
        case "cfg_antiflood":
          cfg.antifloodEnabled = await toggleConfig(guildId, "antifloodEnabled", cfg.antifloodEnabled);
          break;
        case "cfg_antilink":
          cfg.antilinkEnabled = await toggleConfig(guildId, "antilinkEnabled", cfg.antilinkEnabled);
          break;
        case "cfg_antinuke":
          cfg.antiNukeEnabled = await toggleConfig(guildId, "antiNukeEnabled", cfg.antiNukeEnabled);
          break;
        case "cfg_logdel":
          cfg.logsDeletedEnabled = await toggleConfig(guildId, "logsDeletedEnabled", cfg.logsDeletedEnabled);
          break;
        case "cfg_logwarn":
          cfg.logsWarnsEnabled = await toggleConfig(guildId, "logsWarnsEnabled", cfg.logsWarnsEnabled);
          break;
        case "cfg_setlogs": {
          const mentioned = btn.message.mentions.channels.first() as TextChannel | undefined;
          const channel = mentioned ?? interaction.channel as TextChannel;
          await db.update(guildConfigs).set({ logsChannelId: channel.id }).where(eq(guildConfigs.guildId, guildId));
          cfg.logsChannelId = channel.id;
          break;
        }
        case "cfg_setmod": {
          const role = btn.message.mentions.roles.first();
          if (role) {
            await db.update(guildConfigs).set({ modRoleId: role.id }).where(eq(guildConfigs.guildId, guildId));
            cfg.modRoleId = role.id;
          }
          break;
        }
        case "cfg_close":
          collector.stop("closed");
          await interaction.editReply({
            embeds: [new EmbedBuilder()
              .setColor(COLORS.PRIMARY)
              .setTitle(`${EMOJIS.setting} Painel Fechado`)
              .setDescription(`${EMOJIS.purple_5} Configurações salvas com sucesso!`)
              .setFooter({ text: FOOTER_TEXT })
              .setTimestamp()
            ],
            components: [],
          });
          return;
      }

      await interaction.editReply({
        embeds: [buildConfigEmbed(cfg, guildName)],
        components: buildRows(cfg),
      });
    });

    collector.on("end", (_, reason) => {
      if (reason !== "closed") {
        interaction.editReply({ components: [] }).catch(() => {});
      }
    });
  },
};

// Expor para uso no index.ts
export async function getGuildConfig(guildId: string): Promise<GuildConfig | null> {
  const result = await db.select().from(guildConfigs).where(eq(guildConfigs.guildId, guildId)).limit(1);
  return result[0] ?? null;
}
