import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  ChannelType,
  TextChannel,
  CategoryChannel,
} from "discord.js";
import { successEmbed, errorEmbed, infoEmbed } from "../utils/embeds.js";
import { EMOJIS, COLORS, FOOTER_TEXT } from "../constants.js";
import { db } from "@workspace/db";
import { serverBackups } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

interface BackupRole {
  name: string;
  color: number;
  hoist: boolean;
  mentionable: boolean;
  permissions: string;
  position: number;
}

interface BackupChannel {
  name: string;
  type: number;
  topic?: string;
  categoryName?: string;
  position: number;
  nsfw?: boolean;
  rateLimitPerUser?: number;
  viewableByEveryone: boolean;
}

interface BackupData {
  guildName: string;
  guildIcon?: string;
  roles: BackupRole[];
  channels: BackupChannel[];
  categories: { name: string }[];
  createdAt: string;
}

export const backupCommand = {
  data: new SlashCommandBuilder()
    .setName("backup")
    .setDescription("Salvar backup completo do servidor atual")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o =>
      o.setName("nome")
        .setDescription("Nome do backup (padrão: data atual)")
        .setRequired(false)
    ),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const guild = interaction.guild!;
    const backupName = interaction.options.getString("nome") ?? `${guild.name} — ${new Date().toLocaleDateString("pt-BR")}`;

    try {
      // Coletar roles
      const roles: BackupRole[] = [];
      for (const [, role] of guild.roles.cache.sort((a, b) => b.position - a.position)) {
        if (role.id === guild.id || role.managed) continue;
        roles.push({
          name: role.name,
          color: role.color,
          hoist: role.hoist,
          mentionable: role.mentionable,
          permissions: role.permissions.bitfield.toString(),
          position: role.position,
        });
      }

      // Coletar categorias
      const categories: { name: string }[] = [];
      for (const [, ch] of guild.channels.cache.filter(c => c.type === ChannelType.GuildCategory).sort((a, b) => (a as CategoryChannel).position - (b as CategoryChannel).position)) {
        categories.push({ name: ch.name });
      }

      // Coletar canais
      const channels: BackupChannel[] = [];
      for (const [, ch] of guild.channels.cache
        .filter(c => c.type === ChannelType.GuildText || c.type === ChannelType.GuildVoice)
        .sort((a, b) => (a as TextChannel).position - (b as TextChannel).position)) {
        const parent = ch.parentId ? guild.channels.cache.get(ch.parentId) : null;
        const isPublic = !ch.permissionsFor(guild.roles.everyone)?.has("ViewChannel") ? false : true;

        channels.push({
          name: ch.name,
          type: ch.type,
          topic: ch.type === ChannelType.GuildText ? (ch as TextChannel).topic ?? undefined : undefined,
          categoryName: parent?.name,
          position: (ch as TextChannel).position ?? 0,
          nsfw: ch.type === ChannelType.GuildText ? (ch as TextChannel).nsfw : false,
          rateLimitPerUser: ch.type === ChannelType.GuildText ? (ch as TextChannel).rateLimitPerUser : 0,
          viewableByEveryone: isPublic,
        });
      }

      const backupData: BackupData = {
        guildName: guild.name,
        guildIcon: guild.iconURL({ size: 256 }) ?? undefined,
        roles,
        channels,
        categories,
        createdAt: new Date().toISOString(),
      };

      await db.insert(serverBackups).values({
        guildId: guild.id,
        name: backupName,
        createdBy: interaction.user.id,
        data: JSON.stringify(backupData),
      });

      const embed = new EmbedBuilder()
        .setColor(COLORS.SUCCESS)
        .setTitle(`${EMOJIS.purple_5} BACKUP CRIADO COM SUCESSO!`)
        .setDescription(`> ${EMOJIS.setting} *Toda a estrutura do servidor foi salva!*`)
        .addFields(
          { name: `${EMOJIS.Builder} Nome`, value: `**${backupName}**`, inline: true },
          { name: `${EMOJIS.mod_purple} Cargos`, value: `**${roles.length}**`, inline: true },
          { name: `${EMOJIS.channels} Canais`, value: `**${channels.length}**`, inline: true },
          { name: `${EMOJIS.Purple} Categorias`, value: `**${categories.length}**`, inline: true },
          { name: `${EMOJIS.ping} Data`, value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
          { name: `${EMOJIS.Developer} Criado por`, value: `<@${interaction.user.id}>`, inline: true },
        )
        .setFooter({ text: `${FOOTER_TEXT} • Use /restaurar para restaurar` })
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      await interaction.editReply({ embeds: [errorEmbed("Erro no Backup", `Não foi possível criar o backup.\n\`${err}\``)] });
    }
  },
};

