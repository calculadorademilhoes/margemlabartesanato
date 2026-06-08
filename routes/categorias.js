const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res, next) => {
  try {
    const { empresa_id } = req.query;
    let sql = 'SELECT * FROM categorias';
    const params = [];
    if (empresa_id) { sql += ' WHERE empresa_id = ?'; params.push(empresa_id); }
    sql += ' ORDER BY nome';
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { empresa_id, nome, markup } = req.body;
    const [r] = await db.query(
      'INSERT INTO categorias (empresa_id, nome, markup) VALUES (?, ?, ?)',
      [empresa_id, nome, markup || null]
    );
    res.status(201).json({ id: r.insertId });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { nome, markup } = req.body;
    await db.query('UPDATE categorias SET nome=?, markup=? WHERE id=?',
      [nome, markup || null, req.params.id]);
    res.json({ msg: 'Atualizado' });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await db.query('DELETE FROM categorias WHERE id = ?', [req.params.id]);
    res.json({ msg: 'Excluído' });
  } catch (err) { next(err); }
});

module.exports = router;
