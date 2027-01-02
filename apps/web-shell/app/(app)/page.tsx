import { Card, CardContent, CardHeader } from '@mini-erp/ui';

export default function DashboardPage() {
  return (
    <Card>
      <CardHeader title="Dashboard" description="Summary cards and charts come next." />
      <CardContent className="text-sm text-gray-600">You are signed in.</CardContent>
    </Card>
  );
}
