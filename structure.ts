import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  TextChannel,
  CategoryChannel,
} from "discord.js";
import { successEmbed, errorEmbed, infoEmbed } from "../utils/embeds.js";
import { EMOJIS, COLORS, FOOTER_TEXT } from "../constants.js";
import { generateServerPlan, getThinkingMessages } from "../ai/serverBuilder.js";
import { db } from "@workspace/db";
import { dailyUsage, premiumUsers } from "@workspace/db";
import { eq } from "drizzle-orm";

async function getDailyUsage(userId: string): Promise<number> {
  const today = new Date().toISOString().split("T")[0];
  const id = `${userId}_${today}`;
  const existing = await db.select().from(dailyUsage).where(eq(dailyUsage.id, id)).limit(1);
  return existing[0]?.count ?? 0;
}

async function incrementDailyUsage(userId: string) {
  const today = new Date().toISOString().split("T")[0];
  const id = `${userId}_${today}`;
  const existing = await db.select().from(dailyUsage).where(eq(dailyUsage.id, id)).limit(1);
  if (existing.length) {
    await db.update(dailyUsage).set({ count: existing[0].count + 1 }).where(eq(dailyUsage.id, id));
  } else {
    await db.insert(dailyUsage).values({ id, userId, date: today, count: 1 });
  }
}

async function isPremium(userId: string): Promise<boolean> {
  const result = await db.select().from(premiumUsers).where(eq(premiumUsers.userId, userId)).limit(1);
  if (!result.length || !result[0].active) return false;
  if (result[0].isLifetime) return true;
  if (result[0].expiresAt && result[0].expiresAt < new Date()) {
    await db.update(premiumUsers).set({ active: false }).where(eq(premiumUsers.userId, userId));
    return false;
  }
  return true;
}

