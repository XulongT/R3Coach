import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setupXR } from './session.mjs';

function mockControls(t, xr) {
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: { isSecureContext: true },
  });
  Object.defineProperty(navigator, 'xr', { configurable: true, value: xr });
  t.after(() => {
    delete navigator.xr;
    delete globalThis.window;
  });
  const button = {
    disabled: true,
    addEventListener(type, handler) {
      assert.equal(type, 'click');
      this.click = handler;
    },
  };
  return { button, status: {} };
}

test('a session that ends while attaching leaves the desktop controls usable', async (t) => {
  const session = new EventTarget();
  const renderer = {
    xr: {
      async setSession() {
        session.dispatchEvent(new Event('end'));
      },
    },
  };
  const { button, status } = mockControls(t, {
    isSessionSupported: async (mode) => mode === 'immersive-ar',
    requestSession: async () => session,
  });

  await setupXR(renderer, button, status);
  await button.click();

  assert.equal(button.textContent, 'Enter AR');
  assert.equal(button.disabled, false);
  assert.equal(status.textContent, 'Returned to desktop preview.');
});

test('a browser with no immersive modes explains the desktop fallback', async (t) => {
  const { button, status } = mockControls(t, {
    isSessionSupported: async () => false,
  });
  await setupXR({}, button, status);

  assert.equal(button.disabled, true);
  assert.equal(button.textContent, 'XR unavailable');
  assert.match(status.textContent, /Desktop preview available/);
});
