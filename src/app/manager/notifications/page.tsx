// src/app/manager/notifications/page.tsx
import Shell from '@/components/Shell';
import NotificationList from '@/components/NotificationList';

export const dynamic = 'force-dynamic';

export default async function ManagerNotifications() {
  return (
    <Shell allow={['MANAGER']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Notifications</h1>
      <p className="text-sm text-fg-muted mb-6">
        In-app notification center. Email and Teams adaptive card preview included.
      </p>
      <NotificationList />
    </Shell>
  );
}