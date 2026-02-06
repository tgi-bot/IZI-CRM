import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { ArrowLeft, Monitor, HardDrive } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/src/components';
import { useCurrentClub } from '@/src/pages/crm/hooks';
import { useScheduleList } from '@/src/modules/clubs/schedules/hooks/useScheduleList';
import { useZoneList } from '@/src/modules/clubs/zones/hooks/useZoneList';
import { useDeviceLoad } from '../hooks/useDeviceLoad';
import { ScreensaverMediaSection } from './ScreensaverMediaSection';
import { TargetSelector } from '@/src/components';
import ScreensaverPreviewMonitor from './ScreensaverPreviewMonitor';
import { ScreensaverConfigForm } from './ScreensaverConfigForm';
import type { useScreensaverRuleForm } from '../hooks/useScreensaverRuleForm';
import type { MessageKey } from '@/src/generated/messages';

export function ScreensaverRuleFormView(
  props: ReturnType<typeof useScreensaverRuleForm>
): ReactNode {
  const intl = useIntl();
  const { clubId } = useCurrentClub();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const { schedules } = useScheduleList({ clubId, isDeleted: false });
  const { zones } = useZoneList({ clubId });
  const { devices } = useDeviceLoad({ clubId, isDeleted: false });

  const resolveMediaUrl = useCallback(
    (mediaId: string) =>
      props.meta.uploadedMediaUrls.get(mediaId) ?? props.meta.mediaById.get(mediaId)?.url,
    [props.meta.mediaById, props.meta.uploadedMediaUrls]
  );

  const handleSelectAll = useCallback(() => {
    const allZoneIds = zones.map((z) => z.id);

    props.handlers.setField('targetZoneIds')(allZoneIds);
    props.handlers.setField('targetDeviceIds')([]);
  }, [zones, props.handlers]);

  const handleClearAll = useCallback(() => {
    props.handlers.setField('targetDeviceIds')([]);
    props.handlers.setField('targetZoneIds')([]);
  }, [props.handlers]);

  const handleSave = useCallback(() => {
    const validationResult = props.validate();

    if (!validationResult.ok) {
      return;
    }

    void props.handlers.save();
  }, [props.validate, props.handlers]);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
      <div className="flex-1 min-h-0 py-6 space-y-6">
        <div className="mx-auto px-8 space-y-6">
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={props.handlers.onCancel}
                  className="flex items-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {t('screensavers.form.actions.back')}
                </Button>
                <div>
                  <h2 className="text-2xl font-semibold leading-none tracking-tight text-foreground">
                    {props.meta.mode === 'edit'
                      ? t('screensavers.form.editTitle')
                      : t('screensavers.form.createTitle')}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-1.5">
                    {props.meta.mode === 'edit'
                      ? t('screensavers.form.editDescription')
                      : t('screensavers.form.createDescription')}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-8 space-y-8">
                <Card className="bg-card/50 border-border">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/20 text-primary flex items-center justify-center">
                        <Monitor size={18} />
                      </div>
                      <CardTitle className="text-lg font-bold text-foreground uppercase tracking-tight">
                        1. {t('screensavers.form.creativeAssets')}{' '}
                        <span className="text-destructive">*</span>
                      </CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScreensaverMediaSection
                      mediaIds={props.values.mediaIds}
                      resolveUrl={resolveMediaUrl}
                      onChangeMediaIds={(ids) => props.handlers.setField('mediaIds')(ids)}
                      onUploadedMediaUrl={props.handlers.onUploadedMediaUrl}
                      onUploadingChange={props.handlers.setIsUploadingMedia}
                      totalMedia={props.values.mediaIds.length}
                      error={props.errors.mediaIds}
                    />
                  </CardContent>
                </Card>

                <div className="space-y-8">
                  <Card className="bg-card/50 border-border flex flex-col h-[450px]">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-500 flex items-center justify-center">
                          <HardDrive size={18} />
                        </div>
                        <CardTitle className="text-sm font-bold text-foreground uppercase tracking-tight">
                          2. {t('screensavers.form.targeting')}{' '}
                          <span className="text-destructive">*</span>
                        </CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1 overflow-hidden">
                      <TargetSelector
                        zones={zones}
                        devices={devices}
                        selectedDeviceIds={props.values.targetDeviceIds}
                        selectedZoneIds={props.values.targetZoneIds}
                        onToggleDevice={(deviceId) => {
                          const isCurrentlySelected =
                            props.values.targetDeviceIds.includes(deviceId);
                          const device = devices.find((d) => d.id === deviceId);

                          if (!device?.zoneId) {
                            props.handlers.setField('targetDeviceIds')(
                              isCurrentlySelected
                                ? props.values.targetDeviceIds.filter((id) => id !== deviceId)
                                : [...props.values.targetDeviceIds, deviceId]
                            );

                            return;
                          }

                          const zoneId = device.zoneId;
                          const isZoneSelected = props.values.targetZoneIds.includes(zoneId);
                          const zoneDevices = devices.filter((d) => d.zoneId === zoneId);
                          const zoneDeviceIds = zoneDevices.map((d) => d.id);

                          let newDeviceIds: string[];
                          let newZoneIds = [...props.values.targetZoneIds];

                          if (isZoneSelected) {
                            newZoneIds = props.values.targetZoneIds.filter((id) => id !== zoneId);
                            newDeviceIds = [
                              ...props.values.targetDeviceIds.filter((id) => id !== deviceId),
                              ...zoneDeviceIds.filter((id) => id !== deviceId),
                            ];
                          } else {
                            if (isCurrentlySelected) {
                              newDeviceIds = props.values.targetDeviceIds.filter(
                                (id) => id !== deviceId
                              );
                              const remainingSelectedDevicesInZone = newDeviceIds.filter((id) =>
                                zoneDeviceIds.includes(id)
                              );

                              if (remainingSelectedDevicesInZone.length === 0) {
                                newZoneIds = props.values.targetZoneIds.filter(
                                  (id) => id !== zoneId
                                );
                              }
                            } else {
                              newDeviceIds = [...props.values.targetDeviceIds, deviceId];
                              const allDevicesInZoneSelected = zoneDeviceIds.every((id) =>
                                newDeviceIds.includes(id)
                              );

                              if (allDevicesInZoneSelected) {
                                newZoneIds = [...props.values.targetZoneIds, zoneId];
                                newDeviceIds = newDeviceIds.filter(
                                  (id) => !zoneDeviceIds.includes(id)
                                );
                              }
                            }
                          }

                          props.handlers.setField('targetDeviceIds')(newDeviceIds);
                          if (newZoneIds.length !== props.values.targetZoneIds.length) {
                            props.handlers.setField('targetZoneIds')(newZoneIds);
                          }
                        }}
                        onToggleZone={(zoneId) => {
                          const isCurrentlySelected = props.values.targetZoneIds.includes(zoneId);
                          const zoneDevices = devices.filter((d) => d.zoneId === zoneId);
                          const zoneDeviceIds = zoneDevices.map((d) => d.id);

                          if (isCurrentlySelected) {
                            props.handlers.setField('targetZoneIds')(
                              props.values.targetZoneIds.filter((id) => id !== zoneId)
                            );
                            props.handlers.setField('targetDeviceIds')(
                              props.values.targetDeviceIds.filter(
                                (id) => !zoneDeviceIds.includes(id)
                              )
                            );
                          } else {
                            props.handlers.setField('targetZoneIds')([
                              ...props.values.targetZoneIds,
                              zoneId,
                            ]);
                            props.handlers.setField('targetDeviceIds')(
                              props.values.targetDeviceIds.filter(
                                (id) => !zoneDeviceIds.includes(id)
                              )
                            );
                          }
                        }}
                        onSelectAll={handleSelectAll}
                        onClearAll={handleClearAll}
                        error={props.errors.targetDeviceIds || props.errors.targetZoneIds}
                        labels={{
                          selectAll: t('screensavers.form.targetingControls.selectAll'),
                          clearAll: t('screensavers.form.targetingControls.clearAll'),
                          selectedCount: ({ selected, total }) =>
                            intl.formatMessage(
                              { id: 'screensavers.form.targetingControls.selectedCount' },
                              { selected, total }
                            ),
                          devicesCount: ({ count }) =>
                            intl.formatMessage(
                              { id: 'screensavers.form.targetingControls.devicesCount' },
                              { count }
                            ),
                          noDevicesInZone: t('screensavers.form.targetingControls.noDevicesInZone'),
                        }}
                      />
                    </CardContent>
                  </Card>
                </div>
              </div>

              <div className="lg:col-span-4 space-y-8">
                <Card className="bg-card/60 border-border">
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-pink-500/20 text-pink-500 flex items-center justify-center">
                        <Monitor size={18} />
                      </div>
                      <CardTitle className="text-sm font-bold text-foreground uppercase tracking-tight">
                        {t('screensavers.form.realTimePreview')}
                      </CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScreensaverPreviewMonitor
                      mediaUrls={props.values.mediaIds
                        .map((id) => resolveMediaUrl(id) ?? '')
                        .filter(Boolean)}
                    />
                  </CardContent>
                </Card>

                <ScreensaverConfigForm
                  name={props.values.name}
                  nameError={props.errors.name}
                  onNameChange={(value) => props.handlers.setField('name')(value)}
                  schedules={schedules}
                  selectedScheduleId={props.values.scheduleId}
                  scheduleError={props.errors.scheduleId}
                  onScheduleSelect={(id) => props.handlers.setField('scheduleId')(id)}
                  onSave={handleSave}
                  isSaving={props.meta.loading}
                  isUploadingMedia={props.meta.isUploadingMedia}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