export const criarServidorCommand = {
  data: new SlashCommandBuilder()
    .setName("criar_servidor")
    .setDescription("IA: Criar servidor completo do zero baseado no seu prompt")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o =>
      o.setName("prompt")
        .setDescription("Descreva o servidor que quer criar (ex: servidor de Valorant competitivo com clan)")
        .setRequired(true)
    ),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const prompt = interaction.options.getString("prompt", true);
    const premium = await isPremium(interaction.user.id);
    const daily = await getDailyUsage(interaction.user.id);
    const limit = premium ? 5 : 3;

    if (daily >= limit) {
      await interaction.reply({
        embeds: [errorEmbed("Limite Diário Atingido",
          `${EMOJIS.hydroxSecurity} Limite de **${limit} criações/dia** atingido.\n\n` +
          (premium ? "Reseta à meia-noite." : `Use \`/premium\` para ter **5 criações/dia** com IA avançada!`)
        )],
        ephemeral: true,
      });
      return;
    }

    // Embed inicial — carregando
    const initEmbed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.Builder} WAGNER AI — INICIALIZANDO`)
      .setDescription(
        `> ${EMOJIS.purple_4} *Conectando ao motor de inteligência artificial...*\n\n` +
        `\`\`\`\n🟣 Wagner AI v4.0 iniciando...\n📝 Lendo prompt: "${prompt.substring(0, 50)}${prompt.length > 50 ? "..." : ""}"\n⚡ Preparando análise contextual...\n\`\`\``
      )
      .setFooter({ text: `${FOOTER_TEXT}${premium ? " • IA Premium ⭐" : " • IA Padrão"}` })
      .setTimestamp();

    const reply = await interaction.reply({ embeds: [initEmbed], fetchReply: true });

    // Animação de processamento
    const thinkingMessages = getThinkingMessages();
    const steps = [
      { icon: "🔍", msg: "Lendo e interpretando prompt..." },
      { icon: "🎯", msg: "Detectando tema e subtema..." },
      { icon: "🌐", msg: "Identificando contexto (jogo, anime, estilo...)..." },
      { icon: "👑", msg: "Gerando hierarquia de cargos personalizada..." },
      { icon: "📁", msg: "Criando categorias únicas para o seu tema..." },
      { icon: "💬", msg: "Planejando canais especializados..." },
      { icon: "⚙️", msg: "Configurando permissões avançadas..." },
    ];

    for (let i = 0; i < steps.length; i++) {
      await new Promise(r => setTimeout(r, 600));
      const progress = Math.round(((i + 1) / steps.length) * 100);
      const filled = Math.round(progress / 10);
      const bar = "█".repeat(filled) + "░".repeat(10 - filled);

      const lines = steps.map((s, idx) => {
        if (idx < i) return `✅ ${s.msg}`;
        if (idx === i) return `**${s.icon} ${s.msg}**`;
        return `⏳ ${s.msg}`;
      }).join("\n");

      const thinkEmbed = new EmbedBuilder()
        .setColor(COLORS.PRIMARY)
        .setTitle(`${EMOJIS.purple_4} WAGNER AI — PROCESSANDO`)
        .setDescription(
          `> ${EMOJIS.Builder} **Prompt:** *"${prompt.substring(0, 60)}${prompt.length > 60 ? "..." : ""}"*\n\n` +
          `${lines}\n\n` +
          `\`[${bar}] ${progress}%\`` +
          (premium ? "\n\n> ⭐ *IA Premium — Máxima qualidade e detalhes*" : "")
        )
        .setFooter({ text: `${FOOTER_TEXT}${premium ? " • Premium ⭐" : ""}` })
        .setTimestamp();

      await interaction.editReply({ embeds: [thinkEmbed] });
    }

    const plan = generateServerPlan(prompt, premium);

    const previewEmbed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.Builder} PLANO PRONTO — ${plan.theme.toUpperCase()}`)
      .setDescription(
        `> ${EMOJIS.purple_5} **IA concluiu o planejamento com sucesso!**\n` +
        `> 📋 **Tema detectado:** ${plan.theme}\n` +
        `> 🔮 ${plan.description}`
      )
      .addFields(
        {
          name: `${EMOJIS.channels} CATEGORIAS — ${plan.categories.length}`,
          value: plan.categories.slice(0, 7).map(c => `${EMOJIS.purple_5} **${c.name}** *(${c.channels.length} canais)*`).join("\n") +
            (plan.categories.length > 7 ? `\n*...e mais ${plan.categories.length - 7}*` : ""),
          inline: true,
        },
        {
          name: `${EMOJIS.mod_purple} CARGOS — ${plan.roles.length}`,
          value: plan.roles.slice(0, 7).map(r => `• ${r.name}`).join("\n") +
            (plan.roles.length > 7 ? `\n*...e mais ${plan.roles.length - 7}*` : ""),
          inline: true,
        },
        {
          name: `${EMOJIS.hydroxSecurity} SISTEMAS`,
          value: [
            "✅ Permissões configuradas",
            "✅ Hierarquia profissional",
            "✅ Categorias organizadas",
            "✅ Canais especializados",
            premium ? "✅ Área VIP incluída" : "💡 Upgrade p/ Premium: Área VIP",
          ].join("\n"),
          inline: false,
        },
      )
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();

    const confirmEmbed = new EmbedBuilder()
      .setColor(COLORS.WARNING)
      .setTitle(`${EMOJIS.FK_warning} CONFIRMAÇÃO — AÇÃO IRREVERSÍVEL`)
      .setDescription(
        `> ⚠️ **Isso vai APAGAR toda a estrutura atual e RECRIAR do zero!**\n\n` +
        `**O que será criado:**\n` +
        `${EMOJIS.channels} **${plan.categories.length}** categorias\n` +
        `${EMOJIS.chat} **${plan.categories.reduce((a, c) => a + c.channels.length, 0)}** canais\n` +
        `${EMOJIS.mod_purple} **${plan.roles.length}** cargos\n\n` +
        `**Tema:** *${plan.theme}*\n\n` +
        `> *Não pode ser desfeito. Faça um \`/backup\` antes!*`
      )
      .setFooter({ text: `${FOOTER_TEXT} • Não pode ser desfeito` })
      .setTimestamp();

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId("confirm_create").setLabel("✅ Criar Agora!").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("cancel_create").setLabel("❌ Cancelar").setStyle(ButtonStyle.Danger),
    );

    await interaction.editReply({ embeds: [previewEmbed, confirmEmbed], components: [row] });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: i => i.user.id === interaction.user.id,
      time: 60_000,
    });

    collector.on("collect", async (btnInteraction) => {
      collector.stop();

      if (btnInteraction.customId === "cancel_create") {
        await btnInteraction.update({ embeds: [infoEmbed("Cancelado", "Nenhuma alteração foi feita.")], components: [] });
        return;
      }

      await btnInteraction.update({
        embeds: [new EmbedBuilder()
          .setColor(COLORS.PRIMARY)
          .setTitle(`${EMOJIS.purple_4} CONSTRUINDO SERVIDOR...`)
          .setDescription(
            `> ${EMOJIS.Builder} **Wagner AI está criando seu servidor agora!**\n\n` +
            `\`\`\`\n🗑️ Removendo estrutura antiga...\n🏗️ Criando nova estrutura...\n👑 Configurando cargos...\n💬 Criando canais...\n\`\`\`\n\n` +
            `> ⏳ *Aguarde — não feche o servidor durante o processo!*`
          )
          .setFooter({ text: FOOTER_TEXT })
          .setTimestamp()
        ],
        components: [],
      });

      const guild = interaction.guild!;

      try {
        // Remover canais (não-categorias primeiro)
        for (const [, ch] of guild.channels.cache.filter(c => c.type !== 4)) {
          try { await ch.delete(); } catch { }
          await new Promise(r => setTimeout(r, 350));
        }
        // Remover categorias
        for (const [, cat] of guild.channels.cache.filter(c => c.type === 4)) {
          try { await cat.delete(); } catch { }
          await new Promise(r => setTimeout(r, 350));
        }
        // Remover cargos
        for (const [, role] of guild.roles.cache.filter(r =>
          r.id !== guild.id && !r.managed && r.position < (guild.members.me?.roles.highest.position ?? 999)
        )) {
          try { await role.delete(); } catch { }
          await new Promise(r => setTimeout(r, 200));
        }

        // Criar cargos
        for (const roleData of [...plan.roles].reverse()) {
          try {
            await guild.roles.create({
              name: roleData.name,
              color: roleData.color,
              hoist: roleData.hoist,
              permissions: roleData.permissions,
              mentionable: roleData.mentionable,
            });
          } catch { }
          await new Promise(r => setTimeout(r, 300));
        }

        // Criar categorias e canais
        let totalChannels = 0;
        for (const catData of plan.categories) {
          let category: CategoryChannel | undefined;
          try {
            category = await guild.channels.create({
              name: catData.name,
              type: ChannelType.GuildCategory,
            }) as CategoryChannel;
          } catch { continue; }

          for (const chData of catData.channels) {
            try {
              const permOverwrites = chData.viewableByEveryone
                ? []
                : [{ id: guild.roles.everyone, deny: ["ViewChannel" as const] }];

              if (chData.type === "voice") {
                await guild.channels.create({
                  name: chData.name,
                  type: ChannelType.GuildVoice,
                  parent: category.id,
                  permissionOverwrites: permOverwrites,
                });
              } else {
                await guild.channels.create({
                  name: chData.name,
                  type: ChannelType.GuildText,
                  parent: category.id,
                  topic: chData.topic,
                  permissionOverwrites: permOverwrites,
                });
              }
              totalChannels++;
            } catch { }
            await new Promise(r => setTimeout(r, 400));
          }
        }

        await incrementDailyUsage(interaction.user.id);

        const finalEmbed = new EmbedBuilder()
          .setColor(COLORS.SUCCESS)
          .setTitle(`${EMOJIS.purple_5} SERVIDOR CRIADO COM SUCESSO! 🚀`)
          .setDescription(
            `> ${EMOJIS.Builder} *Gerado com inteligência artificial do Wagner!*\n\n` +
            `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
            `${EMOJIS.purple_5} **Servidor recriado baseado em:** *${plan.theme}*\n\n` +
            `> ${plan.summary}`
          )
          .addFields(
            { name: `${EMOJIS.Builder} Tema`, value: `**${plan.theme}**`, inline: true },
            { name: `${EMOJIS.chat} Canais`, value: `**${totalChannels}**`, inline: true },
            { name: `${EMOJIS.mod_purple} Cargos`, value: `**${plan.roles.length}**`, inline: true },
            { name: `${EMOJIS.channels} Categorias`, value: `**${plan.categories.length}**`, inline: true },
            { name: `${EMOJIS.Level_Perks} IA`, value: premium ? "**✨ Premium**" : "**⚡ Padrão**", inline: true },
            { name: `${EMOJIS.ping} Status`, value: "🟢 **Concluído**", inline: true },
          )
          .setFooter({ text: `${FOOTER_TEXT} • Wagner AI v4.0 — O futuro dos servidores` })
          .setTimestamp();

        await interaction.editReply({ embeds: [finalEmbed], components: [] });
      } catch (err) {
        await interaction.editReply({
          embeds: [errorEmbed("Erro na Criação", `Verifique se o bot tem permissão de **Administrador**.\n\`${err}\``)],
          components: [],
        });
      }
    });

    collector.on("end", (_, reason) => {
      if (reason === "time") {
        interaction.editReply({ components: [] }).catch(() => {});
      }
    });
  },
};

