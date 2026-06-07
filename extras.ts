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
  ChannelType,
  Role,
} from "discord.js";
import { successEmbed, errorEmbed, infoEmbed } from "../utils/embeds.js";
import { EMOJIS, COLORS, FOOTER_TEXT } from "../constants.js";
import { SERVER_TEMPLATES } from "../ai/serverBuilder.js";

export const autoReactionsMap = new Map<string, string>();

export const autoReactionCommand = {
  data: new SlashCommandBuilder()
    .setName("auto_reaction")
    .setDescription("Ativar reacao automatica em um canal")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addChannelOption(o => o.setName("canal").setDescription("Canal onde o bot vai reagir automaticamente").setRequired(true))
    .addStringOption(o => o.setName("emoji").setDescription("Emoji para reagir").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const channel = interaction.options.getChannel("canal", true);
    const emoji = interaction.options.getString("emoji", true).trim();
    autoReactionsMap.set(channel.id, emoji);
    await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(COLORS.SUCCESS)
        .setTitle(`${EMOJIS.chat} Auto Reação Ativada`)
        .setDescription(`> Mensagens em <#${channel.id}> serão reagidas com **${emoji}**\n\n${EMOJIS.aviso} Para remover: \`/remove_reaction\``)
        .addFields(
          { name: `${EMOJIS.channels} Canal`, value: `<#${channel.id}>`, inline: true },
          { name: "Emoji", value: emoji, inline: true },
        )
        .setFooter({ text: FOOTER_TEXT })
        .setTimestamp()],
    });
  },
};

export const removeReactionCommand = {
  data: new SlashCommandBuilder()
    .setName("remove_reaction")
    .setDescription("Remover reacao automatica de um canal")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addChannelOption(o => o.setName("canal").setDescription("Canal para remover a reação automática").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const channel = interaction.options.getChannel("canal", true);
    if (!autoReactionsMap.has(channel.id)) {
      await interaction.reply({ embeds: [errorEmbed("Sem Reação", `<#${channel.id}> não possui reação automática.`)], ephemeral: true });
      return;
    }
    const old = autoReactionsMap.get(channel.id);
    autoReactionsMap.delete(channel.id);
    await interaction.reply({ embeds: [successEmbed("Reação Removida", `${EMOJIS.setting} Reação **${old}** removida de <#${channel.id}>.`)] });
  },
};

export const templatesCommand = {
  data: new SlashCommandBuilder()
    .setName("templates")
    .setDescription("Ver os 20 templates disponiveis para criar seu servidor"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const PER_PAGE = 5;
    const totalPages = Math.ceil(SERVER_TEMPLATES.length / PER_PAGE);
    let page = 0;

    function buildEmbed(p: number): EmbedBuilder {
      const slice = SERVER_TEMPLATES.slice(p * PER_PAGE, p * PER_PAGE + PER_PAGE);
      return new EmbedBuilder()
        .setColor(COLORS.PRIMARY)
        .setTitle(`${EMOJIS.Builder} Wagner — ${SERVER_TEMPLATES.length} Templates de Servidor`)
        .setDescription(
          `> Use \`/criar_servidor prompt: <nome do template>\` para criar!\n\n` +
          slice.map((t, i) => {
            const num = p * PER_PAGE + i + 1;
            return `**${num}. ${t.name}**\n> ${t.desc}\n> 🏷️ \`${t.tags}\``;
          }).join("\n\n")
        )
        .addFields({
          name: `${EMOJIS.ping} Exemplo de uso`,
          value: `\`/criar_servidor prompt: servidor de valorant competitivo com clan\``,
          inline: false,
        })
        .setFooter({ text: `${FOOTER_TEXT} • Página ${p + 1}/${totalPages}` })
        .setTimestamp();
    }

    function buildRow(p: number): ActionRowBuilder<ButtonBuilder> {
      return new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("tmpl_prev").setLabel("◀ Anterior").setStyle(ButtonStyle.Secondary).setDisabled(p === 0),
        new ButtonBuilder().setCustomId("tmpl_info").setLabel(`📋 ${p + 1}/${totalPages}`).setStyle(ButtonStyle.Primary).setDisabled(true),
        new ButtonBuilder().setCustomId("tmpl_next").setLabel("Próximo ▶").setStyle(ButtonStyle.Secondary).setDisabled(p >= totalPages - 1),
      );
    }

    const reply = await interaction.reply({ embeds: [buildEmbed(page)], components: [buildRow(page)], fetchReply: true });
    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: i => i.user.id === interaction.user.id,
      time: 120_000,
    });
    collector.on("collect", async (btn) => {
      if (btn.customId === "tmpl_prev" && page > 0) page--;
      else if (btn.customId === "tmpl_next" && page < totalPages - 1) page++;
      await btn.update({ embeds: [buildEmbed(page)], components: [buildRow(page)] });
    });
    collector.on("end", () => { interaction.editReply({ components: [] }).catch(() => {}); });
  },
};

