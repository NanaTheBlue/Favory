import type { Partner } from '@favory/api';
import { useMutation, useQuery } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  acceptPartnerInvite,
  fetchInvitePreview,
  IS_WEB,
  WEB_APP_URL,
} from '../services/api';
import {
  getErrorMessage,
  queryKeys,
  syncWorkspaceSilent,
} from '../services/queries';

export function buildInviteUrl(code: string): string {
  const base =
    IS_WEB && typeof window !== 'undefined' ? window.location.origin : WEB_APP_URL;
  return `${base}/?invite=${encodeURIComponent(code)}`;
}

export function extractInviteCode(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  try {
    const param = Linking.parse(trimmed).queryParams?.invite;
    if (typeof param === 'string' && param.trim()) return param.trim();
  } catch {
    // Fall through to regex / raw code checks
  }

  return (
    trimmed.match(/[?&]invite=([A-Za-z0-9_-]+)/)?.[1] ??
    trimmed.match(/\/invite\/([A-Za-z0-9_-]{8,64})(?:[/?#]|$)/)?.[1] ??
    (/^[A-Za-z0-9_-]{8,64}$/.test(trimmed) ? trimmed : null)
  );
}

const readWebInviteCode = (): string | null =>
  IS_WEB && typeof window !== 'undefined'
    ? extractInviteCode(window.location.href)
    : null;

function clearWebInviteParam(): void {
  if (!IS_WEB || typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has('invite')) return;
  url.searchParams.delete('invite');
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}

export function useInviteLink() {
  const incomingUrl = Linking.useURL();
  const [inviteCode, setInviteCode] = useState<string | null>(readWebInviteCode);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!incomingUrl) return;
    const code = extractInviteCode(incomingUrl);
    if (code) {
      setLocalError(null);
      setInviteCode(code);
    }
  }, [incomingUrl]);

  const previewQuery = useQuery({
    queryKey: queryKeys.invitePreview(inviteCode ?? ''),
    queryFn: () => fetchInvitePreview(inviteCode!),
    enabled: Boolean(inviteCode),
    retry: false,
  });

  const acceptMutation = useMutation({
    mutationFn: acceptPartnerInvite,
    meta: { localError: true },
    onMutate: () => setLocalError(null),
    onSuccess: () => {
      clearWebInviteParam();
      setInviteCode(null);
      return syncWorkspaceSilent();
    },
    onError: (err) => setLocalError(getErrorMessage(err, 'Could not accept invite')),
  });

  const inspectInviteInput = useCallback((rawInput: string): boolean => {
    const code = extractInviteCode(rawInput);
    if (!code) {
      setLocalError('Paste a valid PartnerQuest invite URL or invite code');
      return false;
    }
    setLocalError(null);
    setInviteCode(code);
    return true;
  }, []);

  const dismissInvite = useCallback(() => {
    clearWebInviteParam();
    setInviteCode(null);
    setLocalError(null);
  }, []);

  const acceptCurrentInvite = useCallback(async (): Promise<Partner | null> => {
    if (!inviteCode) return null;
    return acceptMutation.mutateAsync(inviteCode).then(
      (res) => res.partner,
      () => null
    );
  }, [inviteCode, acceptMutation.mutateAsync]);

  const preview = inviteCode ? (previewQuery.data ?? null) : null;
  const loadingPreview = Boolean(inviteCode) && previewQuery.isPending;
  const accepting = acceptMutation.isPending;
  const inviteError =
    localError ??
    (inviteCode && previewQuery.error
      ? getErrorMessage(previewQuery.error, 'Invite link could not be found')
      : null);

  return useMemo(
    () => ({
      inviteCode,
      preview,
      loadingPreview,
      accepting,
      inviteError,
      inspectInviteInput,
      acceptCurrentInvite,
      dismissInvite,
    }),
    [
      inviteCode, preview, loadingPreview, accepting, inviteError,
      inspectInviteInput, acceptCurrentInvite, dismissInvite,
    ]
  );
}