export const criarCategoriaCommand = {
  data: new SlashCommandBuilder()
    .setName("criar_categoria")
    .setDescription("Criar uma nova categoria no servidor")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption(o => o.setName("nome").setDescription("Nome da categoria").setRequired(true))
    .addBooleanOption(o => o.setName("privada").setDescription("Categoria privada?").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const name = interaction.options.getString("nome", true);
    const isPrivate = interaction.options.getBoolean("privada") ?? false;
    const permOverwrites = isPrivate ? [{ id: interaction.guild!.roles.everyone, deny: ["ViewChannel" as const] }] : [];
    const category = await interaction.guild!.channels.create({ name: `━━━ ${name.toUpperCase()}`, type: ChannelType.GuildCategory, permissionOverwrites: permOverwrites });
    await interaction.reply({ embeds: [successEmbed("Categoria Criada", `${EMOJIS.channels} **${category.name}** criada!\n${isPrivate ? "🔒 **Privada**" : "🔓 **Pública**"}`)] });
  },
};

export const criarCanalTextoCommand = {
  data: new SlashCommandBuilder()
    .setName("criar_canal_texto")
    .setDescription("Criar um novo canal de texto")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption(o => o.setName("nome").setDescription("Nome do canal").setRequired(true))
    .addStringOption(o => o.setName("topico").setDescription("Tópico").setRequired(false))
    .addChannelOption(o => o.setName("categoria").setDescription("Categoria").setRequired(false))
    .addBooleanOption(o => o.setName("privado").setDescription("Canal privado?").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const name = interaction.options.getString("nome", true).toLowerCase().replace(/\s+/g, "-");
    const topic = interaction.options.getString("topico") ?? undefined;
    const category = interaction.options.getChannel("categoria") as CategoryChannel | null;
    const isPrivate = interaction.options.getBoolean("privado") ?? false;
    const permOverwrites = isPrivate ? [{ id: interaction.guild!.roles.everyone, deny: ["ViewChannel" as const] }] : [];
    const ch = await interaction.guild!.channels.create({ name: `💬・${name}`, type: ChannelType.GuildText, topic, parent: category?.id, permissionOverwrites: permOverwrites });
    await interaction.reply({ embeds: [successEmbed("Canal Criado", `${EMOJIS.chat} <#${ch.id}> criado!`)] });
  },
};

