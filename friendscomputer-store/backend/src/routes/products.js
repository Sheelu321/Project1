const router = require('express').Router();
const { pool } = require('../db');
const { imagesFor } = require('../services/productImages');
const { HttpError, asyncHandler, parseJson } = require('../utils/http');

const SORTS = {
  newest: 'p.created_at DESC',
  price_asc: 'p.price ASC',
  price_desc: 'p.price DESC',
  name: 'p.name ASC',
};

/**
 * GET /api/products?q=&category=<slug>&sort=newest&page=1&limit=12
 * Public product listing with search, category filter and pagination.
 */
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(48, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
    const where = ['p.is_active = 1', 'c.is_active = 1'];
    const params = [];

    if (req.query.q) {
      where.push('(p.name LIKE ? OR p.description LIKE ?)');
      const like = `%${String(req.query.q).trim()}%`;
      params.push(like, like);
    }
    if (req.query.category) {
      where.push('c.slug = ?');
      params.push(String(req.query.category));
    }
    const orderBy = SORTS[req.query.sort] || SORTS.newest;
    const whereSql = where.join(' AND ');

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM products p JOIN categories c ON c.id = p.category_id WHERE ${whereSql}`,
      params
    );
    const [rows] = await pool.query(
      `SELECT p.id, p.name, p.slug, p.price, p.stock, c.name AS category, c.slug AS category_slug
         FROM products p JOIN categories c ON c.id = p.category_id
        WHERE ${whereSql}
        ORDER BY ${orderBy}
        LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit]
    );

    const images = await imagesFor(rows.map((r) => r.id));
    const items = rows.map((r) => ({ ...r, image: images[r.id]?.[0]?.url || null }));
    res.json({ items, page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) });
  })
);

/** GET /api/products/:slugOrId — product detail with all images. */
router.get(
  '/:slugOrId',
  asyncHandler(async (req, res) => {
    const key = req.params.slugOrId;
    const byId = /^\d+$/.test(key);
    const [rows] = await pool.query(
      `SELECT p.id, p.name, p.slug, p.description, p.specs, p.price, p.stock,
              c.name AS category, c.slug AS category_slug
         FROM products p JOIN categories c ON c.id = p.category_id
        WHERE p.is_active = 1 AND ${byId ? 'p.id' : 'p.slug'} = ?`,
      [byId ? Number(key) : key]
    );
    if (!rows.length) throw new HttpError(404, 'Product not found');
    const product = { ...rows[0], specs: parseJson(rows[0].specs) };
    const images = await imagesFor([product.id]);
    product.images = images[product.id] || [];
    res.json(product);
  })
);

module.exports = router;