export const deletarCommand = {
  data: new SlashCommandBuilder()
    .setName("deletar")
    .setDescription("Deletar canais, cargos, categorias ou tudo")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o => o.setName("tipo").setDescription("O que deseja deletar?").setRequired(true)
      .addChoices(
        { name: "🗑️ Canal específico", value: "canal" },
        { name: "🎭 Cargo específico", value: "cargo" },
        { name: "📁 Categoria específica", value: "categoria" },
        { name: "💬 Todos os canais de texto", value: "todos_texto" },
        { name: "🔊 Todos os canais de voz", value: "todos_voz" },
        { name: "🎭 Todos os cargos", value: "todos_cargos" },
        { name: "💣 TUDO (canais + cargos + categorias)", value: "tudo" },
      ))
    .addChannelOption(o => o.setName("canal").setDescription("Canal ou categoria a deletar").setRequired(false))
    .addRoleOption(o => o.setName("cargo").setDescription("Cargo a deletar").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const tipo = interaction.options.getString("tipo", true);
    const guild = interaction.guild!;

    if (tipo === "canal") {
      const ch = interaction.options.getChannel("canal");
      if (!ch) { await interaction.reply({ embeds: [errorEmbed("Erro", "Especifique um canal.")], ephemeral: true }); return; }
      try { await guild.channels.cache.get(ch.id)?.delete(); await interaction.reply({ embeds: [successEmbed("Canal Deletado", `**${ch.name}** foi deletado.`)] }); }
      catch { await interaction.reply({ embeds: [errorEmbed("Erro", "Não consegui deletar o canal.")], ephemeral: true }); }
      return;
    }
    if (tipo === "cargo") {
      const role = interaction.options.getRole("cargo") as Role | null;
      if (!role) { await interaction.reply({ embeds: [errorEmbed("Erro", "Especifique um cargo.")], ephemeral: true }); return; }
      try { await guild.roles.cache.get(role.id)?.delete(); await interaction.reply({ embeds: [successEmbed("Cargo Deletado", `**${role.name}** foi deletado.`)] }); }
      catch { await interaction.reply({ embeds: [errorEmbed("Erro", "Não consegui deletar o cargo.")], ephemeral: true }); }
      return;
    }
    if (tipo === "categoria") {
      const ch = interaction.options.getChannel("canal");
      if (!ch) { await interaction.reply({ embeds: [errorEmbed("Erro", "Especifique a categoria.")], ephemeral: true }); return; }
      try { await guild.channels.cache.get(ch.id)?.delete(); await interaction.reply({ embeds: [successEmbed("Categoria Deletada", `**${ch.name}** foi deletada.`)] }); }
      catch { await interaction.reply({ embeds: [errorEmbed("Erro", "Não consegui deletar.")], ephemeral: true }); }
      return;
    }

    const labels: Record<string, string> = {
      todos_texto: "TODOS os canais de texto",
      todos_voz: "TODOS os canais de voz",
      todos_cargos: "TODOS os cargos",
      tudo: "TUDO — canais, categorias e cargos",
    };

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId("del_confirm").setLabel("✅ Confirmar").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId("del_cancel").setLabel("❌ Cancelar").setStyle(ButtonStyle.Secondary),
    );

    const reply = await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle(`${EMOJIS.FK_warning} ATENÇÃO — AÇÃO IRREVERSÍVEL`)
        .setDescription(`> Você vai deletar **${labels[tipo]}**.\n\n**Tem certeza?**`)
        .setFooter({ text: `${FOOTER_TEXT} • Não pode ser desfeito` })
        .setTimestamp()],
      components: [row],
      fetchReply: true,
    });

    const collector = reply.createMessageComponentCollector({ componentType: ComponentType.Button, filter: i => i.user.id === interaction.user.id, time: 30_000 });
    collector.on("collect", async (btn) => {
      collector.stop();
      if (btn.customId === "del_cancel") { await btn.update({ embeds: [infoEmbed("Cancelado", "Nenhuma alteração feita.")], components: [] }); return; }
      await btn.update({ embeds: [infoEmbed("Deletando...", `${EMOJIS.setting} Processando...`)], components: [] });
      let count = 0;
      try {
        if (tipo === "todos_texto" || tipo === "tudo") {
          for (const [, ch] of guild.channels.cache.filter(c => c.type === 0)) { try { await ch.delete(); count++; } catch { } await new Promise(r => setTimeout(r, 400)); }
        }
        if (tipo === "todos_voz" || tipo === "tudo") {
          for (const [, ch] of guild.channels.cache.filter(c => c.type === 2)) { try { await ch.delete(); count++; } catch { } await new Promise(r => setTimeout(r, 400)); }
        }
        if (tipo === "tudo") {
          for (const [, ch] of guild.channels.cache.filter(c => c.type === 4)) { try { await ch.delete(); count++; } catch { } await new Promise(r => setTimeout(r, 400)); }
        }
        if (tipo === "todos_cargos" || tipo === "tudo") {
          for (const [, role] of guild.roles.cache.filter(r => r.id !== guild.id && !r.managed && r.position < (guild.members.me?.roles.highest.position ?? 999))) {
            try { await role.delete(); count++; } catch { } await new Promise(r => setTimeout(r, 300));
          }
        }
        await interaction.editReply({ embeds: [successEmbed("Deletado", `${EMOJIS.purple_5} **${count}** itens deletados!`)] });
      } catch { await interaction.editReply({ embeds: [errorEmbed("Erro", "Verifique as permissões.")] }); }
    });
    collector.on("end", (_, r) => { if (r === "time") interaction.editReply({ embeds: [infoEmbed("Tempo Esgotado", "Cancelado.")], components: [] }).catch(() => {}); });
  },
};

