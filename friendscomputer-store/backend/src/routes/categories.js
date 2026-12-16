const router = require('express').Router();
const { pool } = require('../db');
const { asyncHandler } = require('../utils/http');

// Public: active categories with their active product counts
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const [rows] = await pool.query(
      `SELECT c.id, c.name, c.slug,
              COUNT(p.id) AS product_count
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
        WHERE c.is_active = 1
        GROUP BY c.id
        ORDER BY c.name`
    );
    res.json(rows);
  })
);

module.exports = router;
