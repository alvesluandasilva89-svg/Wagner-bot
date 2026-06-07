import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  PermissionFlagsBits,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  TextChannel,
  ModalActionRowComponentBuilder,
} from "discord.js";
import { successEmbed, errorEmbed } from "../utils/embeds.js";
import { EMOJIS, COLORS, FOOTER_TEXT } from "../constants.js";

interface FormConfig {
  title: string;
  description: string;
  questions: string[];
  channelId: string | null;
  logChannelId: string | null;
  buttonLabel: string;
  color: number;
  thumbnail: string | null;
  createdBy: string;
}

const formStore = new Map<string, FormConfig>();

function buildPreviewEmbed(cfg: Partial<FormConfig>, page: number): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(cfg.color ?? COLORS.PRIMARY)
    .setTitle(`${EMOJIS.Builder} ${cfg.title ?? "Meu Formulário"}`)
    .setDescription(
      (cfg.description ?? "Preencha o formulário abaixo.") + "\n\n" +
      (cfg.questions?.map((q, i) => `**${i + 1}.** ${q}`).join("\n") ?? "") +
      "\n\n> *Clique no botão para responder!*"
    )
    .setFooter({ text: `${FOOTER_TEXT} • Formulário criado com Wagner` })
    .setTimestamp();

  if (cfg.thumbnail) embed.setThumbnail(cfg.thumbnail);
  return embed;
}

