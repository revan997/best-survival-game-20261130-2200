// Emberfall Isle — keyboard + mouse input.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0, clicked: false },
    _click: null,
    consumeClick() {
      const c = this._click;
      this._click = null;
      return c;
    },
  };
  window.addEventListener('keydown', (e) => {
    input.keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * canvas.width;
    const y = ((e.clientY - r.top) / r.height) * canvas.height;
    input.mouse.x = x;
    input.mouse.y = y;
    input.mouse.clicked = true;
    input._click = { x, y };
  });
  canvas.addEventListener('mouseup', () => {
    input.mouse.clicked = false;
  });
  return input;
}
