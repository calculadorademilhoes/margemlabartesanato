extends Control

# ============================================================
# HUD da Fazenda — hora, data/estação, overlay de noite
# ============================================================

@onready var label_hora: Label      = $LabelHora
@onready var label_data: Label      = $LabelData
@onready var luz_ambiente: ColorRect = $LuzAmbiente


func _ready() -> void:
	DayCycle.hora_mudou.connect(func(_h): _atualizar_display())
	DayCycle.dia_mudou.connect(func(_d): _atualizar_display())
	DayCycle.estacao_mudada.connect(func(_e): _atualizar_display())
	_atualizar_display()


func _process(_delta: float) -> void:
	label_hora.text = DayCycle.hora_formatada()
	var b := (DayCycle.cor_ambiente.r + DayCycle.cor_ambiente.g + DayCycle.cor_ambiente.b) / 3.0
	luz_ambiente.color = Color(0.0, 0.0, 0.05, clampf(1.0 - b, 0.0, 0.65))


func _atualizar_display() -> void:
	label_data.text = "%s — Dia %d, Ano %d" % [
		DayCycle.nome_estacao(), DayCycle.dia_atual, DayCycle.ano_atual
	]
