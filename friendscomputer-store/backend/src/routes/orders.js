const crypto = require('crypto');
const router = require('express').Router();
const { pool, withTransaction } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { HttpError, asyncHandler, toPositiveInt, parseJson } = require('../utils/http');

router.use(requireAuth);

/**
 * POST /api/orders  { addressId }
 * Turns the cart into an order inside one transaction. Product rows are locked
 * (SELECT ... FOR UPDATE) so two customers cannot buy the last unit at the same time.
 */
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const addressId = toPositiveInt(req.body.addressId, 'addressId');

    const orderId = await withTransaction(async (conn) => {
      const [[address]] = await conn.query('SELECT * FROM addresses WHERE id = ? AND user_id = ?', [
        addressId,
        req.user.id,
      ]);
      if (!address) throw new HttpError(400, 'Choose a delivery address');

      const [[cart]] = await conn.query('SELECT id FROM carts WHERE user_id = ?', [req.user.id]);
      if (!cart) throw new HttpError(400, 'Your cart is empty');

      const [items] = await conn.query(
        `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock, p.is_active
           FROM cart_items ci JOIN products p ON p.id = ci.product_id
          WHERE ci.cart_id = ?
          FOR UPDATE`,
        [cart.id]
      );
      if (!items.length) throw new HttpError(400, 'Your cart is empty');

      for (const item of items) {
        if (!item.is_active) throw new HttpError(400, `${item.name} is no longer available`);
        if (item.quantity > item.stock) throw new HttpError(400, `Only ${item.stock} of ${item.name} left in stock`);
      }

      const total = Number(items.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2));
      const snapshot = {
        fullName: address.full_name,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      };

      const [order] = await conn.query(
        "INSERT INTO orders (user_id, address_snapshot, total_amount, status) VALUES (?, ?, ?, 'pending')",
        [req.user.id, JSON.stringify(snapshot), total]
      );

      for (const item of items) {
        await conn.query(
          'INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity) VALUES (?, ?, ?, ?, ?)',
          [order.insertId, item.product_id, item.name, item.price, item.quantity]
        );
        await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [item.quantity, item.product_id]);
      }

      await conn.query(
        "INSERT INTO payments (order_id, provider, amount, status) VALUES (?, 'test', ?, 'created')",
        [order.insertId, total]
      );
      await conn.query('DELETE FROM cart_items WHERE cart_id = ?', [cart.id]);
      return order.insertId;
    });

    res.status(201).json(await orderView(orderId, req.user.id));
  })
);

/**
 * POST /api/orders/:id/pay — TEST PAYMENT ONLY.
 * Simulates a successful sandbox payment. With a real gateway (Razorpay, Stripe, …),
 * replace this with a webhook or server-to-server verification of the payment signature;
 * never trust a status sent by the browser.
 */
router.post(
  '/:id/pay',
  asyncHandler(async (req, res) => {
    const id = toPositiveInt(req.params.id, 'id');
    await withTransaction(async (conn) => {
      const [[order]] = await conn.query('SELECT * FROM orders WHERE id = ? AND user_id = ? FOR UPDATE', [
        id,
        req.user.id,
      ]);
      if (!order) throw new HttpError(404, 'Order not found');
      if (order.status !== 'pending') throw new HttpError(400, `Order is already ${order.status}`);
      const reference = `TEST-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
      await conn.query("UPDATE payments SET status = 'success', reference = ? WHERE order_id = ?", [reference, id]);
      await conn.query("UPDATE orders SET status = 'paid' WHERE id = ?", [id]);
    });
    res.json(await orderView(id, req.user.id));
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      `SELECT o.id, o.total_amount, o.status, o.created_at, COUNT(oi.id) AS item_count
         FROM orders o JOIN order_items oi ON oi.order_id = o.id
        WHERE o.user_id = ?
        GROUP BY o.id
        ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    res.json(await orderView(toPositiveInt(req.params.id, 'id'), req.user.id));
  })
);

async function orderView(orderId, userId) {
  const [[order]] = await pool.query('SELECT * FROM orders WHERE id = ? AND user_id = ?', [orderId, userId]);
  if (!order) throw new HttpError(404, 'Order not found');
  const [items] = await pool.query(
    'SELECT product_id, product_name, unit_price, quantity FROM order_items WHERE order_id = ?',
    [orderId]
  );
  const [[payment]] = await pool.query(
    'SELECT provider, reference, amount, status FROM payments WHERE order_id = ?',
    [orderId]
  );
  return { ...order, address_snapshot: parseJson(order.address_snapshot), items, payment: payment || null };
}

module.exports = router;
