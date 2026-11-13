import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isEditableTarget,
  KEYBOARD_SHORTCUTS,
  resolveKeyboardShortcut,
} from './keyboardShortcuts';

test('KEYBOARD_SHORTCUTS covers all key categories with unique ids', () => {
  const ids = new Set(KEYBOARD_SHORTCUTS.map((s) => s.id));
  assert.equal(ids.size, KEYBOARD_SHORTCUTS.length);
  assert.ok(KEYBOARD_SHORTCUTS.some((s) => s.category === 'Color Actions'));
  assert.ok(KEYBOARD_SHORTCUTS.some((s) => s.category === 'Color Tuning'));
  assert.ok(KEYBOARD_SHORTCUTS.some((s) => s.category === 'Workspace Navigation'));
  assert.ok(KEYBOARD_SHORTCUTS.some((s) => s.category === 'Dialogs & Controls'));
});

test('resolveKeyboardShortcut maps keys accurately and ignores modifiers, inputs, and open modals', () => {
  const copy = resolveKeyboardShortcut({ key: 'c' });
  assert.equal(copy?.action?.type, 'copy-active-hex');

  const grad = resolveKeyboardShortcut({ key: '6' });
  assert.deepEqual(grad?.action, { type: 'navigate', page: 'gradient-generator' });

  const help = resolveKeyboardShortcut({ key: '?' });
  assert.deepEqual(help?.action, {
    type: 'navigate',
    page: 'settings',
    scrollToShortcuts: true,
  });

  // Modifiers, editable inputs, and open modals must suppress global shortcuts
  assert.equal(resolveKeyboardShortcut({ key: 'c', ctrlKey: true }), null);
  assert.equal(resolveKeyboardShortcut({ key: 'c', metaKey: true }), null);
  assert.equal(resolveKeyboardShortcut({ key: 'c', isEditable: true }), null);
  assert.equal(resolveKeyboardShortcut({ key: 'c', hasOpenModal: true }), null);
});

test('isEditableTarget distinguishes text inputs from regular buttons', () => {
  assert.equal(isEditableTarget({ tagName: 'INPUT', type: 'text' } as unknown as EventTarget), true);
  assert.equal(isEditableTarget({ tagName: 'TEXTAREA' } as unknown as EventTarget), true);
  assert.equal(isEditableTarget({ tagName: 'SELECT' } as unknown as EventTarget), true);
  assert.equal(isEditableTarget({ tagName: 'INPUT', type: 'button' } as unknown as EventTarget), false);
  assert.equal(isEditableTarget({ tagName: 'BUTTON' } as unknown as EventTarget), false);
});
