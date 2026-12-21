const SHAKE_KEYFRAMES: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-8px)' },
  { transform: 'translateX(8px)' },
  { transform: 'translateX(-6px)' },
  { transform: 'translateX(6px)' },
  { transform: 'translateX(-2px)' },
  { transform: 'translateX(0)' },
];

const REDUCED_SHAKE_KEYFRAMES: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-4px)' },
  { transform: 'translateX(4px)' },
  { transform: 'translateX(0)' },
];

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';
const activeAnimations = new WeakMap<HTMLElement, Animation>();

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(reducedMotionQuery).matches;
}

export function resolveShakeTarget(field: HTMLElement): HTMLElement {
  const box = field.closest('.signin-box');
  if (box instanceof HTMLElement) {
    return box;
  }

  const group = field.closest('.input-group');
  if (group instanceof HTMLElement) {
    return group;
  }

  if (field instanceof HTMLSelectElement) {
    const trigger = field.nextElementSibling;
    if (trigger instanceof HTMLElement && trigger.classList.contains('basalt-select-trigger')) {
      return trigger;
    }
  }

  return field;
}

function restartCssShake(target: HTMLElement): void {
  target.classList.remove('field-shake');
  void target.offsetWidth;
  target.classList.add('field-shake');
  target.addEventListener(
    'animationend',
    () => {
      target.classList.remove('field-shake');
    },
    { once: true },
  );
}

function restartWebShake(target: HTMLElement, reduced: boolean): void {
  if (typeof target.animate !== 'function') {
    return;
  }

  activeAnimations.get(target)?.cancel();
  const animation = target.animate(reduced ? REDUCED_SHAKE_KEYFRAMES : SHAKE_KEYFRAMES, {
    duration: reduced ? 280 : 400,
    easing: 'ease-in-out',
    fill: 'none',
  });
  activeAnimations.set(target, animation);
  const clear = () => activeAnimations.delete(target);
  animation.onfinish = clear;
  animation.oncancel = clear;
}

export function shakeFieldElement(target: HTMLElement): void {
  const reduced = prefersReducedMotion();
  restartCssShake(target);
  restartWebShake(target, reduced);
}

export function shakeInvalidFormFields(root: HTMLElement | null | undefined): void {
  if (!root) {
    return;
  }

  const fields = root.querySelectorAll('input, textarea, select');
  for (const field of fields) {
    if (!(field instanceof HTMLElement)) {
      continue;
    }
    if (!field.classList.contains('ng-invalid') || !field.classList.contains('ng-touched')) {
      continue;
    }
    shakeFieldElement(resolveShakeTarget(field));
  }
}

export function scheduleShakeInvalidFormFields(root: HTMLElement | null | undefined): void {
  queueMicrotask(() => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => shakeInvalidFormFields(root));
    });
  });
}