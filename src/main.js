import * as THREE from 'three';
import { loadSave, writeSave } from './systems/saveSystem.js';
import { setupTouchControls } from './systems/touchControls.js';
import { CHARACTERS } from './lore/characters.js';
import { REGIONS } from './lore/regions.js';
import { MAGIC_SCHOOLS } from './lore/magicSchools.js';
import { LORE_DIALOGUES } from './lore/celestria.js';

const save = loadSave();
let selectedCharId = CHARACTERS[save.characterId] ? save.characterId : 'vandaya';

// --- UI / TELA DE TÍTULO ---
const titleScreen = document.getElementById('title-screen');
const charSelector = document.getElementById('char-selector');
const btnStart = document.getElementById('btn-start-game');

function renderCharacterCards() {
  charSelector.innerHTML = '';
  Object.values(CHARACTERS).forEach((ch) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `char-card ${ch.id === selectedCharId ? 'selected' : ''}`;
    card.innerHTML = `<strong>${ch.name}</strong><span>${ch.role} · ${MAGIC_SCHOOLS[ch.school].name}</span>`;
    card.onclick = () => {
      selectedCharId = ch.id;
      renderCharacterCards();
    };
    charSelector.appendChild(card);
  });
}
renderCharacterCards();

// --- CENA THREE.JS ---
const region = REGIONS[save.regionId] || REGIONS.barok;
const scene = new THREE.Scene();
scene.background = new THREE.Color(region.skyHex);
scene.fog = new THREE.FogExp2(region.fogHex, region.fogDensity);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 260);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight(0x5b4b7a, 0x141118, 0.78));
const moonLight = new THREE.DirectionalLight(0xf3d28b, 2.2);
moonLight.position.set(-22, 34, -28);
moonLight.castShadow = true;
scene.add(moonLight);

// Eclipse
const eclipseGroup = new THREE.Group();
eclipseGroup.add(
  new THREE.Mesh(new THREE.RingGeometry(6.8, 7.6, 48), new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide })),
  new THREE.Mesh(new THREE.CircleGeometry(6.8, 48), new THREE.MeshBasicMaterial({ color: 0x050408, side: THREE.DoubleSide }))
);
eclipseGroup.position.set(-38, 42, -95);
eclipseGroup.lookAt(0, 0, 0);
scene.add(eclipseGroup);

// Terreno e ruínas
const island = new THREE.Mesh(
  new THREE.CylinderGeometry(28, 34, 1.4, 36),
  new THREE.MeshStandardMaterial({ color: 0x1d1b22, roughness: 0.95, metalness: 0.08 })
);
island.position.y = -0.35;
island.receiveShadow = true;
scene.add(island);

const pillars = [];
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2a2730, roughness: 0.92 });
for (let i = 0; i < 14; i++) {
  const ang = (i / 14) * Math.PI * 2;
  const r = 21.5;
  const h = 3.5 + ((i * 19) % 5) * 0.9;
  const p = new THREE.Mesh(new THREE.BoxGeometry(1.5, h, 1.5), pillarMat);
  p.position.set(Math.cos(ang) * r, h / 2 - 0.2, Math.sin(ang) * r);
  p.rotation.y = ang;
  p.castShadow = true;
  scene.add(p);
  pillars.push({ x: p.position.x, z: p.position.z, r: 1.2 });
}

function createWarrior(cfg, scale = 1) {
  const root = new THREE.Group();
  const armorMat = new THREE.MeshStandardMaterial({ color: cfg.armorHex, roughness: 0.42, metalness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: cfg.trimHex, roughness: 0.35, metalness: 0.88 });
  const clothMat = new THREE.MeshStandardMaterial({ color: cfg.capeHex, roughness: 0.92, side: THREE.DoubleSide });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.05, 0.44), armorMat);
  torso.position.y = 1.35;
  torso.castShadow = true;
  root.add(torso);

  const helm = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.5), armorMat);
  helm.position.y = 2.18;
  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.62), trimMat);
  crest.position.set(0, 2.52, -0.05);
  root.add(helm, crest);

  const cape = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.35), clothMat);
  cape.position.set(0, 1.15, -0.26);
  root.add(cape);

  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 0.32), armorMat);
  const legR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 0.32), armorMat);
  legL.position.set(-0.21, 0.44, 0);
  legR.position.set(0.21, 0.44, 0);
  root.add(legL, legR);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.54, 1.65, 0.05);
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 1.95, 0.04),
    new THREE.MeshStandardMaterial({ color: cfg.bladeHex, roughness: 0.22, metalness: 0.94 })
  );
  blade.position.y = 1.02;
  weaponPivot.add(blade);
  weaponPivot.rotation.x = 0.55;
  root.add(weaponPivot);

  root.scale.setScalar(scale);
  return { root, legL, legR, cape, weaponPivot };
}

