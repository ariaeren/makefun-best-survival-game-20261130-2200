// Input: the keyboard and the mouse, boiled down to what the game asks each frame. Movement is a
// held state; jump, gather, craft, place and swing are edges, so one press is one action.

export function createInput(target) {
  const held = new Set();
  const pressed = new Set();
  let swing = false;

  const codeOf = (event) => {
    if (event.code === 'Space') return 'jump';
    if (event.code === 'ArrowLeft' || event.code === 'KeyA') return 'left';
    if (event.code === 'ArrowRight' || event.code === 'KeyD') return 'right';
    if (event.code === 'ArrowUp' || event.code === 'KeyW') return 'jump';
    if (event.code === 'KeyE') return 'gather';
    if (event.code === 'KeyF') return 'place';
    if (event.code === 'KeyC' || event.code === 'Tab') return 'craft';
    if (event.code === 'KeyR') return 'restart';
    if (event.code === 'KeyJ' || event.code === 'Space') return 'swing';
    const digit = /^Digit([1-8])$/.exec(event.code);
    if (digit !== null) return `slot${digit[1]}`;
    return null;
  };

  const onKeyDown = (event) => {
    const action = codeOf(event);
    if (action === null) return;
    event.preventDefault();
    if (!held.has(action)) pressed.add(action);
    held.add(action);
    if (action === 'swing') swing = true;
  };
  const onKeyUp = (event) => {
    const action = codeOf(event);
    if (action !== null) held.delete(action);
  };
  const onPointerDown = (event) => {
    if (event.button === 0) swing = true;
  };
  const onBlur = () => held.clear();

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);
  target.addEventListener('pointerdown', onPointerDown);
  target.addEventListener('blur', onBlur);

  return {
    move() {
      const left = held.has('left') ? 1 : 0;
      const right = held.has('right') ? 1 : 0;
      return right - left;
    },
    jumpHeld() {
      return held.has('jump');
    },
    /** True once per press of an action. */
    consume(action) {
      if (!pressed.has(action)) return false;
      pressed.delete(action);
      return true;
    },
    /** A swing is an edge too: one click or one press of J. */
    consumeSwing() {
      if (!swing) return false;
      swing = false;
      return true;
    },
    endFrame() {
      pressed.clear();
    },
    held,
  };
}