export const criarCanalVozCommand = {
  data: new SlashCommandBuilder()
    .setName("criar_canal_voz")
    .setDescription("Criar um novo canal de voz")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addStringOption(o => o.setName("nome").setDescription("Nome do canal").setRequired(true))
    .addChannelOption(o => o.setName("categoria").setDescription("Categoria").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const name = interaction.options.getString("nome", true);
    const category = interaction.options.getChannel("categoria") as CategoryChannel | null;
    const ch = await interaction.guild!.channels.create({ name: `🔊 ${name}`, type: ChannelType.GuildVoice, parent: category?.id });
    await interaction.reply({ embeds: [successEmbed("Canal de Voz Criado", `${EMOJIS.channels} **${ch.name}** criado!`)] });
  },
};

// ─── /criar_cargos prompt: ────────────────────────────────────────────────────
export const criarCargosCommand = {
  data: new SlashCommandBuilder()
    .setName("criar_cargos")
    .setDescription("Criar um ou varios cargos a partir de um prompt ou lista")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addStringOption(o =>
      o.setName("prompt")
        .setDescription("Liste os cargos (ex: Fundador, Admin, Mod, Membro) ou descreva (ex: cargos para valorant)")
        .setRequired(true)
    ),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    await interaction.deferReply();
    const prompt = interaction.options.getString("prompt", true);
    const guild = interaction.guild!;

    // Paleta de cores
    const PALETTE = [0xFFD100, 0xFF4500, 0x7B2CBF, 0x5A189A, 0xFF6B00, 0xE91E63, 0x4CAF50, 0x00BCD4, 0xFF9800, 0x607D8B];

    let roleNames: string[] = [];

    // Detectar lista separada por vírgulas ou pipes
    if (/[,|;]/.test(prompt)) {
      roleNames = prompt.split(/[,|;]/).map(r => r.trim()).filter(r => r.length > 0 && r.length <= 100);
    }
    // Detectar lista separada por "e" ou "/"
    else if (/ e |\//.test(prompt)) {
      roleNames = prompt.split(/ e |\//).map(r => r.trim()).filter(r => r.length > 0);
    }
    // Detectar lista de palavras individuais que parecem nomes de cargos
    else if (/\b(dono|owner|fundador|admin|mod|membro|novato|vip|parceiro|dev|staff|helper|trial|tier)\b/i.test(prompt)) {
      roleNames = prompt
        .split(/\s+/)
        .filter(w => /^[A-ZÀ-Úa-zà-ú0-9\-\_\.]+$/.test(w) && w.length > 2)
        .slice(0, 10);
    }
    // Gerar cargos baseados no tema
    else {
      const p = prompt.toLowerCase();
      if (/valorant|valo/i.test(p)) roleNames = ["👑 Dono", "⚡ Co-Dono", "🛡️ Admin", "🔨 Moderador", "🏆 Imortal", "🎯 Diamante", "🌟 Membro", "🔰 Novato"];
      else if (/minecraft|mine/i.test(p)) roleNames = ["👑 Dono", "⚡ Co-Dono", "🛡️ Admin", "🔨 Moderador", "💎 Diamond", "⛏️ Miner", "🌟 Membro", "🔰 Novato"];
      else if (/empresa|corporat/i.test(p)) roleNames = ["👔 CEO", "💼 Diretor", "🏢 Gerente", "🛡️ Supervisor", "⭐ Sênior", "💻 Colaborador", "🎓 Trainee", "👤 Visitante"];
      else if (/escola|faculdade/i.test(p)) roleNames = ["🎓 Diretor", "👨‍💼 Coordenador", "📚 Professor", "🌟 Monitor", "📖 Aluno", "🔰 Calouro"];
      else if (/rpg|roleplay/i.test(p)) roleNames = ["👑 Mestre", "🧙 Narrador", "🛡️ Admin", "🏅 Veterano", "⚔️ Aventureiro", "🔰 Novato"];
      else roleNames = ["👑 Dono", "⚡ Co-Dono", "🛡️ Admin", "🔨 Moderador", "⭐ Veterano", "🌟 Membro", "💎 Premium", "🔰 Novato"];
    }

    if (!roleNames.length) {
      await interaction.editReply({ embeds: [errorEmbed("Erro", "Não consegui identificar os cargos. Tente: `Fundador, Admin, Mod, Membro`")] });
      return;
    }

    // Limitar a 15 cargos
    roleNames = roleNames.slice(0, 15);

    const created: string[] = [];
    const failed: string[] = [];

    for (let i = 0; i < roleNames.length; i++) {
      const name = roleNames[i].trim();
      if (!name) continue;
      try {
        const role = await guild.roles.create({
          name,
          color: PALETTE[i % PALETTE.length],
          hoist: i < 6,
        });
        created.push(`<@&${role.id}>`);
      } catch {
        failed.push(`\`${name}\``);
      }
      await new Promise(r => setTimeout(r, 300));
    }

    const embed = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setTitle(`${EMOJIS.mod_purple} CARGOS CRIADOS!`)
      .setDescription(
        `> ${EMOJIS.Builder} **${created.length}** cargo(s) criado(s) com sucesso!\n\n` +
        `${EMOJIS.purple_5} **Prompt usado:** *"${prompt.substring(0, 80)}"*`
      )
      .addFields(
        {
          name: `${EMOJIS.purple_5} Cargos Criados (${created.length})`,
          value: created.join(" • ") || "Nenhum",
          inline: false,
        },
        ...(failed.length ? [{
          name: `❌ Falhas (${failed.length})`,
          value: failed.join(", "),
          inline: false,
        }] : []),
      )
      .setFooter({ text: FOOTER_TEXT })
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  },
};

