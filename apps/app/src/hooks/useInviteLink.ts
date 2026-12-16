import type { InvitePreview, Partner } from '@favory/api';
import * as Linking from 'expo-linking';
import { useCallback, useEffect, useState } from 'react';
import {
  acceptPartnerInvite,
  fetchInvitePreview,
  IS_WEB,
} from '../services/api';

export function extractInviteCode(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  try {
    const parsed = Linking.parse(trimmed);
    const param = parsed.queryParams?.invite;
    if (typeof param === 'string' && param.trim()) {
      return param.trim();
    }
  } catch {
    // Fall through to query regex / raw code check
  }

  const queryMatch = trimmed.match(/[?&]invite=([A-Za-z0-9_-]+)/);
  if (queryMatch?.[1]) {
    return queryMatch[1];
  }

  const pathMatch = trimmed.match(/\/invite\/([A-Za-z0-9_-]{8,64})(?:[/?#]|$)/);
  if (pathMatch?.[1]) {
    return pathMatch[1];
  }

  if (/^[A-Za-z0-9_-]{8,64}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

function readWebInviteCode(): string | null {
  if (!IS_WEB || typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const queryCode = params.get('invite')?.trim();
  if (queryCode) return queryCode;

  const pathMatch = window.location.pathname.match(
    /^\/invite\/([A-Za-z0-9_-]{8,64})\/?$/
  );
  return pathMatch?.[1] ?? null;
}

function clearWebInviteParam(): void {
  if (!IS_WEB || typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has('invite')) return;
  url.searchParams.delete('invite');
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
}

export function useInviteLink() {
  const incomingUrl = Linking.useURL();
  const [inviteCode, setInviteCode] = useState<string | null>(() =>
    readWebInviteCode()
  );
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState<boolean>(() =>
    Boolean(readWebInviteCode())
  );
  const [accepting, setAccepting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  useEffect(() => {
    if (!incomingUrl) return;
    const code = extractInviteCode(incomingUrl);
    if (code) {
      setInviteCode(code);
    }
  }, [incomingUrl]);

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

  const inspectInviteInput = useCallback((rawInput: string): boolean => {
    const code = extractInviteCode(rawInput);
    if (!code) {
      setInviteError('Paste a valid PartnerQuest invite URL or invite code');
      return false;
    }
    setInviteError(null);
    setInviteCode(code);
    return true;
  }, []);

  const dismissInvite = useCallback(() => {
    clearWebInviteParam();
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
      clearWebInviteParam();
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
    inspectInviteInput,
    acceptCurrentInvite,
    dismissInvite,
  };
}
