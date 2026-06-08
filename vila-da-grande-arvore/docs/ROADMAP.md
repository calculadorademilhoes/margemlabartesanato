# ROADMAP — Vila da Grande Árvore

## MVP (Etapas 1–5)

- [x] project.godot com autoloads e inputs
- [x] player.gd — WASD, corrida, interação, integração ToolSystem
- [x] day_night_cycle.gd — tempo, estações, cor ambiente
- [x] save_system.gd — JSON local com ferramentas, posição, tempo
- [x] tool_wheel.gd — 10 ferramentas, XP, níveis 1-5, serialização
- [x] ToolWheelUI.gd — roda visual, hover por mouse, labels
- [x] ToolbarHUD.gd — barra inferior: ícone, nome, nível, XP
- [x] Farm.tscn — cena completa com hierarquia documentada
- [x] Farm_HUD.gd — hora, data, overlay de noite
- [x] data/crops.json, monsters.json, buildings.json
- [ ] TileMap com tileset básico (grama + terra)
- [ ] Sprite Hiraku placeholder 32×32 com animações
- [ ] Farming system (Etapa 3)
- [ ] Primeiro monstro (Etapa 5)

## Assets necessários para rodar

| Asset | Fonte |
|-------|-------|
| Tileset 32×32 grama/terra | opengameart.org — LPC Base Tiles |
| Sprite jogador 4 direções | LPC Character Generator |
| Ícones de ferramentas (10×) | Kenney.nl — Tool Icons |

## Registrar no Godot (Project > Autoload)

| Nome | Caminho |
|------|---------|
| DayCycle | res://scripts/day_night_cycle.gd |
| SaveSystem | res://scripts/save_system.gd |
| ToolSystem | res://scripts/tool_wheel.gd |

## Grupos usados

| Grupo | Quem usa |
|-------|---------|
| `jogador` | CharacterBody2D Hiraku |
| `terreno_aravel` | tiles de terra não arados |
| `plantio` | tiles com semente plantada |
| `plantio_maduro` | tiles prontos para colher |
| `arvore` | objetos árvore |
| `construcao_em_progresso` | edifícios em construção |
| `tool_wheel_ui` | nó ToolWheelUI |
