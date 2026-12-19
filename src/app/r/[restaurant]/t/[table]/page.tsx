import { GuestApp } from '@/components/guest/GuestApp';

export default async function GuestTablePage({
  params,
  searchParams,
}: {
  params: Promise<{ restaurant: string; table: string }>;
  searchParams: Promise<{ t?: string; as?: string }>;
}) {
  const { restaurant, table } = await params;
  const { t, as } = await searchParams;

  return (
    <GuestApp
      restaurantSlug={restaurant}
      tableCode={table}
      qrToken={t}
      initialAs={as}
    />
  );
}