export const editarCanalCommand = {
  data: new SlashCommandBuilder()
    .setName("editar_canal")
    .setDescription("Editar nome e topico de um canal")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addChannelOption(o => o.setName("canal").setDescription("Canal").setRequired(true))
    .addStringOption(o => o.setName("nome").setDescription("Novo nome").setRequired(false))
    .addStringOption(o => o.setName("topico").setDescription("Novo tópico").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const channel = interaction.options.getChannel("canal", true) as TextChannel;
    const nome = interaction.options.getString("nome");
    const topico = interaction.options.getString("topico");
    if (nome) await channel.setName(nome);
    if (topico) await channel.setTopic(topico);
    await interaction.reply({ embeds: [successEmbed("Canal Editado", `${EMOJIS.chat} <#${channel.id}> atualizado!`)] });
  },
};

export const editarCargoCommand = {
  data: new SlashCommandBuilder()
    .setName("editar_cargo")
    .setDescription("Editar nome e cor de um cargo")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addRoleOption(o => o.setName("cargo").setDescription("Cargo a editar").setRequired(true))
    .addStringOption(o => o.setName("nome").setDescription("Novo nome").setRequired(false))
    .addStringOption(o => o.setName("cor").setDescription("Nova cor hex (ex: #FF0000)").setRequired(false)),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const role = interaction.options.getRole("cargo", true) as import("discord.js").Role;
    const nome = interaction.options.getString("nome");
    const cor = interaction.options.getString("cor");
    if (nome) await role.setName(nome);
    if (cor) await role.setColor(parseInt(cor.replace("#", ""), 16));
    await interaction.reply({ embeds: [successEmbed("Cargo Editado", `${EMOJIS.mod_purple} <@&${role.id}> atualizado!`)] });
  },
};

