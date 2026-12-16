const router = require('express').Router();
const { pool } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { imagesFor } = require('../services/productImages');
const { HttpError, asyncHandler, toPositiveInt } = require('../utils/http');

router.use(requireAuth);

/** Returns the user's cart id, creating the cart on first use. */
async function cartIdFor(userId) {
  await pool.query('INSERT IGNORE INTO carts (user_id) VALUES (?)', [userId]);
  const [[cart]] = await pool.query('SELECT id FROM carts WHERE user_id = ?', [userId]);
  return cart.id;
}

async function cartView(userId) {
  const cartId = await cartIdFor(userId);
  const [rows] = await pool.query(
    `SELECT ci.product_id, ci.quantity, p.name, p.slug, p.price, p.stock, p.is_active
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
      WHERE ci.cart_id = ?
      ORDER BY ci.id`,
    [cartId]
  );
  const images = await imagesFor(rows.map((r) => r.product_id));
  const items = rows.map((r) => ({
    productId: r.product_id,
    name: r.name,
    slug: r.slug,
    price: r.price,
    quantity: r.quantity,
    stock: r.stock,
    available: Boolean(r.is_active) && r.stock >= r.quantity,
    lineTotal: Number((r.price * r.quantity).toFixed(2)),
    image: images[r.product_id]?.[0]?.url || null,
  }));
  const subtotal = Number(items.reduce((sum, i) => sum + i.lineTotal, 0).toFixed(2));
  return { items, subtotal, count: items.reduce((n, i) => n + i.quantity, 0) };
}

async function assertStock(productId, quantity) {
  const [[product]] = await pool.query('SELECT stock, is_active FROM products WHERE id = ?', [productId]);
  if (!product || !product.is_active) throw new HttpError(404, 'Product not found');
  if (quantity > product.stock) throw new HttpError(400, `Only ${product.stock} left in stock`);
}

router.get('/', asyncHandler(async (req, res) => res.json(await cartView(req.user.id))));

// POST /api/cart/items  { productId, quantity }  — adds to existing quantity
router.post(
  '/items',
  asyncHandler(async (req, res) => {
    const productId = toPositiveInt(req.body.productId, 'productId');
    const quantity = toPositiveInt(req.body.quantity ?? 1, 'quantity');
    const cartId = await cartIdFor(req.user.id);
    const [[current]] = await pool.query(
      'SELECT quantity FROM cart_items WHERE cart_id = ? AND product_id = ?',
      [cartId, productId]
    );
    await assertStock(productId, (current?.quantity || 0) + quantity);
    await pool.query(
      `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
      [cartId, productId, quantity]
    );
    res.status(201).json(await cartView(req.user.id));
  })
);

// PATCH /api/cart/items/:productId  { quantity }  — sets the quantity
router.patch(
  '/items/:productId',
  asyncHandler(async (req, res) => {
    const productId = toPositiveInt(req.params.productId, 'productId');
    const quantity = toPositiveInt(req.body.quantity, 'quantity');
    await assertStock(productId, quantity);
    const cartId = await cartIdFor(req.user.id);
    await pool.query('UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND product_id = ?', [
      quantity,
      cartId,
      productId,
    ]);
    res.json(await cartView(req.user.id));
  })
);

router.delete(
  '/items/:productId',
  asyncHandler(async (req, res) => {
    const productId = toPositiveInt(req.params.productId, 'productId');
    const cartId = await cartIdFor(req.user.id);
    await pool.query('DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?', [cartId, productId]);
    res.json(await cartView(req.user.id));
  })
);

module.exports = router;