export const formularioCommand = {
  data: new SlashCommandBuilder()
    .setName("formulario")
    .setDescription("Criar um formulario profissional com painel interativo")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    const formKey = `${interaction.guildId}_${interaction.user.id}`;

    let cfg: FormConfig = formStore.get(formKey) ?? {
      title: "Formulário",
      description: "Preencha o formulário.",
      questions: ["Qual é o seu nome?", "Qual é a sua idade?", "Por que quer participar?"],
      channelId: null,
      logChannelId: null,
      buttonLabel: "📝 Responder Formulário",
      color: COLORS.PRIMARY,
      thumbnail: null,
      createdBy: interaction.user.id,
    };
    formStore.set(formKey, cfg);

    const channelText = cfg.channelId ? `<#${cfg.channelId}>` : "❌ Não definido";
    const logText = cfg.logChannelId ? `<#${cfg.logChannelId}>` : "❌ Não definido";

    const panelEmbed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle(`${EMOJIS.Builder} CRIADOR DE FORMULÁRIOS — WAGNER`)
      .setDescription(
        `> ${EMOJIS.Purple} *Configure seu formulário clicando nos botões abaixo.*\n\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
        `${EMOJIS.chat} **Título:** ${cfg.title}\n` +
        `${EMOJIS.purple_3} **Descrição:** ${cfg.description.substring(0, 80)}${cfg.description.length > 80 ? "..." : ""}\n` +
        `${EMOJIS.channels} **Canal de envio:** ${channelText}\n` +
        `${EMOJIS.search} **Canal de logs:** ${logText}\n` +
        `${EMOJIS.Builder} **Perguntas:** ${cfg.questions.length} configurada(s)\n` +
        `${EMOJIS.ping} **Botão:** "${cfg.buttonLabel}"\n\n` +
        `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
        `> ${EMOJIS.purple_4} **Botões azuis = obrigatórios** | Verdes = opcionais\n` +
        `> Configure **Nome**, **Canal** e **Finalizar** para criar o formulário.`
      )
      .setFooter({ text: `${FOOTER_TEXT} • Formulário Preview abaixo` })
      .setTimestamp();

    const previewEmbed = buildPreviewEmbed(cfg, 1);

    const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId("form_title").setLabel("1️⃣ Nome / Título").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("form_desc").setLabel("2️⃣ Descrição").setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId("form_channel").setLabel("3️⃣ Canal de Envio").setStyle(ButtonStyle.Primary),
    );

    const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId("form_logs").setLabel("4️⃣ Canal de Logs").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("form_questions").setLabel("5️⃣ Perguntas").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("form_button").setLabel("6️⃣ Texto do Botão").setStyle(ButtonStyle.Secondary),
    );

    const row3 = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder().setCustomId("form_preview").setLabel("👁️ Pré-visualizar").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("form_finalize").setLabel("✅ FINALIZAR E PUBLICAR").setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId("form_cancel").setLabel("✖ Cancelar").setStyle(ButtonStyle.Danger),
    );

    const reply = await interaction.reply({
      embeds: [panelEmbed, previewEmbed],
      components: [row1, row2, row3],
      fetchReply: true,
    });

    const collector = reply.createMessageComponentCollector({
      componentType: ComponentType.Button,
      filter: i => i.user.id === interaction.user.id,
      time: 600_000,
    });

    collector.on("collect", async (btn) => {
      const key = btn.customId;

      if (key === "form_cancel") {
        collector.stop();
        formStore.delete(formKey);
        await btn.update({
          embeds: [errorEmbed("Cancelado", "Criação do formulário cancelada.")],
          components: [],
        });
        return;
      }

      if (key === "form_preview") {
        await btn.deferUpdate();
        await interaction.editReply({ embeds: [panelEmbed, buildPreviewEmbed(cfg, 1)] });
        return;
      }

      if (key === "form_finalize") {
        collector.stop();

        if (!cfg.channelId) {
          await btn.reply({
            embeds: [errorEmbed("Canal Necessário", `${EMOJIS.aviso} Defina o canal de envio antes de publicar!\n\nClique no botão **3️⃣ Canal de Envio**.`)],
            ephemeral: true,
          });
          collector.resetTimer();
          return;
        }

        const targetChannel = interaction.guild?.channels.cache.get(cfg.channelId) as TextChannel | undefined;
        if (!targetChannel) {
          await btn.reply({ embeds: [errorEmbed("Canal Inválido", "Canal não encontrado.")], ephemeral: true });
          return;
        }

        // Criar o formulário publicado no canal
        const formEmbed = buildPreviewEmbed(cfg, 1);
        const formRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId(`fill_form_${interaction.guildId}`)
            .setLabel(cfg.buttonLabel)
            .setStyle(ButtonStyle.Primary),
        );

        await targetChannel.send({ embeds: [formEmbed], components: [formRow] });

        await btn.update({
          embeds: [successEmbed(
            "Formulário Publicado!",
            `${EMOJIS.purple_5} Formulário **"${cfg.title}"** enviado para <#${cfg.channelId}>!\n\n` +
            `${EMOJIS.purple_4} Membros podem clicar no botão para responder.`
          )],
          components: [],
        });

        formStore.delete(formKey);
        return;
      }

      // Abrir modal para configuração
      let modal: ModalBuilder;

      if (key === "form_title") {
        modal = new ModalBuilder().setCustomId("modal_title").setTitle("Nome do Formulário");
        modal.addComponents(new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
          new TextInputBuilder().setCustomId("inp_title").setLabel("Título do formulário").setStyle(TextInputStyle.Short).setValue(cfg.title).setRequired(true).setMaxLength(100),
        ));
      } else if (key === "form_desc") {
        modal = new ModalBuilder().setCustomId("modal_desc").setTitle("Descrição");
        modal.addComponents(new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
          new TextInputBuilder().setCustomId("inp_desc").setLabel("Descrição do formulário").setStyle(TextInputStyle.Paragraph).setValue(cfg.description).setRequired(true).setMaxLength(500),
        ));
      } else if (key === "form_channel") {
        modal = new ModalBuilder().setCustomId("modal_channel").setTitle("Canal de Envio");
        modal.addComponents(new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
          new TextInputBuilder().setCustomId("inp_channel").setLabel("ID do canal de envio").setStyle(TextInputStyle.Short).setPlaceholder("Ex: 123456789012345678").setRequired(true),
        ));
      } else if (key === "form_logs") {
        modal = new ModalBuilder().setCustomId("modal_logs").setTitle("Canal de Logs");
        modal.addComponents(new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
          new TextInputBuilder().setCustomId("inp_logs").setLabel("ID do canal de logs").setStyle(TextInputStyle.Short).setPlaceholder("Ex: 123456789012345678").setRequired(false),
        ));
      } else if (key === "form_questions") {
        modal = new ModalBuilder().setCustomId("modal_questions").setTitle("Perguntas do Formulário");
        modal.addComponents(
          new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
            new TextInputBuilder().setCustomId("inp_q1").setLabel("Pergunta 1").setStyle(TextInputStyle.Short).setValue(cfg.questions[0] ?? "").setRequired(true),
          ),
          new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
            new TextInputBuilder().setCustomId("inp_q2").setLabel("Pergunta 2").setStyle(TextInputStyle.Short).setValue(cfg.questions[1] ?? "").setRequired(false),
          ),
          new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
            new TextInputBuilder().setCustomId("inp_q3").setLabel("Pergunta 3").setStyle(TextInputStyle.Short).setValue(cfg.questions[2] ?? "").setRequired(false),
          ),
          new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
            new TextInputBuilder().setCustomId("inp_q4").setLabel("Pergunta 4").setStyle(TextInputStyle.Short).setValue(cfg.questions[3] ?? "").setRequired(false),
          ),
          new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
            new TextInputBuilder().setCustomId("inp_q5").setLabel("Pergunta 5").setStyle(TextInputStyle.Short).setValue(cfg.questions[4] ?? "").setRequired(false),
          ),
        );
      } else if (key === "form_button") {
        modal = new ModalBuilder().setCustomId("modal_button").setTitle("Texto do Botão");
        modal.addComponents(new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
          new TextInputBuilder().setCustomId("inp_btn").setLabel("Texto do botão de resposta").setStyle(TextInputStyle.Short).setValue(cfg.buttonLabel).setRequired(true).setMaxLength(80),
        ));
      } else { return; }

      await btn.showModal(modal);

      // Aguardar resposta do modal
      const modalSubmit = await btn.awaitModalSubmit({ time: 120_000, filter: i => i.user.id === interaction.user.id }).catch(() => null);
      if (!modalSubmit) return;
      await modalSubmit.deferUpdate();

      const mid = modalSubmit.customId;

      if (mid === "modal_title") {
        cfg.title = modalSubmit.fields.getTextInputValue("inp_title");
      } else if (mid === "modal_desc") {
        cfg.description = modalSubmit.fields.getTextInputValue("inp_desc");
      } else if (mid === "modal_channel") {
        const channelId = modalSubmit.fields.getTextInputValue("inp_channel").trim().replace(/[<#>]/g, "");
        const ch = interaction.guild?.channels.cache.get(channelId);
        if (ch) cfg.channelId = channelId;
      } else if (mid === "modal_logs") {
        const logId = modalSubmit.fields.getTextInputValue("inp_logs").trim().replace(/[<#>]/g, "");
        if (logId) cfg.logChannelId = logId;
      } else if (mid === "modal_questions") {
        cfg.questions = [
          modalSubmit.fields.getTextInputValue("inp_q1"),
          modalSubmit.fields.getTextInputValue("inp_q2"),
          modalSubmit.fields.getTextInputValue("inp_q3"),
          modalSubmit.fields.getTextInputValue("inp_q4"),
          modalSubmit.fields.getTextInputValue("inp_q5"),
        ].filter(q => q.trim().length > 0);
      } else if (mid === "modal_button") {
        cfg.buttonLabel = modalSubmit.fields.getTextInputValue("inp_btn");
      }

      formStore.set(formKey, cfg);

      const newChannelText = cfg.channelId ? `<#${cfg.channelId}>` : "❌ Não definido";
      const newLogText = cfg.logChannelId ? `<#${cfg.logChannelId}>` : "❌ Não definido";

      const updatedPanel = new EmbedBuilder()
        .setColor(COLORS.PRIMARY)
        .setTitle(`${EMOJIS.Builder} CRIADOR DE FORMULÁRIOS — WAGNER`)
        .setDescription(
          `> ${EMOJIS.Purple} *Configure seu formulário clicando nos botões abaixo.*\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n` +
          `${EMOJIS.chat} **Título:** ${cfg.title}\n` +
          `${EMOJIS.purple_3} **Descrição:** ${cfg.description.substring(0, 80)}...\n` +
          `${EMOJIS.channels} **Canal de envio:** ${newChannelText}\n` +
          `${EMOJIS.search} **Canal de logs:** ${newLogText}\n` +
          `${EMOJIS.Builder} **Perguntas:** ${cfg.questions.length} configurada(s)\n` +
          `${EMOJIS.ping} **Botão:** "${cfg.buttonLabel}"\n\n` +
          `━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n` +
          `> ${EMOJIS.purple_4} **Botões azuis = obrigatórios** | Verdes = opcionais`
        )
        .setFooter({ text: `${FOOTER_TEXT} • Formulário Preview abaixo` })
        .setTimestamp();

      await interaction.editReply({ embeds: [updatedPanel, buildPreviewEmbed(cfg, 1)] });
    });
  },
};

// Handler para respostas de formulários publicados
export async function handleFormResponse(interaction: import("discord.js").ButtonInteraction): Promise<void> {
  const guildId = interaction.guildId!;
  const userId = interaction.user.id;

  const modal = new ModalBuilder()
    .setCustomId(`form_response_${guildId}`)
    .setTitle("📝 Responder Formulário");

  modal.addComponents(
    new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
      new TextInputBuilder().setCustomId("r_q1").setLabel("Resposta 1").setStyle(TextInputStyle.Paragraph).setRequired(true),
    ),
    new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
      new TextInputBuilder().setCustomId("r_q2").setLabel("Resposta 2 (opcional)").setStyle(TextInputStyle.Short).setRequired(false),
    ),
    new ActionRowBuilder<ModalActionRowComponentBuilder>().addComponents(
      new TextInputBuilder().setCustomId("r_q3").setLabel("Resposta 3 (opcional)").setStyle(TextInputStyle.Short).setRequired(false),
    ),
  );

  await interaction.showModal(modal);
}
