(() => {
  'use strict';

  /* ---------------------------------------------------------
     1. Progressive Popover Polyfill (only when unsupported)
     --------------------------------------------------------- */
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
  }

  /* ---------------------------------------------------------
     2. Responsive Site Navigation (inline <-> popover)
     --------------------------------------------------------- */
  const header = document.getElementById('site-header');
  const headerInner = header?.querySelector('.header-inner');
  const siteMenu = document.getElementById('site-menu');

  if (header && headerInner && siteMenu) {
    let lastNarrowWidth = 0;

    const updateNavLayout = () => {
      const currentWidth = header.clientWidth;
      const isCurrentlyWide = header.classList.contains('is-wide');

      // While collapsed, only re-measure when the header grows
      if (!isCurrentlyWide && currentWidth <= lastNarrowWidth && lastNarrowWidth !== 0) {
        return;
      }

      const wasOpen = !isCurrentlyWide && siteMenu.matches(':popover-open');

      header.classList.add('is-measuring');
      header.classList.add('is-wide');
      siteMenu.removeAttribute('popover');

      const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth + 1;

      if (fitsInline) {
        lastNarrowWidth = 0;
      } else {
        header.classList.remove('is-wide');
        siteMenu.setAttribute('popover', 'auto');
        lastNarrowWidth = currentWidth;
        if (wasOpen && typeof siteMenu.showPopover === 'function') {
          try {
            siteMenu.showPopover();
          } catch {
            // Ignore if popover API is mid-transition
          }
        }
      }

      requestAnimationFrame(() => {
        header.classList.remove('is-measuring');
      });
    };

    const navObserver = new ResizeObserver(() => updateNavLayout());
    navObserver.observe(header);
    navObserver.observe(siteMenu);
    updateNavLayout();

    // Close popover when a navigation link is clicked in narrow mode
    siteMenu.addEventListener('click', (event) => {
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      if (!header.classList.contains('is-wide') && typeof siteMenu.hidePopover === 'function') {
        try {
          siteMenu.hidePopover();
        } catch {
          // Ignore if already closed
        }
      }
    });
  }

  /* ---------------------------------------------------------
     3. Active Section Indicator (aria-current="page")
     --------------------------------------------------------- */
  const navLinks = Array.from(document.querySelectorAll('#site-menu a[data-nav]'));
  const sections = navLinks
    .map((link) => document.getElementById(link.dataset.nav))
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    const setActiveNav = (id) => {
      for (const link of navLinks) {
        if (link.dataset.nav === id) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    };

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible.length > 0) {
          setActiveNav(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -55% 0px',
        threshold: [0.05, 0.25, 0.5]
      }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  /* ---------------------------------------------------------
     4. Service Rows -> Pre-select Project Type & Scroll
     --------------------------------------------------------- */
  const projectTypeSelect = document.getElementById('contact-type');
  const contactSection = document.getElementById('contact');
  const nameInput = document.getElementById('contact-name');

  document.querySelectorAll('.service-row[data-service]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const service = btn.dataset.service;
      if (projectTypeSelect && service) {
        projectTypeSelect.value = service;
      }
      contactSection?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      setTimeout(() => nameInput?.focus({ preventScroll: true }), 350);
    });
  });

  /* ---------------------------------------------------------
     5. Case File Modal (<dialog>) for Live Demo & Details
     --------------------------------------------------------- */
  const PROJECTS = {
    simplytek: {
      caseId: 'CASE FILE / 01',
      title: 'SIMPLYTEK',
      type: 'TECH E-COMMERCE / WEBSITE',
      service: 'E-Commerce',
      stack: 'FIGMA · UI/UX · E-COMMERCE',
      deliverables: 'E-Commerce UI/UX · Interactive Prototype · Product Showcase',
      demoDesc: 'Interactive tech ecommerce website prototype featuring flagship headphone merchandising, category filtering, warranty highlights, and streamlined shopping flows.',
      detailsDesc: 'A modern tech ecommerce website built for audio gear and consumer electronics—combining high-contrast product presentation, promotional announcements, and intuitive store navigation.',
      mockupSelector: '.project-card--simplytek .mockup',
      demoUrl: 'https://www.figma.com/proto/HeG6w1fj3x4lMfuBkwhTnB/Simplytech?node-id=1-2&p=f&viewport=158%2C356%2C0.26&t=G5aIRci2qkWCyQv2-1&scaling=min-zoom&content-scaling=fixed&page-id=0%3A1'
    },
    koto: {
      caseId: 'CASE FILE / 02',
      title: 'KOTO',
      type: 'CONCEPT PROJECT / E-COMMERCE',
      service: 'E-Commerce',
      stack: 'REACT · SHOPIFY · GSAP',
      deliverables: 'Headless Storefront · Editorial Lookbook · Slide-Out Cart',
      demoDesc: 'Sculptural e-commerce storefront prototype combining oversized Swiss display typography with tactile product framing and instant cart drawer interactions.',
      detailsDesc: 'A bold digital flagship for an independent furniture studio. Engineered around a headless React + Shopify architecture with smooth collection filtering and zero-jank animations.',
      mockupSelector: '.project-card--koto .mockup'
    },
    ember: {
      caseId: 'CASE FILE / 03',
      title: 'EMBER',
      type: 'CONCEPT PROJECT / RESTAURANT',
      service: 'Restaurant & Hotel',
      stack: 'NEXT.JS · TAILWIND · FIGMA',
      deliverables: 'Art Direction · Interactive Menu · Table Reservation Flow',
      demoDesc: 'Warm editorial restaurant preview pairing moody radial ember lighting with direct tasting-menu navigation and instant table booking prompts.',
      detailsDesc: 'An editorial restaurant experience built around fire, flavour, and craft. Designed in Figma and built with Next.js to turn first-time visitors into confirmed reservations.',
      mockupSelector: '.project-card--ember .mockup'
    }
  };

  const dialog = document.getElementById('project-dialog');
  const dialogClose = document.getElementById('dialog-close');
  const dialogCaseId = document.getElementById('dialog-case-id');
  const dialogTitle = document.getElementById('dialog-title');
  const dialogType = document.getElementById('dialog-type');
  const dialogPreview = document.getElementById('dialog-preview');
  const dialogDesc = document.getElementById('dialog-desc');
  const dialogStack = document.getElementById('dialog-stack');
  const dialogDeliverables = document.getElementById('dialog-deliverables');
  const dialogInquire = document.getElementById('dialog-inquire');
  const dialogLiveDemo = document.getElementById('dialog-live-demo');
  let activeProjectService = '';

  if (dialog) {
    document.querySelectorAll('.project-link[data-project]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const key = trigger.dataset.project;
        const mode = trigger.dataset.mode;
        const project = PROJECTS[key];
        if (!project) return;

        activeProjectService = project.service;
        dialogCaseId.textContent = `${project.caseId} — ${mode === 'demo' ? 'INTERACTIVE PREVIEW' : 'PROJECT DETAILS'}`;
        dialogTitle.textContent = project.title;
        dialogType.textContent = project.type;
        dialogDesc.textContent = mode === 'demo' ? project.demoDesc : project.detailsDesc;
        dialogStack.textContent = project.stack;
        dialogDeliverables.textContent = project.deliverables;

        if (dialogLiveDemo) {
          if (project.demoUrl) {
            dialogLiveDemo.href = project.demoUrl;
            dialogLiveDemo.hidden = false;
          } else {
            dialogLiveDemo.hidden = true;
          }
        }

        dialogPreview.replaceChildren();
        const sourceMockup = document.querySelector(project.mockupSelector);
        if (sourceMockup) {
          const clone = sourceMockup.cloneNode(true);
          dialogPreview.appendChild(clone);
        }

        dialog.showModal();
      });
    });

    dialogClose?.addEventListener('click', () => dialog.close());

    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });

    dialogInquire?.addEventListener('click', () => {
      if (projectTypeSelect && activeProjectService) {
        projectTypeSelect.value = activeProjectService;
      }
      dialog.close();
    });
  }

  /* ---------------------------------------------------------
     6. Accessible Contact Form Validation (:user-invalid + ARIA)
     --------------------------------------------------------- */
  const form = document.getElementById('inquiry-form');
  const formStatus = document.getElementById('form-status');
  const submitBtn = document.getElementById('submit-btn');

  if (form) {
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.className = 'visually-hidden';
    document.body.append(announcer);
    let announceTimer;
    let announcedField;

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => n.replaceWith(`${n.getAttribute('aria-label')}: `));
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const announceError = (el) => {
      const error = document.getElementById(el.dataset.error);
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 500);
    };

    const syncField = (el, announce = false) => {
      if (!el.matches?.('input, select, textarea')) return;

      let invalid = false;
      if (supportsUserInvalid) {
        invalid = el.matches(':user-invalid');
      } else {
        const state = dirtyState.get(el);
        invalid = Boolean(state?.hasBlurred && !el.validity.valid);
        el.classList.toggle('user-invalid-fallback', invalid);
      }

      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    };

    form.querySelectorAll('input, select, textarea').forEach((el) => {
      el.setAttribute('aria-invalid', 'false');
    });

    form.addEventListener(
      'blur',
      (e) => {
        const el = e.target;
        if (!el.matches?.('input, select, textarea')) return;
        const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(el, state);
        syncField(el, true);
      },
      true
    );

    form.addEventListener('input', (e) => {
      const el = e.target;
      if (!el.matches?.('input, select, textarea')) return;
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(el, state);
      syncField(el, false);
      if (formStatus && !formStatus.hidden) {
        formStatus.hidden = true;
      }
    });

    form.addEventListener(
      'change',
      (e) => {
        syncField(e.target, true);
      },
      true
    );

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const controls = Array.from(form.querySelectorAll('input, select, textarea'));
      let firstInvalid = null;

      for (const control of controls) {
        dirtyState.set(control, { hasInteracted: true, hasBlurred: true });
        if (!control.checkValidity()) {
          if (!firstInvalid) firstInvalid = control;
          if (!supportsUserInvalid) {
            control.classList.add('user-invalid-fallback');
          }
          control.setAttribute('aria-invalid', 'true');
          linkError(control, true);
          flagged.add(control);
        } else {
          syncField(control, false);
        }
      }

      if (firstInvalid) {
        firstInvalid.focus();
        announceError(firstInvalid);
        return;
      }

      const data = new FormData(form);
      const senderName = (data.get('name') || '').toString().trim();

      if (submitBtn) {
        submitBtn.disabled = true;
      }

      if (formStatus) {
        formStatus.textContent = `Message prepared for ${senderName || 'you'}. Thank you for reaching out — I will respond within 24 hours.`;
        formStatus.hidden = false;
      }

      form.reset();
      controls.forEach((control) => {
        dirtyState.delete(control);
        control.classList.remove('user-invalid-fallback');
        control.setAttribute('aria-invalid', 'false');
        linkError(control, false);
        flagged.delete(control);
        announced.delete(control);
      });

      if (submitBtn) {
        submitBtn.disabled = false;
      }
    });
  }
})();
