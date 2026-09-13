import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { FormattedMessage } from './FormattedMessage';

type Props = {
  role: 'user' | 'assistant' | 'system';
  content: string;
  meta?: string;
};

export function ChatBubble({ role, content }: Props) {
  const { colors, spacing, typography, radii, isDark } = useTheme();
  const isUser = role === 'user';
  const isError =
    !isUser &&
    (/^\*\*(Connexion impossible|Clé API invalide|Limite atteinte|Micro refusé|Oups|Micro|Dictée|Pas de connexion)/i.test(
      content.trim(),
    ) ||
      /^(Erreur|Micro|Dictée)\s*:/i.test(content.trim()));

  const userBg = colors.chatUser;
  const asstBg = isError
    ? isDark
      ? 'rgba(248, 113, 113, 0.12)'
      : 'rgba(185, 28, 28, 0.08)'
    : colors.chatAssistant;
  const textColor = isError
    ? colors.error
    : isUser
      ? '#FFF'
      : colors.text;
  const muted = isUser ? 'rgba(255,255,255,0.7)' : colors.textMuted;
  const border = isError
    ? isDark
      ? 'rgba(248, 113, 113, 0.35)'
      : 'rgba(185, 28, 28, 0.25)'
    : isUser
      ? colors.accent
      : colors.border;
  const accent = isDark ? colors.accent : colors.primary;

  const baseText = {
    fontSize: typography.sm.fontSize,
    lineHeight: typography.sm.lineHeight + 4,
  };

  return (
    <View
      style={[
        styles.row,
        {
          justifyContent: isUser ? 'flex-end' : 'flex-start',
          marginBottom: spacing.sm,
          paddingHorizontal: spacing.xs,
        },
      ]}
    >
      <View
        style={{
          maxWidth: '92%',
          backgroundColor: isUser ? userBg : asstBg,
          borderRadius: radii.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm + 2,
          borderWidth: 1,
          borderColor: border,
        }}
      >
        {isUser ? (
          <Text style={[{ color: textColor }, baseText]}>{content}</Text>
        ) : (
          <FormattedMessage
            content={content}
            color={textColor}
            mutedColor={muted}
            accentColor={accent}
            baseStyle={baseText}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', width: '100%' },
});
