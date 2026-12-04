import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { registerPushToken, unregisterPushToken } from '../services/api';

const ANDROID_CHANNEL_ID = 'favors';

let notificationHandlerConfigured = false;

interface UsePushNotificationsOptions {
  enabled: boolean;
  onSyncNeeded: () => void;
  onOpenSection?: (section: 'quests' | 'partners') => void;
}

function ensureAndroidNotificationHandler(): void {
  if (notificationHandlerConfigured || Platform.OS !== 'android') return;
  notificationHandlerConfigured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export function usePushNotifications({
  enabled,
  onSyncNeeded,
  onOpenSection,
}: UsePushNotificationsOptions) {
  const registeredTokenRef = useRef<string | null>(null);
  const onSyncRef = useRef(onSyncNeeded);
  const onOpenSectionRef = useRef(onOpenSection);
  onSyncRef.current = onSyncNeeded;
  onOpenSectionRef.current = onOpenSection;

  const unregisterCurrentToken = useCallback(async () => {
    const token = registeredTokenRef.current;
    registeredTokenRef.current = null;
    if (!token || Platform.OS !== 'android') return;
    try {
      await unregisterPushToken(token);
    } catch {
      // Best-effort cleanup so offline sign-out still completes cleanly
    }
  }, []);

  useEffect(() => {
    if (!enabled || Platform.OS !== 'android') return;

    let cancelled = false;
    ensureAndroidNotificationHandler();

    const registerDevice = async () => {
      try {
        await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
          name: 'Favors & Invites',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 200, 120, 200],
          lightColor: '#ff8fab',
        });

        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;
        if (existingStatus !== 'granted') {
          const requested = await Notifications.requestPermissionsAsync();
          finalStatus = requested.status;
        }
        if (finalStatus !== 'granted' || cancelled) return;

        const deviceToken = await Notifications.getDevicePushTokenAsync();
        const token =
          typeof deviceToken.data === 'string' ? deviceToken.data.trim() : '';
        if (token.length < 20 || cancelled) return;

        await registerPushToken(token, 'android');
        if (!cancelled) {
          registeredTokenRef.current = token;
        }
      } catch {
        // Ignore when native FCM is unavailable (e.g. Expo Go or builds without google-services.json)
      }
    };

    void registerDevice();

    const tokenSub = Notifications.addPushTokenListener((nextToken) => {
      const token = typeof nextToken.data === 'string' ? nextToken.data.trim() : '';
      if (token.length < 20 || cancelled) return;
      registeredTokenRef.current = token;
      void registerPushToken(token, 'android').catch(() => {});
    });

    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      onSyncRef.current();
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as
          | Record<string, unknown>
          | undefined;
        if (data?.type === 'invite_accepted') {
          onOpenSectionRef.current?.('partners');
        } else {
          onOpenSectionRef.current?.('quests');
        }
        onSyncRef.current();
      }
    );

    return () => {
      cancelled = true;
      tokenSub.remove();
      receivedSub.remove();
      responseSub.remove();
    };
  }, [enabled]);

  return { unregisterCurrentToken };
}
