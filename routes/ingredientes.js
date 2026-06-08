const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res, next) => {
  try {
    const { empresa_id } = req.query;
    let sql = 'SELECT * FROM ingredientes';
    const params = [];
    if (empresa_id) { sql += ' WHERE empresa_id = ?'; params.push(empresa_id); }
    sql += ' ORDER BY nome';
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const [[row]] = await db.query('SELECT * FROM ingredientes WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Não encontrado' });
    res.json(row);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { empresa_id, nome, unidade, preco, quantidade, fornecedor } = req.body;
    const [r] = await db.query(
      'INSERT INTO ingredientes (empresa_id, nome, unidade, preco, quantidade, fornecedor) VALUES (?, ?, ?, ?, ?, ?)',
      [empresa_id, nome, unidade, preco, quantidade, fornecedor || null]
    );
    res.status(201).json({ id: r.insertId });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { nome, unidade, preco, quantidade, fornecedor } = req.body;
    await db.query(
      'UPDATE ingredientes SET nome=?, unidade=?, preco=?, quantidade=?, fornecedor=? WHERE id=?',
      [nome, unidade, preco, quantidade, fornecedor || null, req.params.id]
    );
    res.json({ msg: 'Atualizado' });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    await db.query('DELETE FROM ingredientes WHERE id = ?', [req.params.id]);
    res.json({ msg: 'Excluído' });
  } catch (err) { next(err); }
});

module.exports = router;
