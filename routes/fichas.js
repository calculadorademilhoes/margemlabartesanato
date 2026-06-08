const express = require('express');
const router = express.Router();
const db = require('../db');
const { calcularCustoFicha } = require('../services/calcularCusto');

// GET todas as fichas (com filtro opcional por empresa)
router.get('/', async (req, res, next) => {
  try {
    const { empresa_id } = req.query;
    let sql = `
      SELECT f.*, c.nome AS categoria_nome
      FROM fichas f 
      LEFT JOIN categorias c ON c.id = f.categoria_id
    `;
    const params = [];
    if (empresa_id) {
      sql += ' WHERE f.empresa_id = ?';
      params.push(empresa_id);
    }
    sql += ' ORDER BY f.nome';

    const [fichas] = await db.query(sql, params);
    res.json(fichas);
  } catch (err) { next(err); }
});

// GET ficha por ID (com ingredientes, embalagens e sub-receitas)
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const [[ficha]] = await db.query('SELECT * FROM fichas WHERE id = ?', [id]);
    if (!ficha) return res.status(404).json({ error: 'Ficha não encontrada' });

    const [ingredientes] = await db.query(`
      SELECT fi.*, i.nome, i.unidade, i.preco, i.quantidade AS qtd_base, i.custoUnitario
      FROM ficha_ingredientes fi
      JOIN ingredientes i ON i.id = fi.ingrediente_id
      WHERE fi.ficha_id = ?
    `, [id]);

    const [embalagens] = await db.query(`
      SELECT fe.*, e.nome, e.preco, e.fornecedor
      FROM ficha_embalagens fe
      JOIN embalagens e ON e.id = fe.embalagem_id
      WHERE fe.ficha_id = ?
    `, [id]);

    const [subReceitas] = await db.query(`
      SELECT fs.*, f.nome, f.rendimento, f.precoVenda
      FROM ficha_sub_receitas fs
      JOIN fichas f ON f.id = fs.sub_receita_id
      WHERE fs.ficha_id = ?
    `, [id]);

    res.json({ ...ficha, ingredientes, embalagens, subReceitas });
  } catch (err) { next(err); }
});

// POST criar ficha (transação completa)
router.post('/', async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const {
      empresa_id, nome, tipo, categoria_id, rendimento, validade,
      tempoPreparo, tempoTotal, precoVenda, observacoes,
      ingredientes = [], embalagens = [], subReceitas = []
    } = req.body;

    if (!empresa_id || !nome) {
      return res.status(400).json({ error: 'empresa_id e nome são obrigatórios' });
    }

    const [result] = await conn.query(`
      INSERT INTO fichas
        (empresa_id, nome, tipo, categoria_id, rendimento, validade,
         tempoPreparo, tempoTotal, precoVenda, observacoes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [empresa_id, nome, tipo || null, categoria_id || null, rendimento || 1,
        validade || null, tempoPreparo || 0, tempoTotal || 0,
        precoVenda || 0, observacoes || null]);

    const fichaId = result.insertId;

    // Ingredientes
    for (const ing of ingredientes) {
      await conn.query(
        'INSERT INTO ficha_ingredientes (ficha_id, ingrediente_id, quantidade) VALUES (?, ?, ?)',
        [fichaId, ing.ingrediente_id, ing.quantidade]
      );
    }

    // Embalagens
    for (const emb of embalagens) {
      await conn.query(
        'INSERT INTO ficha_embalagens (ficha_id, embalagem_id, quantidade) VALUES (?, ?, ?)',
        [fichaId, emb.embalagem_id, emb.quantidade]
      );
    }

    // Sub-receitas
    for (const sub of subReceitas) {
      if (sub.sub_receita_id == fichaId) continue; // evita auto-referência
      await conn.query(
        'INSERT INTO ficha_sub_receitas (ficha_id, sub_receita_id, quantidade) VALUES (?, ?, ?)',
        [fichaId, sub.sub_receita_id, sub.quantidade]
      );
    }

    await conn.commit();
    res.status(201).json({ id: fichaId, msg: 'Ficha criada com sucesso' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// PUT atualizar ficha
router.put('/:id', async (req, res, next) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { id } = req.params;
    const {
      nome, tipo, categoria_id, rendimento, validade,
      tempoPreparo, tempoTotal, precoVenda, observacoes,
      ingredientes = [], embalagens = [], subReceitas = []
    } = req.body;

    await conn.query(`
      UPDATE fichas SET
        nome = ?, tipo = ?, categoria_id = ?, rendimento = ?, validade = ?,
        tempoPreparo = ?, tempoTotal = ?, precoVenda = ?, observacoes = ?
      WHERE id = ?
    `, [nome, tipo || null, categoria_id || null, rendimento || 1,
        validade || null, tempoPreparo || 0, tempoTotal || 0,
        precoVenda || 0, observacoes || null, id]);

    // Limpa relacionamentos antigos e reinsere
    await conn.query('DELETE FROM ficha_ingredientes WHERE ficha_id = ?', [id]);
    await conn.query('DELETE FROM ficha_embalagens WHERE ficha_id = ?', [id]);
    await conn.query('DELETE FROM ficha_sub_receitas WHERE ficha_id = ?', [id]);

    for (const ing of ingredientes) {
      await conn.query(
        'INSERT INTO ficha_ingredientes (ficha_id, ingrediente_id, quantidade) VALUES (?, ?, ?)',
        [id, ing.ingrediente_id, ing.quantidade]
      );
    }
    for (const emb of embalagens) {
      await conn.query(
        'INSERT INTO ficha_embalagens (ficha_id, embalagem_id, quantidade) VALUES (?, ?, ?)',
        [id, emb.embalagem_id, emb.quantidade]
      );
    }
    for (const sub of subReceitas) {
      if (sub.sub_receita_id == id) continue;
      await conn.query(
        'INSERT INTO ficha_sub_receitas (ficha_id, sub_receita_id, quantidade) VALUES (?, ?, ?)',
        [id, sub.sub_receita_id, sub.quantidade]
      );
    }

    await conn.commit();
    res.json({ msg: 'Ficha atualizada' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// DELETE ficha (cascade cuida dos filhos)
router.delete('/:id', async (req, res, next) => {
  try {
    await db.query('DELETE FROM ficha_ingredientes WHERE ficha_id = ?', [req.params.id]);
    await db.query('DELETE FROM ficha_embalagens WHERE ficha_id = ?', [req.params.id]);
    await db.query('DELETE FROM ficha_sub_receitas WHERE ficha_id = ?', [req.params.id]);
    await db.query('DELETE FROM fichas WHERE id = ?', [req.params.id]);
    res.json({ msg: 'Ficha excluída' });
  } catch (err) { next(err); }
});
// GET cálculo de custo da ficha (com sub-receitas recursivas)
router.get('/:id/custo', async (req, res, next) => {
  try {
    const fichaId = parseInt(req.params.id, 10);
    if (isNaN(fichaId)) {
      return res.status(400).json({ error: 'ID inválido' });
    }

    const resultado = await calcularCustoFicha(fichaId);
    res.json(resultado);
  } catch (err) {
    console.error('Erro ao calcular custo:', err);
    res.status(500).json({ error: err.message });
  }
});


module.exports = router;
