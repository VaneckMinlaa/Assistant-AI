/**
 * Nettoie le texte assistant avant affichage :
 * enlève # titres bruts, règles ---, markdown cassé, caractères invisibles.
 */
export function sanitizeAssistantText(raw: string): string {
  let t = String(raw ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '');

  // Titres markdown → gras sans #
  t = t.replace(/^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/gm, '**$1**');
  // #collé au mot
  t = t.replace(/^\s{0,3}#{1,6}([^\s#].*)$/gm, '**$1**');

  // Lignes de séparation
  t = t.replace(/^\s*([-*_=~]){3,}\s*$/gm, '');

  // Listes markdown exotiques
  t = t.replace(/^\s*[\u2022\u25CF\u25A0]\s+/gm, '- ');

  // Liens [texte](url) → texte
  t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1');

  // Images ![alt](url) → rien
  t = t.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '');

  // Gras / italique mal fermés : *seul*
  t = t.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1$2');

  // Enlever ```lang sur la même ligne que le contenu court
  t = t.replace(/```[\w+-]*\n?/g, '\n').replace(/\n?```/g, '\n');

  // Emojis décoratifs en début de chaque ligne trop répétés — on laisse les emojis normaux

  // Espaces / lignes vides excessifs
  t = t.replace(/[ \t]+\n/g, '\n');
  t = t.replace(/\n{3,}/g, '\n\n');

  // Tout # restant en début de ligne (débris)
  t = t.replace(/^\s*#+\s*/gm, '');

  return t.trim();
}

/** Tronque poliment si le modèle part trop long. */
export function clampAssistantReply(text: string, maxChars = 900): string {
  const t = text.trim();
  if (t.length <= maxChars) return t;
  const cut = t.slice(0, maxChars);
  const lastStop = Math.max(
    cut.lastIndexOf('. '),
    cut.lastIndexOf('! '),
    cut.lastIndexOf('? '),
    cut.lastIndexOf('\n'),
  );
  const soft = lastStop > maxChars * 0.5 ? cut.slice(0, lastStop + 1) : cut;
  return `${soft.trim()}…`;
}
