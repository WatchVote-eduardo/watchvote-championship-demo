// Only local presentation behavior runs in this read-only landing-page replica.
const menus = document.querySelectorAll('.elementor-widget-nav-menu');
function setMenu(widget, open) {
  widget.classList.toggle('reference-menu-open', open);
  const toggle = widget.querySelector('.elementor-menu-toggle');
  toggle?.classList.toggle('elementor-active', open);
  toggle?.setAttribute('aria-expanded', String(open));
  const dropdown = widget.querySelector(':scope > .elementor-nav-menu--dropdown');
  dropdown?.setAttribute('aria-hidden', String(!open));
  dropdown?.querySelectorAll('a').forEach(link => link.tabIndex = open ? 0 : -1);
}
menus.forEach(widget => {
  const toggle = widget.querySelector('.elementor-menu-toggle');
  const activate = () => setMenu(widget, !widget.classList.contains('reference-menu-open'));
  toggle?.addEventListener('click', activate);
  toggle?.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); }
  });
  widget.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(widget, false)));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') menus.forEach(widget => {
    if (widget.classList.contains('reference-menu-open')) {
      setMenu(widget, false);
      widget.querySelector('.elementor-menu-toggle')?.focus();
    }
  });
});
document.querySelectorAll('[data-preview-form]').forEach(form => {
  form.addEventListener('submit', event => {
    event.preventDefault();
    form.querySelector('.preview-form-status').textContent = 'Preview only — no subscription was sent.';
  });
  // The static form is inert until its local-only submit handler exists.
  form.querySelectorAll('[type="submit"]').forEach(button => button.disabled = false);
});
