import { GuestApp } from '@/components/guest/GuestApp';

export default async function ShortTablePage({
  params,
  searchParams,
}: {
  params: Promise<{ table: string }>;
  searchParams: Promise<{ t?: string; as?: string }>;
}) {
  const { table } = await params;
  const { t, as } = await searchParams;

  return (
    <GuestApp
      restaurantSlug="hearth-and-brew"
      tableCode={table}
      qrToken={t}
      initialAs={as}
    />
  );
}
