import type { Partner, PartnerInvite, PartnersOverview } from '@favory/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import {
  createPartnerInvite,
  fetchPartnersOverview,
  IS_WEB,
  removePartner,
  revokePartnerInvite,
  WEB_APP_URL,
} from '../services/api';
import { getErrorMessage, queryKeys } from '../services/query-client';

const DEFAULT_MAX_ACTIVE_INVITES = 3;
const EMPTY_PARTNERS: Partner[] = [];
const EMPTY_INVITES: PartnerInvite[] = [];

export function buildInviteUrl(code: string): string {
  const base =
    IS_WEB && typeof window !== 'undefined' ? window.location.origin : WEB_APP_URL;
  return `${base}/?invite=${encodeURIComponent(code)}`;
}

export function usePartners(enabled: boolean) {
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);
  const [dismissedErrorAt, setDismissedErrorAt] = useState(0);

  const partnersQuery = useQuery({
    queryKey: queryKeys.partners,
    queryFn: fetchPartnersOverview,
    enabled,
  });

  const patchCache = (updater: (prev: PartnersOverview) => PartnersOverview) =>
    queryClient.setQueryData<PartnersOverview>(queryKeys.partners, (prev) =>
      prev ? updater(prev) : prev
    );

  const onMutate = () => {
    setActionError(null);
    return queryClient.cancelQueries({ queryKey: queryKeys.partners });
  };

  const createInviteMutation = useMutation({
    mutationFn: createPartnerInvite,
    onMutate,
    onSuccess: (invite) =>
      patchCache((prev) => ({ ...prev, activeInvites: [invite, ...prev.activeInvites] })),
    onError: (err) => setActionError(getErrorMessage(err, 'Could not create invite')),
  });

  const revokeInviteMutation = useMutation({
    mutationFn: revokePartnerInvite,
    onMutate,
    onSuccess: (_, id) =>
      patchCache((prev) => ({
        ...prev,
        activeInvites: prev.activeInvites.filter((item) => item.id !== id),
      })),
    onError: (err) => setActionError(getErrorMessage(err, 'Could not revoke invite')),
  });

  const removePartnerMutation = useMutation({
    mutationFn: removePartner,
    onMutate,
    onSuccess: (_, partnerId) =>
      patchCache((prev) => ({
        ...prev,
        partners: prev.partners.filter((existing) => existing.id !== partnerId),
      })),
    onError: (err) => setActionError(getErrorMessage(err, 'Could not remove partner')),
  });

  const reloadPartners = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!enabled) return;
      const silent = Boolean(options?.silent);
      try {
        await partnersQuery.refetch({ throwOnError: !silent });
        if (!silent) setActionError(null);
      } catch (err) {
        if (!silent) setActionError(getErrorMessage(err, 'Failed to load partners'));
      }
    },
    [enabled, partnersQuery.refetch]
  );

  const generateInvite = useCallback(
    () => createInviteMutation.mutateAsync().catch(() => null),
    [createInviteMutation.mutateAsync]
  );

  const revokeInvite = useCallback(
    (inviteId: string) =>
      revokeInviteMutation.mutateAsync(inviteId).then(() => true, () => false),
    [revokeInviteMutation.mutateAsync]
  );

  const unpairPartner = useCallback(
    (partnerId: string) =>
      removePartnerMutation.mutateAsync(partnerId).then(() => true, () => false),
    [removePartnerMutation.mutateAsync]
  );

  const mergeAcceptedPartner = useCallback(
    (partner: Partner) => {
      void queryClient.cancelQueries({ queryKey: queryKeys.partners });
      queryClient.setQueryData<PartnersOverview>(queryKeys.partners, (prev) => {
        if (!prev) {
          return {
            partners: [partner],
            activeInvites: [],
            maxActiveInvites: DEFAULT_MAX_ACTIVE_INVITES,
          };
        }
        return prev.partners.some((p) => p.id === partner.id)
          ? prev
          : { ...prev, partners: [partner, ...prev.partners] };
      });
    },
    [queryClient]
  );

  const clearError = useCallback(() => {
    setActionError(null);
    setDismissedErrorAt(partnersQuery.errorUpdatedAt);
  }, [partnersQuery.errorUpdatedAt]);

  const initialError =
    enabled &&
    !partnersQuery.data &&
    partnersQuery.error &&
    partnersQuery.errorUpdatedAt > dismissedErrorAt
      ? getErrorMessage(partnersQuery.error, 'Failed to load partners')
      : null;

  const partners = enabled ? (partnersQuery.data?.partners ?? EMPTY_PARTNERS) : EMPTY_PARTNERS;
  const activeInvites = enabled
    ? (partnersQuery.data?.activeInvites ?? EMPTY_INVITES)
    : EMPTY_INVITES;
  const maxActiveInvites = enabled
    ? (partnersQuery.data?.maxActiveInvites ?? DEFAULT_MAX_ACTIVE_INVITES)
    : DEFAULT_MAX_ACTIVE_INVITES;
  const loading = enabled && partnersQuery.isPending;
  const fetching = enabled && partnersQuery.isFetching;
  const dataUpdatedAt = enabled ? partnersQuery.dataUpdatedAt : 0;
  const creatingInvite = createInviteMutation.isPending;
  const revokingInviteId = revokeInviteMutation.isPending
    ? revokeInviteMutation.variables
    : null;
  const removingPartnerId = removePartnerMutation.isPending
    ? removePartnerMutation.variables
    : null;
  const error = actionError ?? initialError;

  return useMemo(
    () => ({
      partners,
      activeInvites,
      maxActiveInvites,
      loading,
      fetching,
      dataUpdatedAt,
      creatingInvite,
      revokingInviteId,
      removingPartnerId,
      error,
      reloadPartners,
      generateInvite,
      revokeInvite,
      mergeAcceptedPartner,
      unpairPartner,
      clearError,
    }),
    [
      partners, activeInvites, maxActiveInvites, loading, fetching, dataUpdatedAt,
      creatingInvite, revokingInviteId, removingPartnerId, error,
      reloadPartners, generateInvite, revokeInvite, mergeAcceptedPartner,
      unpairPartner, clearError,
    ]
  );
}
