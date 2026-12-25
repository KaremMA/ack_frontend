/** عناصر DOM لخلايا AG Grid. النصوص تُكتب بـ textContent دائمًا. */
export function personCell(name: string, sub: string, avatarSrc: string | null): HTMLElement {
  const cell = document.createElement('div');
  cell.className = 'person-cell';

  const letter = document.createElement('span');
  letter.className = 'person-avatar person-avatar-letter';
  letter.setAttribute('aria-hidden', 'true');
  letter.textContent = name.trim().charAt(0) || '؟';
  if (avatarSrc) {
    const image = document.createElement('img');
    image.className = 'person-avatar';
    image.src = avatarSrc;
    image.alt = '';
    image.addEventListener('error', () => image.replaceWith(letter));
    cell.append(image);
  } else {
    cell.append(letter);
  }

  cell.append(stackedText(name, sub));
  return cell;
}

export function stackedText(main: string, sub: string): HTMLElement {
  const text = document.createElement('div');
  text.className = 'cell-text';
  const title = document.createElement('strong');
  title.textContent = main;
  text.append(title);
  if (sub) {
    const small = document.createElement('small');
    // dir=auto يبقي الهاتف واسم المستخدم من اليسار والعربية من اليمين.
    const inner = document.createElement('bdi');
    inner.textContent = sub;
    small.append(inner);
    text.append(small);
  }
  return text;
}

export function badgeCell(label: string, tone: string): HTMLElement {
  const badge = document.createElement('span');
  badge.className = `badge text-bg-${tone}`;
  badge.textContent = label;
  return badge;
}

export interface CellAction {
  icon: string;
  label: string;
  run: () => void;
}

export function actionsCell(actions: CellAction[]): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'basalt-row-actions';
  for (const action of actions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-icon';
    button.title = action.label;
    button.setAttribute('aria-label', action.label);
    const icon = document.createElement('i');
    icon.className = `bi ${action.icon}`;
    icon.setAttribute('aria-hidden', 'true');
    button.append(icon);
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      action.run();
    });
    wrap.append(button);
  }
  return wrap;
}
