import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Tag } from 'antd';
import type { MessageKey } from '@/src/generated/messages';

interface ScreensaverPreviewMonitorProps {
  mediaUrls: string[];
}

const ScreensaverPreviewMonitor: FC<ScreensaverPreviewMonitorProps> = ({ mediaUrls }) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const getCurrentImage = () => {
    return mediaUrls[0] || '';
  };

  const renderMainContent = () => {
    return (
      <div className="flex-1 bg-card">
        {mediaUrls.length > 0 ? (
          <img
            src={getCurrentImage()}
            className="w-full h-full object-cover transition-opacity duration-500"
            alt="screensaver"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center opacity-20 text-center px-4">
            <div className="w-10 h-10 border border-dashed border-border rounded-lg mb-2 mx-auto" />
            <span className="text-[7px] uppercase font-bold tracking-[0.2em] text-muted-foreground">
              {t('screensavers.form.preview.waitingForContent')}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center w-full">
      <div className="relative w-full max-w-[420px]">
        <div className="bg-muted p-2 rounded-t-xl shadow-2xl border border-border">
          <div className="aspect-video bg-card rounded-sm overflow-hidden flex relative border border-border">
            {renderMainContent()}
          </div>
        </div>
        <div className="w-14 h-4 bg-muted mx-auto border-x border-border shadow-lg" />
        <div className="w-28 h-2 bg-muted mx-auto rounded-t-lg shadow-xl border-t border-border" />
      </div>

      <Tag variant="outlined" className="mt-4 flex items-center gap-2 px-3 py-1 rounded-full">
        <div className="w-1 h-1 rounded-full animate-pulse bg-primary" />
        <span className="text-[8px] uppercase tracking-widest font-bold">
          {t('screensavers.form.preview.simulation')}
        </span>
      </Tag>
    </div>
  );
};

export default ScreensaverPreviewMonitor;
