(() => {
  const HOST_ID = 'study-bot-host';
  const CREATE_MASCOT = Symbol.for('piko.mascot.create');
  const DISMISS_PANEL = Symbol.for('study-bot.dismiss-panel');
  const OPEN_LISTENER = Symbol.for('study-bot.open-listener');
  const MAX_SELECTION_LENGTH = 2000;
  const MAX_QUESTION_LENGTH = 500;
  const SELECTION_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);

  if (globalThis[OPEN_LISTENER]) {
    return;
  }

  let panel;
  let selectionTimer;
  let lastSelection = '';

  function getHighlightedText() {
    const active = document.activeElement;
    if (active?.tagName === 'TEXTAREA' || active?.tagName === 'INPUT') {
      if (active.tagName === 'INPUT' && !/^(text|search|url|tel|email)$/i.test(active.type || 'text')) {
        return '';
      }
      const { selectionStart, selectionEnd, value } = active;
      return typeof selectionStart === 'number' && typeof selectionEnd === 'number'
        ? value.slice(selectionStart, selectionEnd).trim()
        : '';
    }

    const selection = window.getSelection();
    const anchor = selection?.anchorNode;
    if (panel && (anchor === panel.host || anchor?.getRootNode() === panel.host.shadowRoot)) {
      return '';
    }
    return selection?.toString().trim() ?? '';
  }

  function truncateText(text, maxLength = 140) {
    const normalized = text.replace(/\s+/g, ' ').trim();
    if (normalized.length <= maxLength) {
      return normalized;
    }
    return `${normalized.slice(0, maxLength - 1)}…`;
  }

  function createStyles() {
    const style = document.createElement('style');
    style.textContent = `
      :host,
      :host([popover]) {
        --sb-bg: #f8fbff;
        --sb-sheen: #edf6ff;
        --sb-surface: #eef6ff;
        --sb-border: #a8c6e8;
        --sb-control-border: #6c8dae;
        --sb-text: #132b4b;
        --sb-muted: #425c7b;
        --sb-accent: #244e7e;
        --sb-accent-hover: #173c68;
        --sb-accent-shade: #152f54;
        --sb-accent-text: #f7fbff;
        --sb-hint-bg: #e7f8ff;
        --sb-hint-border: #6ac8de;
        --sb-focus: #1672a2;
        --sb-orange: #f0822e;
        --sb-shadow: 0 16px 38px rgba(25, 60, 108, 0.20), 0 2px 8px rgba(25, 60, 108, 0.10);

        position: fixed !important;
        inset: auto 20px 20px auto !important;
        margin: 0 !important;
        padding: 0 !important;
        border: 0 !important;
        width: auto !important;
        height: auto !important;
        overflow: visible !important;
        pointer-events: none !important;
        background: transparent !important;
        color: var(--sb-text);
        z-index: 2147483647 !important;
      }

      @media (prefers-color-scheme: dark) {
        :host,
        :host([popover]) {
          --sb-bg: #132640;
          --sb-sheen: #1b3556;
          --sb-surface: #1c3759;
          --sb-border: #4b719b;
          --sb-control-border: #668fb9;
          --sb-text: #f2f8ff;
          --sb-muted: #b9cde6;
          --sb-accent: #91c3f1;
          --sb-accent-hover: #b1d8fc;
          --sb-accent-shade: #7faddd;
          --sb-accent-text: #102742;
          --sb-hint-bg: #153753;
          --sb-hint-border: #4caec8;
          --sb-focus: #80d9ea;
          --sb-orange: #ffa050;
          --sb-shadow: 0 18px 40px rgba(2, 10, 24, 0.48), 0 2px 8px rgba(2, 10, 24, 0.30);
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
      }

      .sb-wrapper *,
      .sb-wrapper *::before,
      .sb-wrapper *::after {
        box-sizing: border-box;
      }

      .sb-bubble,
      .piko-mascot {
        pointer-events: auto;
      }

      .sb-bubble {
        position: relative;
        width: min(320px, calc(100vw - 40px));
        padding: 14px 16px;
        background: linear-gradient(145deg, var(--sb-sheen), var(--sb-bg) 62%);
        border: 1.5px solid var(--sb-border);
        border-radius: 18px;
        box-shadow: var(--sb-shadow);
        animation: sb-pop-in 180ms ease-out;
      }

      /* Speech bubble tail pointing down toward the robot */
      .sb-bubble::after,
      .sb-bubble::before {
        content: "";
        position: absolute;
        width: 0;
        height: 0;
        border-style: solid;
      }

      .sb-bubble::before {
        right: calc(var(--piko-mascot-size, 88px) / 2 - 9px);
        bottom: -11px;
        border-width: 11px 9px 0 9px;
        border-color: var(--sb-border) transparent transparent transparent;
      }

      .sb-bubble::after {
        right: calc(var(--piko-mascot-size, 88px) / 2 - 8px);
        bottom: -9px;
        border-width: 10px 8px 0 8px;
        border-color: var(--sb-bg) transparent transparent transparent;
      }

      .sb-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-block-end: 10px;
      }

      .sb-title {
        display: flex;
        align-items: center;
        gap: 9px;
        margin: 0;
        font-size: 16px;
        font-weight: 750;
        letter-spacing: -0.02em;
        color: var(--sb-text);
      }

      .sb-title::before {
        content: "";
        width: 9px;
        height: 7px;
        border-radius: 70% 38%;
        background: var(--sb-orange);
        transform: rotate(-22deg);
      }

      .sb-window-actions {
        display: flex;
        gap: 3px;
      }

      .sb-minimize,
      .sb-close {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-inline-size: 28px;
        min-block-size: 28px;
        padding: 0;
        border: 1px solid transparent;
        border-radius: 9px;
        background: var(--sb-surface);
        color: var(--sb-muted);
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
      }

      .sb-minimize:hover,
      .sb-close:hover {
        border-color: var(--sb-border);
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
        margin: 0 0 10px;
        color: var(--sb-muted);
        font-size: 13px;
      }

      .sb-question-label {
        display: block;
        margin-block-end: 4px;
        font-weight: 600;
      }

      .sb-question {
        display: block;
        width: 100%;
        max-block-size: 120px;
        margin-block-end: 10px;
        padding: 8px 10px;
        resize: vertical;
        border: 1px solid var(--sb-control-border);
        border-radius: 8px;
        background: var(--sb-surface);
        color: var(--sb-text);
        font: inherit;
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
        background: linear-gradient(var(--sb-accent), var(--sb-accent-shade));
        color: var(--sb-accent-text);
        font: inherit;
        font-weight: 600;
        cursor: pointer;
        transition: box-shadow 140ms ease;
      }

      .sb-hint-btn:hover:not([aria-disabled="true"]) {
        background: var(--sb-accent-hover);
        box-shadow: 0 2px 6px var(--sb-hint-border);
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
        border-inline-start-width: 3px;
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

      button:focus-visible,
      .sb-question:focus-visible {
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
        .sb-bubble {
          animation: none;
        }
        .sb-hint-btn {
          transition: none;
        }
      }
    `;
    return style;
  }

  function mountHintControls(bubble, playMascot) {
    let selectedText = '';
    const questionLabel = document.createElement('label');
    questionLabel.className = 'sb-question-label';
    questionLabel.htmlFor = 'study-bot-question';
    questionLabel.textContent = 'Ask a question';

    const questionInput = document.createElement('textarea');
    questionInput.className = 'sb-question';
    questionInput.id = questionLabel.htmlFor;
    questionInput.rows = 2;
    questionInput.maxLength = MAX_QUESTION_LENGTH;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sb-hint-btn';
    button.textContent = 'Ask Piko Ai';

    const hintBox = document.createElement('div');
    hintBox.className = 'sb-hint-box';
    hintBox.setAttribute('role', 'status');

    const privacyNote = document.createElement('p');
    privacyNote.className = 'sb-privacy';
    privacyNote.textContent = 'Hints and answers are generated on this device.';

    bubble.append(questionLabel, questionInput, button, hintBox, privacyNote);

    let requestPort;
    let keepAliveTimer;

    function disconnectRequest() {
      const port = requestPort;
      requestPort = undefined;
      clearInterval(keepAliveTimer);
      try {
        port?.disconnect();
      } catch {
        // The extension may have been reloaded while this panel was open.
      }
    }

    function updateButtonLabel(resultType) {
      if (resultType === 'error') {
        button.textContent = 'Try again';
      } else if (!selectedText || questionInput.value.trim()) {
        button.textContent = 'Ask Piko Ai';
      } else {
        button.textContent = resultType === 'hint' ? 'Get another hint' : 'Get a hint';
      }
    }

    function finishRequest(type, text) {
      disconnectRequest();
      playMascot(type === 'error' ? 'surprise' : 'cheer');
      hintBox.textContent = text;
      questionInput.readOnly = false;
      button.removeAttribute('aria-disabled');
      updateButtonLabel(type);
    }

    function showConnectionError() {
      finishRequest('error', 'Piko Ai lost its connection. Reopen it from the toolbar if retrying fails.');
    }

    function sendRequest() {
      if (requestPort) {
        return;
      }

      const question = questionInput.value.trim();
      if (!selectedText && !question) {
        hintBox.textContent = 'Type a question to ask Piko Ai.';
        questionInput.focus({ preventScroll: true });
        return;
      }

      questionInput.readOnly = true;
      button.setAttribute('aria-disabled', 'true');
      hintBox.textContent = question ? 'Asking Piko Ai…' : 'Preparing a hint…';
      playMascot('think');

      try {
        const port = chrome.runtime.connect({ name: 'study-bot-hint' });
        requestPort = port;

        port.onMessage.addListener((message) => {
          if (port !== requestPort || typeof message?.text !== 'string') {
            return;
          }
          if (message.type === 'status') {
            hintBox.textContent = message.text;
          } else if (['hint', 'answer', 'error'].includes(message.type)) {
            finishRequest(message.type, message.text);
          }
        });

        port.onDisconnect.addListener(() => {
          void chrome.runtime.lastError;
          if (port === requestPort) {
            showConnectionError();
          }
        });

        port.postMessage({ text: selectedText, question });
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
    }

    button.addEventListener('click', (event) => {
      if (event.isTrusted) {
        sendRequest();
      }
    });

    questionInput.addEventListener('input', () => {
      if (!requestPort) {
        updateButtonLabel();
      }
    });

    questionInput.addEventListener('keydown', (event) => {
      if (!event.isTrusted || event.key !== 'Enter' || event.shiftKey || event.isComposing) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      sendRequest();
    });

    return {
      isBusy: () => Boolean(requestPort),
      focus() {
        (selectedText ? button : questionInput).focus({ preventScroll: true });
      },
      setSelection(text, resetDraft) {
        selectedText = text;
        if (resetDraft) {
          questionInput.value = '';
        }
        questionLabel.textContent = selectedText ? 'Question (optional)' : 'Ask a question';
        hintBox.textContent = '';
        updateButtonLabel();
      },
      cancelRequest() {
        disconnectRequest();
        playMascot('idle');
      },
    };
  }

  function mountStudyBot() {
    const earlierFocus = globalThis[DISMISS_PANEL]?.(false);
    const existingHost = document.getElementById(HOST_ID);
    if (existingHost?.shadowRoot?.getElementById('study-bot-title') ||
        existingHost?.shadowRoot?.querySelector('.piko-mascot')) {
      existingHost.remove();
    }

    let previousFocus = document.activeElement;
    if (previousFocus === document.body && earlierFocus?.isConnected) {
      previousFocus = earlierFocus;
    }
    const host = document.createElement('div');
    host.id = HOST_ID;
    if ('popover' in HTMLElement.prototype) {
      host.setAttribute('popover', 'manual');
    }

    const shadow = host.attachShadow({ mode: 'open' });
    shadow.appendChild(createStyles());

    const wrapper = document.createElement('div');
    wrapper.className = 'sb-wrapper';

    const bubble = document.createElement('div');
    bubble.id = 'study-bot-panel';
    bubble.className = 'sb-bubble';
    bubble.setAttribute('role', 'dialog');
    bubble.setAttribute('aria-labelledby', 'study-bot-title');

    const header = document.createElement('div');
    header.className = 'sb-header';

    const title = document.createElement('h2');
    title.id = 'study-bot-title';
    title.className = 'sb-title';
    title.textContent = 'Piko Ai';

    const minimizeBtn = document.createElement('button');
    minimizeBtn.type = 'button';
    minimizeBtn.className = 'sb-minimize';
    minimizeBtn.setAttribute('aria-label', 'Minimize Piko Ai');
    minimizeBtn.title = 'Minimize and let Piko Ai wander';
    minimizeBtn.textContent = '−';

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'sb-close';
    closeBtn.setAttribute('aria-label', 'Close Piko Ai');
    closeBtn.textContent = '×';

    const windowActions = document.createElement('div');
    windowActions.className = 'sb-window-actions';
    windowActions.append(minimizeBtn, closeBtn);
    header.append(title, windowActions);
    bubble.appendChild(header);

    const selectionBox = document.createElement('p');
    selectionBox.className = 'sb-selection';
    selectionBox.hidden = true;

    const promptText = document.createElement('p');
    promptText.className = 'sb-prompt';
    const missingSelection = 'Highlight text on the page or type your question below.';
    promptText.textContent = missingSelection;
    bubble.append(selectionBox, promptText);

    let highlight = '';
    const createMascot = globalThis[CREATE_MASCOT];
    const mascot = createMascot({
      onActivate: () => open(getHighlightedText() || highlight, { focus: true }),
    });

    const hintControls = mountHintControls(bubble, (pose) => mascot.play(pose));

    wrapper.append(mascot.element);
    shadow.append(mascot.style, wrapper);

    function setCollapsed(collapsed) {
      if ((bubble.parentNode !== wrapper) === collapsed) {
        return;
      }

      const keyboardFocus = shadow.activeElement?.matches(':focus-visible');
      if (collapsed) {
        bubble.remove();
        mascot.element.removeAttribute('aria-controls');
      } else {
        wrapper.prepend(bubble);
        mascot.element.setAttribute('aria-controls', bubble.id);
      }
      mascot.setCollapsed(collapsed);

      if (collapsed && keyboardFocus) {
        mascot.element.focus({ preventScroll: true });
      }
    }

    function open(selectionText, { focus = false, resetDraft = false } = {}) {
      const busy = hintControls.isBusy();
      const wasCollapsed = bubble.parentNode !== wrapper;
      if (!busy && (highlight !== selectionText || resetDraft)) {
        highlight = selectionText;
        const selectedText = highlight.length <= MAX_SELECTION_LENGTH ? highlight : '';
        selectionBox.hidden = !selectedText;
        selectionBox.textContent = selectedText ? `“${truncateText(selectedText)}”` : '';
        promptText.hidden = Boolean(selectedText);
        promptText.textContent = highlight
          ? 'Highlight up to 2,000 characters to use a passage with your question.'
          : missingSelection;
        hintControls.setSelection(selectedText, resetDraft);
      }
      setCollapsed(false);
      if (focus) {
        if (document.activeElement !== host) {
          previousFocus = document.activeElement;
        }
        hintControls.focus();
      }
      if (wasCollapsed && !busy) {
        mascot.play('wave');
      }
    }

    function closeStudyBot(restoreFocus = true) {
      hintControls.cancelRequest();
      mascot.destroy();
      if (panel?.host === host) {
        panel = undefined;
      }
      if (globalThis[DISMISS_PANEL] === closeStudyBot) {
        delete globalThis[DISMISS_PANEL];
      }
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

    minimizeBtn.addEventListener('click', () => setCollapsed(true));
    closeBtn.addEventListener('click', () => closeStudyBot());

    wrapper.addEventListener('focusin', (event) => {
      const source = event.relatedTarget;
      if (source instanceof HTMLElement && source !== host && source.getRootNode() !== shadow) {
        previousFocus = source;
      }
    });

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

    mascot.setCollapsed(true);
    return { host, open, isBusy: hintControls.isBusy };
  }

  function queueSelection(event) {
    if (!event.isTrusted || !panel || event.composedPath().includes(panel.host)) {
      return;
    }

    clearTimeout(selectionTimer);
    selectionTimer = setTimeout(() => {
      if (!panel || document.activeElement === panel.host) {
        return;
      }

      const highlight = getHighlightedText();
      if (highlight === lastSelection) {
        return;
      }
      if (!highlight || !panel.isBusy()) {
        lastSelection = highlight;
      }
      if (highlight) {
        panel.open(highlight);
      }
    }, 100);
  }

  document.addEventListener('pointerup', (event) => {
    if (event.isPrimary && event.button === 0) {
      queueSelection(event);
    }
  }, true);

  document.addEventListener('keydown', (event) => {
    if (event.isComposing) {
      return;
    }
    const selectAll = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a';
    if (selectAll || (event.shiftKey && SELECTION_KEYS.has(event.key))) {
      queueSelection(event);
    }
  }, true);

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === 'study-bot-open') {
      clearTimeout(selectionTimer);
      if (!panel?.host.isConnected) {
        panel = mountStudyBot();
      }
      const selectionText = typeof message.selectionText === 'string'
        ? message.selectionText.trim()
        : getHighlightedText();
      if (!panel.isBusy()) {
        lastSelection = selectionText;
      }
      panel.open(selectionText, { focus: true, resetDraft: true });
      sendResponse(true);
    }
  });
  globalThis[OPEN_LISTENER] = true;
  panel = mountStudyBot();
})();
