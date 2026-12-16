const router = require('express').Router();
const { pool, withTransaction } = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { imagesFor } = require('../services/productImages');
const s3 = require('../s3');
const {
  HttpError,
  asyncHandler,
  requireFields,
  toPositiveInt,
  toNonNegativeNumber,
  slugify,
  parseJson,
} = require('../utils/http');

router.use(requireAuth, requireAdmin);

const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];

/* ---------- Dashboard ---------- */

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const [[sales]] = await pool.query(
      "SELECT COUNT(*) AS orders, COALESCE(SUM(total_amount), 0) AS revenue FROM orders WHERE status <> 'cancelled'"
    );
    const [[customers]] = await pool.query("SELECT COUNT(*) AS n FROM users WHERE role = 'customer'");
    const [[lowStock]] = await pool.query('SELECT COUNT(*) AS n FROM products WHERE is_active = 1 AND stock <= 5');
    const [byStatus] = await pool.query('SELECT status, COUNT(*) AS n FROM orders GROUP BY status');
    res.json({
      orders: sales.orders,
      revenue: sales.revenue,
      customers: customers.n,
      lowStockProducts: lowStock.n,
      ordersByStatus: Object.fromEntries(byStatus.map((r) => [r.status, r.n])),
    });
  })
);

/* ---------- Categories ---------- */

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY name');
    res.json(rows);
  })
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    requireFields(req.body, ['name']);
    const name = String(req.body.name).trim();
    const [result] = await pool.query('INSERT INTO categories (name, slug) VALUES (?, ?)', [name, slugify(name)]);
    const [[row]] = await pool.query('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    res.status(201).json(row);
  })
);

router.put(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const id = toPositiveInt(req.params.id, 'id');
    requireFields(req.body, ['name']);
    const name = String(req.body.name).trim();
    const isActive = req.body.isActive === undefined ? 1 : req.body.isActive ? 1 : 0;
    const [result] = await pool.query('UPDATE categories SET name = ?, slug = ?, is_active = ? WHERE id = ?', [
      name,
      slugify(name),
      isActive,
      id,
    ]);
    if (!result.affectedRows) throw new HttpError(404, 'Category not found');
    const [[row]] = await pool.query('SELECT * FROM categories WHERE id = ?', [id]);
    res.json(row);
  })
);

/* ---------- Products ---------- */

function productInput(body) {
  requireFields(body, ['name', 'categoryId', 'price', 'stock']);
  const specs = body.specs && typeof body.specs === 'object' ? body.specs : {};
  return {
    name: String(body.name).trim(),
    slug: slugify(body.slug || body.name),
    categoryId: toPositiveInt(body.categoryId, 'categoryId'),
    description: String(body.description || ''),
    specs: JSON.stringify(specs),
    price: toNonNegativeNumber(body.price, 'price'),
    stock: Math.floor(toNonNegativeNumber(body.stock, 'stock')),
    isActive: body.isActive === undefined ? 1 : body.isActive ? 1 : 0,
  };
}

router.get(
  '/products',
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query(
      `SELECT p.*, c.name AS category FROM products p JOIN categories c ON c.id = p.category_id
        ORDER BY p.created_at DESC`
    );
    const images = await imagesFor(rows.map((r) => r.id));
    res.json(rows.map((r) => ({ ...r, specs: parseJson(r.specs), images: images[r.id] || [] })));
  })
);

