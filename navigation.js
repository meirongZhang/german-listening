const entries = [
  ['daily', '每日作业', 'daily/'],
  ['words', '单词本', 'pocket/'],
  ['grammar', '语法速查', 'pocket/#grammar-cases'],
  ['reductions', '连读弱读', '#reductions'],
  ['numbers', '数字听力', '#numbers'],
  ['everyday', '生活口语', '#everyday'],
  ['loop', '洗脑循环', '#loop'],
  ['notebook', '错题本', 'daily/#errors'],
];

export function mountModuleNav(nav, base) {
  const links = new Map(entries.map(([id, title, route]) => {
    const link = document.createElement('a');
    link.href = new URL(route, base);
    link.textContent = title;
    return [id, link];
  }));
  nav.replaceChildren(...links.values());
  return links;
}

export function setCurrentModule(links, current) {
  for (const [id, link] of links) {
    if (id === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
