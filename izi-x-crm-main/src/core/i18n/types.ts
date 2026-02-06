import { messages } from '../../generated/messages';

export type Locale = 'ru' | 'en' | 'ar';
export type Direction = 'ltr' | 'rtl';
export const SUPPORTED_LANGUAGES: Locale[] = ['ru', 'en', 'ar'];

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace FormatjsIntl {
    interface Message {
      ids: keyof typeof messages.ru;
    }
  }
}
