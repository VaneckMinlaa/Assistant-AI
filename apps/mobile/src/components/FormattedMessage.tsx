import React, { useMemo } from 'react';
import { Text, View, StyleSheet, type TextStyle, type StyleProp } from 'react-native';
import { sanitizeAssistantText } from '../agent/sanitizeMessage';

type Props = {
  content: string;
  color: string;
  mutedColor?: string;
  accentColor?: string;
  baseStyle?: StyleProp<TextStyle>;
};

type Block =
  | { type: 'heading'; text: string }
  | { type: 'bullet'; text: string }
  | { type: 'numbered'; n: string; text: string }
  | { type: 'quote'; text: string }
  | { type: 'code'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'blank' };

function cleanInlineDebris(text: string): string {
  return text
    .replace(/^\s*#{1,6}\s*/, '')
    .replace(/\s*#{1,6}\s*$/, '')
    .replace(/_{2,}/g, '')
    .replace(/~{2,}/g, '')
    .replace(/`{3,}/g, '')
    .trim();
}

/** Découpe le markdown léger en blocs. */
export function parseBlocks(raw: string): Block[] {
  const lines = sanitizeAssistantText(raw).split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      blocks.push({ type: 'blank' });
      i += 1;
      continue;
    }

    // Ancien format code déjà partiellement nettoyé — blocs indentés 4 espaces
    if (/^ {4,}\S/.test(line) || /^\t\S/.test(line)) {
      const body: string[] = [];
      while (
        i < lines.length &&
        (lines[i].startsWith('    ') || lines[i].startsWith('\t') || !lines[i].trim())
      ) {
        if (lines[i].trim()) body.push(lines[i].replace(/^( {4}|\t)/, ''));
        i += 1;
      }
      if (body.length) {
        blocks.push({ type: 'code', text: body.join('\n') });
        continue;
      }
    }

    const boldHeading = /^\*\*(.+?)\*\*\s*$/.exec(line.trim());
    if (boldHeading && boldHeading[1].length < 80 && !boldHeading[1].includes('. ')) {
      blocks.push({ type: 'heading', text: cleanInlineDebris(boldHeading[1]) });
      i += 1;
      continue;
    }

    const bullet = /^\s*[-*•]\s+(.+)$/.exec(line);
    if (bullet) {
      blocks.push({ type: 'bullet', text: cleanInlineDebris(bullet[1]) });
      i += 1;
      continue;
    }

    const numbered = /^\s*(\d+)[.)]\s+(.+)$/.exec(line);
    if (numbered) {
      blocks.push({
        type: 'numbered',
        n: numbered[1],
        text: cleanInlineDebris(numbered[2]),
      });
      i += 1;
      continue;
    }

    const quote = /^\s*>\s?(.*)$/.exec(line);
    if (quote) {
      blocks.push({ type: 'quote', text: cleanInlineDebris(quote[1]) });
      i += 1;
      continue;
    }

    blocks.push({ type: 'paragraph', text: cleanInlineDebris(line) });
    i += 1;
  }

  // Fusionner blanks multiples
  return blocks.filter((b, idx, arr) => {
    if (b.type !== 'blank') return true;
    return idx === 0 || arr[idx - 1].type !== 'blank';
  });
}

function tokenizeInline(text: string): { t: string; style?: TextStyle }[] {
  const tokens: { t: string; style?: TextStyle }[] = [];
  const re = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) tokens.push({ t: text.slice(last, m.index) });
    const raw = m[0];
    if (raw.startsWith('**') || raw.startsWith('__')) {
      tokens.push({
        t: raw.slice(2, -2),
        style: { fontWeight: '700' },
      });
    } else if (raw.startsWith('`')) {
      tokens.push({
        t: raw.slice(1, -1),
        style: {
          fontFamily: 'monospace',
          backgroundColor: 'rgba(255,255,255,0.08)',
        },
      });
    }
    last = m.index + raw.length;
  }
  if (last < text.length) tokens.push({ t: text.slice(last) });
  if (!tokens.length) tokens.push({ t: text });

  // Nettoyer * orphelins restants (sans lookbehind — Hermes)
  return tokens.map((tok) => ({
    ...tok,
    t: tok.t.replace(/\*/g, ''),
  }));
}

function InlineText({
  text,
  color,
  accentColor,
  baseStyle,
}: {
  text: string;
  color: string;
  accentColor: string;
  baseStyle?: StyleProp<TextStyle>;
}) {
  const parts = useMemo(() => tokenizeInline(text), [text]);

  return (
    <Text style={[{ color }, baseStyle]}>
      {parts.map((p, idx) => (
        <Text
          key={idx}
          style={[
            p.style,
            p.style?.fontFamily === 'monospace' ? { color: accentColor } : null,
          ]}
        >
          {p.t}
        </Text>
      ))}
    </Text>
  );
}

export function FormattedMessage({
  content,
  color,
  mutedColor = '#8AA0A8',
  accentColor = '#7DD3EA',
  baseStyle,
}: Props) {
  const blocks = useMemo(() => parseBlocks(content), [content]);

  return (
    <View style={styles.wrap}>
      {blocks.map((b, i) => {
        if (b.type === 'blank') {
          return <View key={i} style={styles.blank} />;
        }

        if (b.type === 'code') {
          return (
            <View key={i} style={styles.codeBox}>
              <Text style={[styles.codeText, { color: accentColor }]}>
                {b.text || ' '}
              </Text>
            </View>
          );
        }

        if (b.type === 'heading') {
          return (
            <View key={i} style={[styles.block, i > 0 && styles.afterGap]}>
              <InlineText
                text={b.text}
                color={color}
                accentColor={accentColor}
                baseStyle={[
                  baseStyle,
                  { fontSize: 15, fontWeight: '700', lineHeight: 22 },
                ]}
              />
            </View>
          );
        }

        if (b.type === 'bullet') {
          return (
            <View key={i} style={styles.listRow}>
              <Text style={[styles.bullet, { color: accentColor }]}>•</Text>
              <View style={styles.listBody}>
                <InlineText
                  text={b.text}
                  color={color}
                  accentColor={accentColor}
                  baseStyle={baseStyle}
                />
              </View>
            </View>
          );
        }

        if (b.type === 'numbered') {
          return (
            <View key={i} style={styles.listRow}>
              <Text style={[styles.num, { color: mutedColor }]}>{b.n}.</Text>
              <View style={styles.listBody}>
                <InlineText
                  text={b.text}
                  color={color}
                  accentColor={accentColor}
                  baseStyle={baseStyle}
                />
              </View>
            </View>
          );
        }

        if (b.type === 'quote') {
          return (
            <View
              key={i}
              style={[styles.quote, { borderLeftColor: accentColor }]}
            >
              <InlineText
                text={b.text}
                color={mutedColor}
                accentColor={accentColor}
                baseStyle={[baseStyle, { fontStyle: 'italic' }]}
              />
            </View>
          );
        }

        return (
          <View key={i} style={styles.block}>
            <InlineText
              text={b.text}
              color={color}
              accentColor={accentColor}
              baseStyle={baseStyle}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 2 },
  blank: { height: 6 },
  block: { marginBottom: 2 },
  afterGap: { marginTop: 6 },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
    paddingRight: 4,
  },
  bullet: {
    width: 16,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
  },
  num: {
    width: 22,
    fontSize: 13,
    lineHeight: 22,
  },
  listBody: { flex: 1 },
  quote: {
    borderLeftWidth: 3,
    paddingLeft: 10,
    marginVertical: 4,
  },
  codeBox: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 12,
    lineHeight: 18,
  },
});
