extends Control

# ============================================================
# TOOLBAR — Barra inferior mostrando ferramenta equipada
# Exibe: ícone, nome, nível e barra de XP
# ============================================================

@onready var icone: TextureRect    = $Fundo/Icone
@onready var label_nome: Label     = $Fundo/LabelNome
@onready var label_nivel: Label    = $Fundo/LabelNivel
@onready var barra_xp: ProgressBar = $Fundo/BarraXP


func _ready() -> void:
	ToolSystem.ferramenta_trocada.connect(_atualizar)
	ToolSystem.xp_ganho.connect(_ao_ganhar_xp)
	_atualizar(ToolSystem.ferramenta_atual)


func _atualizar(_f) -> void:
	var f := ToolSystem.ferramenta_atual
	label_nome.text  = ToolSystem.NOMES[f]
	label_nivel.text = "Nv. %d" % ToolSystem.niveis[f]

	var nivel := ToolSystem.niveis[f]
	if nivel < 5:
		barra_xp.max_value = ToolSystem.XP_POR_NIVEL[nivel]
		barra_xp.value     = ToolSystem.xp[f]
		barra_xp.visible   = true
	else:
		barra_xp.visible = false

	var caminho: String = ToolSystem.ICONES[f]
	if ResourceLoader.exists(caminho):
		icone.texture = load(caminho)
	else:
		icone.texture = null


func _ao_ganhar_xp(f: ToolSystem.Ferramenta, _nivel_novo: int) -> void:
	if f == ToolSystem.ferramenta_atual:
		_atualizar(f)
		# Pisca a barra de XP
		var tween := create_tween()
		tween.tween_property(barra_xp, "modulate", Color(1.0, 1.0, 0.2), 0.1)
		tween.tween_property(barra_xp, "modulate", Color(1.0, 1.0, 1.0), 0.3)
