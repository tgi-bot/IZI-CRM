/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_GOOGLE_MAPS_API_KEY: string;
  readonly VITE_DEFAULT_LANGUAGE: string;
  readonly VITE_NS1_URL: string;
  readonly VITE_NS2_URL: string;
  readonly VITE_NS3_URL: string;
  readonly VITE_SUPPORT_BOT_URL_RU?: string;
  readonly VITE_SUPPORT_BOT_URL_EN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
