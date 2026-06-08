const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const db = require('./config/db');
const app = express();
const PORT = process.env.PORT || 3000;

// ==========================================
//  MIDDLEWARES
// ==========================================

// ✅ Helmet COM configuração de CSP corrigida
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "'unsafe-eval'",
          "https://cdn.jsdelivr.net",
          "https://cdnjs.cloudflare.com"
        ],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.jsdelivr.net",
          "https://cdnjs.cloudflare.com",
          "https://fonts.googleapis.com"
        ],
        fontSrc: [
          "'self'",
          "https://fonts.gstatic.com",
          "https://cdnjs.cloudflare.com"
        ],
        imgSrc: ["'self'", "data:", "blob:"],
        connectSrc: ["'self'"],
      },
    },
  })
);

app.use(cors());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
//  INIT — Cria tabelas se não existirem
// ==========================================
async function initDB() {
  await db.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id          VARCHAR(64)  PRIMARY KEY,
      nome        VARCHAR(200) NOT NULL,
      empresa     VARCHAR(200),
      email       VARCHAR(200) UNIQUE NOT NULL,
      whatsapp    VARCHAR(30),
      senha_hash  VARCHAR(100) NOT NULL,
      criado_em   DATETIME DEFAULT NOW()
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS app_data (
      user_id       VARCHAR(64) PRIMARY KEY,
      dados         LONGTEXT    NOT NULL,
      atualizado_em DATETIME    DEFAULT NOW() ON UPDATE NOW(),
      FOREIGN KEY (user_id) REFERENCES usuarios(id) ON DELETE CASCADE
    )
  `);
  console.log('✅ Tabelas verificadas/criadas.');
}
initDB().catch(err => console.error('❌ initDB:', err.message));

// ==========================================
//  AUTH
// ==========================================
app.post('/api/auth/register', async (req, res) => {
  try {
    const { id, nome, empresa, email, whatsapp, senhaHash } = req.body;
    if (!id || !nome || !email || !senhaHash)
      return res.status(400).json({ error: 'Campos obrigatórios ausentes.' });
    await db.query(
      'INSERT INTO usuarios (id, nome, empresa, email, whatsapp, senha_hash) VALUES (?,?,?,?,?,?)',
      [id, nome, empresa || '', email.toLowerCase(), whatsapp || null, senhaHash]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ error: 'E-mail já cadastrado.' });
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, senhaHash } = req.body;
    const [rows] = await db.query(
      'SELECT id, nome, empresa, email, whatsapp, criado_em FROM usuarios WHERE email=? AND senha_hash=?',
      [email.toLowerCase(), senhaHash]
    );
    if (!rows.length) return res.status(401).json({ error: 'E-mail ou senha incorretos.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
//  SYNC DE DADOS (estado completo do app)
// ==========================================
app.get('/api/data/:userId', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT dados, atualizado_em FROM app_data WHERE user_id=?',
      [req.params.userId]
    );
    if (!rows.length) return res.json(null);
    res.json({ dados: JSON.parse(rows[0].dados), atualizadoEm: rows[0].atualizado_em });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/data/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const dados = JSON.stringify(req.body);
    await db.query(
      `INSERT INTO app_data (user_id, dados) VALUES (?,?)
       ON DUPLICATE KEY UPDATE dados=?, atualizado_em=NOW()`,
      [userId, dados, dados]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
//  EMPRESAS
// ==========================================
app.get('/api/empresas', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM empresas ORDER BY nome');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.get('/api/empresas/:id', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM empresas WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Empresa não encontrada' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/empresas', async (req, res) => {
  try {
    const { nome, cnpj, telefone, email, endereco, salario, horasMes, custoFixo } = req.body;
    
    // Validação básica
    if (!nome || nome.trim().length < 2) {
      return res.status(400).json({ error: 'Nome é obrigatório (mín. 2 caracteres)' });
    }

    const [result] = await db.query(
      'INSERT INTO empresas (nome, cnpj, telefone, email, endereco, salario, horasMes, custoFixo) VALUES (?,?,?,?,?,?,?,?)',
      [nome.trim(), cnpj, telefone, email, endereco, salario || 1412, horasMes || 220, custoFixo || 0]
    );
    res.status(201).json({ id: result.insertId, message: 'Empresa criada!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/empresas/:id', async (req, res) => {
  try {
    const { nome, cnpj, telefone, email, endereco, salario, horasMes, custoFixo } = req.body;
    await db.query(
      'UPDATE empresas SET nome=?, cnpj=?, telefone=?, email=?, endereco=?, salario=?, horasMes=?, custoFixo=? WHERE id=?',
      [nome, cnpj, telefone, email, endereco, salario, horasMes, custoFixo, req.params.id]
    );
    res.json({ message: 'Empresa atualizada!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/empresas/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM empresas WHERE id = ?', [req.params.id]);
    res.json({ message: 'Empresa excluída!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
//  CATEGORIAS
// ==========================================
app.get('/api/empresas/:empresaId/categorias', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM categorias WHERE empresa_id = ? ORDER BY nome', [req.params.empresaId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/empresas/:empresaId/categorias', async (req, res) => {
  try {
    const { nome, markup } = req.body;
    const [result] = await db.query(
      'INSERT INTO categorias (empresa_id, nome, markup) VALUES (?,?,?)',
      [req.params.empresaId, nome, markup || 2.0]
    );
    res.json({ id: result.insertId, message: 'Categoria criada!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/categorias/:id', async (req, res) => {
  try {
    const { nome, markup } = req.body;
    await db.query('UPDATE categorias SET nome=?, markup=? WHERE id=?', [nome, markup, req.params.id]);
    res.json({ message: 'Categoria atualizada!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/categorias/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM categorias WHERE id = ?', [req.params.id]);
    res.json({ message: 'Categoria excluída!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
//  INGREDIENTES
// ==========================================
app.get('/api/empresas/:empresaId/ingredientes', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM ingredientes WHERE empresa_id = ? ORDER BY nome', [req.params.empresaId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/empresas/:empresaId/ingredientes', async (req, res) => {
  try {
    const { nome, unidade, preco, quantidade, fornecedor } = req.body;
    const [result] = await db.query(
      'INSERT INTO ingredientes (empresa_id, nome, unidade, preco, quantidade, fornecedor) VALUES (?,?,?,?,?,?)',
      [req.params.empresaId, nome, unidade, preco, quantidade, fornecedor]
    );
    res.json({ id: result.insertId, message: 'Ingrediente criado!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/ingredientes/:id', async (req, res) => {
  try {
    const { nome, unidade, preco, quantidade, fornecedor } = req.body;
    await db.query(
      'UPDATE ingredientes SET nome=?, unidade=?, preco=?, quantidade=?, fornecedor=? WHERE id=?',
      [nome, unidade, preco, quantidade, fornecedor, req.params.id]
    );
    res.json({ message: 'Ingrediente atualizado!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/ingredientes/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM ingredientes WHERE id = ?', [req.params.id]);
    res.json({ message: 'Ingrediente excluído!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
//  EMBALAGENS
// ==========================================
app.get('/api/empresas/:empresaId/embalagens', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM embalagens WHERE empresa_id = ? ORDER BY nome', [req.params.empresaId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/empresas/:empresaId/embalagens', async (req, res) => {
  try {
    const { nome, preco, fornecedor } = req.body;
    const [result] = await db.query(
      'INSERT INTO embalagens (empresa_id, nome, preco, fornecedor) VALUES (?,?,?,?)',
      [req.params.empresaId, nome, preco, fornecedor]
    );
    res.json({ id: result.insertId, message: 'Embalagem criada!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/embalagens/:id', async (req, res) => {
  try {
    const { nome, preco, fornecedor } = req.body;
    await db.query('UPDATE embalagens SET nome=?, preco=?, fornecedor=? WHERE id=?', [nome, preco, fornecedor, req.params.id]);
    res.json({ message: 'Embalagem atualizada!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/embalagens/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM embalagens WHERE id = ?', [req.params.id]);
    res.json({ message: 'Embalagem excluída!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
//  FICHAS TÉCNICAS (OTIMIZADO)
// ==========================================

// GET todas as fichas de uma empresa (OTIMIZADO - 3 queries em vez de N+1)
app.get('/api/empresas/:empresaId/fichas', async (req, res) => {
  try {
    // 1. Busca todas as fichas
    const [fichas] = await db.query(`
      SELECT f.*, c.nome AS categoriaNome, c.markup
      FROM fichas f
      LEFT JOIN categorias c ON f.categoria_id = c.id
      WHERE f.empresa_id = ?
      ORDER BY f.nome
    `, [req.params.empresaId]);

    if (fichas.length === 0) return res.json([]);

    const fichaIds = fichas.map(f => f.id);

    // 2. Busca TODOS ingredientes de uma vez
    const [ingredientes] = await db.query(`
      SELECT fi.ficha_id, fi.id AS ficha_ingrediente_id, fi.quantidade AS qtdUsada,
             i.id AS ingrediente_id, i.nome, i.unidade, i.preco, i.quantidade AS qtdCompra, i.custoUnitario
      FROM ficha_ingredientes fi
      JOIN ingredientes i ON fi.ingrediente_id = i.id
      WHERE fi.ficha_id IN (?)
    `, [fichaIds]);

    // 3. Busca TODAS embalagens de uma vez
    const [embalagens] = await db.query(`
      SELECT fe.ficha_id, fe.id AS ficha_embalagem_id, fe.quantidade AS qtdUsada,
             e.id AS embalagem_id, e.nome, e.preco
      FROM ficha_embalagens fe
      JOIN embalagens e ON fe.embalagem_id = e.id
      WHERE fe.ficha_id IN (?)
    `, [fichaIds]);

    // 4. Agrupa por ficha usando Map
    const fichasMap = new Map(fichas.map(f => [f.id, { ...f, ingredientes: [], embalagens: [] }]));

    ingredientes.forEach(ing => {
      const ficha = fichasMap.get(ing.ficha_id);
      if (ficha) ficha.ingredientes.push(ing);
    });

    embalagens.forEach(emb => {
      const ficha = fichasMap.get(emb.ficha_id);
      if (ficha) ficha.embalagens.push(emb);
    });

    res.json(Array.from(fichasMap.values()));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET uma ficha específica por ID
app.get('/api/fichas/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT f.*, c.nome AS categoriaNome, c.markup
      FROM fichas f
      LEFT JOIN categorias c ON f.categoria_id = c.id
      WHERE f.id = ?
    `, [req.params.id]);

    if (rows.length === 0) return res.status(404).json({ error: 'Ficha não encontrada' });

    const ficha = rows[0];

    const [ingredientes] = await db.query(`
      SELECT fi.id AS ficha_ingrediente_id, fi.quantidade AS qtdUsada,
             i.id AS ingrediente_id, i.nome, i.unidade, i.preco, i.quantidade AS qtdCompra, i.custoUnitario
      FROM ficha_ingredientes fi
      JOIN ingredientes i ON fi.ingrediente_id = i.id
      WHERE fi.ficha_id = ?
    `, [ficha.id]);
    ficha.ingredientes = ingredientes;

    const [embalagens] = await db.query(`
      SELECT fe.id AS ficha_embalagem_id, fe.quantidade AS qtdUsada,
             e.id AS embalagem_id, e.nome, e.preco
      FROM ficha_embalagens fe
      JOIN embalagens e ON fe.embalagem_id = e.id
      WHERE fe.ficha_id = ?
    `, [ficha.id]);
    ficha.embalagens = embalagens;

    res.json(ficha);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST criar nova ficha (com transação)
