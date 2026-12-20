extends Node3D

const FighterScript = preload("res://scripts/fighter.gd")
var player: EclipseFighter
var boss: EclipseFighter
var camera: Camera3D
var player_bar: ProgressBar
var boss_bar: ProgressBar
var stamina_bar: ProgressBar
var status_label: Label
var move_vector := Vector2.ZERO
var controls_layer: CanvasLayer

func _ready() -> void:
    _build_world()
    _spawn_fighters()
    _build_camera()
    _build_hud()
    _update_hud()

func _build_world() -> void:
    var world_env := WorldEnvironment.new()
    var env := Environment.new()
    env.background_mode = Environment.BG_SKY
    env.sky = Sky.new()
    var sky_mat := ProceduralSkyMaterial.new()
    sky_mat.sky_top_color = Color(0.035, 0.018, 0.055)
    sky_mat.sky_horizon_color = Color(0.22, 0.075, 0.045)
    sky_mat.ground_bottom_color = Color(0.025, 0.018, 0.025)
    sky_mat.ground_horizon_color = Color(0.12, 0.055, 0.045)
    env.sky.sky_material = sky_mat
    env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
    env.ambient_light_color = Color(0.34, 0.28, 0.38)
    env.ambient_light_energy = 0.55
    env.tonemap_mode = Environment.TONE_MAPPER_FILMIC
    env.fog_enabled = true
    env.fog_light_color = Color(0.18, 0.09, 0.075)
    env.fog_density = 0.018
    world_env.environment = env
    add_child(world_env)
    var sun := DirectionalLight3D.new()
    sun.rotation_degrees = Vector3(-48, -28, 0)
    sun.light_color = Color(1.0, 0.55, 0.32)
    sun.light_energy = 1.25
    sun.shadow_enabled = true
    add_child(sun)
    var fill := OmniLight3D.new()
    fill.position = Vector3(0, 3.2, 5)
    fill.light_color = Color(0.32, 0.42, 1.0)
    fill.light_energy = 2.2
    fill.omni_range = 12
    add_child(fill)
    _make_box("Ashen Ground", Vector3(0, -0.35, 0), Vector3(34, 0.7, 34), Color(0.12, 0.105, 0.11), true)
    for i in range(12):
        var angle := TAU * float(i) / 12.0
        var radius := 9.0 + float(i % 3) * 1.2
        var pos := Vector3(cos(angle) * radius, 1.5, sin(angle) * radius)
        _make_box("Broken Pillar %02d" % i, pos, Vector3(0.85, 3.0 + float(i % 4) * 0.65, 0.85), Color(0.19, 0.16, 0.17), false)
    for i in range(18):
        var ember := MeshInstance3D.new()
        var orb := SphereMesh.new()
        orb.radius = 0.055
        orb.height = 0.11
        ember.mesh = orb
        var mat := StandardMaterial3D.new()
        mat.albedo_color = Color(1.0, 0.22 + randf() * 0.22, 0.045)
        mat.emission_enabled = true
        mat.emission = mat.albedo_color
        mat.emission_energy_multiplier = 2.5
        ember.material_override = mat
        ember.position = Vector3(randf_range(-8, 8), randf_range(0.1, 1.6), randf_range(-8, 8))
        add_child(ember)

func _make_box(label: String, pos: Vector3, size: Vector3, color: Color, static_body: bool) -> void:
    var root: Node3D
    if static_body:
        root = StaticBody3D.new()
    else:
        root = Node3D.new()
    root.name = label
    root.position = pos
    var mesh_instance := MeshInstance3D.new()
    var mesh := BoxMesh.new()
    mesh.size = size
    mesh_instance.mesh = mesh
    var material := StandardMaterial3D.new()
    material.albedo_color = color
    material.roughness = 0.88
    material.metallic = 0.18
    mesh_instance.material_override = material
    root.add_child(mesh_instance)
    if static_body:
        var collision := CollisionShape3D.new()
        var shape := BoxShape3D.new()
        shape.size = size
        collision.shape = shape
        root.add_child(collision)
    add_child(root)

func _spawn_fighters() -> void:
    player = FighterScript.new()
    player.fighter_name = "Vandaya — Gladiadora das Cinzas"
    player.position = Vector3(-2.7, 0, 3.0)
    add_child(player)
    boss = FighterScript.new()
    boss.is_boss = true
    boss.fighter_name = "Carrasco de Barok"
    boss.position = Vector3(2.8, 0, -2.0)
    boss.target = player
    add_child(boss)
    player.target = boss

func _build_camera() -> void:
    camera = Camera3D.new()
    camera.position = Vector3(0, 8.5, 12.5)
    camera.current = true
    add_child(camera)
    camera.look_at(Vector3(0, 1.0, 0), Vector3.UP)
    camera.fov = 58.0

