// services/calcularCusto.js
const db = require('../db');

async function calcularCustoFicha(fichaId, visitados = new Set()) {
  // 🛡️ Anti-loop
  if (visitados.has(fichaId)) {
    throw new Error(`Referência circular detectada (ficha ${fichaId})`);
  }
  visitados.add(fichaId);

  // 1️⃣ Ficha + empresa + categoria
  const [fichaRows] = await db.query(`
    SELECT f.*, 
           c.nome AS categoria_nome, c.markup,
           e.custoFixo, e.horasMes, e.salario
    FROM fichas f
    LEFT JOIN categorias c ON c.id = f.categoria_id
    LEFT JOIN empresas e ON e.id = f.empresa_id
    WHERE f.id = ?
  `, [fichaId]);

  if (fichaRows.length === 0) {
    throw new Error(`Ficha ${fichaId} não encontrada`);
  }
  const ficha = fichaRows[0];

  // 2️⃣ Ingredientes
  const [ingredientes] = await db.query(`
    SELECT fi.quantidade, i.nome, i.unidade, i.custoUnitario
    FROM ficha_ingredientes fi
    JOIN ingredientes i ON i.id = fi.ingrediente_id
    WHERE fi.ficha_id = ?
  `, [fichaId]);

  const custoIngredientes = ingredientes.reduce((acc, i) =>
    acc + (Number(i.quantidade) * Number(i.custoUnitario || 0)), 0);

  // 3️⃣ Embalagens
  const [embalagens] = await db.query(`
    SELECT fe.quantidade, emb.nome, emb.preco
    FROM ficha_embalagens fe
    JOIN embalagens emb ON emb.id = fe.embalagem_id
    WHERE fe.ficha_id = ?
  `, [fichaId]);

  const custoEmbalagens = embalagens.reduce((acc, e) =>
    acc + (Number(e.quantidade) * Number(e.preco || 0)), 0);

  // 4️⃣ Sub-receitas (RECURSIVO 🔄)
  const [subReceitas] = await db.query(`
    SELECT fsr.quantidade, fsr.sub_receita_id, f.nome, f.rendimento
    FROM ficha_sub_receitas fsr
    JOIN fichas f ON f.id = fsr.sub_receita_id
    WHERE fsr.ficha_id = ?
  `, [fichaId]);

  let custoSubReceitas = 0;
  const detalhesSubReceitas = [];

  for (const sub of subReceitas) {
    const custoSub = await calcularCustoFicha(sub.sub_receita_id, new Set(visitados));
    const rendimentoSub = Number(sub.rendimento) || 1;
    const custoPorUnidade = custoSub.custoTotal / rendimentoSub;
    const custoUsado = custoPorUnidade * Number(sub.quantidade);

    custoSubReceitas += custoUsado;
    detalhesSubReceitas.push({
      sub_receita_id: sub.sub_receita_id,
      nome: sub.nome,
      quantidade: Number(sub.quantidade),
      rendimento: rendimentoSub,
      custoPorUnidade,
      custoTotal: custoUsado
    });
  }

  // 5️⃣ Mão de obra (custoFixo / horasMes × tempoPreparo)
  const custoHora = Number(ficha.horasMes) > 0
    ? Number(ficha.custoFixo) / Number(ficha.horasMes)
    : 0;
  const tempoEmHoras = Number(ficha.tempoPreparo || 0) / 60;
  const custoMaoDeObra = custoHora * tempoEmHoras;

  // 6️⃣ Totais
  const custoTotal = custoIngredientes + custoEmbalagens + custoSubReceitas + custoMaoDeObra;
  const rendimento = Number(ficha.rendimento) || 1;
  const custoPorPorcao = custoTotal / rendimento;
  const markup = Number(ficha.markup) || 2.0;
  const precoSugerido = custoTotal * markup;
  const precoSugeridoPorPorcao = precoSugerido / rendimento;
  const precoVendaAtual = Number(ficha.precoVenda || 0);

  // 📊 Lucro (se já existe preço de venda definido)
  const lucroPorPorcao = precoVendaAtual - custoPorPorcao;
  const margemLucro = precoVendaAtual > 0
    ? ((precoVendaAtual - custoPorPorcao) / precoVendaAtual) * 100
    : 0;

  return {
    fichaId: ficha.id,
    nome: ficha.nome,
    tipo: ficha.tipo,
    categoria: ficha.categoria_nome,
    rendimento,
    tempoPreparo: Number(ficha.tempoPreparo || 0),
    detalhamento: {
      ingredientes: ingredientes.map(i => ({
        nome: i.nome,
        quantidade: Number(i.quantidade),
        unidade: i.unidade,
        custoUnitario: Number(i.custoUnitario || 0),
        custoTotal: Number(i.quantidade) * Number(i.custoUnitario || 0)
      })),
      embalagens: embalagens.map(e => ({
        nome: e.nome,
        quantidade: Number(e.quantidade),
        preco: Number(e.preco || 0),
        custoTotal: Number(e.quantidade) * Number(e.preco || 0)
      })),
      subReceitas: detalhesSubReceitas,
      maoDeObra: {
        custoHora,
        tempoMinutos: Number(ficha.tempoPreparo || 0),
        custoTotal: custoMaoDeObra
      }
    },
    subtotais: {
      ingredientes: custoIngredientes,
      embalagens: custoEmbalagens,
      subReceitas: custoSubReceitas,
      maoDeObra: custoMaoDeObra
    },
    custoTotal,
    custoPorPorcao,
    markup,
    precoSugerido,
    precoSugeridoPorPorcao,
    precoVendaAtual,
    lucroPorPorcao,
    margemLucro
  };
}

module.exports = { calcularCustoFicha };
