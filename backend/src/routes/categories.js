const { Router } = require('express');
const db = require('../db');

const router = Router();

router.get('/', (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.id, c.name, c.slug, c.description, c.parent_id,
              (SELECT COUNT(*)
                 FROM products p
                WHERE p.category_id = c.id AND p.is_active = 1) AS product_count
         FROM categories c
        ORDER BY c.name COLLATE NOCASE`
    )
    .all();

  const byId = new Map(rows.map((row) => [row.id, { ...row, children: [] }]));
  const tree = [];

  for (const node of byId.values()) {
    if (node.parent_id !== null && byId.has(node.parent_id)) {
      byId.get(node.parent_id).children.push(node);
    } else {
      tree.push(node);
    }
  }

  res.json({ data: tree });
});

module.exports = router;
