(() => {
  const CREATE_MASCOT = Symbol.for('piko.mascot.create');
  const FIRST_WANDER_DELAY = 11_500;
  const REPEAT_WANDER_DELAY = 24_000;
  const POSE_TIMES = { wave: 1550, cheer: 1400, surprise: 900 };
  const HOME = { x: 0, y: 0 };

  function framePosition(frame) {
    return `${frame % 4 * 100 / 3}% ${Math.floor(frame / 4) * 50}%`;
  }

  function createStyles() {
    const style = document.createElement('style');
    style.textContent = `
      :host { --piko-mascot-size: clamp(56px, 16vmin, 88px); }

      .piko-mascot {
        position: relative;
        isolation: isolate;
        flex: none;
        inline-size: var(--piko-mascot-size);
        block-size: var(--piko-mascot-size);
        box-sizing: border-box;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: transparent;
        appearance: none;
        cursor: pointer;
        touch-action: manipulation;
      }

      .piko-mascot:focus-visible {
        outline: 3px solid var(--sb-focus, #2563eb);
        outline-offset: 4px;
      }

      .piko-mascot > span { pointer-events: none; }

      .piko-artwork {
        position: absolute;
        inset: 1%;
        transform: scaleX(var(--piko-direction, 1));
      }

      .piko-portrait {
        position: absolute;
        inset: 0;
        background-repeat: no-repeat;
        background-size: 400% 300%;
        background-position: ${framePosition(0)};
        animation: piko-breathe 3.9s ease-in-out infinite, piko-blink 5.6s steps(1, end) infinite;
      }

      .piko-mascot[data-sprite-ready] .piko-portrait { background-image: var(--piko-sprites); }
      .piko-mascot[data-sprite-ready] .piko-fallback { display: none; }

      .piko-fallback {
        position: absolute;
        inset: 24% 18% 25%;
        border: 4px solid #91cff2;
        border-radius: 38%;
        background:
          radial-gradient(circle at 32% 45%, #7af4ff 0 10%, transparent 12%),
          radial-gradient(circle at 68% 45%, #7af4ff 0 10%, transparent 12%),
          #102040;
        box-shadow: -8px 0 0 -4px #f2944a, 8px 0 0 -4px #f2944a;
      }

      .piko-fallback::before {
        content: '';
        position: absolute;
        inset: -26% 20% auto 28%;
        block-size: 20%;
        border-radius: 100% 25% 85% 25%;
        background: #f88c38;
        transform: rotate(-14deg);
      }

      .piko-mascot[data-pose="wave"] .piko-portrait {
        background-position: ${framePosition(2)};
        animation: piko-wave-frames 470ms steps(1, end) infinite, piko-wave 1.55s ease-in-out both;
      }

      .piko-mascot[data-pose="think"] .piko-portrait {
        background-position: ${framePosition(4)};
        animation: piko-think-frames 2.25s steps(1, end) infinite, piko-think 2.25s ease-in-out infinite;
      }

      .piko-mascot[data-pose="cheer"] .piko-portrait {
        background-position: ${framePosition(6)};
        animation: piko-cheer 750ms cubic-bezier(.22, .8, .27, 1.1) both;
      }

      .piko-mascot[data-pose="curious"] .piko-portrait {
        background-position: ${framePosition(7)};
        animation: piko-peek 340ms cubic-bezier(.27, .85, .4, 1.22) both;
      }

      .piko-mascot[data-pose="travel"] .piko-portrait {
        background-position: ${framePosition(8)};
        animation: piko-travel-frames 390ms steps(1, end) infinite, piko-glide 520ms ease-in-out infinite;
      }

      .piko-mascot[data-pose="surprise"] .piko-portrait {
        background-position: ${framePosition(10)};
        animation: piko-startle 650ms ease-out both;
      }

      .piko-mascot[data-pose="sleepy"] .piko-portrait {
        background-position: ${framePosition(11)};
        animation: piko-doze 2.6s ease-in-out infinite;
      }

      .piko-effects {
        position: absolute;
        inset: 0;
        visibility: hidden;
      }

      .piko-effect {
        position: absolute;
        inline-size: 8px;
        block-size: 8px;
        inset: 7% 9% auto auto;
        background: #80d9f4;
        border-radius: 50%;
        opacity: 0;
      }

      .piko-effect:nth-child(2) { inset: 0 2% auto auto; }
      .piko-effect:nth-child(3) { inset: 2% auto auto 6%; }

      .piko-mascot[data-pose="think"] .piko-effects,
      .piko-mascot[data-pose="cheer"] .piko-effects { visibility: visible; }

      .piko-mascot[data-pose="think"] .piko-effect {
        animation: piko-thought 1.5s ease-in-out infinite;
      }

      .piko-mascot[data-pose="think"] .piko-effect:nth-child(2) {
        inset: 0 2% auto auto;
        inline-size: 6px;
        block-size: 6px;
        animation-delay: 180ms;
      }

      .piko-mascot[data-pose="think"] .piko-effect:nth-child(3) {
        inset: -7% 0 auto auto;
        inline-size: 4px;
        block-size: 4px;
        animation-delay: 360ms;
      }

      .piko-mascot[data-pose="cheer"] .piko-effect {
        border-radius: 0;
        background: #ffc375;
        clip-path: polygon(50% 0, 62% 36%, 100% 50%, 62% 64%, 50% 100%, 36% 64%, 0 50%, 36% 36%);
        animation: piko-spark 730ms ease-out both;
      }

      .piko-mascot[data-pose="cheer"] .piko-effect:nth-child(2) {
        inset: auto 1% 14% auto;
        background: #7ddbcf;
        animation-delay: 110ms;
      }

      .piko-mascot[data-pose="cheer"] .piko-effect:nth-child(3) {
        inline-size: 11px;
        block-size: 11px;
        animation-delay: 180ms;
      }

      .piko-mascot[data-motion-paused] .piko-portrait,
      .piko-mascot[data-motion-paused] .piko-effect { animation-play-state: paused; }

      @keyframes piko-breathe {
        0%, 100% { transform: translateY(1%) scale(.99); }
        50% { transform: translateY(-3%) scale(1.015); }
      }

      @keyframes piko-blink {
        0%, 86%, 92%, 100% { background-position: ${framePosition(0)}; }
        89% { background-position: ${framePosition(1)}; }
      }

      @keyframes piko-wave-frames {
        0%, 100% { background-position: ${framePosition(2)}; }
        50% { background-position: ${framePosition(3)}; }
      }

      @keyframes piko-wave {
        0% { transform: translateY(4%) scale(.94); }
        18% { transform: translateY(-5%) rotate(-5deg) scale(1.04); }
        37% { transform: translateY(-3%) rotate(4deg); }
        58% { transform: translateY(-5%) rotate(-4deg); }
        77% { transform: translateY(-3%) rotate(3deg); }
        100% { transform: translateY(0) scale(1); }
      }

      @keyframes piko-think-frames {
        0%, 100% { background-position: ${framePosition(4)}; }
        48% { background-position: ${framePosition(5)}; }
      }

      @keyframes piko-think {
        0%, 100% { transform: translateY(0) rotate(-2deg); }
        50% { transform: translateY(-3%) rotate(2deg); }
      }

      @keyframes piko-cheer {
        0% { transform: translateY(3%) scale(1.03, .95); }
        25% { transform: translateY(-10%) rotate(-7deg) scale(1.08); }
        57% { transform: translateY(-2%) rotate(5deg) scale(1.02); }
        79% { transform: translateY(1%) scale(1.02, .98); }
        100% { transform: translateY(0) scale(1); }
      }

      @keyframes piko-peek {
        0% { transform: scale(.99); }
        100% { transform: translateY(-2%) rotate(-4deg) scale(1.04); }
      }

      @keyframes piko-travel-frames {
        0%, 100% { background-position: ${framePosition(8)}; }
        50% { background-position: ${framePosition(9)}; }
      }

      @keyframes piko-glide {
        0%, 100% { transform: translateY(0) rotate(5deg); }
        50% { transform: translateY(-5%) rotate(8deg); }
      }

      @keyframes piko-startle {
        0% { transform: scale(.94, 1.06); }
        26% { transform: translateY(-5%) rotate(5deg) scale(1.035); }
        55% { transform: rotate(-4deg); }
        77% { transform: rotate(2deg); }
        100% { transform: none; }
      }

      @keyframes piko-doze {
        0%, 100% { transform: translateY(3%) rotate(-4deg) scale(.97); }
        50% { transform: translateY(1%) rotate(-4deg); }
      }

      @keyframes piko-thought {
        0%, 25%, 100% { opacity: 0; transform: translateY(2px) scale(.65); }
        50%, 72% { opacity: .95; transform: translateY(-2px) scale(1); }
      }

      @keyframes piko-spark {
        0% { opacity: 0; transform: translateY(3px) scale(.3) rotate(-18deg); }
        28% { opacity: 1; transform: translateY(-3px) scale(1.15) rotate(9deg); }
        100% { opacity: 0; transform: translateY(-10px) scale(.7) rotate(25deg); }
      }

      @media (prefers-reduced-motion: reduce) {
        .piko-mascot[data-pose] .piko-portrait,
        .piko-mascot[data-pose] .piko-effect { animation: none; }
      }
    `;
    return style;
  }

  function makeSpan(className) {
    const span = document.createElement('span');
    span.className = className;
    return span;
  }

  function translate({ x, y }) {
    return `translate3d(${x}px, ${y}px, 0)`;
  }

  function createMascot({ onActivate }) {
    const element = document.createElement('button');
    element.type = 'button';
    element.className = 'piko-mascot';

    const artwork = makeSpan('piko-artwork');
    artwork.append(makeSpan('piko-portrait'), makeSpan('piko-fallback'));
    const effects = makeSpan('piko-effects');
    for (let index = 0; index < 3; index += 1) effects.append(makeSpan('piko-effect'));
    for (const decoration of [artwork, effects]) decoration.setAttribute('aria-hidden', 'true');
    element.append(artwork, effects);

    const spriteURL = chrome.runtime.getURL('piko-sprites.webp');
    const preload = new Image();
    const displaySprite = () => {
      element.style.setProperty('--piko-sprites', `url("${spriteURL}")`);
      element.setAttribute('data-sprite-ready', '');
    };
    preload.addEventListener('load', displaySprite, { once: true });
    preload.src = spriteURL;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const listeners = new AbortController();
    const listen = { signal: listeners.signal };
    let collapsed = false;
    let hovered = false;
    let focused = false;
    let pose = 'idle';
    let gesture;
    let gestureTimer;
    let sleepyTimer;
    let wanderTimer;
    let tripCount = 0;
    let travel;
    let waypoints = [];
    let point = HOME;

    function showPose(nextPose) {
      if (pose === nextPose && element.hasAttribute('data-pose')) return;
      pose = nextPose;
      element.dataset.pose = nextPose;
    }

    function clearIdleTimers() {
      clearTimeout(sleepyTimer);
      clearTimeout(wanderTimer);
    }

    function shouldPauseWandering() {
      return document.hidden || hovered || focused || !collapsed || reducedMotion.matches;
    }

    function scheduleWander(delay) {
      clearIdleTimers();
      if (shouldPauseWandering() || gesture || travel) return;
      sleepyTimer = setTimeout(() => showPose('sleepy'), Math.min(7200, delay - 1200));
      wanderTimer = setTimeout(startTrip, delay);
    }

    function resetTrip() {
      if (travel) {
        travel.onfinish = null;
        travel.cancel();
        travel = undefined;
      }
      waypoints = [];
      point = HOME;
      element.style.removeProperty('transform');
      element.style.removeProperty('--piko-direction');
    }

    function moveToNextWaypoint() {
      const target = waypoints.shift();
      if (!target) {
        resetTrip();
        showPose(hovered ? 'curious' : 'idle');
        scheduleWander(REPEAT_WANDER_DELAY);
        return;
      }

      const distance = Math.hypot(target.x - point.x, target.y - point.y);
      if (target.x !== point.x) {
        element.style.setProperty('--piko-direction', target.x < point.x ? '-1' : '1');
      }
      const motion = element.animate([ { transform: translate(point) }, { transform: translate(target) } ], {
        duration: Math.max(650, Math.min(5800, distance * 4.1)),
        easing: 'cubic-bezier(.38, 0, .35, 1)',
        fill: 'forwards',
      });
      travel = motion;
      motion.onfinish = () => {
        if (travel !== motion) return;
        point = target;
        element.style.transform = translate(point);
        motion.cancel();
        travel = undefined;
        moveToNextWaypoint();
      };
      if (shouldPauseWandering()) motion.pause();
    }

    function startTrip() {
      if (!element.isConnected || shouldPauseWandering() || gesture) return;
      const bounds = element.getBoundingClientRect();
      const inset = 16;
      const viewportWidth = document.documentElement.clientWidth;
      const viewportHeight = document.documentElement.clientHeight;
      if (!bounds.width || bounds.right > viewportWidth || bounds.bottom > viewportHeight) return;

      const left = Math.min(0, Math.ceil(inset - bounds.left));
      const rise = Math.min(0, Math.ceil(Math.max(inset, viewportHeight * .36) - bounds.top));
      const outerCorner = { x: left, y: 0 };
      const farSide = { x: left, y: rise };
      const nearSide = { x: 0, y: rise };
      if (left >= -36 && rise >= -36) return;

      // Stick to the edges so Piko doesn't pass through the reading area.
      if (tripCount % 2 === 0 && left < -36) {
        waypoints = rise < -36 ? [outerCorner, farSide, outerCorner, HOME] : [outerCorner, HOME];
      } else {
        waypoints = rise < -36 ? [nearSide, HOME] : [outerCorner, HOME];
      }
      tripCount += 1;
      showPose('travel');
      moveToNextWaypoint();
    }

    function updateInteraction() {
      const pause = shouldPauseWandering();
      element.toggleAttribute('data-motion-paused', document.hidden || Boolean(travel && pause));
      if (travel) {
        if (pause) travel.pause();
        else travel.play();
      } else if (!gesture) {
        showPose(hovered ? 'curious' : 'idle');
        scheduleWander(FIRST_WANDER_DELAY);
      }
    }

    function setCollapsed(nextCollapsed) {
      collapsed = nextCollapsed;
      element.toggleAttribute('data-collapsed', collapsed);
      element.setAttribute('aria-expanded', String(!collapsed));
      element.title = collapsed ? 'Open Piko Ai' : 'Minimize Piko Ai';
      element.setAttribute('aria-label', element.title);
      if (!collapsed) resetTrip();
      updateInteraction();
    }

    function play(nextPose) {
      clearTimeout(gestureTimer);
      clearIdleTimers();
      resetTrip();
      gesture = nextPose === 'idle' ? undefined : nextPose;
      if (!gesture) {
        updateInteraction();
        return;
      }

      showPose(gesture);
      const duration = POSE_TIMES[gesture];
      if (duration) {
        gestureTimer = setTimeout(() => {
          gesture = undefined;
          updateInteraction();
        }, duration);
      }
    }

    function resetBounds() {
      if (travel) resetTrip();
      updateInteraction();
    }

    function syncMotionPreference() {
      element.toggleAttribute('data-reduced-motion', reducedMotion.matches);
      if (reducedMotion.matches) resetTrip();
      updateInteraction();
    }

    element.addEventListener('click', (event) => {
      if (event.isTrusted) onActivate();
    }, listen);
    element.addEventListener('pointerenter', () => {
      hovered = true;
      updateInteraction();
    }, listen);
    element.addEventListener('pointerleave', () => {
      hovered = false;
      updateInteraction();
    }, listen);
    element.addEventListener('focus', () => {
      focused = true;
      updateInteraction();
    }, listen);
    element.addEventListener('blur', () => {
      focused = false;
      updateInteraction();
    }, listen);
    document.addEventListener('visibilitychange', updateInteraction, listen);
    window.addEventListener('resize', resetBounds, listen);
    reducedMotion.addEventListener('change', syncMotionPreference, listen);

    function destroy() {
      listeners.abort();
      preload.removeEventListener('load', displaySprite);
      clearIdleTimers();
      clearTimeout(gestureTimer);
      resetTrip();
    }

    setCollapsed(false);
    syncMotionPreference();

    return { element, style: createStyles(), setCollapsed, play, destroy };
  }

  globalThis[CREATE_MASCOT] = createMascot;
})();
