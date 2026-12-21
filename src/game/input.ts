export type InputState = {
  x: number;
  z: number;
  interactPressed: boolean;
  toggleCurvePressed: boolean;
  emotePressed: boolean;
  toolSlot: 0 | 1 | 2;
  pointer: { x: number; y: number; clicked: boolean } | null;
};

const keys = new Set<string>();

export function createInput(target: HTMLElement): {
  state: InputState;
  consumeInteract: () => boolean;
  consumeCurve: () => boolean;
  consumeEmote: () => boolean;
  consumeClick: () => { x: number; y: number } | null;
  dispose: () => void;
} {
  const state: InputState = {
    x: 0,
    z: 0,
    interactPressed: false,
    toggleCurvePressed: false,
    emotePressed: false,
    toolSlot: 0,
    pointer: null,
  };

  const onKeyDown = (event: KeyboardEvent) => {
    keys.add(event.code);
    if (event.code === "KeyE" || event.code === "Space") {
      state.interactPressed = true;
      event.preventDefault();
    }
    if (event.code === "KeyC") {
      state.toggleCurvePressed = true;
    }
    if (event.code === "KeyR") {
      state.emotePressed = true;
    }
    if (event.code === "Digit1" || event.code === "Numpad1") state.toolSlot = 0;
    if (event.code === "Digit2" || event.code === "Numpad2") state.toolSlot = 1;
    if (event.code === "Digit3" || event.code === "Numpad3") state.toolSlot = 2;
  };
  const onKeyUp = (event: KeyboardEvent) => {
    keys.delete(event.code);
  };
  const onPointer = (event: PointerEvent) => {
    const rect = target.getBoundingClientRect();
    state.pointer = {
      x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y: -((event.clientY - rect.top) / rect.height) * 2 + 1,
      clicked: true,
    };
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  target.addEventListener("pointerdown", onPointer);

  const syncAxes = () => {
    const left = keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0;
    const right = keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0;
    const up = keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0;
    const down = keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0;
    state.x = right - left;
    state.z = down - up;
  };

  return {
    state,
    consumeInteract: () => {
      const pressed = state.interactPressed;
      state.interactPressed = false;
      return pressed;
    },
    consumeCurve: () => {
      const pressed = state.toggleCurvePressed;
      state.toggleCurvePressed = false;
      return pressed;
    },
    consumeEmote: () => {
      const pressed = state.emotePressed;
      state.emotePressed = false;
      return pressed;
    },
    consumeClick: () => {
      syncAxes();
      if (!state.pointer?.clicked) return null;
      const click = { x: state.pointer.x, y: state.pointer.y };
      state.pointer.clicked = false;
      return click;
    },
    dispose: () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      target.removeEventListener("pointerdown", onPointer);
    },
  };
}

export function readMoveAxes(state: InputState): { x: number; z: number } {
  const left = keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0;
  const right = keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0;
  const up = keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0;
  const down = keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0;
  state.x = right - left;
  state.z = down - up;
  return { x: state.x, z: state.z };
}
