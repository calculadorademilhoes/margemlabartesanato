# GAME DESIGN DOCUMENT — Vila da Grande Árvore

## Visão Geral
RPG de fazenda 2D top-down pixel art, inspirado em *Isekai Nonbiri Nouka*.
Engine: Godot 4 | Idioma: PT-BR | Público: 12+

---

## Status das Etapas

| # | Etapa | Status |
|---|-------|--------|
| 1 | Estrutura + movimento WASD | ✅ |
| 2 | Ferramenta Onipotente | ✅ |
| 3 | Agricultura básica | 🔲 |
| 4 | Ciclo dia/noite + estações | ✅ |
| 5 | Primeiro monstro domesticável | 🔲 |
| 6 | Sistema de construção | 🔲 |
| 7 | 1º NPC + diálogos | 🔲 |
| 8 | Afinidade e presentes | 🔲 |
| 9–14 | ... | 🔲 |

---

## Autoloads (Singletons)

| Nome | Script | Responsabilidade |
|------|--------|-----------------|
| DayCycle | scripts/day_night_cycle.gd | Tempo, estações, cor ambiente |
| SaveSystem | scripts/save_system.gd | Persistência JSON |
| ToolSystem | scripts/tool_wheel.gd | Ferramenta atual, XP, níveis |

---

## Ferramenta Onipotente

### Ferramentas e usos

| ID | Nome | Uso | Grupo alvo |
|----|------|-----|------------|
| 0 | Enxada | Arar terra | `terreno_aravel` |
| 1 | Foice | Colher plantações maduras | `plantio_maduro` |
| 2 | Machado | Cortar árvores | `arvore` |
| 3 | Regador | Regar plantas | `plantio` |
| 4 | Martelo | Construir edifícios | `construcao_em_progresso` |
| 5 | Pá | Remover plantas/objetos | `plantio` |
| 6 | Balde | Coletar água/leite | `fonte_agua`, `animal_leiteiro` |
| 7 | Vara de Pesca | Pescar | `ponto_pesca` |
| 8 | Faca | Processar itens | `item_processavel` |
| 9 | Serra | Serrar madeira | `tronco` |

### Progressão de XP

| Nível | XP necessário |
|-------|--------------|
| 1→2 | 50 |
| 2→3 | 150 |
| 3→4 | 300 |
| 4→5 | 500 |

### Controles da roda
- **F (hold)**: abre roda
- **Mouse**: hover sobre ferramenta
- **Scroll**: navega entre ferramentas
- **Soltar F / Clique**: confirma seleção
- **E**: usa ferramenta na direção do jogador

---

## Ciclo Dia/Noite

- 1 dia = 20 min reais = 24 horas in-game
- 28 dias por estação, 4 estações por ano
- Cor do overlay muda gradualmente (amanhecer/pôr-do-sol/noite)

---

## Controles

| Tecla | Ação |
|-------|------|
| WASD | Mover |
| Shift | Correr |
| E | Interagir / Usar ferramenta |
| F (hold) | Roda de ferramentas |
| Scroll (roda aberta) | Navegar ferramentas |

---

## Convenções de Código
- GDScript em português
- Constantes: `MAIUSCULAS`
- Variáveis/funções: `snake_case`
- Sinais: `nome_do_evento`
- Grupos: `snake_case` (ex: `terreno_aravel`, `jogador`)
