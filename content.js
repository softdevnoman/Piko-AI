(() => {
  const HOST_ID = 'study-bot-host';
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DISMISS_PANEL = Symbol.for('study-bot.dismiss-panel');
  const MAX_SELECTION_LENGTH = 2000;

  function getHighlightedText() {
    const selection = window.getSelection()?.toString().trim() ?? '';
    if (selection) {
      return selection;
    }

    const active = document.activeElement;
    if (
      active &&
      (active.tagName === 'TEXTAREA' ||
        (active.tagName === 'INPUT' &&
          /^(text|search|url|tel|email)$/i.test(active.type || 'text')))
    ) {
      const { selectionStart, selectionEnd, value } = active;
      if (
        typeof selectionStart === 'number' &&
        typeof selectionEnd === 'number' &&
        selectionEnd > selectionStart
      ) {
        return value.slice(selectionStart, selectionEnd).trim();
      }
    }

    return '';
  }

  function truncateText(text, maxLength = 140) {
    const normalized = text.replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength) {
      return normalized;
    }
    return `${normalized.slice(0, maxLength - 1)}…`;
  }

  function createSvgElement(tag, attributes = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attributes)) {
      node.setAttribute(key, String(value));
    }
    return node;
  }

  function createRobotSvg() {
    const svg = createSvgElement('svg', {
      viewBox: '0 0 64 64',
      width: '56',
      height: '56',
      'aria-hidden': 'true',
      class: 'robot-svg',
    });

    // Antenna
    svg.append(
      createSvgElement('line', {
        x1: 32,
        y1: 12,
        x2: 32,
        y2: 5,
        stroke: '#334155',
        'stroke-width': 3,
        'stroke-linecap': 'round',
      }),
      createSvgElement('circle', {
        cx: 32,
        cy: 5,
        r: 3.5,
        fill: '#38bdf8',
        stroke: '#0284c7',
        'stroke-width': 1.5,
      }),
    );

    // Side ears
    svg.append(
      createSvgElement('rect', {
        x: 6,
        y: 24,
        width: 5,
        height: 14,
        rx: 2.5,
        fill: '#64748b',
      }),
      createSvgElement('rect', {
        x: 53,
        y: 24,
        width: 5,
        height: 14,
        rx: 2.5,
        fill: '#64748b',
      }),
    );

    // Head
    svg.append(
      createSvgElement('rect', {
        x: 11,
        y: 12,
        width: 42,
        height: 36,
        rx: 12,
        fill: '#e2e8f0',
        stroke: '#334155',
        'stroke-width': 2.5,
      }),
    );

    // Visor screen
    svg.append(
      createSvgElement('rect', {
        x: 17,
        y: 19,
        width: 30,
        height: 18,
        rx: 6,
        fill: '#0f172a',
      }),
    );

    // Eyes
    svg.append(
      createSvgElement('circle', {
        cx: 25,
        cy: 28,
        r: 3,
        fill: '#38bdf8',
      }),
      createSvgElement('circle', {
        cx: 39,
        cy: 28,
        r: 3,
        fill: '#38bdf8',
      }),
    );

    // Friendly mouth
    svg.append(
      createSvgElement('path', {
        d: 'M 25 41 Q 32 45 39 41',
        fill: 'none',
        stroke: '#334155',
        'stroke-width': 2.5,
        'stroke-linecap': 'round',
      }),
    );

    // Small shoulders / base
    svg.append(
      createSvgElement('rect', {
        x: 20,
        y: 49,
        width: 24,
        height: 10,
        rx: 5,
        fill: '#94a3b8',
        stroke: '#334155',
        'stroke-width': 2.5,
      }),
    );

    return svg;
  }

  function createStyles() {
    const style = document.createElement('style');
    style.textContent = `
      :host,
      :host([popover]) {
        --sb-bg: #ffffff;
        --sb-surface: #f8fafc;
        --sb-border: #cbd5e1;
        --sb-text: #0f172a;
        --sb-muted: #475569;
        --sb-accent: #2563eb;
        --sb-accent-hover: #1d4ed8;
        --sb-accent-text: #ffffff;
        --sb-hint-bg: #eff6ff;
        --sb-hint-border: #93c5fd;
        --sb-focus: #2563eb;
        --sb-shadow: 0 12px 30px rgba(15, 23, 42, 0.18);

        position: fixed !important;
        inset: auto 20px 20px auto !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        width: auto !important;
        height: auto !important;
        overflow: visible !important;
        background: transparent !important;
        color: var(--sb-text);
        z-index: 2147483647 !important;
      }

      @media (prefers-color-scheme: dark) {
        :host,
        :host([popover]) {
          --sb-bg: #0f172a;
          --sb-surface: #1e293b;
          --sb-border: #334155;
          --sb-text: #f8fafc;
          --sb-muted: #cbd5e1;
          --sb-accent: #3b82f6;
          --sb-accent-hover: #60a5fa;
          --sb-accent-text: #0f172a;
          --sb-hint-bg: #172554;
          --sb-hint-border: #3b82f6;
          --sb-focus: #93c5fd;
          --sb-shadow: 0 14px 34px rgba(0, 0, 0, 0.45);
        }
      }

      .sb-wrapper {
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 10px;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 14px;
        line-height: 1.45;
        letter-spacing: normal;
        text-align: start;
        color: var(--sb-text);
        animation: sb-pop-in 180ms ease-out;
      }

      .sb-wrapper *,
      .sb-wrapper *::before,
      .sb-wrapper *::after {
        box-sizing: border-box;
      }

      .sb-bubble {
        position: relative;
        width: min(320px, calc(100vw - 40px));
        padding: 14px 16px;
        background: var(--sb-bg);
        border: 1.5px solid var(--sb-border);
        border-radius: 16px;
        box-shadow: var(--sb-shadow);
      }

      /* Speech bubble tail pointing down toward the robot */
      .sb-bubble::after,
      .sb-bubble::before {
        content: "";
        position: absolute;
        right: 22px;
        width: 0;
        height: 0;
        border-style: solid;
      }

      .sb-bubble::before {
        bottom: -11px;
        border-width: 11px 9px 0 9px;
        border-color: var(--sb-border) transparent transparent transparent;
      }

      .sb-bubble::after {
        bottom: -9px;
        border-width: 10px 8px 0 8px;
        border-color: var(--sb-bg) transparent transparent transparent;
      }

      .sb-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-block-end: 8px;
      }

      .sb-title {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        color: var(--sb-text);
      }

      .sb-close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-inline-size: 28px;
        min-block-size: 28px;
        padding: 0;
        border: 1px solid transparent;
        border-radius: 8px;
        background: transparent;
        color: var(--sb-muted);
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
      }

      .sb-close:hover:not(:disabled) {
        background: var(--sb-surface);
        color: var(--sb-text);
      }

      .sb-selection {
        margin: 0 0 10px;
        padding: 8px 10px;
        background: var(--sb-surface);
        border-inline-start: 3px solid var(--sb-accent);
        border-radius: 6px;
        font-size: 13px;
        color: var(--sb-muted);
        overflow-wrap: anywhere;
      }

      .sb-prompt {
        margin: 0;
        color: var(--sb-text);
      }

      .sb-hint-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        min-block-size: 36px;
        padding: 8px 14px;
        border: 0;
        border-radius: 10px;
        background: var(--sb-accent);
        color: var(--sb-accent-text);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 140ms ease;
      }

      .sb-hint-btn:hover:not([aria-disabled="true"]) {
        background: var(--sb-accent-hover);
      }

      .sb-hint-btn[aria-disabled="true"] {
        opacity: 0.7;
        cursor: default;
      }

      .sb-hint-box {
        margin-block-start: 12px;
        max-block-size: min(220px, 35vh);
        padding: 10px 12px;
        background: var(--sb-hint-bg);
        border: 1px solid var(--sb-hint-border);
        border-radius: 10px;
        font-size: 13px;
        color: var(--sb-text);
        overflow-y: auto;
        overflow-wrap: anywhere;
        white-space: pre-wrap;
      }

      .sb-hint-box:empty {
        margin: 0;
        padding: 0;
        border: 0;
      }

      .sb-privacy {
        margin: 8px 0 0;
        color: var(--sb-muted);
        font-size: 12px;
      }

      .sb-robot-badge {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 64px;
        height: 64px;
        border-radius: 50%;
        background: var(--sb-bg);
        border: 1.5px solid var(--sb-border);
        box-shadow: var(--sb-shadow);
      }

      button:focus-visible {
        outline: 3px solid var(--sb-focus);
        outline-offset: 2px;
      }

      @keyframes sb-pop-in {
        from {
          opacity: 0;
          transform: translateY(8px) scale(0.97);
        }
        to {
          opacity: 1;
          transform: translateY(0) scale(1);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .sb-wrapper {
          animation: none;
        }
        .sb-hint-btn {
          transition: none;
        }
      }
    `;
    return style;
  }

  function mountHintControls(bubble, selectedText) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sb-hint-btn';
    button.textContent = 'Get a hint';

    const hintBox = document.createElement('div');
    hintBox.className = 'sb-hint-box';
    hintBox.setAttribute('role', 'status');

    const privacyNote = document.createElement('p');
    privacyNote.className = 'sb-privacy';
    privacyNote.textContent = 'Your selection stays on this device.';

    bubble.append(button, hintBox, privacyNote);

    let requestPort;
    let keepAliveTimer;

    function cancelRequest() {
      const port = requestPort;
      requestPort = undefined;
      clearInterval(keepAliveTimer);
      try {
        port?.disconnect();
      } catch {
        // The extension may have been reloaded while this panel was open.
      }
    }

    function finishRequest(type, text) {
      cancelRequest();
      hintBox.textContent = text;
      button.removeAttribute('aria-disabled');
      button.textContent = type === 'hint' ? 'Get another hint' : 'Try again';
    }

    function showConnectionError() {
      finishRequest('error', 'Study Bot lost its connection. Reopen it from the toolbar if retrying fails.');
    }

    button.addEventListener('click', (event) => {
      if (!event.isTrusted || requestPort) {
        return;
      }

      button.setAttribute('aria-disabled', 'true');
      hintBox.textContent = 'Preparing a hint…';

      try {
        const port = chrome.runtime.connect({ name: 'study-bot-hint' });
        requestPort = port;

        port.onMessage.addListener((message) => {
          if (port !== requestPort || typeof message?.text !== 'string') {
            return;
          }
          if (message.type === 'status') {
            hintBox.textContent = message.text;
          } else if (message.type === 'hint' || message.type === 'error') {
            finishRequest(message.type, message.text);
          }
        });

        port.onDisconnect.addListener(() => {
          void chrome.runtime.lastError;
          if (port === requestPort) {
            showConnectionError();
          }
        });

        port.postMessage({ text: selectedText });
        // Keep the worker alive while Chrome downloads the model for the first time.
        keepAliveTimer = setInterval(() => {
          try {
            port.postMessage({ type: 'keepalive' });
          } catch {
            showConnectionError();
          }
        }, 20_000);
      } catch {
        showConnectionError();
      }
    });

    return { button, cancelRequest };
  }

  function showStudyBot() {
    const earlierFocus = globalThis[DISMISS_PANEL]?.(false);
    const existingHost = document.getElementById(HOST_ID);
    if (existingHost?.shadowRoot?.getElementById('study-bot-title')) {
      existingHost.remove();
    }

    let previousFocus = document.activeElement;
    if (previousFocus === document.body && earlierFocus?.isConnected) {
      previousFocus = earlierFocus;
    }
    const selectedText = getHighlightedText();

    const host = document.createElement('div');
    host.id = HOST_ID;
    if ('popover' in HTMLElement.prototype) {
      host.setAttribute('popover', 'manual');
    }

    const shadow = host.attachShadow({ mode: 'open' });
    shadow.appendChild(createStyles());

    const wrapper = document.createElement('div');
    wrapper.className = 'sb-wrapper';
    wrapper.setAttribute('role', 'dialog');
    wrapper.setAttribute('aria-labelledby', 'study-bot-title');

    const bubble = document.createElement('div');
    bubble.className = 'sb-bubble';

    const header = document.createElement('div');
    header.className = 'sb-header';

    const title = document.createElement('h2');
    title.id = 'study-bot-title';
    title.className = 'sb-title';
    title.textContent = 'Study Bot';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sb-close';
    closeBtn.setAttribute('aria-label', 'Close Study Bot');
    closeBtn.textContent = '×';

    header.append(title, closeBtn);
    bubble.appendChild(header);

    if (selectedText) {
      const selectionBox = document.createElement('p');
      selectionBox.className = 'sb-selection';
      selectionBox.textContent = `“${truncateText(selectedText)}”`;
      bubble.appendChild(selectionBox);
    }

    let hintControls;
    if (selectedText && selectedText.length <= MAX_SELECTION_LENGTH) {
      hintControls = mountHintControls(bubble, selectedText);
    } else {
      const promptText = document.createElement('p');
      promptText.className = 'sb-prompt';
      promptText.textContent = selectedText
        ? 'Highlight a shorter passage (up to 2,000 characters), then click the Study Bot icon again.'
        : 'Highlight a passage, then click the Study Bot icon again.';
      bubble.appendChild(promptText);
    }

    const robotBadge = document.createElement('div');
    robotBadge.className = 'sb-robot-badge';
    robotBadge.appendChild(createRobotSvg());

    wrapper.append(bubble, robotBadge);
    shadow.appendChild(wrapper);

    function closeStudyBot(restoreFocus = true) {
      hintControls?.cancelRequest();
      delete globalThis[DISMISS_PANEL];
      if (typeof host.hidePopover === 'function') {
        try {
          host.hidePopover();
        } catch {
          // Ignore if already closed.
        }
      }
      host.remove();
      if (restoreFocus && previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
      return previousFocus;
    }

    closeBtn.addEventListener('click', () => closeStudyBot());

    wrapper.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeStudyBot();
      }
    });

    const mountTarget = document.body || document.documentElement;
    mountTarget.appendChild(host);
    globalThis[DISMISS_PANEL] = closeStudyBot;

    if (typeof host.showPopover === 'function') {
      try {
        host.showPopover();
      } catch {
        // Fallback relies on fixed positioning + max z-index.
      }
    }

    (hintControls?.button ?? closeBtn).focus({ preventScroll: true });
  }

  showStudyBot();
})();