export const cargoDarCommand = {
  data: new SlashCommandBuilder()
    .setName("cargo_dar")
    .setDescription("Dar um cargo a um membro")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption(o => o.setName("membro").setDescription("Membro").setRequired(true))
    .addRoleOption(o => o.setName("cargo").setDescription("Cargo a dar").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const member = interaction.options.getMember("membro") as import("discord.js").GuildMember | null;
    const role = interaction.options.getRole("cargo", true) as Role;
    if (!member) { await interaction.reply({ embeds: [errorEmbed("Erro", "Membro não encontrado.")], ephemeral: true }); return; }
    try {
      await member.roles.add(role.id);
      await interaction.reply({ embeds: [successEmbed("Cargo Adicionado", `${EMOJIS.Helper} <@${member.id}> recebeu <@&${role.id}>!`)] });
    } catch {
      await interaction.reply({ embeds: [errorEmbed("Erro", "Não consegui adicionar o cargo.")], ephemeral: true });
    }
  },
};

export const cargoRemoverCommand = {
  data: new SlashCommandBuilder()
    .setName("cargo_remover")
    .setDescription("Remover um cargo de um membro")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addUserOption(o => o.setName("membro").setDescription("Membro").setRequired(true))
    .addRoleOption(o => o.setName("cargo").setDescription("Cargo a remover").setRequired(true)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const member = interaction.options.getMember("membro") as import("discord.js").GuildMember | null;
    const role = interaction.options.getRole("cargo", true) as Role;
    if (!member) { await interaction.reply({ embeds: [errorEmbed("Erro", "Membro não encontrado.")], ephemeral: true }); return; }
    try {
      await member.roles.remove(role.id);
      await interaction.reply({ embeds: [successEmbed("Cargo Removido", `${EMOJIS.MZ_ModIcons} Cargo <@&${role.id}> removido de <@${member.id}>.`)] });
    } catch {
      await interaction.reply({ embeds: [errorEmbed("Erro", "Não consegui remover o cargo.")], ephemeral: true });
    }
  },
};

