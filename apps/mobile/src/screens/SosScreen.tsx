import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, Platform, StatusBar } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { Button } from '../components/Button';
import {
  getEmergencyContactsLocal,
  setEmergencyContactsLocal,
} from '../agent/localStore';

type Props = {
  onBack: () => void;
  onTriggerSos: () => void;
};

export function SosScreen({ onBack, onTriggerSos }: Props) {
  const { colors, spacing, typography } = useTheme();
  const initial = getEmergencyContactsLocal();
  const [c1, setC1] = useState(initial[0]?.phone ?? '');
  const [c2, setC2] = useState(initial[1]?.phone ?? '');
  const [c3, setC3] = useState(initial[2]?.phone ?? '');
  const [n1, setN1] = useState(initial[0]?.name ?? 'Contact 1');
  const [n2, setN2] = useState(initial[1]?.name ?? 'Contact 2');
  const [n3, setN3] = useState(initial[2]?.name ?? 'Contact 3');

  const field = (label: string, value: string, onChange: (v: string) => void) => (
    <View style={{ gap: spacing.xs }}>
      <Text style={{ color: colors.textMuted, fontSize: typography.sm.fontSize }}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        style={{
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: 8,
          padding: spacing.sm,
          color: colors.text,
          backgroundColor: colors.bgElevated,
          minHeight: 44,
        }}
      />
    </View>
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{
        padding: spacing.lg,
        paddingTop:
          spacing.lg +
          (Platform.OS === 'android' ? (StatusBar.currentHeight ?? 28) : 12),
        gap: spacing.md,
      }}
    >
      <Text
        style={{
          fontSize: typography['2xl'].fontSize,
          fontWeight: '800',
          color: colors.error,
        }}
      >
        Urgence SOS
      </Text>
      <Text style={{ color: colors.textMuted, lineHeight: 24 }}>
        Configurez jusqu’à 3 contacts. En cas d’urgence, V.A.N.E.C.K. envoie un
        SMS avec un rappel de position (confirmation obligatoire).
      </Text>

      {field('Nom 1', n1, setN1)}
      {field('Téléphone 1', c1, setC1)}
      {field('Nom 2', n2, setN2)}
      {field('Téléphone 2', c2, setC2)}
      {field('Nom 3', n3, setN3)}
      {field('Téléphone 3', c3, setC3)}

      <Button
        label="Enregistrer les contacts"
        onPress={() => {
          setEmergencyContactsLocal(
            [
              { name: n1, phone: c1 },
              { name: n2, phone: c2 },
              { name: n3, phone: c3 },
            ].filter((c) => c.phone.trim()),
          );
        }}
      />
      <Button label="Déclencher SOS" variant="danger" onPress={onTriggerSos} />
      <Button label="Retour" variant="ghost" onPress={onBack} />
    </ScrollView>
  );
}
