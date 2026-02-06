import React from 'react';
import type { FC, ReactNode } from 'react';
import { ConfigProvider } from 'antd';
import { theme as antdTheme } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import enUS from 'antd/locale/en_US';
import arEG from 'antd/locale/ar_EG';
import { useTheme } from './useTheme';
import { useLocale } from '../i18n/LocaleContext';
import type { Locale } from '../i18n/types';

const antdLocaleMap: Record<Locale, typeof ruRU> = {
  ru: ruRU,
  en: enUS,
  ar: arEG,
};

export const AntdConfigProvider: FC<{ children: ReactNode }> = ({ children }) => {
  const { isDarkTheme } = useTheme();
  const { locale, direction } = useLocale();

  const brandColor = '#C7F742';
  const antdLocale = antdLocaleMap[locale] || enUS;

  return (
    <ConfigProvider
      locale={antdLocale}
      direction={direction}
      theme={{
        algorithm: isDarkTheme ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: brandColor,
          borderRadius: 12,
          controlInteractiveSize: 20,
          controlHeight: 40,
          fontSize: 16,
        },
        components: {
          Tree: {
            directoryNodeSelectedBg: 'transparent',
            directoryNodeSelectedColor: 'initial',
            nodeHoverBg: 'transparent',
            nodeSelectedBg: 'transparent',
          },
        },
      }}
    >
      {children}
    </ConfigProvider>
  );
};
