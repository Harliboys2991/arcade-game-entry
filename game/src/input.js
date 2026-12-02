// Keyboard + mouse input. WASD / arrows steer the skiff, Space or a
// mouse click dashes, Enter starts / restarts, P pauses, M mutes.
// The game reads a plain snapshot each frame; nothing here knows
// about scoring or waves.
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    up: false,
    down: false,
    left: false,
    right: false,
    dash: false,
    dashQueued: false,
    confirm: false,
    pause: false,
    mute: false,
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
  };
  let confirmEdge = false;
  let pauseEdge = false;
  let muteEdge = false;

  const down = (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase());
    if (e.key === ' ' || e.key.toLowerCase() === 'k') state.dashQueued = true;
    if (e.key === 'Enter') confirmEdge = true;
    if (e.key.toLowerCase() === 'p') pauseEdge = true;
    if (e.key.toLowerCase() === 'm') muteEdge = true;
    sync();
  };
  const up = (e) => {
    keys.delete(e.key.toLowerCase());
    sync();
  };
  function sync() {
    state.up = keys.has('w') || keys.has('arrowup');
    state.down = keys.has('s') || keys.has('arrowdown');
    state.left = keys.has('a') || keys.has('arrowleft');
    state.right = keys.has('d') || keys.has('arrowright');
    state.dash = keys.has(' ') || keys.has('k');
  }
  const mouse = (e) => {
    const r = canvas.getBoundingClientRect();
    state.mouseX = ((e.clientX - r.left) / r.width) * 1280;
    state.mouseY = ((e.clientY - r.top) / r.height) * 720;
  };
  const click = (e) => {
    mouse(e);
    state.dashQueued = true;
    state.mouseDown = true;
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', mouse);
  canvas.addEventListener('mousedown', click);
  window.addEventListener('mouseup', () => { state.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    state,
    // Edge-triggered actions, consumed once per frame by the game loop.
    consumeConfirm() { const v = confirmEdge || state.mouseDown; confirmEdge = false; return v; },
    consumePause() { const v = pauseEdge; pauseEdge = false; return v; },
    consumeMute() { const v = muteEdge; muteEdge = false; return v; },
    consumeDash() { const v = state.dashQueued; state.dashQueued = false; return v; },
    axis() {
      const x = (state.right ? 1 : 0) - (state.left ? 1 : 0);
      const y = (state.down ? 1 : 0) - (state.up ? 1 : 0);
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
    },
  };
}