// Graça
const gracePos = new THREE.Vector3(-5, 0.35, 11);
const graceLight = new THREE.PointLight(0xf59e0b, 3.6, 14);
graceLight.position.set(gracePos.x, 1.3, gracePos.z);
scene.add(graceLight);

// Marcador de Fragmentos Perdidos
let bloodstainMesh = null;
function syncBloodstainMesh() {
  if (bloodstainMesh) { scene.remove(bloodstainMesh); bloodstainMesh = null; }
  const drop = save.droppedFragments;
  if (drop && drop.regionId === region.id && drop.amount > 0) {
    bloodstainMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true })
    );
    bloodstainMesh.position.set(drop.x, 1.1, drop.z);
    scene.add(bloodstainMesh);
  }
}
syncBloodstainMesh();

// Boss
const bossDef = region.boss;
const bossRig = createWarrior(
  { armorHex: 0x18151e, trimHex: 0x991b1b, capeHex: 0x2a0814, bladeHex: 0x7f1d1d },
  bossDef.scale
);
bossRig.root.position.set(0, 0.35, -7);
const bossDefeated = save.defeatedBosses.includes(bossDef.id);
if (bossDefeated) { bossRig.root.rotation.z = Math.PI / 2; bossRig.root.position.y = 0.5; }
scene.add(bossRig.root);

const lockRing = new THREE.Mesh(
  new THREE.RingGeometry(0.65, 0.85, 24),
  new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide })
);
lockRing.visible = false;
scene.add(lockRing);

// Jogador
let activeChar = CHARACTERS[selectedCharId];
let playerRig = createWarrior(activeChar, 1);
playerRig.root.position.set(0, 0.35, 13);
scene.add(playerRig.root);

// Projéteis de magia
const projectiles = [];

// Estado
const state = {
  started: false,
  hp: activeChar.hp, maxHp: activeChar.hp,
  fp: activeChar.fp, maxFp: activeChar.fp,
  stamina: activeChar.stamina, maxStamina: activeChar.stamina,
  flasks: save.flasks, maxFlasks: save.maxFlasks,
  bossHp: bossDefeated ? 0 : bossDef.maxHp,
  lockedOn: false,
  attackTimer: 0, attackType: 'none', hitApplied: false,
  rollTimer: 0, rollDir: new THREE.Vector3(),
  invulnTimer: 0, hitstopTimer: 0,
  bossCooldown: 1.5, dialogueOpen: false
};

const ui = {
  charName: document.getElementById('hud-char-name'),
  flasks: document.getElementById('hud-flasks'),
  hp: document.getElementById('hp-bar'),
  fp: document.getElementById('fp-bar'),
  stamina: document.getElementById('stamina-bar'),
  fragments: document.getElementById('fragments-value'),
  region: document.getElementById('region-title'),
  objective: document.getElementById('objective-text'),
  bossHud: document.getElementById('boss-hud'),
  bossName: document.getElementById('boss-name'),
  bossBar: document.getElementById('boss-bar'),
  btnAction: document.getElementById('btn-action'),
  btnLock: document.getElementById('btn-lock'),
  dlg: document.getElementById('dialogue-panel'),
  dlgSpeaker: document.getElementById('dialogue-speaker'),
  dlgLine: document.getElementById('dialogue-line'),
  dlgNext: document.getElementById('dialogue-next')
};
ui.region.textContent = region.name;
ui.objective.textContent = bossDefeated ? LORE_DIALOGUES.victory[0] : region.objective;
ui.bossName.textContent = bossDef.name;