export const apagarEstruturaCommand = {
  data: new SlashCommandBuilder()
    .setName("apagar_estrutura")
    .setDescription("Apagar toda a estrutura de canais e categorias")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId("confirm_delete").setLabel("✅ Confirmar Exclusão").setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId("cancel_delete").setLabel("❌ Cancelar").setStyle(ButtonStyle.Secondary),
    );

    const reply = await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle(`${EMOJIS.FK_warning} ATENÇÃO — EXCLUSÃO TOTAL`)
        .setDescription(`> **IRREVERSÍVEL!** Apaga TODOS os canais e categorias.\n\nTem certeza?`)
        .setFooter({ text: FOOTER_TEXT })
        .setTimestamp()],
      components: [row],
      fetchReply: true,
    });

    const collector = reply.createMessageComponentCollector({ componentType: ComponentType.Button, filter: i => i.user.id === interaction.user.id, time: 30000 });
    collector.on("collect", async (btn) => {
      collector.stop();
      if (btn.customId === "cancel_delete") { await btn.update({ embeds: [infoEmbed("Cancelado", "Operação cancelada.")], components: [] }); return; }
      await btn.update({ embeds: [infoEmbed("Apagando...", `${EMOJIS.setting} Removendo...`)], components: [] });
      const guild = interaction.guild!;
      for (const [, ch] of guild.channels.cache) { try { await ch.delete(); } catch { } await new Promise(r => setTimeout(r, 300)); }
      await interaction.editReply({ embeds: [successEmbed("Estrutura Apagada", `${EMOJIS.purple_5} Use \`/criar_servidor\` para recriar!`)] });
    });
  },
};

export const modeloRpCommand = {
  data: new SlashCommandBuilder()
    .setName("modelo_rp")
    .setDescription("Ver a estrutura do modelo Roleplay Medieval"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const plan = generateServerPlan("roleplay RPG aventura fantasia medieval", false);
    await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(COLORS.PRIMARY)
        .setTitle(`${EMOJIS.Builder} MODELO ROLEPLAY — ${plan.theme}`)
        .setDescription(
          `> Use \`/criar_servidor prompt: roleplay medieval\` para criar!\n\n` +
          plan.categories.map(c => `${EMOJIS.purple_5} **${c.name}** — ${c.channels.length} canais`).join("\n")
        )
        .setFooter({ text: FOOTER_TEXT })
        .setTimestamp()],
    });
  },
};

export const modeloComunidadeCommand = {
  data: new SlashCommandBuilder()
    .setName("modelo_comunidade")
    .setDescription("Ver a estrutura do modelo Comunidade Social"),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const plan = generateServerPlan("comunidade social amigos geral", false);
    await interaction.reply({
      embeds: [new EmbedBuilder()
        .setColor(COLORS.PRIMARY)
        .setTitle(`${EMOJIS.Builder} MODELO COMUNIDADE — ${plan.theme}`)
        .setDescription(
          `> Use \`/criar_servidor prompt: comunidade social\` para criar!\n\n` +
          plan.categories.map(c => `${EMOJIS.purple_5} **${c.name}** — ${c.channels.length} canais`).join("\n")
        )
        .setFooter({ text: FOOTER_TEXT })
        .setTimestamp()],
    });
  },
};
