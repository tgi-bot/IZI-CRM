import React from 'react';
import type { FC } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { useIntl } from 'react-intl';
import { Plus } from 'lucide-react';
import { useMutation } from '@apollo/client/react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { usePermissions } from '@/src/pages/crm/hooks';
import { DeleteClubDocument, type ClubBasicFieldsFragment } from '@graphql/generated/graphql';
import { ClubForm } from '@/src/modules/organizations/club-form';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useClubList } from './hooks/useClubList';
import { ClubsListView } from './views/ClubsListView';
import type { MessageKey } from '@/src/generated/messages';

/**
 * ClubsList (feature entry)
 *
 * Composes list route + form routes under the same base URL:
 * - /orgs/:organizationId/clubs
 * - /orgs/:organizationId/clubs/new
 * - /orgs/:organizationId/clubs/:clubId
 */
const ClubsListContent: FC = () => {
  const intl = useIntl();
  const navigate = useNavigate();
  const { organizationId } = useCurrentOrganization();
  const { fullAccess } = usePermissions();

  const useList = useClubList({ organizationId });
  const [deleteClub] = useMutation(DeleteClubDocument, {
    refetchQueries: ['GetCrmClubs', 'GetOrganizations'],
    awaitRefetchQueries: true,
  });

  const t = (id: MessageKey) => intl.formatMessage({ id });

  const onRowClick = (club: ClubBasicFieldsFragment) => {
    navigate(`${club.id}`);
  };

  return (
    <Routes>
      <Route
        index
        element={
          <DeleteModal<ClubBasicFieldsFragment>
            onSubmit={(club) => deleteClub({ variables: { id: club.id } })}
            title={t('clubs.deleteConfirm.title')}
            description={(club) =>
              intl.formatMessage({ id: 'clubs.deleteConfirm.message' }, { name: club?.name ?? '' })
            }
          >
            {({ open }) => (
              <PageContent
                scrollable={false}
                actions={
                  fullAccess ? (
                    <Button size="sm" variant="brand" asChild>
                      <Link to="new">
                        <Plus className="h-4 w-4 mr-2" />
                        {t('clubs.list.addClub')}
                      </Link>
                    </Button>
                  ) : null
                }
              >
                <div className="h-full flex flex-col min-h-0">
                  <ClubsListView
                    clubs={useList.clubs}
                    totalCount={useList.totalCount}
                    loading={useList.loading}
                    page={useList.page}
                    pageSize={useList.pageSize}
                    onPageChange={useList.onPageChange}
                    onPageSizeChange={useList.onPageSizeChange}
                    onRowClick={onRowClick}
                    onRowDelete={open}
                  />
                </div>
              </PageContent>
            )}
          </DeleteModal>
        }
      />
      <Route path="new" element={<ClubForm />} />
      <Route path=":clubId" element={<ClubForm />} />
    </Routes>
  );
};

export const ClubsList: FC = () => {
  return <ClubsListContent />;
};
