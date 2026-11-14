import {
  KEYBOARD_SHORTCUTS,
  NAV_SHORTCUT_PAGES,
  isEditableTarget,
  resolveKeyboardShortcut,
} from '../../src/utils/keyboardShortcuts.ts';

export function register(test: any, assert: any): void {
  test('KEYBOARD_SHORTCUTS covers all 4 categories with unique IDs and keys', () => {
    const categories = new Set(KEYBOARD_SHORTCUTS.map((s) => s.category));
    assert.ok(categories.has('Color Actions'));
    assert.ok(categories.has('Color Tuning'));
    assert.ok(categories.has('Workspace Navigation'));
    assert.ok(categories.has('Dialogs & Controls'));

    const ids = new Set();
    for (const item of KEYBOARD_SHORTCUTS) {
      assert.ok(item.id && item.keys && item.description);
      assert.ok(!ids.has(item.id), `Duplicate shortcut ID: ${item.id}`);
      assert.equal(
        item.description.toLowerCase().includes('theory'),
        false,
        `Shortcut description must not reference removed Color Theory: ${item.description}`
      );
      ids.add(item.id);
    }

    assert.equal(
      Object.values(NAV_SHORTCUT_PAGES).includes('theory'),
      false,
      'NAV_SHORTCUT_PAGES must not include removed theory route'
    );
  });

  test('isEditableTarget and resolveKeyboardShortcut protect typing and modal focus', () => {
    assert.equal(isEditableTarget({ tagName: 'INPUT' }), true);
    assert.equal(isEditableTarget({ tagName: 'TEXTAREA' }), true);
    assert.equal(isEditableTarget({ tagName: 'SELECT' }), true);
    assert.equal(isEditableTarget({ tagName: 'DIV', isContentEditable: true }), true);
    assert.equal(isEditableTarget({ tagName: 'BODY', isContentEditable: false }), false);

    assert.equal(
      resolveKeyboardShortcut({ key: 'r', ctrlKey: false, altKey: false, metaKey: false, target: { tagName: 'INPUT' } }, false),
      null
    );
    assert.equal(
      resolveKeyboardShortcut({ key: 'c', ctrlKey: true, altKey: false, metaKey: false, target: { tagName: 'BODY' } }, false),
      null
    );
    assert.equal(
      resolveKeyboardShortcut({ key: 'r', ctrlKey: false, altKey: false, metaKey: false, target: { tagName: 'BODY' } }, true),
      null
    );
    assert.equal(
      resolveKeyboardShortcut({ key: 'Escape', ctrlKey: false, altKey: false, metaKey: false, target: { tagName: 'INPUT' } }, true)?.action,
      'CLOSE_OVERLAY'
    );
  });

  test('Primary workspace, navigation, and color tuning keys resolve cleanly', () => {
    const divTarget = { tagName: 'DIV', isContentEditable: false };
    assert.equal(resolveKeyboardShortcut({ key: '1', target: divTarget }, false)?.pageId, 'home');
    assert.equal(resolveKeyboardShortcut({ key: '2', target: divTarget }, false)?.pageId, 'explorer');
    assert.deepEqual(resolveKeyboardShortcut({ key: '5', target: divTarget }, false), {
      action: 'NAVIGATE',
      pageId: 'catalog',
    });
    assert.equal(resolveKeyboardShortcut({ key: ',', target: divTarget }, false)?.pageId, 'settings');
    assert.equal(resolveKeyboardShortcut({ key: '?', shiftKey: true, target: divTarget }, false)?.action, 'OPEN_SHORTCUTS');
    assert.equal(resolveKeyboardShortcut({ key: 'C', target: divTarget }, false)?.action, 'COPY_HEX');
    assert.equal(resolveKeyboardShortcut({ key: 's', target: divTarget }, false)?.action, 'SAVE_COLOR');
    assert.equal(resolveKeyboardShortcut({ key: 'p', target: divTarget }, false)?.action, 'OPEN_PICKER');
    assert.equal(resolveKeyboardShortcut({ key: 'm', target: divTarget }, false)?.action, 'OPEN_MIXER');
    assert.equal(resolveKeyboardShortcut({ key: 'r', target: divTarget }, false)?.action, 'RANDOM_COLOR');
    assert.equal(resolveKeyboardShortcut({ key: 't', target: divTarget }, false)?.action, 'TOGGLE_THEME');
    assert.equal(resolveKeyboardShortcut({ key: '[', target: divTarget }, false)?.action, 'HUE_DOWN');
    assert.equal(resolveKeyboardShortcut({ key: ']', target: divTarget }, false)?.action, 'HUE_UP');
    assert.equal(resolveKeyboardShortcut({ key: '-', target: divTarget }, false)?.action, 'LIGHTNESS_DOWN');
    assert.equal(resolveKeyboardShortcut({ key: '=', target: divTarget }, false)?.action, 'LIGHTNESS_UP');
  });
}
