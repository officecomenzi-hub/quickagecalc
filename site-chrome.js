(() => {
  const copyright = document.querySelector('[data-qac-copyright]');
  if (copyright) {
    const year = String(new Date().getFullYear());
    copyright.textContent = year;
    copyright.dateTime = year;
  }

  const nav = document.querySelector('.qac-site-nav');
  if (!nav) return;
  const menus = Array.from(nav.querySelectorAll('details'));
  document.addEventListener('click', event => {
    menus.forEach(menu => {
      if (!menu.contains(event.target)) menu.open = false;
    });
  });
  nav.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const menu = menus.find(item => item.open && item.contains(event.target));
    if (menu) {
      menu.open = false;
      menu.querySelector('summary').focus();
    }
  });
  menus.forEach(menu => menu.addEventListener('click', event => {
    if (event.target.closest('a')) menu.open = false;
  }));
})();
