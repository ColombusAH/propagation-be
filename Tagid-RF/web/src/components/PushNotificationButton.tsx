import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { pushService } from '../services/pushService';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../hooks/useTranslation';

const NotificationButton = styled.button<{ $isSubscribed: boolean }>`
  position: fixed;
  bottom: 20px;
  right: 20px;
  z-index: 1000;
  padding: 10px 15px;
  background-color: ${props => props.$isSubscribed ? '#e0e0e0' : '#007bff'};
  color: ${props => props.$isSubscribed ? '#666' : 'white'};
  border: none;
  border-radius: 5px;
  cursor: pointer;
  box-shadow: 0 2px 5px rgba(0,0,0,0.2);
  transition: all 0.3s ease;

  &:hover {
    background-color: ${props => props.$isSubscribed ? '#d5d5d5' : '#0056b3'};
  }
`;

export const PushNotificationButton: React.FC = () => {
    const { userId } = useAuth();
    const { t } = useTranslation();
    const [isSubscribed, setIsSubscribed] = useState(false);
    const [loading, setLoading] = useState(false);
    const toast = useToast();

    useEffect(() => {
        // Sync subscription state on mount
        const syncSubscription = async () => {
            if ('serviceWorker' in navigator && 'PushManager' in window) {
                try {
                    const registration = await navigator.serviceWorker.ready;
                    const subscription = await registration.pushManager.getSubscription();

                    if (subscription) {
                        try {
                            // Attempt to re-sync with backend to ensure userId is linked
                            await pushService.subscribeUser(registration, userId || undefined);
                            setIsSubscribed(true);
                        } catch (err) {
                            console.error('Backend sync failed, resetting subscription:', err);
                            await pushService.unsubscribeUser();
                            setIsSubscribed(false);
                        }
                    }
                } catch (e) {
                    console.error('Error checking subscription:', e);
                }
            }
        };

        if (userId) { // Sync for all logged in users
            syncSubscription();
        }
    }, [userId]); // Re-run if userId changes

    const handleSubscribe = async () => {
        setLoading(true);
        try {
            const registration = await pushService.registerServiceWorker();
            if (registration) {
                await pushService.subscribeUser(registration, userId || undefined);
                setIsSubscribed(true);
                toast.success(t('notifications.enabled'));
            }
        } catch (error) {
            console.error(error);
            // Check for permission denied error
            if (error instanceof Error && error.message.includes('permission')) {
                toast.error(t('notifications.permissionDenied'));
            } else {
                toast.error(t('notifications.failed'));
            }

            // Force unsubscribe locally if it failed halfway
            await pushService.unsubscribeUser();
            setIsSubscribed(false);
        } finally {
            setLoading(false);
        }
    };

    if (isSubscribed) return null; // Hide if already subscribed

    return (
        <NotificationButton onClick={handleSubscribe} $isSubscribed={isSubscribed} disabled={loading}>
            {loading ? t('notifications.enabling') : t('notifications.enable')}
        </NotificationButton>
    );
};
