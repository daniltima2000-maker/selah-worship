(() => {
  let compact = false;

  const sync = () => {
    document.querySelectorAll('.chips button').forEach((button) => {
      const first = button.firstChild;
      if (first?.nodeType === Node.TEXT_NODE && first.nodeValue?.trimStart().startsWith('♫')) {
        first.nodeValue = first.nodeValue.replace(/^\s*♫\s*/, '');
      }
      button.classList.add('song-chip-button');
    });

    const service = document.querySelector('main.service');
    const musicianView = service?.querySelector('.service-paper.musician-paper');
    let toggle = document.getElementById('musician-focus-toggle');

    if (!service || !musicianView) {
      compact = false;
      toggle?.remove();
      document.querySelectorAll('.service.musician-focus').forEach((node) => {
        node.classList.remove('musician-focus');
      });
      return;
    }

    if (!toggle) {
      toggle = document.createElement('button');
      toggle.id = 'musician-focus-toggle';
      toggle.type = 'button';
      toggle.className = 'musician-focus-toggle';
      toggle.addEventListener('click', () => {
        compact = !compact;
        sync();
      });
      service.insertBefore(toggle, musicianView);
    }

    service.classList.toggle('musician-focus', compact);
    toggle.classList.toggle('is-compact', compact);
    const label = compact ? '⌄ Показать панель' : '⛶ Скрыть панель';
    if (toggle.textContent !== label) toggle.textContent = label;
    toggle.setAttribute('aria-label', compact ? 'Показать верхнюю панель' : 'Скрыть верхнюю панель');
    toggle.setAttribute('aria-pressed', compact ? 'true' : 'false');
  };

  let swipeStart = null;
  let swipeAnimationTimer = 0;
  const blockedSwipeTarget = (target) =>
    target instanceof Element &&
    Boolean(target.closest('input, textarea, select, audio, [contenteditable="true"]'));

  const resetSwipe = () => {
    swipeStart = null;
  };

  const setSwipeDirection = (direction) => {
    document.documentElement.dataset.swipeDirection = direction;
    window.clearTimeout(swipeAnimationTimer);
    swipeAnimationTimer = window.setTimeout(() => {
      delete document.documentElement.dataset.swipeDirection;
    }, 450);
  };

  document.addEventListener('touchstart', (event) => {
    if (event.touches.length !== 1 || blockedSwipeTarget(event.target)) {
      resetSwipe();
      return;
    }
    const touch = event.touches[0];
    swipeStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });

  document.addEventListener('touchmove', (event) => {
    if (!swipeStart || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const dx = touch.clientX - swipeStart.x;
    const dy = touch.clientY - swipeStart.y;
    if (event.cancelable && Math.abs(dx) > 16 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      event.preventDefault();
    }
  }, { passive: false });

  document.addEventListener('touchcancel', resetSwipe, { passive: true });
  document.addEventListener('touchend', (event) => {
    if (!swipeStart || event.changedTouches.length !== 1) {
      resetSwipe();
      return;
    }

    const touch = event.changedTouches[0];
    const dx = touch.clientX - swipeStart.x;
    const dy = touch.clientY - swipeStart.y;
    resetSwipe();
    if (Math.abs(dx) < 64 || Math.abs(dx) <= Math.abs(dy) * 1.45) return;

    const modal = document.querySelector('.modal');
    if (modal) {
      if (dx > 0) {
        const cancel = [...modal.querySelectorAll('button')]
          .find((button) => button.textContent?.trim() === 'Отмена');
        cancel?.click();
      }
      return;
    }

    const service = document.querySelector('main.service');
    if (service) {
      if (dx > 0) {
        event.stopPropagation();
        const back = service.querySelector('header .round') ||
          [...service.children].find((node) => node.matches?.('button.round'));
        setSwipeDirection('previous');
        back?.click();
      }
      return;
    }

    const content = document.querySelector('.shell .content');
    if (!content) return;

    if (content.querySelector('.song-view-grid')) {
      if (dx > 0) {
        const back = [...content.querySelectorAll('button')]
          .find((button) => button.textContent?.includes('К песням'));
        setSwipeDirection('previous');
        back?.click();
      }
      return;
    }

    const tabs = [...document.querySelectorAll('.shell .main-nav button')];
    const activeIndex = tabs.findIndex((button) => button.classList.contains('active'));
    if (activeIndex < 0) return;
    const nextIndex = dx < 0 ? activeIndex + 1 : activeIndex - 1;
    if (!tabs[nextIndex]) return;
    setSwipeDirection(dx < 0 ? 'next' : 'previous');
    tabs[nextIndex]?.click();
  }, { passive: true, capture: true });

  const observer = new MutationObserver(sync);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', sync, { once: true });
  sync();
})();
