/** Messages d’erreur lisibles pour l’utilisateur (pas de stack Java). */

export function formatUserFacingError(err: unknown, context: 'chat' | 'mic' | 'dictation' = 'chat'): string {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    /unknownhost|unable to resolve|network request failed|failed to fetch|enotfound|econnrefused|timed out|timeout|offline/i.test(
      lower,
    )
  ) {
    return [
      '**Connexion impossible**',
      '',
      'Je n’arrive pas à joindre le serveur IA (réseau ou DNS).',
      '',
      'Vérifie :',
      '- le Wi‑Fi / données mobiles',
      '- que l’émulateur a bien Internet',
      '- que `api.mistral.ai` n’est pas bloqué',
      '',
      'Réessaie dans un instant — ou reformule ta question.',
    ].join('\n');
  }

  if (/http 401|unauthorized|invalid.*api.?key|incorrect api key/i.test(lower)) {
    return [
      '**Clé API invalide**',
      '',
      'Ta clé Mistral semble incorrecte ou expirée.',
      'Vérifie `EXPO_PUBLIC_VANACK_LLM_API_KEY` dans `.env.local`, puis redémarre Expo.',
    ].join('\n');
  }

  if (/http 429|rate limit|too many requests/i.test(lower)) {
    return [
      '**Limite atteinte**',
      '',
      'Trop de requêtes pour le moment. Attends quelques secondes puis réessaie.',
    ].join('\n');
  }

  if (/permission.*micro|microphone/i.test(lower)) {
    return [
      '**Micro refusé**',
      '',
      'Autorise le micro dans les réglages de l’app, puis réessaie.',
    ].join('\n');
  }

  const title =
    context === 'mic'
      ? '**Micro**'
      : context === 'dictation'
        ? '**Dictée**'
        : '**Oups**';

  // Tronquer le détail technique
  const short = raw.replace(/^Erreur\s*:\s*/i, '').slice(0, 160);
  return `${title}\n\nQuelque chose s’est mal passé.\n\n_${short}_`;
}
