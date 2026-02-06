import React, { Suspense, useMemo } from 'react';
import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { ErrorBoundary } from '@/src/core';
import { AppLoading } from '@/src/components';
import { PageConfigProvider } from '../hooks/usePageConfig';
import type { PageConfig, SectionConfig, SectionItemConfig } from '../config/types';

const getAllItems = (sectionsConfig: SectionConfig[]): SectionItemConfig[] =>
  sectionsConfig.flatMap((section) => section.items);

const getAllPages = (sectionsConfig: SectionConfig[]): PageConfig[] =>
  getAllItems(sectionsConfig).flatMap((item) => item.pages);

export function PageRoute({
  sectionsConfig,
  entityId,
}: {
  sectionsConfig: SectionConfig[];
  entityId: string;
}): ReactNode {
  const { pageId: rawPageId } = useParams<{ pageId?: string }>();

  const allPages = useMemo(() => getAllPages(sectionsConfig), [sectionsConfig]);
  const firstPageId = allPages[0]?.id;
  const pageId = rawPageId ?? firstPageId;

  const sectionItem = useMemo(() => {
    if (!pageId) return undefined;

    return getAllItems(sectionsConfig).find((item) => item.pages.some((p) => p.id === pageId));
  }, [pageId, sectionsConfig]);

  const page = useMemo(() => {
    if (!pageId) return undefined;

    return allPages.find((p) => p.id === pageId);
  }, [allPages, pageId]);

  if (!firstPageId) {
    return <div />;
  }

  if (!page) {
    // If the URL explicitly contains an unknown pageId — redirect to the first page.
    return rawPageId ? <Navigate to={`../${firstPageId}`} replace relative="path" /> : <div />;
  }

  const Module = page.module;
  const moduleKey = `${entityId}-${pageId}`;

  return (
    <PageConfigProvider page={page} section={sectionItem}>
      <ErrorBoundary key={pageId}>
        <Suspense fallback={<AppLoading fullscreen={false} />}>
          <Module key={moduleKey} />
        </Suspense>
      </ErrorBoundary>
    </PageConfigProvider>
  );
}
