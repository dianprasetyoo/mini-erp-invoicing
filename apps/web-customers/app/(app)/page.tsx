import { Card, CardContent, CardHeader } from '@mini-erp/ui';

export default function CustomersPage() {
  return (
    <Card>
      <CardHeader title="Customers" description="The customer list comes next." />
      <CardContent className="text-sm text-gray-600">Served by the customers zone.</CardContent>
    </Card>
  );
}
