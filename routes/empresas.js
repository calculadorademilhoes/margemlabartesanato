const express = require('express');
const router = express.Router();
const db = require('../db');

router.get('/', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM empresas ORDER BY nome');
    res.json(rows);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const [[row]] = await db.query('SELECT * FROM empresas WHERE id = ?', [req.params.id]);
    if (!row) return res.status(404).json({ error: 'Não encontrada' });
    res.json(row);
  } catch (err) { next(err); }
});

router.post('/', async (req, res, next) => {
  try {
    const { nome, cnpj, telefone, email, endereco, salario, horasMes, custoFixo } = req.body;
    const [r] = await db.query(
      `INSERT INTO empresas (nome, cnpj, telefone, email, endereco, salario, horasMes, custoFixo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [nome, cnpj || null, telefone || null, email || null, endereco || null,
       salario || null, horasMes || null, custoFixo || null]
    );
    res.status(201).json({ id: r.insertId });
  } catch (err) { next(err); }
});

router.put('/:id', async (req, res, next) => {
  try {
    const { nome, cnpj, telefone, email, endereco, salario, horasMes, custoFixo } = req.body;
    await db.query(
      `UPDATE empresas SET nome=?, cnpj=?, telefone=?, email=?, endereco=?,
       salario=?, horasMes=?, custoFixo=? WHERE id=?`,
      [nome, cnpj || null, telefone || null, email || null, endereco || null,
       salario || null, horasMes || null, custoFixo || null, req.params.id]
    );
    res.json({ msg: 'Atualizada' });
  } catch (err) { next(err); }
});

module.exports = router;