router.post(
  '/products',
  asyncHandler(async (req, res) => {
    const p = productInput(req.body);
    const [result] = await pool.query(
      `INSERT INTO products (category_id, name, slug, description, specs, price, stock, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [p.categoryId, p.name, p.slug, p.description, p.specs, p.price, p.stock, p.isActive]
    );
    const [[row]] = await pool.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
    res.status(201).json(row);
  })
);

router.put(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const id = toPositiveInt(req.params.id, 'id');
    const p = productInput(req.body);
    const [result] = await pool.query(
      `UPDATE products SET category_id = ?, name = ?, slug = ?, description = ?, specs = ?,
              price = ?, stock = ?, is_active = ?
        WHERE id = ?`,
      [p.categoryId, p.name, p.slug, p.description, p.specs, p.price, p.stock, p.isActive, id]
    );
    if (!result.affectedRows) throw new HttpError(404, 'Product not found');
    const [[row]] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    res.json(row);
  })
);

router.patch(
  '/products/:id/stock',
  asyncHandler(async (req, res) => {
    const id = toPositiveInt(req.params.id, 'id');
    const stock = Math.floor(toNonNegativeNumber(req.body.stock, 'stock'));
    const [result] = await pool.query('UPDATE products SET stock = ? WHERE id = ?', [stock, id]);
    if (!result.affectedRows) throw new HttpError(404, 'Product not found');
    res.json({ id, stock });
  })
);

// Deactivate (soft delete) so past orders keep their product reference
router.delete(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const id = toPositiveInt(req.params.id, 'id');
    const [result] = await pool.query('UPDATE products SET is_active = 0 WHERE id = ?', [id]);
    if (!result.affectedRows) throw new HttpError(404, 'Product not found');
    res.status(204).end();
  })
);

/* ---------- Product images (S3 presigned uploads) ---------- */

// POST /api/admin/uploads  { productId, fileName, contentType, size }
router.post(
  '/uploads',
  asyncHandler(async (req, res) => {
    if (!s3.isConfigured()) throw new HttpError(500, 'S3_BUCKET is not set on the server');
    requireFields(req.body, ['productId', 'fileName', 'contentType']);
    const productId = toPositiveInt(req.body.productId, 'productId');
    const { fileName, contentType } = req.body;
    if (!s3.ALLOWED_TYPES.includes(contentType)) throw new HttpError(400, 'Only JPG, PNG or WEBP images');
    if (Number(req.body.size) > 5 * 1024 * 1024) throw new HttpError(400, 'Images must be 5 MB or smaller');

    const safeName = String(fileName).replace(/[^a-zA-Z0-9._-]/g, '').slice(-80) || 'image';
    const key = `products/${productId}/${Date.now()}-${safeName}`;
    res.json({ url: await s3.uploadUrl(key, contentType), key });
  })
);

// POST /api/admin/products/:id/images  { key, altText }  — saves an uploaded key
router.post(
  '/products/:id/images',
  asyncHandler(async (req, res) => {
    const productId = toPositiveInt(req.params.id, 'id');
    requireFields(req.body, ['key']);
    const key = String(req.body.key);
    if (!key.startsWith(`products/${productId}/`)) throw new HttpError(400, 'Image key does not belong to this product');
    const [[{ next }]] = await pool.query(
      'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM product_images WHERE product_id = ?',
      [productId]
    );
    const [result] = await pool.query(
      'INSERT INTO product_images (product_id, s3_key, alt_text, sort_order) VALUES (?, ?, ?, ?)',
      [productId, key, String(req.body.altText || ''), next]
    );
    res.status(201).json({ id: result.insertId, key, url: await s3.imageUrl(key) });
  })
);

router.delete(
  '/images/:id',
  asyncHandler(async (req, res) => {
    const id = toPositiveInt(req.params.id, 'id');
    const [[image]] = await pool.query('SELECT s3_key FROM product_images WHERE id = ?', [id]);
    if (!image) throw new HttpError(404, 'Image not found');
    await s3.deleteObject(image.s3_key);
    await pool.query('DELETE FROM product_images WHERE id = ?', [id]);
    res.status(204).end();
  })
);

/* ---------- Orders ---------- */

router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const params = [];
    let where = '';
    if (ORDER_STATUSES.includes(req.query.status)) {
      where = 'WHERE o.status = ?';
      params.push(req.query.status);
    }
    const [rows] = await pool.query(
      `SELECT o.id, o.total_amount, o.status, o.created_at, u.name AS customer, u.email,
              p.status AS payment_status, p.reference AS payment_reference
         FROM orders o
         JOIN users u ON u.id = o.user_id
         LEFT JOIN payments p ON p.order_id = o.id
        ${where}
        ORDER BY o.created_at DESC
        LIMIT 200`,
      params
    );
    res.json(rows);
  })
);

router.patch(
  '/orders/:id/status',
  asyncHandler(async (req, res) => {
    const id = toPositiveInt(req.params.id, 'id');
    const { status } = req.body;
    if (!ORDER_STATUSES.includes(status)) throw new HttpError(400, `Status must be one of ${ORDER_STATUSES.join(', ')}`);
    await withTransaction(async (conn) => {
      const [[order]] = await conn.query('SELECT status FROM orders WHERE id = ? FOR UPDATE', [id]);
      if (!order) throw new HttpError(404, 'Order not found');
      if (order.status === 'cancelled' && status !== 'cancelled') {
        throw new HttpError(400, 'A cancelled order cannot be reopened');
      }
      // Cancelling returns the items to stock
      if (status === 'cancelled' && order.status !== 'cancelled') {
        const [items] = await conn.query('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [id]);
        for (const item of items) {
          await conn.query('UPDATE products SET stock = stock + ? WHERE id = ?', [item.quantity, item.product_id]);
        }
      }
      await conn.query('UPDATE orders SET status = ? WHERE id = ?', [status, id]);
    });
    res.json({ id, status });
  })
);

module.exports = router;