// ─── /ticket ──────────────────────────────────────────────────────────────────
export const ticketCommand = {
  data: new SlashCommandBuilder()
    .setName("ticket")
    .setDescription("Abrir um ticket de suporte privado com a equipe")
    .addStringOption(o => o.setName("motivo").setDescription("Motivo do ticket").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const guild = interaction.guild!;
    const motivo = interaction.options.getString("motivo") ?? "Sem motivo especificado";
    const existing = guild.channels.cache.find(c => c.name === `ticket-${interaction.user.username.toLowerCase()}`);

    if (existing) {
      await interaction.reply({
        embeds: [errorEmbed("Ticket Já Aberto", `${EMOJIS.aviso} Você já tem um ticket aberto: <#${existing.id}>\n\nFeche o anterior antes de abrir um novo.`)],
        ephemeral: true,
      });
      return;
    }

    const channel = await guild.channels.create({
      name: `🎫-ticket-${interaction.user.username.toLowerCase()}`,
      type: ChannelType.GuildText,
      topic: `Ticket de ${interaction.user.tag} | Motivo: ${motivo}`,
      permissionOverwrites: [
        { id: guild.roles.everyone, deny: ["ViewChannel"] },
        { id: interaction.user.id, allow: ["ViewChannel", "SendMessages", "ReadMessageHistory"] },
      ],
    }) as TextChannel;

    const ticketEmbed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.suporteetr} TICKET ABERTO — ${guild.name.toUpperCase()}`)
      .setDescription(
        `> ${EMOJIS.purple_5} *Sua mensagem foi recebida. A equipe responderá em breve.*\n\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
        `${EMOJIS.Discord} **Usuário:** <@${interaction.user.id}>\n` +
        `${EMOJIS.purple_3} **Motivo:** ${motivo}\n` +
        `${EMOJIS.ping} **Aberto em:** <t:${Math.floor(Date.now() / 1000)}:F>\n` +
        `${EMOJIS.purple_4} **ID:** \`${interaction.user.id}\`\n\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `> ${EMOJIS.aviso} Descreva detalhadamente sua solicitação.`
      )
      .setThumbnail(interaction.user.displayAvatarURL())
      .setFooter({ text: `${FOOTER_TEXT} • Responda neste canal` })
      .setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId(`close_ticket_${channel.id}`).setLabel("🔒 Fechar Ticket").setStyle(ButtonStyle.Danger),
    );

    const msg = await channel.send({ content: `<@${interaction.user.id}>`, embeds: [ticketEmbed], components: [row] });

    // Coletor para fechar ticket
    const collector = msg.createMessageComponentCollector({ componentType: ComponentType.Button, time: 86_400_000 });
    collector.on("collect", async (btn) => {
      if (!btn.memberPermissions?.has("ManageChannels") && btn.user.id !== interaction.user.id) return;
      collector.stop();
      await btn.update({
        embeds: [new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle(`${EMOJIS.FK_warning} Ticket Fechado`)
          .setDescription(`Ticket fechado por <@${btn.user.id}>.\n\nCanal será apagado em 5 segundos.`)
          .setFooter({ text: FOOTER_TEXT })
          .setTimestamp()
        ],
        components: [],
      });
      setTimeout(() => channel.delete().catch(() => {}), 5000);
    });

    await interaction.reply({
      embeds: [successEmbed("Ticket Aberto!", `${EMOJIS.suporteetr} Ticket criado: <#${channel.id}>\n\n${EMOJIS.purple_4} A equipe responderá em breve!`)],
      ephemeral: true,
    });
  },
};

// ─── /poll ────────────────────────────────────────────────────────────────────
export const pollCommand = {
  data: new SlashCommandBuilder()
    .setName("poll")
    .setDescription("Criar uma votacao com ate 5 opcoes")
    .addStringOption(o => o.setName("pergunta").setDescription("A pergunta da votação").setRequired(true))
    .addStringOption(o => o.setName("opcao1").setDescription("Opção 1").setRequired(true))
    .addStringOption(o => o.setName("opcao2").setDescription("Opção 2").setRequired(true))
    .addStringOption(o => o.setName("opcao3").setDescription("Opção 3").setRequired(false))
    .addStringOption(o => o.setName("opcao4").setDescription("Opção 4").setRequired(false))
    .addStringOption(o => o.setName("opcao5").setDescription("Opção 5").setRequired(false))
    .addIntegerOption(o => o.setName("minutos").setDescription("Duração em minutos (padrão: 60)").setRequired(false).setMinValue(1).setMaxValue(10080)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const question = interaction.options.getString("pergunta", true);
    const minutes = interaction.options.getInteger("minutos") ?? 60;
    const emojis = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"];

    const options = [
      interaction.options.getString("opcao1"),
      interaction.options.getString("opcao2"),
      interaction.options.getString("opcao3"),
      interaction.options.getString("opcao4"),
      interaction.options.getString("opcao5"),
    ].filter((o): o is string => Boolean(o));

    const endTime = Math.floor(Date.now() / 1000) + minutes * 60;

    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.Purple} VOTAÇÃO — ${question}`)
      .setDescription(
        `${options.map((opt, i) => `${emojis[i]} **${opt}**`).join("\n\n")}\n\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `${EMOJIS.ping} **Encerra:** <t:${endTime}:R>\n` +
        `${EMOJIS.StaffIcon_Orange} **Criado por:** <@${interaction.user.id}>\n\n` +
        `> *Reaja com o emoji correspondente à sua escolha!*`
      )
      .setFooter({ text: `${FOOTER_TEXT} • Poll encerra em ${minutes} min` })
      .setTimestamp(new Date(endTime * 1000));

    const msg = await interaction.reply({ embeds: [embed], fetchReply: true });

    if ("react" in msg) {
      for (let i = 0; i < options.length; i++) {
        await msg.react(emojis[i]).catch(() => {});
        await new Promise(r => setTimeout(r, 300));
      }
    }

    setTimeout(async () => {
      try {
        const message = await interaction.fetchReply();
        if (!("reactions" in message)) return;

        const results: string[] = [];
        let maxVotes = 0;
        const votes: { option: string; count: number }[] = [];

        for (let i = 0; i < options.length; i++) {
          const reaction = message.reactions.cache.get(emojis[i]);
          const count = Math.max(0, (reaction?.count ?? 1) - 1);
          votes.push({ option: options[i], count });
          maxVotes = Math.max(maxVotes, count);
        }

        for (const v of votes) {
          const bar = "█".repeat(Math.min(v.count, 10)) + "░".repeat(Math.max(0, 10 - v.count));
          const isWinner = v.count === maxVotes && v.count > 0;
          results.push(`${isWinner ? "🏆" : "▫️"} **${v.option}**\n\`[${bar}]\` ${v.count} voto(s)`);
        }

        const resultEmbed = new EmbedBuilder()
          .setColor(COLORS.GOLD)
          .setTitle(`${EMOJIS.r_gift2} RESULTADO DA VOTAÇÃO — ${question}`)
          .setDescription(results.join("\n\n"))
          .setFooter({ text: `${FOOTER_TEXT} • Votação encerrada` })
          .setTimestamp();

        await interaction.editReply({ embeds: [resultEmbed] });
      } catch { /* expired */ }
    }, minutes * 60 * 1000);
  },
};

