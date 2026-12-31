/**
 * The controls in a part of the page that a person cannot get to, each by its name. A person scrolls what has
 * a bar to scroll with, and nothing else. A control can be reached when that brings all of it into view with
 * nothing over its middle; one that is taller or wider than what it scrolls in, when it fills that. A control
 * that is off counts as well, and one that takes no pointer for now, as while the link to T-Flow is lost, has
 * only to come into view. Runs in the page, and leaves everything scrolled as it was.
 */
export function outOfReach(part: Element): string[] {
  const CONTROLS =
    'a[href], button, input:not([type="file"]), textarea, select, summary, [role="tab"], [role="radio"]';
  const scrolls = (overflow: string) => overflow === 'auto' || overflow === 'scroll';
  const rootScrolls = ![document.documentElement, document.body].some(
    (root) => getComputedStyle(root).overflowY === 'hidden',
  );
  const around = (control: Element) => {
    const all: Element[] = [];
    for (let at = control.parentElement; at && at !== document.body; at = at.parentElement)
      all.push(at);
    return all;
  };

  /** Scrolls so that the control is in the middle, at the start or at the end of what it scrolls in. */
  const bring = (control: Element, share: number) => {
    for (const box of around(control)) {
      const { overflowX, overflowY } = getComputedStyle(box);
      const [own, its] = [control.getBoundingClientRect(), box.getBoundingClientRect()];
      const by = {
        top: scrolls(overflowY) ? own.top - its.top - (its.height - own.height) * share : 0,
        left: scrolls(overflowX) ? own.left - its.left - (its.width - own.width) * share : 0,
      };
      box.scrollBy({ ...by, behavior: 'instant' });
    }
    if (!rootScrolls) return;
    const own = control.getBoundingClientRect();
    window.scrollBy({ top: own.top - (innerHeight - own.height) * share, behavior: 'instant' });
  };

  const isInView = (control: Element) => {
    const own = control.getBoundingClientRect();
    const seen = { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    for (const box of around(control)) {
      const { overflowX, overflowY } = getComputedStyle(box);
      if (overflowX === 'visible' && overflowY === 'visible') continue;
      const its = box.getBoundingClientRect();
      seen.left = Math.max(seen.left, its.left);
      seen.top = Math.max(seen.top, its.top);
      seen.right = Math.min(seen.right, its.right);
      seen.bottom = Math.min(seen.bottom, its.bottom);
    }
    const width = Math.min(own.right, seen.right) - Math.max(own.left, seen.left);
    const height = Math.min(own.bottom, seen.bottom) - Math.max(own.top, seen.top);
    if (width < Math.min(own.width, seen.right - seen.left) - 1.5) return false;
    if (height < Math.min(own.height, seen.bottom - seen.top) - 1.5) return false;
    // The page never tells of such a one where the pointer is, but of what is behind it.
    if (getComputedStyle(control).pointerEvents === 'none') return width > 0 && height > 0;
    const x = Math.max(own.left, seen.left) + width / 2;
    const y = Math.max(own.top, seen.top) + height / 2;
    const there = document.elementFromPoint(x, y);
    return there !== null && control.contains(there);
  };

  const controls = [...part.querySelectorAll(CONTROLS)].filter((control) => {
    // One that has no size is there for who does not see the page.
    const { width, height } = control.getBoundingClientRect();
    return control.checkVisibility({ visibilityProperty: true }) && width > 1 && height > 1;
  });
  if (controls.length === 0) return ['nothing to press is there at all'];
  const scrolled = [...document.querySelectorAll('*')]
    .filter((box) => box.scrollTop !== 0 || box.scrollLeft !== 0)
    .map((box) => ({ box, top: box.scrollTop, left: box.scrollLeft }));
  const lost = controls.filter(
    (control) =>
      ![0.5, 0, 1].some((share) => {
        bring(control, share);
        return isInView(control);
      }),
  );
  for (const box of document.querySelectorAll('*')) {
    const { top, left } = scrolled.find((one) => one.box === box) ?? { top: 0, left: 0 };
    if (box.scrollTop !== top || box.scrollLeft !== left)
      box.scrollTo({ top, left, behavior: 'instant' });
  }
  return lost.map((control) => {
    const name = control.getAttribute('aria-label') ?? control.textContent?.trim();
    return `"${(name || control.id || control.tagName).replace(/\s+/g, ' ').slice(0, 60)}"`;
  });
}

/**
 * What of the page scrolls sideways: the page itself, its main part, the session, the open tab, or what is open
 * over it, which is a dialog, a menu or the list of what waits. What stands in these may, such as code and
 * tables. Runs in the page.
 */
export function scrollsSideways(): string[] {
  const parts: [string, string][] = [
    ['the page', 'html'],
    ['its main part', 'main'],
    ['the session', '[role="log"]'],
    ['the open tab', '[role="tabpanel"]'],
    ['the dialog', '[role="dialog"], [role="alertdialog"]'],
    ['the menu', '[role="menu"]'],
    ['the list of what waits', 'section[aria-label="Waiting on you"]'],
  ];
  return parts
    .filter(([, selector]) =>
      [...document.querySelectorAll(selector)].some((part) => {
        const scrolls = part.matches('html') || getComputedStyle(part).overflowX !== 'visible';
        return scrolls && part.checkVisibility() && part.scrollWidth > part.clientWidth + 1;
      }),
    )
    .map(([name]) => name);
}
