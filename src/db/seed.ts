import { resetDb } from './store';

function main() {
  const db = resetDb();
  console.log(
    `Seeded ${db.restaurants.length} restaurants (${db.restaurants
      .map((r) => r.name)
      .join(', ')}), ${db.tables.length} tables, ${db.menuItems.length} menu items, ${
      db.staff.length
    } staff profiles.`
  );
}

main();