export const restaurarCommand = {
  data: new SlashCommandBuilder()
    .setName("restaurar")
    .setDescription("Restaurar servidor a partir do ultimo backup salvo")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const guildId = interaction.guildId!;

    const backups = await db.select().from(serverBackups)
      .where(eq(serverBackups.guildId, guildId))
      .orderBy(desc(serverBackups.createdAt))
      .limit(5);

    if (!backups.length) {
      await interaction.reply({
        embeds: [errorEmbed("Sem Backup", `${EMOJIS.aviso} Nenhum backup encontrado para este servidor.\n\nUse \`/backup\` para criar um!`)],
        ephemeral: true,
      });
      return;
    }

    const lastBackup = backups[0];
    const backupData: BackupData = JSON.parse(lastBackup.data);

    const warnEmbed = new EmbedBuilder()
      .setColor(COLORS.ERROR)
      .setTitle(`${EMOJIS.FK_warning} RESTAURAR BACKUP — CONFIRMAÇÃO`)
      .setDescription(
        `> **Esta ação é IRREVERSÍVEL!**\n\n` +
        `Toda a estrutura atual será **apagada** e substituída pelo backup.\n\n` +
        `${EMOJIS.Builder} **Backup:** ${lastBackup.name}\n` +
        `${EMOJIS.ping} **Data:** <t:${Math.floor(lastBackup.createdAt.getTime() / 1000)}:F>\n` +
        `${EMOJIS.mod_purple} **Cargos no backup:** ${backupData.roles.length}\n` +
        `${EMOJIS.channels} **Canais no backup:** ${backupData.channels.length}\n` +
        `${EMOJIS.Purple} **Categorias no backup:** ${backupData.categories.length}\n\n` +
        `**Tem certeza?**`
      )
      .setFooter({ text: `${FOOTER_TEXT} • Esta ação não pode ser desfeita` })
      .setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId("rst_confirm").setLabel("✅ Restaurar Agora").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId("rst_cancel").setLabel("❌ Cancelar").setStyle(ButtonStyle.Secondary),
    );

    const reply = await interaction.reply({ embeds: [warnEmbed], components: [row], fetchReply: true });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: i => i.user.id === interaction.user.id,
      time: 30_000,
    });

    collector.on("collect", async (btn) => {
      collector.stop();
      if (btn.customId === "rst_cancel") {
        await btn.update({ embeds: [infoEmbed("Cancelado", "Restauração cancelada. Nenhuma alteração feita.")], components: [] });
        return;
      }

      await btn.update({
        embeds: [new EmbedBuilder()
          .setColor(COLORS.PRIMARY)
          .setTitle(`${EMOJIS.purple_4} RESTAURANDO BACKUP...`)
          .setDescription(`${EMOJIS.Builder} Recriando estrutura do servidor. Aguarde...\n\n> Não feche o servidor durante o processo.`)
          .setFooter({ text: FOOTER_TEXT })
          .setTimestamp()
        ],
        components: [],
      });

      const guild = interaction.guild!;
      let rolesCreated = 0, channelsCreated = 0, categoriesCreated = 0;

      try {
        // Apagar estrutura atual
        for (const [, ch] of guild.channels.cache.filter(c => c.type !== ChannelType.GuildCategory)) {
          try { await ch.delete(); } catch { /* skip */ }
          await new Promise(r => setTimeout(r, 300));
        }
        for (const [, cat] of guild.channels.cache.filter(c => c.type === ChannelType.GuildCategory)) {
          try { await cat.delete(); } catch { /* skip */ }
          await new Promise(r => setTimeout(r, 300));
        }
        for (const [, role] of guild.roles.cache.filter(r =>
          r.id !== guild.id && !r.managed && r.position < (guild.members.me?.roles.highest.position ?? 999)
        )) {
          try { await role.delete(); } catch { /* skip */ }
          await new Promise(r => setTimeout(r, 200));
        }

        // Recriar cargos
        for (const roleData of [...backupData.roles].reverse()) {
          try {
            await guild.roles.create({
              name: roleData.name,
              color: roleData.color,
              hoist: roleData.hoist,
              mentionable: roleData.mentionable,
              permissions: BigInt(roleData.permissions),
            });
            rolesCreated++;
          } catch { /* skip */ }
          await new Promise(r => setTimeout(r, 300));
        }

        // Recriar categorias e canais
        const categoryMap = new Map<string, CategoryChannel>();
        for (const catData of backupData.categories) {
          try {
            const cat = await guild.channels.create({
              name: catData.name,
              type: ChannelType.GuildCategory,
            }) as CategoryChannel;
            categoryMap.set(catData.name, cat);
            categoriesCreated++;
          } catch { /* skip */ }
          await new Promise(r => setTimeout(r, 300));
        }

        for (const chData of backupData.channels) {
          try {
            const parent = chData.categoryName ? categoryMap.get(chData.categoryName) : undefined;
            const permOverwrites = !chData.viewableByEveryone
              ? [{ id: guild.roles.everyone, deny: ["ViewChannel" as const] }]
              : [];

            if (chData.type === ChannelType.GuildVoice) {
              await guild.channels.create({
                name: chData.name,
                type: ChannelType.GuildVoice,
                parent: parent?.id,
                permissionOverwrites: permOverwrites,
              });
            } else {
              await guild.channels.create({
                name: chData.name,
                type: ChannelType.GuildText,
                topic: chData.topic,
                parent: parent?.id,
                nsfw: chData.nsfw,
                rateLimitPerUser: chData.rateLimitPerUser,
                permissionOverwrites: permOverwrites,
              });
            }
            channelsCreated++;
          } catch { /* skip */ }
          await new Promise(r => setTimeout(r, 350));
        }

        await interaction.editReply({
          embeds: [new EmbedBuilder()
            .setColor(COLORS.SUCCESS)
            .setTitle(`${EMOJIS.purple_5} BACKUP RESTAURADO COM SUCESSO!`)
            .setDescription(`> ${EMOJIS.Builder} *Estrutura recriada a partir do backup **${lastBackup.name}**.*`)
            .addFields(
              { name: `${EMOJIS.mod_purple} Cargos`, value: `**${rolesCreated}**`, inline: true },
              { name: `${EMOJIS.channels} Canais`, value: `**${channelsCreated}**`, inline: true },
              { name: `${EMOJIS.Purple} Categorias`, value: `**${categoriesCreated}**`, inline: true },
              { name: `${EMOJIS.ping} Backup`, value: `**${lastBackup.name}**`, inline: true },
              { name: `${EMOJIS.setting} Status`, value: "🟢 **Concluído**", inline: true },
            )
            .setFooter({ text: FOOTER_TEXT })
            .setTimestamp()
          ],
        });
      } catch (err) {
        await interaction.editReply({ embeds: [errorEmbed("Erro na Restauração", `Erro durante o processo.\n\`${err}\``)] });
      }
    });
  },
};
