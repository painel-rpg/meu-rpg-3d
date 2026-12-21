-- Teste 01 | Script de servidor em Workspace
-- Cria um portal perto do primeiro ponto de nascimento.
local nome = "PortalTeste01"
if workspace:FindFirstChild(nome) then return end

local spawn = workspace:FindFirstChildWhichIsA("SpawnLocation", true)
local base = spawn and spawn.Position + Vector3.new(0, spawn.Size.Y/2, -12)
    or Vector3.new(0, 0.5, -12)

local modelo = Instance.new("Model")
modelo.Name = nome
modelo.Parent = workspace

local function bloco(id, tamanho, posicao, cor, material)
    local p = Instance.new("Part")
    p.Name = id
    p.Anchored = true
    p.Size = tamanho
    p.Position = base + posicao
    p.Color = cor
    p.Material = material
    p.Parent = modelo
    return p
end

local pedra = Color3.fromRGB(44, 49, 70)
local azul = Color3.fromRGB(54, 207, 255)
local verde = Color3.fromRGB(75, 255, 136)
local v = Vector3.new
bloco("Piso", v(12, 0.5, 8), v(0, 0.25, 0), pedra, Enum.Material.Slate)
for lado = -1, 1, 2 do
    bloco("Coluna", v(2, 9, 2), v(lado*4, 5, 0), pedra, Enum.Material.Slate)
    bloco("Luz", v(0.3, 8, 0.3), v(lado*4, 5, 1), azul, Enum.Material.Neon)
end
bloco("Topo", v(11, 1, 3), v(0, 10, 0), pedra, Enum.Material.Slate)
local arco = bloco("Passagem", v(6, 9, 1), v(0, 5, 0), azul, Enum.Material.Neon)
arco.CanCollide = false
arco.Transparency = 0.55
local ativo = false
arco.Touched:Connect(function(parte)
    if ativo or not parte.Parent then return end
    if not game:GetService("Players"):GetPlayerFromCharacter(parte.Parent) then return end
    ativo = true
    arco.Color = verde
    task.wait(3)
    arco.Color = azul
    ativo = false
end)
