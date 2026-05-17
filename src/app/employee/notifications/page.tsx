// src/app/employee/notifications/page.tsx
import Shell from '@/components/Shell';
import NotificationList from '@/components/NotificationList';

export const dynamic = 'force-dynamic';

export default async function EmployeeNotifications() {
  return (
    <Shell allow={['EMPLOYEE']}>
      <h1 className="text-2xl font-bold mb-1 text-fg">Notifications</h1>
      <p className="text-sm text-fg-muted mb-6">
        In-app notifications. Email and Teams channels are wired in the schema and event service for production use.
      </p>
      <NotificationList />
    </Shell>
  );
}