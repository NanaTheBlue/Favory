import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function InviteDeepLinkScreen() {
  const { code } = useLocalSearchParams<{ code?: string | string[] }>();
  const { user, initializing } = useAuth();
  const { invite } = useWorkspace();
  const router = useRouter();

  useEffect(() => {
    const rawCode = Array.isArray(code) ? code[0] : code;
    if (rawCode) {
      invite.inspectInviteInput(rawCode);
    }
  }, [code, invite.inspectInviteInput]);

  useEffect(() => {
    if (initializing) return;
    if (!user) {
      router.replace('/login');
    } else if (user.needsDisplayName) {
      router.replace('/onboarding');
    } else {
      router.replace('/');
    }
  }, [initializing, user, router]);

  return null;
}