function openDialogue(speaker, lines) {
  state.dialogueOpen = true;
  const q = [...lines];
  ui.dlgSpeaker.textContent = speaker;
  ui.dlgLine.textContent = q.shift();
  ui.dlg.style.display = 'block';
  ui.dlgNext.onclick = () => {
    if (q.length) ui.dlgLine.textContent = q.shift();
    else { ui.dlg.style.display = 'none'; state.dialogueOpen = false; }
  };
}

function triggerAttack(type) {
  if (!state.started || state.dialogueOpen || state.attackTimer > 0 || state.rollTimer > 0) return;
  const cost = type === 'heavy' ? 32 : 18;
  if (state.stamina < cost) return;
  state.stamina -= cost;
  state.attackType = type;
  state.attackTimer = type === 'heavy' ? 0.65 : 0.36;
  state.hitApplied = false;
}

function castSchoolMagic() {
  if (!state.started || state.dialogueOpen || state.bossHp <= 0) return;
  const school = MAGIC_SCHOOLS[activeChar.school];
  if (state.fp < school.fpCost) return;
  state.fp -= school.fpCost;

  const pPos = playerRig.root.position;
  const aim = state.lockedOn
    ? new THREE.Vector3().subVectors(bossRig.root.position, pPos).setY(0).normalize()
    : new THREE.Vector3(Math.sin(playerRig.root.rotation.y), 0, Math.cos(playerRig.root.rotation.y));

  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshBasicMaterial({ color: school.color })
  );
  orb.position.set(pPos.x, 1.5, pPos.z);
  scene.add(orb);
  projectiles.push({ mesh: orb, dir: aim, speed: 18, life: 1.8, power: school.power });
}

function drinkFlask() {
  if (!state.started || state.dialogueOpen || state.flasks <= 0 || state.hp >= state.maxHp) return;
  state.flasks -= 1;
  state.hp = Math.min(state.maxHp, state.hp + 65);
  save.flasks = state.flasks;
  writeSave(save);
}

function triggerRoll() {
  if (!state.started || state.dialogueOpen || state.rollTimer > 0 || state.stamina < 22) return;
  state.stamina -= 22;
  state.rollTimer = 0.38;
  state.invulnTimer = 0.44;
  const fwd = new THREE.Vector3(Math.sin(controls.state.camYaw), 0, Math.cos(controls.state.camYaw));
  const right = new THREE.Vector3(Math.cos(controls.state.camYaw), 0, -Math.sin(controls.state.camYaw));
  const dir = new THREE.Vector3().addScaledVector(fwd, controls.state.moveY).addScaledVector(right, controls.state.moveX);
  if (dir.lengthSq() < 0.01) dir.set(Math.sin(playerRig.root.rotation.y), 0, Math.cos(playerRig.root.rotation.y));
  state.rollDir.copy(dir.normalize());
}

const controls = setupTouchControls({
  domElement: renderer.domElement,
  onLight: () => triggerAttack('light'),
  onHeavy: () => triggerAttack('heavy'),
  onMagic: castSchoolMagic,
  onFlask: drinkFlask,
  onRoll: triggerRoll,
  onLock: () => {
    if (state.bossHp <= 0) return;
    state.lockedOn = !state.lockedOn;
    ui.btnLock.classList.toggle('active', state.lockedOn);
    lockRing.visible = state.lockedOn;
  },
  onAction: () => {
    if (playerRig.root.position.distanceTo(gracePos) < 3.4) {
      state.hp = state.maxHp;
      state.fp = state.maxFp;
      state.stamina = state.maxStamina;
      state.flasks = state.maxFlasks;
      save.flasks = state.flasks;
      writeSave(save);
      graceLight.intensity = 6.5;
      openDialogue('Graça de Celestria', LORE_DIALOGUES.grace);
    }
  }
});

