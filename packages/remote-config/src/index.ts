export type ModelAsset = {
  id: string;
  kind: 'vosk' | 'piper' | 'phi3-gguf' | 'workflow-pack';
  version: string;
  uri: string;
  sha256?: string;
  sizeMb: number;
};

export type RemoteConfigValues = {
  feature_voice: boolean;
  feature_llm: boolean;
  feature_multi_app: boolean;
  vosk_model_uri: string;
  piper_voice_uri: string;
  phi3_model_uri: string;
  workflow_packs_version: number;
  min_app_version: string;
  models: ModelAsset[];
};

export const DEFAULT_REMOTE_CONFIG: RemoteConfigValues = {
  feature_voice: true,
  feature_llm: true,
  feature_multi_app: true,
  vosk_model_uri: 'https://cdn.vaneck.cm/models/vosk-fr-cm-small.zip',
  piper_voice_uri: 'https://cdn.vaneck.cm/models/piper-fr-cm.onnx',
  phi3_model_uri: 'https://cdn.vaneck.cm/models/phi-3-mini-q4.gguf',
  workflow_packs_version: 2,
  min_app_version: '0.2.0',
  models: [
    {
      id: 'vosk-fr-cm-small',
      kind: 'vosk',
      version: '0.22',
      uri: 'https://cdn.vaneck.cm/models/vosk-fr-cm-small.zip',
      sizeMb: 45,
    },
    {
      id: 'piper-fr-cm',
      kind: 'piper',
      version: '1.0.0',
      uri: 'https://cdn.vaneck.cm/models/piper-fr-cm.onnx',
      sizeMb: 60,
    },
    {
      id: 'phi3-mini-q4',
      kind: 'phi3-gguf',
      version: '1.0.0',
      uri: 'https://cdn.vaneck.cm/models/phi-3-mini-q4.gguf',
      sizeMb: 220,
    },
  ],
};

export type ConfigBackend = {
  fetch(): Promise<Partial<RemoteConfigValues>>;
};

/** Firebase Remote Config backend — uses fetch REST when project keys are set. */
export class FirebaseRemoteConfigBackend implements ConfigBackend {
  constructor(
    private options: {
      projectId?: string;
      apiKey?: string;
      /** Optional authenticated download of RC template JSON */
      templateUrl?: string;
    } = {},
  ) {}

  async fetch(): Promise<Partial<RemoteConfigValues>> {
    const url =
      this.options.templateUrl ||
      (this.options.projectId
        ? `https://firebaseremoteconfig.googleapis.com/v1/projects/${this.options.projectId}/remoteConfig`
        : null);
    if (!url || !this.options.apiKey) {
      return {};
    }
    try {
      const res = await fetch(url, {
        headers: { 'x-goog-api-key': this.options.apiKey },
      });
      if (!res.ok) return {};
      const data = (await res.json()) as {
        parameters?: Record<string, { defaultValue?: { value?: string } }>;
      };
      const get = (key: string) =>
        data.parameters?.[key]?.defaultValue?.value;
      return {
        feature_voice: get('feature_voice') !== 'false',
        feature_llm: get('feature_llm') !== 'false',
        feature_multi_app: get('feature_multi_app') !== 'false',
        vosk_model_uri: get('vosk_model_uri'),
        piper_voice_uri: get('piper_voice_uri'),
        phi3_model_uri: get('phi3_model_uri'),
        workflow_packs_version: Number(get('workflow_packs_version') || 2),
        min_app_version: get('min_app_version'),
      };
    } catch {
      return {};
    }
  }
}

export class LocalDefaultsBackend implements ConfigBackend {
  async fetch() {
    return DEFAULT_REMOTE_CONFIG;
  }
}

export class RemoteConfigService {
  private values: RemoteConfigValues = { ...DEFAULT_REMOTE_CONFIG };
  private lastFetchedAt: string | null = null;

  constructor(private backends: ConfigBackend[] = [new LocalDefaultsBackend()]) {}

  get(): RemoteConfigValues {
    return this.values;
  }

  getLastFetchedAt() {
    return this.lastFetchedAt;
  }

  async refresh(): Promise<RemoteConfigValues> {
    let merged: RemoteConfigValues = { ...DEFAULT_REMOTE_CONFIG };
    for (const backend of this.backends) {
      const partial = await backend.fetch();
      merged = {
        ...merged,
        ...Object.fromEntries(
          Object.entries(partial).filter(([, v]) => v !== undefined),
        ),
        models: partial.models ?? merged.models,
      } as RemoteConfigValues;
    }
    this.values = merged;
    this.lastFetchedAt = new Date().toISOString();
    return this.values;
  }

  needsModelUpdate(kind: ModelAsset['kind'], localVersion: string): ModelAsset | null {
    const remote = this.values.models.find((m) => m.kind === kind);
    if (!remote) return null;
    if (remote.version === localVersion) return null;
    return remote;
  }
}

export const defaultRemoteConfig = new RemoteConfigService([
  new FirebaseRemoteConfigBackend({
    projectId: process.env.VANECK_FIREBASE_PROJECT_ID,
    apiKey: process.env.VANECK_FIREBASE_API_KEY,
    templateUrl: process.env.VANECK_RC_TEMPLATE_URL,
  }),
  new LocalDefaultsBackend(),
]);
