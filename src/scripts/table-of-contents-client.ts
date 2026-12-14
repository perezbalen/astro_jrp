let controller: AbortController | undefined;
// Global function to initialize table of contents
function initializeTableOfContents() {
  controller?.abort();
  const tocLinks = document.querySelectorAll<HTMLAnchorElement>('.toc-link');
  const headings = Array.from(tocLinks, link => document.getElementById(link.dataset.heading ?? ''));
  if (!tocLinks.length) return;

  controller = new AbortController();
  // Highlight active section in TOC
  function highlightTOC() {
    let current = '';

    headings.forEach(heading => {
      if (!heading) return;
      const rect = heading.getBoundingClientRect();
      if (rect.top <= window.innerHeight / 2) {
        current = heading.id;
      }
    });

    tocLinks.forEach(link => {
      if (link.dataset.heading === current) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  // Update active link on scroll
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(() => {
        highlightTOC();
        ticking = false;
      });
      ticking = true;
    }
  }, { signal: controller.signal });
  window.addEventListener('resize', highlightTOC, { signal: controller.signal });
  highlightTOC();
}

const tocWindow = window as Window & {
  initializeTableOfContents?: () => void;
};

if (!tocWindow.initializeTableOfContents) {
  // Delegate clicks so the toggle works as soon as Swup inserts the new content.
  document.addEventListener('click', (event) => {
    const toggle = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('.toc-toggle')
      : null;
    if (!toggle) return;

    const list = document.getElementById(toggle.getAttribute('aria-controls') ?? '');
    if (!list) return;

    const expanded = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!expanded));
    list.toggleAttribute('hidden', expanded);
  });

  // Expose the active-section refresh to the existing Swup hooks.
  tocWindow.initializeTableOfContents = initializeTableOfContents;

  // Initialize on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeTableOfContents, { once: true });
  } else {
    initializeTableOfContents();
  }
}
