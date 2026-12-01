// Gilded Tide — keyboard and mouse state.
// One job: turn browser events into one plain input object the game reads.

export function createInput(canvas) {
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    fire: false, // held mouse button / space
    firePressed: false, // true for exactly one update after a press
    interact: false, // E pressed this update
    anyKey: false,
    mouseX: 640,
    mouseY: 300,
    mouseDown: false,
  };

  const keys = new Set();
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  function refreshHeld() {
    input.left = keys.has('ArrowLeft') || keys.has('KeyA');
    input.right = keys.has('ArrowRight') || keys.has('KeyD');
    input.up = keys.has('ArrowUp') || keys.has('KeyW');
    input.down = keys.has('ArrowDown') || keys.has('KeyS');
    input.fire = input.mouseDown || keys.has('Space');
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'Space') input.firePressed = true;
      if (e.code === 'KeyM') input.muteToggle = true;
      if (e.code === 'KeyE') input.interact = true;
      if (e.code === 'Enter') input.anyKey = true;
      if (e.code === 'KeyR') input.anyKey = true;
      if (e.code === 'Digit1') input.trade = 1;
      if (e.code === 'Digit2') input.trade = 2;
      if (e.code === 'Digit3') input.trade = 3;
      if (e.code === 'Escape') input.escape = true;
    }
    keys.add(e.code);
    refreshHeld();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    refreshHeld();
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
    input.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) {
      input.mouseDown = true;
      input.firePressed = true;
      input.anyKey = true;
      refreshHeld();
    }
  });

  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
    refreshHeld();
  });

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // One-shot flags the game loop consumes each frame.
  input.consume = function consume() {
    const pressed = {
      fire: input.firePressed,
      interact: input.interact,
      anyKey: input.anyKey,
      trade: input.trade || 0,
      escape: !!input.escape,
      muteToggle: !!input.muteToggle,
    };
    input.firePressed = false;
    input.interact = false;
    input.anyKey = false;
    input.trade = 0;
    input.escape = false;
    input.muteToggle = false;
    return pressed;
  };

  return input;
}
