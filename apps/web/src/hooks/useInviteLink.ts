import type { InvitePreview, Partner } from '@favory/api';
import { useCallback, useEffect, useState } from 'react';
import {
  acceptPartnerInvite,
  fetchInvitePreview,
} from '../services/partners.api';

function readInviteCodeFromUrl(): string | null {
  const params = new URLSearchParams(window.location.search);
  const code = params.get('invite')?.trim();
  return code || null;
}

function clearInviteParamFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('invite')) return;
  url.searchParams.delete('invite');
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}

export function useInviteLink() {
  const [inviteCode, setInviteCode] = useState<string | null>(() =>
    readInviteCodeFromUrl()
  );
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState<boolean>(() =>
    Boolean(readInviteCodeFromUrl())
  );
  const [accepting, setAccepting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  useEffect(() => {
    if (!inviteCode) {
      setPreview(null);
      setLoadingPreview(false);
      return;
    }

    let cancelled = false;
    setLoadingPreview(true);
    setInviteError(null);

    fetchInvitePreview(inviteCode)
      .then((info) => {
        if (!cancelled) {
          setPreview(info);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setInviteError(
            err instanceof Error ? err.message : 'Invite link could not be found'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingPreview(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [inviteCode]);

  const dismissInvite = useCallback(() => {
    clearInviteParamFromUrl();
    setInviteCode(null);
    setPreview(null);
    setInviteError(null);
  }, []);

  const acceptCurrentInvite = useCallback(async (): Promise<Partner | null> => {
    if (!inviteCode) return null;
    setAccepting(true);
    setInviteError(null);
    try {
      const result = await acceptPartnerInvite(inviteCode);
      clearInviteParamFromUrl();
      setInviteCode(null);
      setPreview(null);
      return result.partner;
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : 'Could not accept invite'
      );
      return null;
    } finally {
      setAccepting(false);
    }
  }, [inviteCode]);

  return {
    inviteCode,
    preview,
    loadingPreview,
    accepting,
    inviteError,
    acceptCurrentInvite,
    dismissInvite,
  };
}
