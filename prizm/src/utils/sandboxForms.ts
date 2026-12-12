// Previews run in <iframe sandbox="allow-scripts"> (no allow-forms, no allow-same-origin). Without allow-forms the
// browser never fires "submit", so a template's sign-in or checkout form would do nothing. This script fires the
// event itself on submit-button clicks, Enter in a field and form.requestSubmit(); nothing is ever sent anywhere,
// and forms whose script does not call preventDefault simply stay put.
export const SANDBOX_FORM_SHIM = `(function () {
  if (window.__prizmFormShim) return;
  window.__prizmFormShim = true;
  function fire(form, submitter) {
    var ev;
    try { ev = new SubmitEvent('submit', { bubbles: true, cancelable: true, submitter: submitter || null }); }
    catch (e) { ev = new Event('submit', { bubbles: true, cancelable: true }); }
    form.dispatchEvent(ev);
  }
  HTMLFormElement.prototype.requestSubmit = function (submitter) {
    if (this.noValidate || (submitter && submitter.formNoValidate) || this.reportValidity()) fire(this, submitter);
  };
  HTMLFormElement.prototype.submit = function () { fire(this, null); };
  function isSubmitButton(el) {
    return el && el.form && !el.disabled && ((el.tagName === 'BUTTON' && el.type === 'submit') || (el.tagName === 'INPUT' && (el.type === 'submit' || el.type === 'image')));
  }
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('button, input') : null;
    if (e.defaultPrevented || !isSubmitButton(el)) return;
    e.preventDefault();
    el.form.requestSubmit(el);
  });
  var NO_IMPLICIT = { button: 1, reset: 1, submit: 1, image: 1, file: 1, color: 1, range: 1 };
  document.addEventListener('keydown', function (e) {
    var el = e.target;
    if (e.key !== 'Enter' || e.defaultPrevented || e.isComposing || !el || el.tagName !== 'INPUT' || !el.form || NO_IMPLICIT[el.type]) return;
    var button = Array.prototype.find.call(el.form.elements, function (b) { return (b.tagName === 'BUTTON' && b.type === 'submit') || (b.tagName === 'INPUT' && (b.type === 'submit' || b.type === 'image')); });
    e.preventDefault();
    if (button && button.disabled) return;
    el.form.requestSubmit(button || undefined);
  });
})();`;

/** Puts the form shim first in a preview page, so it runs before the page's own scripts. */
export function withSandboxForms(html: string): string {
  const tag = `<script data-prizm-form-shim>\n${SANDBOX_FORM_SHIM}\n</script>`;
  return /<head\b[^>]*>/i.test(html) ? html.replace(/<head\b[^>]*>/i, (m) => `${m}\n${tag}`) : `${tag}\n${html}`;
}
