extends CharacterBody3D
class_name EclipseFighter

@export var is_boss := false
@export var fighter_name := "Vandaya"
var max_health := 120.0
var health := 120.0
var stamina := 110.0
var move_input := Vector2.ZERO
var target: EclipseFighter
var attack_cooldown := 0.0
var dodge_time := 0.0
var invulnerable := false
var gravity := 24.0
var speed := 5.2
var boss_windup := 0.0
var boss_attack_cooldown := 1.5
var body_material: StandardMaterial3D

func _ready() -> void:
    max_health = 340.0 if is_boss else 120.0
    health = max_health
    speed = 2.65 if is_boss else 5.2
    _build_body()

func _build_body() -> void:
    var armor := Color(0.12, 0.105, 0.14) if not is_boss else Color(0.19, 0.12, 0.10)
    body_material = StandardMaterial3D.new()
    body_material.albedo_color = armor
    body_material.metallic = 0.72
    body_material.roughness = 0.34
    var gold := StandardMaterial3D.new()
    gold.albedo_color = Color(0.72, 0.48, 0.16)
    gold.metallic = 0.8
    gold.roughness = 0.28
    var torso := MeshInstance3D.new()
    var capsule := CapsuleMesh.new()
    capsule.radius = 0.48 if is_boss else 0.34
    capsule.height = 1.55 if is_boss else 1.25
    torso.mesh = capsule
    torso.material_override = body_material
    torso.position.y = 1.0 if is_boss else 0.85
    add_child(torso)
    var head := MeshInstance3D.new()
    var head_mesh := SphereMesh.new()
    head_mesh.radius = 0.31 if is_boss else 0.22
    head_mesh.height = 0.62 if is_boss else 0.44
    head.mesh = head_mesh
    head.material_override = gold if is_boss else body_material
    head.position.y = 2.0 if is_boss else 1.62
    add_child(head)
    var weapon := MeshInstance3D.new()
    var blade := BoxMesh.new()
    blade.size = Vector3(0.13, 1.65 if is_boss else 1.15, 0.22)
    weapon.mesh = blade
    weapon.material_override = gold
    weapon.position = Vector3(0.58, 1.05, -0.12)
    weapon.rotation.z = -0.22
    add_child(weapon)
    var collision := CollisionShape3D.new()
    var shape := CapsuleShape3D.new()
    shape.radius = 0.48 if is_boss else 0.34
    shape.height = 2.0 if is_boss else 1.75
    collision.shape = shape
    collision.position.y = 1.0 if is_boss else 0.87
    add_child(collision)

func _physics_process(delta: float) -> void:
    attack_cooldown = maxf(0.0, attack_cooldown - delta)
    boss_attack_cooldown = maxf(0.0, boss_attack_cooldown - delta)
    if not is_boss and dodge_time <= 0.0:
        stamina = minf(110.0, stamina + 16.0 * delta)
    if dodge_time > 0.0:
        dodge_time -= delta
        invulnerable = true
    else:
        invulnerable = false
    if not is_on_floor():
        velocity.y -= gravity * delta
    else:
        velocity.y = 0.0
    var direction := Vector3.ZERO
    if is_boss and is_instance_valid(target):
        var toward := target.global_position - global_position
        toward.y = 0.0
        if toward.length() > 2.15 and boss_windup <= 0.0:
            direction = toward.normalized()
        if toward.length() > 0.01:
            look_at(global_position + toward.normalized(), Vector3.UP)
        if toward.length() < 3.0 and boss_attack_cooldown <= 0.0 and boss_windup <= 0.0:
            boss_windup = 0.72
        if boss_windup > 0.0:
            boss_windup -= delta
            if boss_windup <= 0.0 and is_instance_valid(target):
                target.take_damage(24.0)
                boss_attack_cooldown = 2.1
    else:
        direction = Vector3(move_input.x, 0.0, move_input.y)
        if direction.length() > 1.0:
            direction = direction.normalized()
        if direction.length() > 0.05:
            look_at(global_position + direction, Vector3.UP)
    var current_speed := speed * (2.1 if dodge_time > 0.0 else 1.0)
    velocity.x = direction.x * current_speed
    velocity.z = direction.z * current_speed
    move_and_slide()

func attack(victim: EclipseFighter) -> void:
    if is_boss or attack_cooldown > 0.0 or stamina < 18.0 or not is_instance_valid(victim):
        return
    stamina -= 18.0
    attack_cooldown = 0.62
    if global_position.distance_to(victim.global_position) < 2.65:
        victim.take_damage(34.0)

func dodge() -> void:
    if is_boss or stamina < 24.0 or dodge_time > 0.0:
        return
    stamina -= 24.0
    dodge_time = 0.34
    var push := -global_transform.basis.z
    if move_input.length() > 0.1:
        push = Vector3(move_input.x, 0.0, move_input.y).normalized()
    velocity.x = push.x * 12.0
    velocity.z = push.z * 12.0

func take_damage(amount: float) -> void:
    if invulnerable:
        return
    health = maxf(0.0, health - amount)
