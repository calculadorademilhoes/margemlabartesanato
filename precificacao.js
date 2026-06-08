const express = require('express');
const router = express.Router();
const db = require('../db');

/**
 * ═══════════════════════════════════════════════════════════
 *  ENGINE DE PRECIFICAÇÃO — Fonte única da verdade
 * ═══════════════════════════════════════════════════════════
 *  Calcula CMV recursivamente direto do MySQL, sem duplicar
 *  lógica no frontend. Suporta sub-receitas em N níveis com
 *  proteção contra ciclos.
 * ═══════════════════════════════════════════════════════════
 */

// ───────── Helpers de cálculo ─────────

/**
 * Custo da mão de obra por minuto, baseado na empresa.
 * Fórmula: custoFixo / (horasMes * 60)
 * Se a empresa não tiver dados, retorna 0.
 */
async function getCustoMaoObraMinuto(empresaId) {
  const [[emp]] = await db.query(
    'SELECT salario, horasMes, custoFixo FROM empresas WHERE id = ?',
    [empresaId]
  );
  if (!emp) return 0;
  const horasMes = Number(emp.horasMes) || 0;
  const custoFixo = Number(emp.custoFixo) || Number(emp.salario) || 0;
  const minutosMes = horasMes * 60;
  return minutosMes > 0 ? custoFixo / minutosMes : 0;
}

/**
 * Calcula o CMV de uma ficha recursivamente.
 *
 * @param {number} fichaId
 * @param {number} empresaId
 * @param {number} moPorMinuto - custo mão de obra/min (cacheado entre chamadas)
 * @param {Set} visited - protege contra ciclos
 * @returns {Promise<{mo, insumos, emb, sub, total, rendimento, custoPorUnidade}>}
 */
async function calcCustoFicha(fichaId, empresaId, moPorMinuto, visited = new Set()) {
  // Proteção anti-loop
  if (visited.has(fichaId)) {
    return { mo: 0, insumos: 0, emb: 0, sub: 0, total: 0, rendimento: 1, custoPorUnidade: 0 };
  }
  visited.add(fichaId);

  // 1) Dados da ficha
  const [[ficha]] = await db.query(
    'SELECT id, rendimento, tempoPreparo FROM fichas WHERE id = ? AND empresa_id = ?',
    [fichaId, empresaId]
  );
  if (!ficha) {
    return { mo: 0, insumos: 0, emb: 0, sub: 0, total: 0, rendimento: 1, custoPorUnidade: 0 };
  }

  const rendimento = Number(ficha.rendimento) || 1;
  const tempoPreparo = Number(ficha.tempoPreparo) || 0;

  // 2) Mão de obra (total da ficha, depois dividimos por rendimento)
  const moTotal = tempoPreparo * moPorMinuto;

  // 3) Ingredientes — usa custoUnitario GENERATED do MySQL
  const [ings] = await db.query(`
    SELECT fi.quantidade, i.custoUnitario
    FROM ficha_ingredientes fi
    JOIN ingredientes i ON i.id = fi.ingrediente_id
    WHERE fi.ficha_id = ?
  `, [fichaId]);
  const insumosTotal = ings.reduce(
    (acc, r) => acc + Number(r.custoUnitario || 0) * Number(r.quantidade || 0),
    0
  );

  // 4) Embalagens — assumindo tabela ficha_embalagens existir
  let embTotal = 0;
  try {
    const [embs] = await db.query(`
      SELECT fe.quantidade, e.preco
      FROM ficha_embalagens fe
      JOIN embalagens e ON e.id = fe.embalagem_id
      WHERE fe.ficha_id = ?
    `, [fichaId]);
    // Se embalagem tem qtd_base/unidade, ajuste aqui. Por ora preco é por unidade.
    embTotal = embs.reduce(
      (acc, r) => acc + Number(r.preco || 0) * Number(r.quantidade || 0),
      0
    );
  } catch (e) {
    embTotal = 0; // tabela embalagens pode não ter os campos esperados
  }

  // 5) Sub-receitas (RECURSIVO)
  const [subs] = await db.query(
    'SELECT sub_receita_id, quantidade FROM ficha_sub_receitas WHERE ficha_id = ?',
    [fichaId]
  );

  let subTotal = 0;
  for (const sub of subs) {
    const cSub = await calcCustoFicha(
      sub.sub_receita_id,
      empresaId,
      moPorMinuto,
      new Set(visited) // clona o set para não bloquear irmãos
    );
    subTotal += cSub.custoPorUnidade * Number(sub.quantidade || 0);
  }

  // 6) Totais por unidade produzida
  const totalBruto = moTotal + insumosTotal + embTotal + subTotal;
  const custoPorUnidade = rendimento > 0 ? totalBruto / rendimento : totalBruto;

  return {
    mo: moTotal / rendimento,
    insumos: insumosTotal / rendimento,
    emb: embTotal / rendimento,
    sub: subTotal / rendimento,
    total: custoPorUnidade,
    rendimento,
    custoPorUnidade
  };
}

/**
 * Calcula markup multiplicador a partir dos componentes percentuais.
 * Fórmula clássica: 1 / (1 - soma_percentuais)
 */
function calcMarkup({ lucro = 0, comissao = 0, impostos = 0, cartao = 0, df = 0 }) {
  const soma = lucro + comissao + impostos + cartao + df;
  return soma >= 1 ? 0 : 1 / (1 - soma);
}

// ═══════════════════════════════════════════════════════════
//  ROTAS
// ═══════════════════════════════════════════════════════════

