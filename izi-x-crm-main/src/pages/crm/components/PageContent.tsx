import type { FC, ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usePageConfig } from '@/src/pages/crm/hooks';
import { useAppRouter } from '@/src/core';

export interface PageContentProps {
  actions?: ReactNode;
  filters?: ReactNode;
  children: ReactNode;
  scrollable?: boolean;
}
export const PageContent: FC<PageContentProps> = ({
  actions,
  filters,
  children,
  scrollable = true,
}) => {
  const navigate = useNavigate();
  const router = useAppRouter();
  const { pageId, organizationId, clubId } = useParams<{
    pageId: string;
    organizationId?: string;
    clubId?: string;
  }>();
  const { page, section } = usePageConfig();
  const pages = section?.pages ?? [];
  const shouldShowTabs = pages.length > 1;

  const handleTabChange = (newPageId: string) => {
    // NOTE: We intentionally build absolute CRM routes here.
    // Relative navigation breaks when modules add nested routes under `:pageId/*`,
    // which can cause us to "walk up" to `/orgs/:id` and trigger OrgGate redirects.
    if (organizationId) {
      navigate(router.build.crm.org(organizationId, newPageId));

      return;
    }

    if (clubId) {
      navigate(router.build.crm.club(clubId, newPageId));

      return;
    }

    // Fallback (shouldn't happen in CRM entity pages).
    navigate(`../${newPageId}`, { relative: 'path' });
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 min-w-0 h-full">
      <nav className="flex-shrink-0 border-b w-full bg-background border-border">
        <div className="mx-auto flex h-16 items-center justify-between px-8">
          <div className="flex items-center gap-6">
            <h1 className="text-lg font-semibold text-foreground">
              {section?.title || page.title}
            </h1>

            {shouldShowTabs && (
              <div className="hidden sm:block">
                <div className="flex space-x-4">
                  {pages.map((page) => (
                    <button
                      key={page.id}
                      onClick={() => handleTabChange(page.id)}
                      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        pageId === page.id
                          ? 'bg-accent text-accent-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      }`}
                    >
                      {page.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {actions && <div className="flex items-center gap-3">{actions}</div>}
        </div>
      </nav>

      {filters && (
        <div className="sticky top-0 border-b py-4 bg-background border-border">
          <div className="mx-auto px-8">{filters}</div>
        </div>
      )}

      <div className="flex-1 min-h-0 min-w-0">
        <div
          className={`mx-auto h-full px-8 py-4 flex flex-col min-h-0 min-w-0 ${
            scrollable ? 'overflow-y-auto' : ''
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
