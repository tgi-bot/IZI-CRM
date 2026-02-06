import type { IntlShape } from 'react-intl';

export function isFileAccepted(file: File, acceptValue: string): boolean {
  const acceptStr = acceptValue.trim();

  if (!acceptStr) return true;

  const tokens = acceptStr
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  if (tokens.length === 0) return true;

  const fileType = (file.type || '').toLowerCase();
  const fileName = (file.name || '').toLowerCase();

  const matchesToken = (token: string) => {
    if (token.startsWith('.')) {
      return fileName.endsWith(token);
    }

    if (token.endsWith('/*')) {
      const major = token.slice(0, -2);

      return fileType.startsWith(`${major}/`);
    }

    if (token.includes('/')) {
      return fileType === token;
    }

    return false;
  };

  return tokens.some(matchesToken);
}

export function getFormatsText(params: {
  intl: IntlShape;
  accept: string;
  acceptedFormatsText?: string;
}): string {
  if (params.acceptedFormatsText) return params.acceptedFormatsText;

  if (params.accept === 'image/*') {
    return params.intl.formatMessage({ id: 'photoUpload.formatsDefault' });
  }

  const formats: string[] = [];

  if (params.accept.includes('svg')) formats.push('SVG');
  if (params.accept.includes('png')) formats.push('PNG');
  if (params.accept.includes('jpeg') || params.accept.includes('jpg')) formats.push('JPG');
  if (params.accept.includes('webp')) formats.push('WebP');
  if (params.accept.includes('gif')) formats.push('GIF');

  if (formats.length > 0) {
    return `${formats.join(', ')} ${params.intl.formatMessage({ id: 'photoUpload.formatsUpTo' })}`;
  }

  return params.intl.formatMessage({ id: 'photoUpload.imagesUpTo' });
}
