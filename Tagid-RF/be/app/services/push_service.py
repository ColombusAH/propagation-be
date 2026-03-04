import json
import logging
from typing import Any, Dict

from app.core.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()


class PushService:
    def __init__(self):
        pass

    async def send_notification(
        self, subscription_info: Dict[str, Any], data: Dict[str, Any]
    ) -> bool:
        """
        Send a web push notification asynchronously.
        Returns True if successful, False if subscription is invalid/expired (404/410).
        Raises WebPushException for other errors.
        """
        try:
            from pywebpush import WebPushException, webpush
        except ImportError:
            logger.error("pywebpush is not installed. Push notifications disabled.")
            return False
        if not settings.VAPID_PRIVATE_KEY:
            logger.error("VAPID_PRIVATE_KEY is not set")
            raise ValueError("VAPID_PRIVATE_KEY is not set")

        try:
            # Ensure keys are strings
            if isinstance(subscription_info, str):
                subscription_info = json.loads(subscription_info)

            # unexpected blocking call, so run in thread
            import asyncio

            def _send():
                webpush(
                    subscription_info=subscription_info,
                    data=json.dumps(data),
                    vapid_private_key=settings.VAPID_PRIVATE_KEY,
                    vapid_claims={"sub": settings.VAPID_CLAIMS_SUB},
                    ttl=60,
                )

            await asyncio.to_thread(_send)
            return True
        except WebPushException as ex:
            if ex.response is not None and ex.response.status_code in [404, 410]:
                logger.warning(f"Subscription expired or invalid: {ex}")
                return False
            logger.error(f"Web Push error: {ex}")
            raise ex
        except Exception as e:
            logger.error(f"Unexpected error sending push: {e}")
            raise e

    async def send_to_user(
        self, user_id: str, title: str, body: str, data: Dict[str, Any] = None
    ) -> int:
        """
        Send notification to all subscriptions for a specific user.
        Returns number of successful sends.
        """
        from prisma.models import PushSubscription

        if data is None:
            data = {}

        payload = {"title": title, "body": body, "icon": "/vite.svg", "data": data}  # Default icon

        subscriptions = await PushSubscription.prisma().find_many(where={"userId": user_id})

        sent_count = 0
        if not subscriptions:
            return 0

        import asyncio

        tasks = []
        for sub in subscriptions:
            sub_info = {"endpoint": sub.endpoint, "keys": {"p256dh": sub.p256dh, "auth": sub.auth}}
            tasks.append(self._process_subscription(sub, sub_info, payload))

        results = await asyncio.gather(*tasks, return_exceptions=True)

        # Count successes
        sent_count = sum(1 for r in results if r is True)
        return sent_count

    async def _process_subscription(self, sub, sub_info, payload):
        from prisma.models import PushSubscription

        try:
            success = await self.send_notification(sub_info, payload)
            if not success:
                # Invalid subscription, remove it
                await PushSubscription.prisma().delete(where={"id": sub.id})
                return False
            return True
        except Exception as e:
            logger.error(f"Failed to send push to sub {sub.id}: {e}")
            return False


push_service = PushService()
