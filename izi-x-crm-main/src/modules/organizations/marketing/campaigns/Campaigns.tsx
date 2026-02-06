import React, { useState } from 'react';
import type { FC } from 'react';
import { Play } from 'lucide-react';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/src/components';
import { useCampaignList } from './hooks/useCampaignList';
import { CampaignsTableView } from './views/CampaignsTableView';

const PROTOTYPE_URL = 'https://ai.studio/apps/drive/1LNs4kQVPNF0kHLVLV-dSeZpzVdzehnWn';

/**
 * Campaigns module
 * Displays and manages marketing campaigns for organizations.
 */
export const Campaigns: FC = () => {
  const { campaigns, totalCount, loading, page, pageSize, onPageChange, onPageSizeChange } =
    useCampaignList();
  const [isLaunchModalOpen, setIsLaunchModalOpen] = useState(false);

  const actions = (
    <Button onClick={() => setIsLaunchModalOpen(true)} variant="default" size="sm">
      <Play size={16} className="mr-2" />
      Запустить
    </Button>
  );

  return (
    <>
      <PageContent actions={actions}>
        <CampaignsTableView
          campaigns={campaigns}
          totalCount={totalCount}
          loading={loading}
          page={page}
          pageSize={pageSize}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </PageContent>

      <Dialog open={isLaunchModalOpen} onOpenChange={setIsLaunchModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Запуск кампании</DialogTitle>
            <DialogDescription>Перейдите по ссылке для создания новой кампании</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <a
              href={PROTOTYPE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline break-all"
            >
              {PROTOTYPE_URL}
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
