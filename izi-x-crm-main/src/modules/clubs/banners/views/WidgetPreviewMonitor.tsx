import React, { useEffect, useState } from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { Tag } from 'antd';
import { cn } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { WidgetSlotType } from '../utils/validateWidgetRuleForm';
import logoShort from '@/src/assets/icons/logo-short.svg';
import iziEmptyImage from '@/src/assets/images/izi-empty.png';
import qrIcon from '@/src/assets/icons/QR.svg';

interface WidgetPreviewMonitorProps {
  freeSlotsMediaUrls: string[][];
  busyMediaUrls: string[];
  rotationSeconds: number;
}

const DEFAULT_IMAGE = iziEmptyImage;

const WidgetPreviewMonitor: FC<WidgetPreviewMonitorProps> = ({
  freeSlotsMediaUrls,
  busyMediaUrls,
  rotationSeconds,
}) => {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const [previewMode, setPreviewMode] = useState<WidgetSlotType>(WidgetSlotType.Free);
  const [rotationTicks, setRotationTicks] = useState(0);

  useEffect(() => {
    const interval = setInterval(
      () => {
        setRotationTicks((prev) => prev + 1);
      },
      (rotationSeconds || 7) * 1000
    );

    return () => clearInterval(interval);
  }, [rotationSeconds]);

  const getSlotImage = (group: string[] | undefined) => {
    if (!group || group.length === 0) return DEFAULT_IMAGE;
    const idx = rotationTicks % group.length;

    return group[idx];
  };

  const renderSidebar = (mode: WidgetSlotType) => {
    if (mode === WidgetSlotType.Free) {
      return (
        <div className="w-[25%] h-full bg-muted border-l border-border flex flex-col gap-1 p-1">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex-1 bg-card rounded-sm overflow-hidden border border-border shadow-inner"
            >
              <img
                src={getSlotImage(freeSlotsMediaUrls[i])}
                className="w-full h-full object-cover transition-opacity duration-500"
                alt={`free-slot-${i}`}
              />
            </div>
          ))}
          <div className="flex-1 bg-secondary dark:bg-background rounded-sm flex items-center justify-center p-2 border border-border relative overflow-hidden">
            <img src={qrIcon} className="w-1/2 object-cover relative animate-pulse" alt="qr" />
          </div>
        </div>
      );
    }

    return (
      <div className="w-[15%] h-full bg-card/80 backdrop-blur-sm border-l border-border/50 flex flex-col p-1 gap-1">
        <div className="aspect-[2/1] w-full bg-muted rounded-sm overflow-hidden border border-border">
          <img
            src={getSlotImage(busyMediaUrls)}
            className="w-full h-full object-cover"
            alt="busy-slot"
          />
        </div>
        <div className="flex-1 flex flex-col gap-1.5 items-center pt-3 opacity-20">
          <div className="w-full h-1 bg-muted-foreground/30 rounded-full" />
          <div className="w-4/5 h-1 bg-muted-foreground/30 rounded-full" />
          <div className="w-full h-1 bg-muted-foreground/30 rounded-full" />
          <div className="w-3/4 h-1 bg-muted-foreground/30 rounded-full" />
        </div>
      </div>
    );
  };

  const renderMainContent = () => {
    if (previewMode === WidgetSlotType.Busy) {
      return (
        <div className="flex-1 bg-muted flex flex-col relative">
          <div className="absolute inset-0 opacity-10 pointer-events-none bg-[url('https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=800')] bg-cover grayscale" />
          <div className="flex-1 p-4">
            <div className="w-full h-full rounded border border-border bg-card/50 p-2">
              <div className="grid grid-cols-4 gap-2">
                {[...Array(8)].map((_, i) => (
                  <div
                    key={i}
                    className="aspect-square bg-muted/40 rounded border border-border/30"
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="h-4 bg-muted flex items-center px-2 gap-2">
            <div className="w-2 h-2 rounded-full bg-primary" />
            <div className="w-16 h-1 rounded-full bg-muted-foreground/30" />
          </div>
        </div>
      );
    }

    return (
      <div className="flex-1 bg-card flex items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-card" />
        <div className="text-center z-10">
          <div className="w-10 h-10 bg-primary rounded-xl mx-auto flex items-center justify-center shadow-xl shadow-primary/30 mb-2 p-2">
            <img src={logoShort} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <h4 className="text-foreground font-black uppercase tracking-tighter text-[10px]">
            IZI-<span className="text-primary">X</span>
          </h4>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center w-full">
      <div
        className={cn(
          'inline-flex w-fit bg-gray-100 dark:bg-white/5 p-1 rounded-2xl border border-gray-200 dark:border-dark-border mb-6'
        )}
      >
        <button
          onClick={() => setPreviewMode(WidgetSlotType.Free)}
          type="button"
          className={cn(
            'px-4 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200',
            previewMode === WidgetSlotType.Free
              ? 'bg-white dark:bg-brand text-black shadow-sm'
              : 'text-gray-500 dark:text-dark-muted hover:text-gray-800 dark:hover:text-white'
          )}
        >
          {t('banners.form.preview.freeMode')}
        </button>
        <button
          onClick={() => setPreviewMode(WidgetSlotType.Busy)}
          type="button"
          className={cn(
            'px-4 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200',
            previewMode === WidgetSlotType.Busy
              ? 'bg-white dark:bg-brand text-black shadow-sm'
              : 'text-gray-500 dark:text-dark-muted hover:text-gray-800 dark:hover:text-white'
          )}
        >
          {t('banners.form.preview.busyMode')}
        </button>
      </div>

      <div className="relative w-full max-w-[420px]">
        <div className="bg-muted p-2 rounded-t-xl shadow-2xl border border-border">
          <div className="aspect-video bg-card rounded-sm overflow-hidden flex relative border border-border">
            {renderMainContent()}
            {renderSidebar(previewMode)}
          </div>
        </div>
        <div className="w-14 h-4 bg-muted mx-auto border-x border-border shadow-lg" />
        <div className="w-28 h-2 bg-muted mx-auto rounded-t-lg shadow-xl border-t border-border" />
      </div>

      <Tag variant="outlined" className="mt-4 flex items-center gap-2 px-3 py-1 rounded-full">
        <div className="w-1 h-1 rounded-full animate-pulse bg-amber-500" />
        <span className="text-[8px] uppercase tracking-widest font-bold">
          {t('banners.form.preview.simulation')}
        </span>
      </Tag>
    </div>
  );
};

export default WidgetPreviewMonitor;
