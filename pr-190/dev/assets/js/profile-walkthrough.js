(() => {
  const root = document.getElementById('alto-profiles');
  const picker = root.querySelector('.profile-diagram-picker');
  const svg = root.querySelector('svg');
  const views = {
    structure: [
      'Who holds the active profile?',
      'MainWindow holds an AppSession. Its learner holds the current Profile and the shared Database. MainWindow opens ProfileDialog through prompt_for_profile and supplies the learner’s database.',
      'Solid arrows show stored references. The dashed arrow shows a dialog opened on demand. MainWindow.learner reads session.learner.'
    ],
    startup: [
      'Which profile opens at startup?',
      'main checks the saved ID against SQLite, then tries the sole profile. With zero or multiple candidates it opens the picker. An accepted choice is remembered. Canceling exits before MainWindow is created.',
      'In the picker, selecting a saved name returns its Profile. Creating a name calls db.add_profile(name) and returns the newly inserted profile.'
    ],
    switching: [
      'What happens when Ada switches to Ben?',
      'The window opens a picker with Ada selected. It lists database profiles and returns Ben from the chosen row. AppSession changes the learner and emits profile_changed. The window updates the menu and workspace.',
      'Canceling or confirming Ada keeps the current exercise open. A switch to Ben makes his practice history and schedule active.'
    ]
  };
  const ns = 'http://www.w3.org/2000/svg';
  function element(tag, attrs = {}, content, parent = svg) {
    const node = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (content !== undefined) node.textContent = content;
    parent.appendChild(node);
    return node;
  }
  function label(x, y, content, cls = '', anchor = 'middle') {
    return element('text', {
      x,
      y,
      class: cls,
      'text-anchor': anchor
    }, content);
  }
  function path(d, cls = 'edge', head = 'open') {
    return element('path', {
      d,
      class: cls,
      ...(head ? {
        'marker-end': 'url(#alto-' + head + ')'
      } : {})
    });
  }
  function box(x, y, w, h, lines, rounded = false, featured = false) {
    element('rect', {
      x: x - w / 2,
      y: y - h / 2,
      width: w,
      height: h,
      rx: rounded ? h / 2 : 0,
      class: 'node' + (featured ? ' featured' : '')
    });
    lines.forEach((s, i) => label(x, y + 4 + (i - (lines.length - 1) / 2) * 17, s, lines.length > 1 ? 'text-small' : ''));
  }
  function structure(w) {
    const l = w * .25,
      r = w * .75,
      b = Math.min(w * .42, 208);
    const ys = [39, 164, 297],
      h = 57;
    const down = (x, a, z, dash = false) => path('M' + x + ' ' + (a + h / 2) + ' V' + (z - h / 2 - 2), dash ? 'edge dashed' : 'edge');
    path('M' + (l + b / 2) + ' 39 H' + (r - b / 2 - 2));
    down(l, ys[0], ys[1], true);
    down(r, ys[0], ys[1]);
    down(l, ys[1], ys[2]);
    down(r, ys[1], ys[2]);
    path('M' + (r - b * .22) + ' ' + (ys[1] + h / 2) + ' V232 H' + (l + b * .22) + ' V' + (ys[2] - h / 2 - 2));
    label(w * .5, 224, 'learner.db', 'text-small on-line');
    label(l, 94, 'opens via', 'text-small on-line');
    label(l, 111, 'prompt_for_profile()', 'text-small on-line');
    label(r, 103, 'learner (0..1)', 'text-small on-line');
    label(l, 252, 'dialog.db', 'text-small on-line');
    label(r, 252, 'learner.profile', 'text-small on-line');
    const classes = [[l, ys[0], 'MainWindow', 'session'], [r, ys[0], 'AppSession', 'switch_profile(…)'], [l, ys[1], 'ProfileDialog', 'chosen: Profile?'], [r, ys[1], 'Learner', 'set_profile(…)'], [l, ys[2], 'Database', 'profile(id), profiles()'], [r, ys[2], 'Profile', 'id: int, name: str']];
    for (const [x, y, name, member] of classes) {
      box(x, y, b, h, [], false, ['Database', 'MainWindow', 'ProfileDialog'].includes(name));
      path('M' + (x - b / 2) + ' ' + y + ' h' + b, 'edge', null);
      label(x, y - 8, name);
      label(x, y + 18, member, 'text-small');
    }
    return 333;
  }
  function startup(w) {
    const x = w * .27,
      end = w * .73,
      rail = w * .97,
      b = Math.min(w * .48, 215);
    const d = Math.min(w * .247, 123),
      dy = 31;
    function diamond(y, words) {
      element('polygon', {
        points: [[x, y - dy], [x + d, y], [x, y + dy], [x - d, y]].map(p => p.join(',')).join(' '),
        class: 'node'
      });
      label(x, y + 4, words, 'text-small');
    }
    const v = (a, z) => path('M' + x + ' ' + a + ' V' + z);
    box(x, 26, b, 45, ['Read profile/last', 'db.profile(id)']);
    v(49, 66);
    diamond(99, 'ID found?');
    v(130, 167);
    label(x + 9, 154, 'No', 'text-small', 'start');
    box(x, 190, b, 42, ['db.profiles()']);
    v(211, 232);
    diamond(265, 'One profile?');
    v(296, 336);
    label(x + 9, 321, 'No', 'text-small', 'start');
    box(x, 360, b, 46, ['Open ProfileDialog', 'Choose or create']);
    v(383, 408);
    diamond(441, 'Accepted?');
    v(472, 513);
    label(x + 9, 496, 'No', 'text-small', 'start');
    box(x, 537, b, 44, ['Exit Alto'], true);
    const right = x + d;
    path('M' + right + ' 99 H' + rail + ' V493 H' + end + ' V512');
    path('M' + right + ' 265 H' + rail, 'edge', null);
    element('circle', {
      cx: rail,
      cy: 265,
      r: 2.8,
      fill: 'var(--muted)'
    });
    label((right + rail) / 2, 90, 'Yes · saved profile', 'text-small');
    label((right + rail) / 2, 256, 'Yes · sole profile', 'text-small');
    const saveWidth = Math.min(w * .37, 160);
    path('M' + right + ' 441 H' + (end - saveWidth / 2 - 2));
    label((right + end - saveWidth / 2) / 2, 430, 'Yes', 'text-small');
    box(end, 441, saveWidth, 44, ['Remember', 'chosen ID']);
    path('M' + end + ' 463 V512');
    box(end, 537, b, 44, ['Create Learner', 'with db and profile'], false, true);
    path('M' + end + ' 559 V585');
    box(end, 610, b, 46, ['Open MainWindow', 'with AppSession'], true, true);
    return 640;
  }
  // Keep object positions fixed as messages travel between their borders.
  const steps = [
    ['window', 'picker', 'Open the picker', 'MainWindow calls prompt_for_profile() with the learner’s database and Ada as the current profile.'],
    ['picker', 'dialog', 'Open the dialog', 'The helper constructs ProfileDialog with the database and Ada as the current profile.'],
    ['dialog', 'database', 'Load the choices', 'ProfileDialog asks the shared Database for its saved profiles.'],
    ['database', 'dialog', 'Populate the list', 'Database returns the profiles. Each list item displays a name and stores the corresponding Profile in UserRole.'],
    ['dialog', 'dialog', 'Select Ben', 'The dialog reads Ben from the selected item, sets self.chosen to Ben, and calls accept().'],
    ['dialog', 'picker', 'Dialog accepted', 'exec() returns the Accepted status. The helper can now read dialog.chosen.'],
    ['picker', 'window', 'Return Ben', 'The helper returns Ben’s Profile to MainWindow.open_profile_picker(). Its local variable chosen now holds Ben. Ada is still active.'],
    ['window', 'session', 'Request the switch', 'Ben differs from the active profile, so MainWindow calls session.switch_profile(chosen).'],
    ['session', 'learner', 'Activate Ben', 'AppSession calls learner.set_profile(Ben). This is where learner.profile changes from Ada to Ben and his practice schedule becomes active.'],
    ['session', 'window', 'Refresh the window', 'AppSession remembers Ben’s ID and emits profile_changed(Ben). MainWindow closes open settings, refreshes practice counts, updates the menu, and returns to the catalog.']
  ];
  const overview = -1;
  const overviewCaption = 'Follow the numbered arrows from opening the picker to refreshing the window.';
  const stepCaptions = steps.map(([, , title, detail]) => title + '. ' + detail);
  // Overlap the captions in one grid cell to reserve the tallest at each width.
  const captions = root.querySelector('.profile-captions');
  for (const text of [overviewCaption, ...stepCaptions]) {
    const size = document.createElement('p');
    size.className = 'profile-caption-size';
    size.setAttribute('aria-hidden', 'true');
    size.textContent = text;
    captions.appendChild(size);
  }
  let step = overview;
  let timer = null;
  const controls = root.querySelector('#alto-step-controls');
  const back = controls.querySelector('[data-action="back"]');
  const next = controls.querySelector('[data-action="next"]');
  const play = controls.querySelector('[data-action="play"]');
  function switching(w) {
    const l = w * .25,
      r = w * .75,
      bw = Math.min(w * .40, 208),
      bh = 54;
    const all = step === overview;
    const nodes = {
      window: [l, 35, 'MainWindow', all ? 'Menu: Ada → Ben' : step >= 9 ? 'Menu: Ben' : step >= 6 ? 'chosen = Ben' : 'Menu: Ada'],
      session: [r, 35, 'AppSession', step >= 9 ? 'Saved ID: Ben’s' : 'switch_profile(…)'],
      picker: [l, 143, 'Profile picker', 'prompt_for_profile()'],
      learner: [r, 143, 'Learner', all ? 'Profile: Ada → Ben' : 'Active profile: ' + (step >= 8 ? 'Ben' : 'Ada')],
      dialog: [l, 251, 'ProfileDialog', all ? 'Select Ben' : step >= 6 ? 'Dialog finished' : step >= 4 ? 'chosen = Ben' : 'chosen = None'],
      database: [r, 251, 'Database', 'Profiles: Ada, Ben']
    };
    function connector(a, b, offset = 0) {
      const [ax, ay] = nodes[a],
        [bx, by] = nodes[b];
      if (a === b) {
        const y = ay + bh / 2;
        return 'M' + (ax - 18) + ' ' + y + ' v24 h36 V' + y;
      }
      const dx = Math.sign(bx - ax) * bw / 2,
        dy = Math.sign(by - ay) * bh / 2;
      const offsetX = ax === bx ? offset : 0,
        offsetY = ay === by ? offset : 0;
      return 'M' + (ax + dx + offsetX) + ' ' + (ay + dy + offsetY) + ' L' + (bx - dx + offsetX) + ' ' + (by - dy + offsetY);
    }
    const links = [['window', 'session'], ['window', 'picker'], ['picker', 'dialog'], ['dialog', 'database'], ['session', 'learner'], ['learner', 'database']];
    for (const [a, b] of links) {
      if (!all || !steps.some(([from, to]) => from === a && to === b)) path(connector(a, b), 'link', null);
    }
    const overviewLabels = [];
    steps.forEach(([from, to], index) => {
      if (!all && index !== step) return;
      const paired = all && from !== to && steps.some(([a, b]) => a === to && b === from);
      const [ax, ay] = nodes[from],
        [bx, by] = nodes[to];
      const offset = paired ? ax < bx || ay < by ? -12 : 12 : 0;
      path(connector(from, to, offset), all ? 'overview-edge' : 'message', all ? 'filled' : 'message');
      if (all) {
        let x = (ax + bx) / 2,
          y = (ay + by) / 2;
        if (from === to) y = ay + bh / 2 + 24;else if (ax === bx) x += offset;else y += offset;
        overviewLabels.push([x, y, index + 1]);
      }
    });
    const receiver = all ? null : steps[step][1];
    for (const [id, [x, y, name, value]] of Object.entries(nodes)) {
      const rect = element('rect', {
        x: x - bw / 2,
        y: y - bh / 2,
        width: bw,
        height: bh,
        class: 'node' + (id === receiver ? ' featured receiver' : '')
      });
      rect.setAttribute('data-participant', id);
      path('M' + (x - bw / 2) + ' ' + y + ' h' + bw, 'link', null);
      label(x, y - 8, name);
      label(x, y + 18, value, 'text-small');
    }
    root.querySelector('#alto-step-number').textContent = all ? 'Overview' : 'Step ' + (step + 1) + ' of ' + steps.length;
    root.querySelector('#alto-profile-key').textContent = all ? overviewCaption : stepCaptions[step];
    play.textContent = timer === null ? 'Play' : 'Pause';
    for (const [x, y, n] of overviewLabels) {
      element('circle', {
        cx: x,
        cy: y,
        r: 9,
        class: 'node'
      });
      label(x, y + 4, String(n), 'text-small');
    }
    const columns = w >= 360 ? 2 : 1;
    const rows = Math.ceil(steps.length / columns);
    steps.forEach(([,, title], i) => {
      const x = 6 + Math.floor(i / rows) * w / columns,
        y = 333 + i % rows * 21;
      label(x, y, i + 1 + '. ' + title, i === step ? 'text-small current-step' : 'text-small', 'start');
    });
    return 342 + (rows - 1) * 21;
  }
  function stop() {
    if (timer !== null) clearInterval(timer);
    timer = null;
  }
  function advance(amount) {
    step += amount;
    if (step >= steps.length) step = overview;
    if (step < overview) step = steps.length - 1;
    render();
  }
  back.addEventListener('click', () => {
    stop();
    advance(-1);
  });
  next.addEventListener('click', () => {
    stop();
    advance(1);
  });
  play.addEventListener('click', () => {
    if (timer !== null) stop();else {
      advance(1);
      timer = setInterval(() => advance(1), 4200);
    }
    render();
  });
  function render() {
    const view = picker.querySelector('input:checked').value;
    const [title, description, key] = views[view];
    const w = Math.max(1, Math.floor(svg.getBoundingClientRect().width));
    if (w < 100) return;
    root.querySelector('#alto-profile-title').textContent = title;
    root.querySelector('#alto-profile-key').textContent = key;
    controls.hidden = view !== 'switching';
    svg.replaceChildren();
    element('title', {
      id: 'alto-svg-title'
    }, title);
    element('desc', {
      id: 'alto-svg-desc'
    }, description);
    const defs = element('defs');
    for (const kind of ['open', 'filled', 'message']) {
      const marker = element('marker', {
        id: 'alto-' + kind,
        markerWidth: 9,
        markerHeight: 9,
        refX: 7,
        refY: 4,
        orient: 'auto',
        markerUnits: 'userSpaceOnUse'
      }, undefined, defs);
      element('path', {
        d: kind === 'open' ? 'M1 1 L7 4 L1 7' : 'M1 1 L7 4 L1 7 Z',
        fill: kind === 'open' ? 'none' : kind === 'message' ? 'var(--accent)' : 'var(--muted)',
        stroke: kind === 'message' ? 'var(--accent)' : 'var(--muted)'
      }, undefined, marker);
    }
    const height = {
      structure,
      startup,
      switching
    }[view](w);
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + height);
    svg.setAttribute('height', height);
    // Include the messages and branch labels in reading order for assistive technology.
    const details = [...svg.querySelectorAll('text')].map(t => t.textContent).join('. ');
    svg.querySelector('desc').textContent = description + ' ' + details + '. ' + root.querySelector('#alto-profile-key').textContent;
  }
  picker.addEventListener('change', () => {
    stop();
    step = overview;
    render();
  });
  let previousWidth = 0;
  new ResizeObserver(entries => {
    const width = entries[0].contentRect.width;
    if (width !== previousWidth) {
      previousWidth = width;
      render();
    }
  }).observe(root);
  root.querySelector('.profile-interactive').hidden = false;
  render();
  root.querySelector('.profile-overview').hidden = true;
})();