btnStart.onclick = () => {
  scene.remove(playerRig.root);
  activeChar = CHARACTERS[selectedCharId];
  playerRig = createWarrior(activeChar, 1);
  playerRig.root.position.set(0, 0.35, 13);
  scene.add(playerRig.root);

  state.maxHp = activeChar.hp; state.hp = activeChar.hp;
  state.maxFp = activeChar.fp; state.fp = activeChar.fp;
  state.maxStamina = activeChar.stamina; state.stamina = activeChar.stamina;
  ui.charName.textContent = activeChar.name;

  save.characterId = activeChar.id;
  writeSave(save);
  titleScreen.style.display = 'none';
  state.started = true;
};

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  if (state.hitstopTimer > 0) { state.hitstopTimer -= dt; renderer.render(scene, camera); return; }
  controls.tickBuffer(dt);

  if (state.started && state.attackTimer <= 0 && state.rollTimer <= 0) {
    state.stamina = Math.min(state.maxStamina, state.stamina + 25 * dt);
    state.fp = Math.min(state.maxFp, state.fp + 6 * dt);
  }
  state.invulnTimer = Math.max(0, state.invulnTimer - dt);

  const pPos = playerRig.root.position;
  let moving = false;

  if (state.started && !state.dialogueOpen) {
    if (state.rollTimer > 0) {
      state.rollTimer -= dt;
      pPos.addScaledVector(state.rollDir, 15.5 * dt);
      playerRig.root.rotation.x = (0.38 - state.rollTimer) * 16.5;
    } else {
      playerRig.root.rotation.x = 0;
      if (Math.abs(controls.state.moveX) > 0.05 || Math.abs(controls.state.moveY) > 0.05) {
        moving = true;
        const fwd = new THREE.Vector3(Math.sin(controls.state.camYaw), 0, Math.cos(controls.state.camYaw));
        const right = new THREE.Vector3(Math.cos(controls.state.camYaw), 0, -Math.sin(controls.state.camYaw));
        const dir = new THREE.Vector3().addScaledVector(fwd, controls.state.moveY).addScaledVector(right, controls.state.moveX).normalize();
        pPos.addScaledVector(dir, 5.8 * dt);
        if (!state.lockedOn) playerRig.root.rotation.y = Math.atan2(dir.x, dir.z);
      }
    }
  }

  const radial = Math.hypot(pPos.x, pPos.z);
  if (radial > 19.8) { pPos.x *= 19.8 / radial; pPos.z *= 19.8 / radial; }
  for (const pil of pillars) {
    const dx = pPos.x - pil.x, dz = pPos.z - pil.z, d = Math.hypot(dx, dz);
    if (d < pil.r + 0.55 && d > 0.001) { pPos.x = pil.x + (dx / d) * (pil.r + 0.55); pPos.z = pil.z + (dz / d) * (pil.r + 0.55); }
  }

  playerRig.legL.rotation.x = moving ? Math.sin(t * 11) * 0.55 : 0;
  playerRig.legR.rotation.x = moving ? -Math.sin(t * 11) * 0.55 : 0;

  // Recuperar Fragmentos Estelares caídos
  if (bloodstainMesh) {
    bloodstainMesh.rotation.y += dt * 2.2;
    if (pPos.distanceTo(bloodstainMesh.position) < 2.2 && save.droppedFragments) {
      save.fragments += save.droppedFragments.amount;
      save.droppedFragments = null;
      writeSave(save);
      syncBloodstainMesh();
    }
  }

  // Ataque corpo a corpo
  if (state.attackTimer > 0) {
    state.attackTimer -= dt;
    const maxT = state.attackType === 'heavy' ? 0.65 : 0.36;
    const prog = 1 - state.attackTimer / maxT;
    playerRig.weaponPivot.rotation.x = prog < 0.45 ? 0.9 : -1.5;
    if (!state.hitApplied && prog >= 0.45 && state.bossHp > 0) {
      state.hitApplied = true;
      if (pPos.distanceTo(bossRig.root.position) < (state.attackType === 'heavy' ? 4.4 : 3.5)) {
        state.bossHp = Math.max(0, state.bossHp - (state.attackType === 'heavy' ? 72 : 36));
        state.hitstopTimer = state.attackType === 'heavy' ? 0.055 : 0.025;
      }
    }
    if (state.attackTimer <= 0) { state.attackType = 'none'; playerRig.weaponPivot.rotation.x = 0.55; }
  }

  // Projéteis
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i];
    pr.mesh.position.addScaledVector(pr.dir, pr.speed * dt);
    pr.life -= dt;
    if (state.bossHp > 0 && pr.mesh.position.distanceTo(bossRig.root.position.clone().add(new THREE.Vector3(0, 1.5, 0))) < 2.2) {
      state.bossHp = Math.max(0, state.bossHp - pr.power);
      pr.life = 0;
    }
    if (pr.life <= 0) { scene.remove(pr.mesh); projectiles.splice(i, 1); }
  }

  // Morte do Boss
  if (state.bossHp === 0 && !save.defeatedBosses.includes(bossDef.id)) {
    save.defeatedBosses.push(bossDef.id);
    save.fragments += bossDef.rewardFragments;
    writeSave(save);
    bossRig.root.rotation.z = Math.PI / 2;
    bossRig.root.position.y = 0.5;
    state.lockedOn = false;
    lockRing.visible = false;
    ui.bossHud.style.display = 'none';
    ui.objective.textContent = LORE_DIALOGUES.victory[0];
    openDialogue('Vitória', LORE_DIALOGUES.victory);
  }

  // IA do Boss
  if (state.bossHp > 0 && state.started) {
    const bPos = bossRig.root.position;
    const toPlayer = new THREE.Vector3().subVectors(pPos, bPos);
    const dist = toPlayer.length();
    if (dist < 17) {
      ui.bossHud.style.display = 'block';
      bossRig.root.rotation.y = Math.atan2(toPlayer.x, toPlayer.z);
      if (dist > 3.2) {
        toPlayer.y = 0; toPlayer.normalize();
        bPos.addScaledVector(toPlayer, 2.7 * dt);
      } else {
        state.bossCooldown -= dt;
        if (state.bossCooldown <= 0) {
          state.bossCooldown = 1.9;
          bossRig.weaponPivot.rotation.x = -1.4;
          if (state.invulnTimer <= 0) {
            state.hp = Math.max(0, state.hp - 28);
            if (state.hp === 0) {
              if (save.fragments > 0) {
                save.droppedFragments = { amount: save.fragments, regionId: region.id, x: pPos.x, z: pPos.z };
                save.fragments = 0;
              }
              state.hp = state.maxHp; state.fp = state.maxFp; state.stamina = state.maxStamina;
              state.flasks = state.maxFlasks;
              state.bossHp = bossDef.maxHp;
              pPos.copy(gracePos).add(new THREE.Vector3(0, 0, 1.8));
              writeSave(save);
              syncBloodstainMesh();
              openDialogue('VOCÊ MORREU', LORE_DIALOGUES.death);
            }
          }
        } else {
          bossRig.weaponPivot.rotation.x = THREE.MathUtils.lerp(bossRig.weaponPivot.rotation.x, 0.55, 0.12);
        }
      }
    }
    if (state.lockedOn) {
      lockRing.position.set(bPos.x, 2.2, bPos.z);
      lockRing.lookAt(camera.position);
      const aim = new THREE.Vector3().subVectors(bPos, pPos);
      playerRig.root.rotation.y = Math.atan2(aim.x, aim.z);
      controls.state.camYaw = Math.atan2(pPos.x - bPos.x, pPos.z - bPos.z);
    }
  }

  ui.btnAction.style.display = pPos.distanceTo(gracePos) < 3.4 ? 'block' : 'none';

  // Câmera
  const distCam = state.lockedOn ? 7.6 : 7.0;
  const camTarget = new THREE.Vector3(
    pPos.x + Math.sin(controls.state.camYaw) * distCam * Math.cos(controls.state.camPitch),
    pPos.y + 2.1 + Math.sin(controls.state.camPitch) * distCam,
    pPos.z + Math.cos(controls.state.camYaw) * distCam * Math.cos(controls.state.camPitch)
  );
  camera.position.lerp(camTarget, 0.14);
  camera.lookAt(
    state.lockedOn && state.bossHp > 0
      ? pPos.clone().lerp(bossRig.root.position, 0.45).add(new THREE.Vector3(0, 1.8, 0))
      : pPos.clone().add(new THREE.Vector3(0, 1.65, 0))
  );

  // HUD
  ui.flasks.textContent = `Frasco: ${state.flasks}`;
  ui.fragments.textContent = String(save.fragments);
  ui.hp.style.width = `${(state.hp / state.maxHp) * 100}%`;
  ui.fp.style.width = `${(state.fp / state.maxFp) * 100}%`;
  ui.stamina.style.width = `${(state.stamina / state.maxStamina) * 100}%`;
  ui.bossBar.style.width = `${(state.bossHp / bossDef.maxHp) * 100}%`;
  graceLight.intensity = 3.6 + Math.sin(t * 14) * 0.6;

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
loop();
