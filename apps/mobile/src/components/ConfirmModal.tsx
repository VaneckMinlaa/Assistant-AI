import React from 'react';
import { Modal, View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from './Button';

type Props = {
  visible: boolean;
  summary: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmModal({ visible, summary, onConfirm, onCancel }: Props) {
  const { colors, spacing, typography, radii } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View
          style={{
            backgroundColor: colors.bgElevated,
            marginHorizontal: spacing.lg,
            borderRadius: radii.md,
            padding: spacing.lg,
            gap: spacing.md,
            borderWidth: 1,
            borderColor: colors.border,
          }}
        >
          <Text
            style={{
              fontSize: typography.xl.fontSize,
              lineHeight: typography.xl.lineHeight,
              fontWeight: '700',
              color: colors.text,
            }}
          >
            Confirmation requise
          </Text>
          <Text
            style={{
              fontSize: typography.base.fontSize,
              lineHeight: typography.base.lineHeight,
              color: colors.textMuted,
            }}
          >
            {summary}
          </Text>
          <View style={{ gap: spacing.sm }}>
            <Button label="Confirmer" variant="accent" onPress={onConfirm} />
            <Button label="Annuler" variant="ghost" onPress={onCancel} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
  },
});
