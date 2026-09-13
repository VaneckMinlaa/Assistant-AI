import React, { useState } from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  type PressableProps,
  ActivityIndicator,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

type Variant = 'primary' | 'accent' | 'ghost' | 'danger';

type Props = PressableProps & {
  label: string;
  variant?: Variant;
  loading?: boolean;
};

export function Button({
  label,
  variant = 'primary',
  loading,
  disabled,
  ...rest
}: Props) {
  const { colors, spacing, typography, radii, touchTarget } = useTheme();
  const [focused, setFocused] = useState(false);

  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'accent'
        ? colors.accent
        : variant === 'danger'
          ? colors.error
          : 'transparent';

  const textColor =
    variant === 'ghost' ? colors.primary : variant === 'accent' ? colors.text : '#FFF';

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: touchTarget,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm,
          borderRadius: radii.sm,
          backgroundColor: bg,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          borderWidth: variant === 'ghost' || focused ? 2 : 0,
          borderColor: focused ? colors.focusRing : colors.primary,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text
          style={{
            color: textColor,
            fontSize: typography.base.fontSize,
            lineHeight: typography.base.lineHeight,
            fontWeight: '600',
            textAlign: 'center',
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
