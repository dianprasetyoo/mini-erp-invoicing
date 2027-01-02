import { Card, CardContent, CardHeader } from '@mini-erp/ui';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <Card>
        <CardHeader title="Mini ERP" description="The dashboard lands here." />
        <CardContent className="text-sm text-gray-600">web-shell is running.</CardContent>
      </Card>
    </main>
  );
}
