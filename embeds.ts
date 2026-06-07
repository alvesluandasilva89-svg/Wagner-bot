import { EmbedBuilder } from "discord.js";
import { COLORS, FOOTER_TEXT, EMOJIS } from "../constants.js";

export function createEmbed(options: {
  title?: string;
  description?: string;
  color?: number;
  fields?: { name: string; value: string; inline?: boolean }[];
  thumbnail?: string;
  image?: string;
  timestamp?: boolean;
}): EmbedBuilder {
  const embed = new EmbedBuilder()
    .setColor(options.color ?? COLORS.PRIMARY)
    .setFooter({ text: FOOTER_TEXT });

  if (options.title) embed.setTitle(options.title);
  if (options.description) embed.setDescription(options.description);
  if (options.fields?.length) embed.addFields(options.fields);
  if (options.thumbnail) embed.setThumbnail(options.thumbnail);
  if (options.image) embed.setImage(options.image);
  if (options.timestamp !== false) embed.setTimestamp();

  return embed;
}

export function successEmbed(title: string, description: string, fields?: { name: string; value: string; inline?: boolean }[]) {
  return createEmbed({
    title: `${EMOJIS.purple_5} ${title}`,
    description,
    color: COLORS.PRIMARY,
    fields,
  });
}

export function errorEmbed(title: string, description: string) {
  return createEmbed({
    title: `❌ ${title}`,
    description,
    color: COLORS.ERROR,
  });
}

export function warningEmbed(title: string, description: string) {
  return createEmbed({
    title: `⚠️ ${title}`,
    description,
    color: COLORS.GOLD,
  });
}

export function modEmbed(action: string, target: string, moderator: string, reason: string, extra?: { name: string; value: string }[]) {
  const fields = [
    { name: `${EMOJIS.mod_purple} Usuário`, value: `<@${target}>`, inline: true },
    { name: `${EMOJIS.shield} Moderador`, value: `<@${moderator}>`, inline: true },
    { name: `${EMOJIS.purple_3} Motivo`, value: reason, inline: false },
    ...(extra ?? []),
  ];
  return createEmbed({
    title: `${EMOJIS.mod_purple} ${action}`,
    color: COLORS.PRIMARY,
    fields,
  });
}

export function infoEmbed(title: string, description: string, fields?: { name: string; value: string; inline?: boolean }[]) {
  return createEmbed({
    title: `${EMOJIS.Purple} ${title}`,
    description,
    color: COLORS.PRIMARY,
    fields,
  });
}
