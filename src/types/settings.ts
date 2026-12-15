export type AppLanguage = 'ar' | 'ku' | 'en';
export type AppThemeMode = 'light' | 'dark';
export type AppIconPreset = 'book' | 'graduation' | 'layers' | 'feather' | 'sparkles';

export const APP_VERSION = 'v1.0.0';

export interface AppAccentPreset {
  id: string;
  labelAr: string;
  labelKu: string;
  labelEn: string;
  primary: string;
  hover: string;
  textLight: string;
  textDark: string;
}

export interface BaseTintPreset {
  id: string;
  labelAr: string;
  labelKu: string;
  labelEn: string;
  tintHex: string;
  isNeutral?: boolean;
}

export interface AppPreferences {
  theme: AppThemeMode;
  language: AppLanguage;
  baseTintId: string;
  customBaseTintHex: string;
  accentId: string;
  customAccentHex: string;
}

export interface AnnouncementConfig {
  enabled: boolean;
  title: string;
  message: string;
  imageDataUrl: string;
  linkUrl: string;
  linkLabel: string;
  accentHex: string;
  updatedAt: number;
}

export interface GlobalSiteConfig {
  configVersion: number;
  defaultTheme: AppThemeMode;
  defaultLanguage: AppLanguage;
  defaultBaseTintId: string;
  defaultCustomBaseTintHex: string;
  defaultAccentId: string;
  defaultCustomAccentHex: string;
  welcomeGreeting: string;
  welcomeSubtitle: string;
  welcomeDescription: string;
  welcomeImageDataUrl: string;
  appIconType: 'preset' | 'custom';
  appIconPreset: AppIconPreset;
  appIconCustomDataUrl: string;
  announcement: AnnouncementConfig;
}

export const BASE_TINT_PRESETS: BaseTintPreset[] = [
  {
    id: 'neutral',
    labelAr: 'رمادي قياسي',
    labelKu: 'سادە و ئاسایی',
    labelEn: 'Neutral Slate',
    tintHex: '#64748b',
    isNeutral: true,
  },
  {
    id: 'crimson_tint',
    labelAr: 'مائل للأحمر',
    labelKu: 'مەیلی سوور',
    labelEn: 'Crimson Tint',
    tintHex: '#dc2626',
  },
  {
    id: 'navy_tint',
    labelAr: 'مائل للأزرق',
    labelKu: 'مەیلی شین',
    labelEn: 'Sapphire Tint',
    tintHex: '#2563eb',
  },
  {
    id: 'emerald_tint',
    labelAr: 'مائل للأخضر',
    labelKu: 'مەیلی سەوز',
    labelEn: 'Emerald Tint',
    tintHex: '#059669',
  },
  {
    id: 'violet_tint',
    labelAr: 'مائل للبنفسجي',
    labelKu: 'مەیلی وەنەوشەیی',
    labelEn: 'Violet Tint',
    tintHex: '#7c3aed',
  },
  {
    id: 'amber_tint',
    labelAr: 'مائل للذهبي',
    labelKu: 'مەیلی زێڕین',
    labelEn: 'Warm Amber',
    tintHex: '#d97706',
  },
];

export const APP_ACCENT_PRESETS: AppAccentPreset[] = [
  {
    id: 'royal_blue',
    labelAr: 'أزرق ملكي',
    labelKu: 'شینی شاهانە',
    labelEn: 'Royal Blue',
    primary: '#1e40af',
    hover: '#1e3a8a',
    textLight: '#1e40af',
    textDark: '#60a5fa',
  },
  {
    id: 'emerald',
    labelAr: 'زمردي',
    labelKu: 'سەوزی زمردی',
    labelEn: 'Emerald',
    primary: '#047857',
    hover: '#065f46',
    textLight: '#047857',
    textDark: '#34d399',
  },
  {
    id: 'crimson',
    labelAr: 'عنابي',
    labelKu: 'سووری قووڵ',
    labelEn: 'Crimson',
    primary: '#9f1239',
    hover: '#881337',
    textLight: '#9f1239',
    textDark: '#fb7185',
  },
  {
    id: 'indigo',
    labelAr: 'نيلي',
    labelKu: 'نیلی',
    labelEn: 'Indigo',
    primary: '#4338ca',
    hover: '#3730a3',
    textLight: '#4338ca',
    textDark: '#818cf8',
  },
  {
    id: 'teal',
    labelAr: 'فيروزي',
    labelKu: 'شینی سەوزباو',
    labelEn: 'Teal',
    primary: '#0f766e',
    hover: '#115e59',
    textLight: '#0f766e',
    textDark: '#2dd4bf',
  },
  {
    id: 'amber',
    labelAr: 'كهرماني',
    labelKu: 'زێڕینی تۆخ',
    labelEn: 'Amber',
    primary: '#b45309',
    hover: '#92400e',
    textLight: '#b45309',
    textDark: '#fbbf24',
  },
];

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  theme: 'light',
  language: 'ar',
  baseTintId: 'neutral',
  customBaseTintHex: '#dc2626',
  accentId: 'royal_blue',
  customAccentHex: '#1e40af',
};

export const DEFAULT_GLOBAL_SITE_CONFIG: GlobalSiteConfig = {
  configVersion: 1,
  defaultTheme: 'light',
  defaultLanguage: 'ar',
  defaultBaseTintId: 'neutral',
  defaultCustomBaseTintHex: '#dc2626',
  defaultAccentId: 'royal_blue',
  defaultCustomAccentHex: '#1e40af',
  welcomeGreeting: '',
  welcomeSubtitle: '',
  welcomeDescription: '',
  welcomeImageDataUrl: '',
  appIconType: 'preset',
  appIconPreset: 'book',
  appIconCustomDataUrl: '',
  announcement: {
    enabled: false,
    title: '',
    message: '',
    imageDataUrl: '',
    linkUrl: '',
    linkLabel: '',
    accentHex: '#1e40af',
    updatedAt: 0,
  },
};