/**
 * GET /precificacao/fichas/:id/cmv?empresa_id=X
 * Retorna o CMV completo de uma ficha.
 */
router.get('/fichas/:id/cmv', async (req, res, next) => {
  try {
    const { empresa_id } = req.query;
    if (!empresa_id) {
      return res.status(400).json({ error: 'empresa_id é obrigatório' });
    }

    const moPorMinuto = await getCustoMaoObraMinuto(empresa_id);
    const cmv = await calcCustoFicha(
      Number(req.params.id),
      Number(empresa_id),
      moPorMinuto
    );

    res.json({
      fichaId: Number(req.params.id),
      empresaId: Number(empresa_id),
      moPorMinuto,
      ...cmv
    });
  } catch (err) { next(err); }
});

/**
 * GET /precificacao/fichas/:id/sugestao?empresa_id=X&categoria=premium
 * Retorna CMV + preço sugerido para uma categoria.
 *
 * Body params via query (ou pode virar POST com body):
 *  - lucro, comissao, impostos, cartao (percentuais 0..1)
 *  - faturamentoDesejado (opcional, para calcular DF%)
 */
router.get('/fichas/:id/sugestao', async (req, res, next) => {
  try {
    const { empresa_id, categoria = 'basico' } = req.query;
    if (!empresa_id) {
      return res.status(400).json({ error: 'empresa_id é obrigatório' });
    }

    // Markups default por categoria (mesma lógica do seu frontend)
    const markupsDefault = {
      premium:      { lucro: 0.20, comissao: 0,    impostos: 0, cartao: 0 },
      basico:       { lucro: 0.10, comissao: 0,    impostos: 0, cartao: 0 },
      comissionado: { lucro: 0.05, comissao: 0.10, impostos: 0, cartao: 0 },
      'sub-receita':{ lucro: 0,    comissao: 0,    impostos: 0, cartao: 0 }
    };
    const mc = markupsDefault[categoria] || markupsDefault.basico;

    // Permite override via query string
    const lucro    = req.query.lucro    !== undefined ? Number(req.query.lucro)    : mc.lucro;
    const comissao = req.query.comissao !== undefined ? Number(req.query.comissao) : mc.comissao;
    const impostos = req.query.impostos !== undefined ? Number(req.query.impostos) : mc.impostos;
    const cartao   = req.query.cartao   !== undefined ? Number(req.query.cartao)   : mc.cartao;

    // CMV
    const moPorMinuto = await getCustoMaoObraMinuto(empresa_id);
    const cmv = await calcCustoFicha(
      Number(req.params.id),
      Number(empresa_id),
      moPorMinuto
    );

    // DF% (despesas fixas sobre faturamento desejado)
    let df = 0;
    const fatDesejado = Number(req.query.faturamentoDesejado || 0);
    if (fatDesejado > 0) {
      const [[emp]] = await db.query(
        'SELECT custoFixo FROM empresas WHERE id = ?',
        [empresa_id]
      );
      const custoFixo = Number(emp?.custoFixo || 0);
      df = custoFixo / fatDesejado;
    }

    // Sub-receita: preço = custo (sem markup)
    let precoSugerido, markup;
    if (categoria === 'sub-receita') {
      markup = 1;
      precoSugerido = cmv.custoPorUnidade;
    } else {
      markup = calcMarkup({ lucro, comissao, impostos, cartao, df });
      precoSugerido = markup > 0 ? cmv.custoPorUnidade * markup : cmv.custoPorUnidade;
    }

    const margem = precoSugerido > 0
      ? (precoSugerido - cmv.custoPorUnidade) / precoSugerido
      : 0;

    res.json({
      fichaId: Number(req.params.id),
      categoria,
      cmv,
      markup: Number(markup.toFixed(4)),
      df: Number(df.toFixed(4)),
      componentes: { lucro, comissao, impostos, cartao, df },
      precoSugerido: Number(precoSugerido.toFixed(2)),
      margem: Number((margem * 100).toFixed(2)) // em %
    });
  } catch (err) { next(err); }
});

/**
 * GET /precificacao/empresas/:id/relatorio
 * Lista TODAS as fichas da empresa com CMV calculado.
 * Útil para dashboards e ponto de equilíbrio.
 */
router.get('/empresas/:id/relatorio', async (req, res, next) => {
  try {
    const empresaId = Number(req.params.id);
    const moPorMinuto = await getCustoMaoObraMinuto(empresaId);

    const [fichas] = await db.query(
      `SELECT f.id, f.nome, f.tipo, f.rendimento, f.precoVenda,
              c.nome AS categoria_nome
       FROM fichas f
       LEFT JOIN categorias c ON c.id = f.categoria_id
       WHERE f.empresa_id = ?
       ORDER BY f.nome`,
      [empresaId]
    );

    const resultado = [];
    for (const f of fichas) {
      const cmv = await calcCustoFicha(f.id, empresaId, moPorMinuto);
      const precoVenda = Number(f.precoVenda || 0);
      const margem = precoVenda > 0
        ? ((precoVenda - cmv.custoPorUnidade) / precoVenda) * 100
        : 0;
      resultado.push({
        id: f.id,
        nome: f.nome,
        tipo: f.tipo,
        categoria: f.categoria_nome,
        rendimento: f.rendimento,
        cmv: Number(cmv.custoPorUnidade.toFixed(2)),
        precoVenda,
        margem: Number(margem.toFixed(2))
      });
    }

    res.json({ empresaId, moPorMinuto, fichas: resultado });
  } catch (err) { next(err); }
});

module.exports = router;
