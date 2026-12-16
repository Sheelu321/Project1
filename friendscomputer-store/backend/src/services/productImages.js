const { pool } = require('../db');
const { imageUrl } = require('../s3');

/** Returns { [productId]: [{ id, key, alt, url }] } for the given product ids, in display order. */
async function imagesFor(productIds) {
  if (!productIds.length) return {};
  const [rows] = await pool.query(
    `SELECT id, product_id, s3_key, alt_text
       FROM product_images
      WHERE product_id IN (?)
      ORDER BY sort_order, id`,
    [productIds]
  );
  const urls = await Promise.all(rows.map((r) => imageUrl(r.s3_key)));
  const map = {};
  rows.forEach((r, i) => {
    (map[r.product_id] ||= []).push({ id: r.id, key: r.s3_key, alt: r.alt_text, url: urls[i] });
  });
  return map;
}

module.exports = { imagesFor };
