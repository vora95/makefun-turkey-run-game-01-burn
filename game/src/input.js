// Keyboard + pointer input. Held keys steer the turkey; pressed keys are edges that
// the game consumes once per frame (jump / pause / restart / mute / click-to-act).
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.jumpQueued = false;
    this.pausePressed = false;
    this.restartPressed = false;
    this.mutePressed = false;
    this.pointerQueued = false;
    this.attached = false;
    this.onKeyDown = (e) => {
      if (e.repeat) return;
      const c = e.code;
      if (c === 'Space' || c === 'ArrowUp' || c === 'ArrowDown' || c === 'ArrowLeft' || c === 'ArrowRight') {
        e.preventDefault();
      }
      this.keys.add(c);
      if (c === 'Space' || c === 'ArrowUp' || c === 'KeyW') this.jumpQueued = true;
      if (c === 'KeyP' || c === 'Escape') this.pausePressed = true;
      if (c === 'KeyR' || c === 'Enter') this.restartPressed = true;
      if (c === 'KeyM') this.mutePressed = true;
    };
    this.onKeyUp = (e) => {
      this.keys.delete(e.code);
    };
    this.onPointer = (e) => {
      e.preventDefault();
      this.pointerQueued = true;
    };
    this.onBlur = () => {
      this.keys.clear();
    };
  }

  attach() {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.canvas.addEventListener('pointerdown', this.onPointer);
  }

  control() {
    const k = this.keys;
    return {
      left: k.has('ArrowLeft') || k.has('KeyA'),
      right: k.has('ArrowRight') || k.has('KeyD'),
      down: k.has('ArrowDown') || k.has('KeyS'),
      jumpPressed: this.jumpQueued,
      pausePressed: this.pausePressed,
      restartPressed: this.restartPressed,
      mutePressed: this.mutePressed,
      pointerQueued: this.pointerQueued,
    };
  }

  endFrame() {
    this.jumpQueued = false;
    this.pausePressed = false;
    this.restartPressed = false;
    this.mutePressed = false;
    this.pointerQueued = false;
  }
}
