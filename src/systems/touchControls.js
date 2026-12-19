export function setupTouchControls({ domElement, onAction, onLight, onHeavy, onMagic, onFlask, onRoll, onLock }) {
  const state = {
    moveX: 0,
    moveY: 0,
    camYaw: 0,
    camPitch: 0.34,
    bufferAction: null, // Input buffer estilo Dark Souls
    bufferTimer: 0
  };

  let stickId = null;
  let camId = null;
  let lastX = 0;
  let lastY = 0;

  const stickArea = document.getElementById('stick-area');
  const stickKnob = document.getElementById('stick-knob');

  function queueBuffer(actionName, directFn) {
    state.bufferAction = actionName;
    state.bufferTimer = 0.28; // Memoriza aperto por 280ms
    if (directFn) directFn();
  }

  stickArea.addEventListener('touchstart', (e) => {
    e.preventDefault();
    stickId = e.changedTouches[0].identifier;
  });

  stickArea.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier !== stickId) continue;
      const r = stickArea.getBoundingClientRect();
      let dx = t.clientX - (r.left + r.width / 2);
      let dy = t.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy);
      const max = 38;
      if (dist > max) {
        dx = (dx / dist) * max;
        dy = (dy / dist) * max;
      }
      stickKnob.style.transform = `translate(${dx}px, ${dy}px)`;
      state.moveX = dx / max;
      state.moveY = dy / max;
    }
  });

  const endStick = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === stickId) {
        stickId = null;
        state.moveX = 0;
        state.moveY = 0;
        stickKnob.style.transform = 'translate(0, 0)';
      }
    }
  };
  stickArea.addEventListener('touchend', endStick);
  stickArea.addEventListener('touchcancel', endStick);

  domElement.addEventListener('touchstart', (e) => {
    const t = e.changedTouches[0];
    camId = t.identifier;
    lastX = t.clientX;
    lastY = t.clientY;
  });

  domElement.addEventListener('touchmove', (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier !== camId) continue;
      state.camYaw -= (t.clientX - lastX) * 0.0065;
      state.camPitch = Math.max(0.14, Math.min(0.95, state.camPitch + (t.clientY - lastY) * 0.0045));
      lastX = t.clientX;
      lastY = t.clientY;
    }
  });

  document.getElementById('btn-light')?.addEventListener('click', () => queueBuffer('light', onLight));
  document.getElementById('btn-heavy')?.addEventListener('click', () => queueBuffer('heavy', onHeavy));
  document.getElementById('btn-magic')?.addEventListener('click', () => queueBuffer('magic', onMagic));
  document.getElementById('btn-flask')?.addEventListener('click', () => queueBuffer('flask', onFlask));
  document.getElementById('btn-roll')?.addEventListener('click', () => queueBuffer('roll', onRoll));
  document.getElementById('btn-lock')?.addEventListener('click', onLock);
  document.getElementById('btn-action')?.addEventListener('click', onAction);

  return {
    state,
    tickBuffer(dt) {
      if (state.bufferTimer > 0) {
        state.bufferTimer -= dt;
        if (state.bufferTimer <= 0) state.bufferAction = null;
      }
    },
    consumeBuffer() {
      const act = state.bufferAction;
      state.bufferAction = null;
      state.bufferTimer = 0;
      return act;
    }
  };
}