func _build_hud() -> void:
    controls_layer = CanvasLayer.new()
    add_child(controls_layer)
    var root := Control.new()
    root.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
    controls_layer.add_child(root)
    var title := Label.new()
    title.text = "ECLIPSE DE CELESTRIA   /   BAROK"
    title.position = Vector2(28, 18)
    title.add_theme_font_size_override("font_size", 21)
    title.add_theme_color_override("font_color", Color(0.92, 0.78, 0.55))
    root.add_child(title)
    player_bar = _add_bar(root, Vector2(28, 58), Vector2(280, 18), Color(0.72, 0.12, 0.16))
    stamina_bar = _add_bar(root, Vector2(28, 82), Vector2(220, 10), Color(0.2, 0.62, 0.42))
    boss_bar = _add_bar(root, Vector2(420, 42), Vector2(440, 16), Color(0.65, 0.12, 0.1))
    status_label = Label.new()
    status_label.position = Vector2(28, 108)
    status_label.add_theme_font_size_override("font_size", 14)
    status_label.add_theme_color_override("font_color", Color(0.85, 0.78, 0.68))
    root.add_child(status_label)
    _add_action_button(root, "ROLAR", Vector2(-210, -145), Vector2(92, 72), _on_dodge)
    _add_action_button(root, "ATACAR", Vector2(-110, -155), Vector2(104, 82), _on_attack)
    _add_move_button(root, "↑", Vector2(105, -178), Vector2(58, 54), Vector2(0, -1))
    _add_move_button(root, "↓", Vector2(105, -60), Vector2(58, 54), Vector2(0, 1))
    _add_move_button(root, "←", Vector2(45, -119), Vector2(58, 54), Vector2(-1, 0))
    _add_move_button(root, "→", Vector2(165, -119), Vector2(58, 54), Vector2(1, 0))
    var reset := Button.new()
    reset.text = "REINICIAR"
    reset.position = Vector2(-110, -48)
    reset.size = Vector2(104, 34)
    reset.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
    reset.pressed.connect(_restart)
    root.add_child(reset)

func _add_bar(parent: Control, pos: Vector2, size: Vector2, color: Color) -> ProgressBar:
    var bar := ProgressBar.new()
    bar.position = pos
    bar.size = size
    bar.min_value = 0
    bar.max_value = 100
    bar.show_percentage = false
    var fill := StyleBoxFlat.new()
    fill.bg_color = color
    bar.add_theme_stylebox_override("fill", fill)
    var bg := StyleBoxFlat.new()
    bg.bg_color = Color(0.035, 0.025, 0.035, 0.9)
    bar.add_theme_stylebox_override("background", bg)
    parent.add_child(bar)
    return bar

func _add_action_button(parent: Control, caption: String, offset: Vector2, size: Vector2, callback: Callable) -> void:
    var button := Button.new()
    button.text = caption
    button.size = size
    button.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
    button.position = offset
    button.add_theme_font_size_override("font_size", 17)
    button.add_theme_color_override("font_color", Color(1.0, 0.88, 0.68))
    button.pressed.connect(callback)
    parent.add_child(button)

func _add_move_button(parent: Control, caption: String, offset: Vector2, size: Vector2, direction: Vector2) -> void:
    var button := Button.new()
    button.text = caption
    button.size = size
    button.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
    button.position = offset
    button.add_theme_font_size_override("font_size", 20)
    button.button_down.connect(func(): _set_move(direction))
    button.button_up.connect(func(): _set_move(Vector2.ZERO))
    parent.add_child(button)

func _set_move(value: Vector2) -> void:
    move_vector = value
    if is_instance_valid(player):
        player.move_input = value

func _on_attack() -> void:
    if is_instance_valid(player) and is_instance_valid(boss):
        player.attack(boss)

func _on_dodge() -> void:
    if is_instance_valid(player):
        player.dodge()

func _restart() -> void:
    get_tree().reload_current_scene()

func _process(_delta: float) -> void:
    if not is_instance_valid(player) or not is_instance_valid(boss):
        return
    if player.health <= 0.0:
        status_label.text = "VANDAYA CAIU — toque em REINICIAR para tentar novamente."
        player.set_physics_process(false)
        boss.set_physics_process(false)
    elif boss.health <= 0.0:
        status_label.text = "O CARRASCO CAIU. O selo do Eclipse rachou — Barok está livre!"
        boss.set_physics_process(false)
    else:
        status_label.text = "VANDAYA  •  %d / %d     |     CARRASCO  •  %d / %d" % [int(player.health), int(player.max_health), int(boss.health), int(boss.max_health)]
    _update_hud()
    camera.position = player.global_position + Vector3(0, 8.2, 11.5)
    camera.look_at(player.global_position + Vector3(0, 0.8, -1.5), Vector3.UP)

func _update_hud() -> void:
    if is_instance_valid(player):
        player_bar.value = player.health / player.max_health * 100.0
        stamina_bar.value = player.stamina / 110.0 * 100.0
    if is_instance_valid(boss):
        boss_bar.value = boss.health / boss.max_health * 100.0