// ─── /nuke ────────────────────────────────────────────────────────────────────
export const nukeCommand = {
  data: new SlashCommandBuilder()
    .setName("nuke")
    .setDescription("Apagar todas as mensagens do canal (recriar canal identico)")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const channel = interaction.channel as TextChannel;
    if (!channel) { await interaction.reply({ embeds: [errorEmbed("Erro", "Canal não encontrado.")], ephemeral: true }); return; }

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId("nuke_confirm").setLabel("💣 Confirmar Nuke").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId("nuke_cancel").setLabel("❌ Cancelar").setStyle(ButtonStyle.Secondary),
    );

    const reply = await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle(`${EMOJIS.FK_warning} NUKE — CONFIRMAÇÃO`)
        .setDescription(
          `> **Isso apagará TODAS as mensagens de ${channel.name}!**\n\n` +
          `O canal será recriado com as mesmas configurações.\n\n` +
          `**Tem certeza?**`
        )
        .setFooter({ text: FOOTER_TEXT })
        .setTimestamp()],
      components: [row],
      fetchReply: true,
    });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: i => i.user.id === interaction.user.id,
      time: 30_000,
    });

    collector.on("collect", async (btn) => {
      collector.stop();
      if (btn.customId === "nuke_cancel") {
        await btn.update({ embeds: [infoEmbed("Cancelado", "Nuke cancelado.")], components: [] });
        return;
      }

      await btn.deferUpdate();

      try {
        const position = channel.position;
        const topic = channel.topic ?? undefined;
        const parent = channel.parentId ?? undefined;
        const nsfw = channel.nsfw;
        const rateLimitPerUser = channel.rateLimitPerUser;
        const permOverwrites = channel.permissionOverwrites.cache;
        const channelName = channel.name;

        // Criar novo canal idêntico
        const newChannel = await channel.guild.channels.create({
          name: channelName,
          type: ChannelType.GuildText,
          topic,
          parent,
          nsfw,
          rateLimitPerUser,
          position,
          permissionOverwrites: permOverwrites.map(p => ({
            id: p.id,
            allow: p.allow,
            deny: p.deny,
          })),
        }) as TextChannel;

        // Apagar canal antigo
        await channel.delete();

        const nukeEmbed = new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle(`💣 CANAL NUKADO!`)
          .setDescription(
            `> ${EMOJIS.purple_5} Canal recriado com sucesso!\n\n` +
            `${EMOJIS.MZ_ModIcons} **Executado por:** <@${interaction.user.id}>\n` +
            `${EMOJIS.channels} **Canal:** ${channelName}\n` +
            `${EMOJIS.ping} **Quando:** <t:${Math.floor(Date.now() / 1000)}:R>`
          )
          .setFooter({ text: FOOTER_TEXT })
          .setTimestamp();

        await newChannel.send({ embeds: [nukeEmbed] });
      } catch (err) {
        await interaction.editReply({ embeds: [errorEmbed("Erro", `Não foi possível fazer o nuke.\n\`${err}\``)] });
      }
    });
  },
};
