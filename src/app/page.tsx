import { DirectMenuHome } from '@/components/guest/DirectMenuHome';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string; t?: string; as?: string }>;
}) {
  const { table, t, as } = await searchParams;
  return (
    <DirectMenuHome
      initialTable={table || 'T1'}
      qrToken={t}
      initialAs={as}
    />
  );
}
