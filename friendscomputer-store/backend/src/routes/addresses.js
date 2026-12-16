const router = require('express').Router();
const { pool, withTransaction } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { HttpError, asyncHandler, requireFields, toPositiveInt } = require('../utils/http');

router.use(requireAuth);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [rows] = await pool.query(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
      [req.user.id]
    );
    res.json(rows);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    requireFields(req.body, ['fullName', 'phone', 'line1', 'city', 'state', 'pincode']);
    const { fullName, phone, line1, line2 = '', city, state, pincode, isDefault = false } = req.body;
    if (!/^\d{6}$/.test(String(pincode))) throw new HttpError(400, 'PIN code must be 6 digits');
    if (!/^[0-9+\-\s]{10,15}$/.test(String(phone))) throw new HttpError(400, 'Enter a valid phone number');

    const id = await withTransaction(async (conn) => {
      const [[{ n }]] = await conn.query('SELECT COUNT(*) AS n FROM addresses WHERE user_id = ?', [req.user.id]);
      const makeDefault = Boolean(isDefault) || n === 0;
      if (makeDefault) await conn.query('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
      const [result] = await conn.query(
        `INSERT INTO addresses (user_id, full_name, phone, line1, line2, city, state, pincode, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, fullName, phone, line1, line2, city, state, pincode, makeDefault ? 1 : 0]
      );
      return result.insertId;
    });
    const [[address]] = await pool.query('SELECT * FROM addresses WHERE id = ?', [id]);
    res.status(201).json(address);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = toPositiveInt(req.params.id, 'id');
    const [result] = await pool.query('DELETE FROM addresses WHERE id = ? AND user_id = ?', [id, req.user.id]);
    if (!result.affectedRows) throw new HttpError(404, 'Address not found');
    res.status(204).end();
  })
);

module.exports = router;
