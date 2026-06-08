import { pool } from '../config/db.js';

const STORES = [
  { id: 101, name: 'Pune Central' },
  { id: 102, name: 'Mumbai Express' },
  { id: 103, name: 'Kolhapur Fresh' },
  { id: 104, name: 'Nashik Mart' },
  { id: 105, name: 'Nagpur Hub' },
];

const ITEMS = [
  { id: 1, name: 'Wireless Mouse', price: 599 },
  { id: 2, name: 'Mechanical Keyboard', price: 2499 },
  { id: 3, name: 'USB-C Cable', price: 299 },
  { id: 4, name: 'Laptop Stand', price: 999 },
  { id: 5, name: 'Webcam', price: 1599 },
  { id: 6, name: 'Headphones', price: 1299 },
  { id: 7, name: 'SSD 512GB', price: 3999 },
  { id: 8, name: 'Monitor 24 inch', price: 8999 },
  { id: 9, name: 'Office Chair', price: 5999 },
  { id: 10, name: 'Notebook', price: 199 },
];

export async function archiveOldOrders() {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const result = await client.query(`
      WITH eligible AS (
        SELECT *
        FROM orders
        WHERE order_date < CURRENT_TIMESTAMP - INTERVAL '30 days'
      ),
      inserted AS (
        INSERT INTO orders_archive (
          id, store_id, store_name, item_id, item_name, quantity, unit_price,
          total_amount, order_date, customer_email, created_at, archived_at
        )
        SELECT
          id, store_id, store_name, item_id, item_name, quantity, unit_price,
          total_amount, order_date, customer_email, created_at, CURRENT_TIMESTAMP
        FROM eligible
        ON CONFLICT (id) DO UPDATE SET
          archived_at = CURRENT_TIMESTAMP
        RETURNING id
      ),
      deleted AS (
        DELETE FROM orders
        WHERE id IN (SELECT id FROM inserted)
        RETURNING id
      )
      SELECT
        (SELECT COUNT(*)::int FROM eligible) AS eligible_count,
        (SELECT COUNT(*)::int FROM deleted) AS archived_count,
        (SELECT COUNT(*)::int FROM orders WHERE order_date < CURRENT_TIMESTAMP - INTERVAL '30 days') AS remaining_eligible;
    `);

    await client.query('COMMIT');

    const data = result.rows[0];
    return {
      eligibleCount: Number(data.eligible_count || 0),
      archivedCount: Number(data.archived_count || 0),
      remainingEligible: Number(data.remaining_eligible || 0),
    };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function createDemoOldOrders(count = 25) {
  const safeCount = Math.min(Math.max(Number(count) || 25, 1), 100);

  const values = Array.from({ length: safeCount }, (_, index) => {
    const store = STORES[index % STORES.length];
    const item = ITEMS[index % ITEMS.length];
    const quantity = (index % 5) + 1;
    const ageInDays = 35 + (index % 55);

    return {
      store,
      item,
      quantity,
      ageInDays,
      email: `demo.customer${Date.now()}${index}@example.com`,
    };
  });

  const params = [];
  const rowsSql = values
    .map((row, index) => {
      const base = index * 7;
      params.push(
        row.store.id,
        row.store.name,
        row.item.id,
        row.item.name,
        row.quantity,
        row.item.price,
        row.email,
      );

      return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5}, $${base + 6}, CURRENT_TIMESTAMP - INTERVAL '${row.ageInDays} days', $${base + 7})`;
    })
    .join(',\n');

  const { rowCount } = await pool.query(
    `
      INSERT INTO orders (store_id, store_name, item_id, item_name, quantity, unit_price, order_date, customer_email)
      VALUES ${rowsSql};
    `,
    params,
  );

  return { insertedCount: rowCount };
}
