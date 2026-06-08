extends Control

# ============================================================
# UI DA RODA DE FERRAMENTAS
# Abre com F (hold) — fecha ao soltar
# Scroll do mouse ou Q/E para navegar enquanto aberta
# Clique ou Enter para confirmar
# ============================================================

const RAIO := 90.0          # raio da roda em pixels
const TAMANHO_SLOT := 48.0  # largura/altura de cada ícone

var aberta := false
var indice_hover := -1

@onready var container: Control = $Container
@onready var label_nome: Label = $Container/LabelNome
@onready var label_nivel: Label = $Container/LabelNivel
@onready var label_xp: Label = $Container/LabelXP

var _slots: Array[TextureRect] = []
var _total: int


func _ready() -> void:
	_total = ToolSystem.Ferramenta.size()
	_construir_slots()
	visible = false
	ToolSystem.ferramenta_trocada.connect(_ao_trocar_ferramenta)
	ToolSystem.xp_ganho.connect(_ao_ganhar_xp)


func _construir_slots() -> void:
	for i in _total:
		var slot := TextureRect.new()
		slot.custom_minimum_size = Vector2(TAMANHO_SLOT, TAMANHO_SLOT)
		slot.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		slot.pivot_offset = Vector2(TAMANHO_SLOT / 2, TAMANHO_SLOT / 2)
		container.add_child(slot)
		_slots.append(slot)
		_posicionar_slot(slot, i)
		_carregar_icone(slot, i)


func _posicionar_slot(slot: TextureRect, indice: int) -> void:
	var angulo := (TAU / _total) * indice - PI / 2.0
	var pos := Vector2(cos(angulo), sin(angulo)) * RAIO
	slot.position = pos - Vector2(TAMANHO_SLOT / 2, TAMANHO_SLOT / 2)


func _carregar_icone(slot: TextureRect, indice: int) -> void:
	var ferramenta := indice as ToolSystem.Ferramenta
	var caminho: String = ToolSystem.ICONES[ferramenta]
	if ResourceLoader.exists(caminho):
		slot.texture = load(caminho)


func _process(_delta: float) -> void:
	if not aberta:
		return
	_atualizar_hover_pelo_mouse()


func _unhandled_input(event: InputEvent) -> void:
	# Abre/fecha com F
	if event.is_action_pressed("roda_ferramenta"):
		_abrir()
	elif event.is_action_released("roda_ferramenta"):
		_fechar_e_confirmar()

	if not aberta:
		return

	# Scroll do mouse para navegar
	if event is InputEventMouseButton:
		if event.pressed:
			if event.button_index == MOUSE_BUTTON_WHEEL_UP:
				ToolSystem.anterior()
				_sincronizar_hover()
			elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
				ToolSystem.proxima()
				_sincronizar_hover()
			elif event.button_index == MOUSE_BUTTON_LEFT:
				_fechar_e_confirmar()


func _abrir() -> void:
	aberta = true
	visible = true
	# Centraliza na tela
	position = get_viewport_rect().size / 2.0
	_sincronizar_hover()
	_atualizar_labels()
	get_tree().paused = false  # mantém jogo rodando mas bloqueia input do player


func _fechar_e_confirmar() -> void:
	if indice_hover >= 0:
		ToolSystem.selecionar(indice_hover as ToolSystem.Ferramenta)
	aberta = false
	visible = false


func _atualizar_hover_pelo_mouse() -> void:
	var centro := get_viewport_rect().size / 2.0
	var mouse := get_viewport().get_mouse_position()
	var diff := mouse - centro

	# Se o mouse está perto do centro, não seleciona nada
	if diff.length() < 20.0:
		indice_hover = int(ToolSystem.ferramenta_atual)
	else:
		var angulo := fposmod(diff.angle() + PI / 2.0, TAU)
		indice_hover = int(angulo / TAU * _total) % _total

	_atualizar_destaque()
	_atualizar_labels()


func _sincronizar_hover() -> void:
	indice_hover = int(ToolSystem.ferramenta_atual)
	_atualizar_destaque()
	_atualizar_labels()


func _atualizar_destaque() -> void:
	for i in _total:
		var slot := _slots[i]
		if i == indice_hover:
			slot.scale = Vector2(1.3, 1.3)
			slot.modulate = Color(1.0, 1.0, 0.4)  # amarelo dourado
		elif i == int(ToolSystem.ferramenta_atual):
			slot.scale = Vector2(1.1, 1.1)
			slot.modulate = Color(0.8, 1.0, 0.8)  # verde suave = selecionada atual
		else:
			slot.scale = Vector2(1.0, 1.0)
			slot.modulate = Color(1.0, 1.0, 1.0)


func _atualizar_labels() -> void:
	var f := indice_hover as ToolSystem.Ferramenta if indice_hover >= 0 else ToolSystem.ferramenta_atual
	label_nome.text = ToolSystem.NOMES[f]
	label_nivel.text = "Nível %d" % ToolSystem.niveis[f]
	var xp_atual := ToolSystem.xp[f]
	var nivel := ToolSystem.niveis[f]
	if nivel < 5:
		var xp_max := ToolSystem.XP_POR_NIVEL[nivel]
		label_xp.text = "XP: %d / %d" % [xp_atual, xp_max]
	else:
		label_xp.text = "XP: MAX"


func _ao_trocar_ferramenta(_f: ToolSystem.Ferramenta) -> void:
	if aberta:
		_atualizar_labels()


func _ao_ganhar_xp(_f: ToolSystem.Ferramenta, nivel_novo: int) -> void:
	# Pequena animação de level-up no slot
	var idx := int(_f)
	if idx < _slots.size():
		var slot := _slots[idx]
		var tween := create_tween()
		tween.tween_property(slot, "scale", Vector2(1.6, 1.6), 0.15)
		tween.tween_property(slot, "scale", Vector2(1.0, 1.0), 0.15)
	print("[Ferramenta] %s subiu para nível %d!" % [ToolSystem.NOMES[_f], nivel_novo])