app.post('/api/empresas/:empresaId/fichas', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const { nome, tipo, categoria_id, rendimento, validade, tempoPreparo, tempoTotal, precoVenda, observacoes, ingredientes, embalagens } = req.body;

    // Validação básica
    if (!nome || nome.trim().length < 2) {
      return res.status(400).json({ error: 'Nome da ficha é obrigatório' });
    }

    const [result] = await conn.query(
      'INSERT INTO fichas (empresa_id, nome, tipo, categoria_id, rendimento, validade, tempoPreparo, tempoTotal, precoVenda, observacoes) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [req.params.empresaId, nome.trim(), tipo, categoria_id, rendimento || 1, validade, tempoPreparo || 0, tempoTotal || 0, precoVenda || 0, observacoes]
    );
    const fichaId = result.insertId;

    // Inserir ingredientes
    if (ingredientes && ingredientes.length > 0) {
      for (const ing of ingredientes) {
        await conn.query(
          'INSERT INTO ficha_ingredientes (ficha_id, ingrediente_id, quantidade) VALUES (?,?,?)',
          [fichaId, ing.ingrediente_id, ing.quantidade]
        );
      }
    }

    // Inserir embalagens
    if (embalagens && embalagens.length > 0) {
      for (const emb of embalagens) {
        await conn.query(
          'INSERT INTO ficha_embalagens (ficha_id, embalagem_id, quantidade) VALUES (?,?,?)',
          [fichaId, emb.embalagem_id, emb.quantidade || 1]
        );
      }
    }

    await conn.commit();
    res.status(201).json({ id: fichaId, message: 'Ficha criada!' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// PUT atualizar ficha (com transação)
app.put('/api/fichas/:id', async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const { nome, tipo, categoria_id, rendimento, validade, tempoPreparo, tempoTotal, precoVenda, observacoes, ingredientes, embalagens } = req.body;

    await conn.query(
      'UPDATE fichas SET nome=?, tipo=?, categoria_id=?, rendimento=?, validade=?, tempoPreparo=?, tempoTotal=?, precoVenda=?, observacoes=? WHERE id=?',
      [nome, tipo, categoria_id, rendimento, validade, tempoPreparo, tempoTotal, precoVenda, observacoes, req.params.id]
    );

    // Atualizar ingredientes (delete + insert)
    await conn.query('DELETE FROM ficha_ingredientes WHERE ficha_id = ?', [req.params.id]);
    if (ingredientes && ingredientes.length > 0) {
      for (const ing of ingredientes) {
        await conn.query(
          'INSERT INTO ficha_ingredientes (ficha_id, ingrediente_id, quantidade) VALUES (?,?,?)',
          [req.params.id, ing.ingrediente_id, ing.quantidade]
        );
      }
    }

    // Atualizar embalagens (delete + insert)
    await conn.query('DELETE FROM ficha_embalagens WHERE ficha_id = ?', [req.params.id]);
    if (embalagens && embalagens.length > 0) {
      for (const emb of embalagens) {
        await conn.query(
          'INSERT INTO ficha_embalagens (ficha_id, embalagem_id, quantidade) VALUES (?,?,?)',
          [req.params.id, emb.embalagem_id, emb.quantidade || 1]
        );
      }
    }

    await conn.commit();
    res.json({ message: 'Ficha atualizada!' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// DELETE excluir ficha
app.delete('/api/fichas/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM fichas WHERE id = ?', [req.params.id]);
    res.json({ message: 'Ficha excluída!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
//  ROTA PADRÃO — Serve o frontend (SPA fallback)
// ==========================================
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ==========================================
//  INICIAR SERVIDOR
// ==========================================
app.listen(PORT, () => {
  console.log('');
  console.log('🚀 ================================');
  console.log('🍴 Sistema de Fichas Técnicas');
  console.log(`🌐 http://localhost:${PORT}`);
  console.log('🚀 ================================');
  console.log('');
});
