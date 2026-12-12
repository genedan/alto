(() => {
  const root = document.querySelector('.app-session-diagrams');
  const views = [...root.querySelectorAll('.session-view')];
  const links = [...root.querySelectorAll('.session-picker a')];
  const overlay = root.querySelector('#session-overlay');
  const chartMenu = overlay.querySelector('.session-chart-menu select');
  const charts = root.querySelector('.session-charts');
  const placeholder = document.createElement('div');
  const visitedViews = new Set();
  let pageTop;

  function viewportCenter(map) {
    const box = map.getBoundingClientRect();
    return { x: box.left + map.clientWidth / 2, y: box.top + map.clientHeight / 2 };
  }

  function centerOn(map, point) {
    const center = viewportCenter(map);
    map.scrollBy(point.x - center.x, point.y - center.y);
  }

  function graphPointAt(map, position = viewportCenter(map)) {
    const box = map.querySelector('svg').getBoundingClientRect();
    return { x: (position.x - box.left) / box.width, y: (position.y - box.top) / box.height };
  }

  function placeGraphPoint(map, point, position = viewportCenter(map)) {
    const box = map.querySelector('svg').getBoundingClientRect();
    map.scrollBy(box.left + point.x * box.width - position.x, box.top + point.y * box.height - position.y);
  }

  function openOverlay(map) {
    const point = graphPointAt(map);
    pageTop = window.scrollY;
    placeholder.style.height = charts.offsetHeight + 'px';
    charts.replaceWith(placeholder);
    overlay.append(charts);
    overlay.showModal();
    placeGraphPoint(map, point);
  }

  function closeOverlay(returnToChart = true) {
    const view = views.find(panel => !panel.hidden);
    const map = view.querySelector('.session-map');
    const point = graphPointAt(map);
    overlay.close();
    placeholder.replaceWith(charts);
    placeGraphPoint(map, point);
    if (returnToChart) {
      view.querySelector('[data-action="enlarge"]').focus({ preventScroll: true });
      window.scrollTo({ top: pageTop, behavior: 'instant' });
    }
  }

  overlay.querySelector('[data-action="close"]').addEventListener('click', () => closeOverlay());
  overlay.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeOverlay();
    }
  });
  overlay.addEventListener('cancel', event => {
    event.preventDefault();
    closeOverlay();
  });

  function enableDragPan(map) {
    let start = null;
    let dragged = false;

    map.addEventListener('pointerdown', event => {
      dragged = false;
      if (event.pointerType === 'touch' || event.button !== 0 || !event.isPrimary) return;
      if (map.scrollWidth <= map.clientWidth && map.scrollHeight <= map.clientHeight) return;
      const bounds = map.getBoundingClientRect();
      if (event.clientX >= bounds.left + map.clientWidth || event.clientY >= bounds.top + map.clientHeight) return;
      start = { id: event.pointerId, x: event.clientX, y: event.clientY, left: map.scrollLeft, top: map.scrollTop };
      // Capture on the original target so a stationary click still reaches its arrow.
      event.target.setPointerCapture(event.pointerId);
    });
    map.addEventListener('pointermove', event => {
      if (start?.id !== event.pointerId) return;
      const dx = event.clientX - start.x;
      const dy = event.clientY - start.y;
      if (!dragged && Math.hypot(dx, dy) < 4) return;
      dragged = true;
      map.classList.add('panning');
      map.scrollTo(start.left - dx, start.top - dy);
    });
    function finish(event) {
      if (start?.id !== event.pointerId) return;
      start = null;
      map.classList.remove('panning');
    }
    map.addEventListener('pointerup', finish);
    map.addEventListener('pointercancel', finish);
    map.addEventListener('lostpointercapture', finish);
    map.addEventListener('click', event => {
      if (dragged && event.detail > 0) event.stopPropagation();
    }, true);
  }

  for (const view of views) {
    const map = view.querySelector('.session-map');
    enableDragPan(map);
    const graph = map.querySelector('svg');
    const tools = root.querySelector('#session-zoom-controls').content.firstElementChild.cloneNode(true);
    // Size the diagram against the available space outside its scrollbars.
    const frame = document.createElement('div');
    frame.className = 'session-map-frame';
    map.before(tools, frame);
    frame.append(map);
    const surface = document.createElement('div');
    surface.className = 'session-pan-surface';
    map.append(surface);
    surface.append(graph);
    const slider = tools.querySelector('input');
    const relationPicker = tools.querySelector('select');
    const readout = tools.querySelector('[data-percent]');
    graph.style.setProperty('--diagram-ratio', graph.viewBox.baseVal.width / graph.viewBox.baseVal.height);
    const captions = view.querySelector('.session-captions');
    const caption = captions.querySelector('p');
    const overview = caption.textContent;
    const items = [...view.querySelectorAll('.session-relationships li')];
    const controls = view.querySelector('#alto-step-controls');
    let selected = -1;

    function centerOnConnection() {
      const path = graph.querySelector('[data-edge="' + selected + '"] .edge');
      const midpoint = path.getPointAtLength(path.getTotalLength() / 2);
      centerOn(map, midpoint.matrixTransform(path.getScreenCTM()));
    }

    function setZoom(percent, pointer) {
      const point = graphPointAt(map, pointer);
      slider.value = percent;
      slider.setAttribute('aria-valuetext', percent + '%');
      readout.textContent = percent + '%';
      graph.style.setProperty('--diagram-zoom', percent / 100);
      map.classList.toggle('zoomed', percent > 100);
      if (!pointer && selected >= 0 && percent > 100) {
        centerOnConnection();
      } else {
        placeGraphPoint(map, point, pointer);
      }
    }

    function select(index) {
      selected = index;
      relationPicker.value = String(index);
      view.classList.toggle('session-overview', index < 0);
      for (const element of graph.querySelectorAll('.active')) element.classList.remove('active');
      items.forEach((item, i) => item.querySelector('button').setAttribute('aria-pressed', String(i === index)));
      const item = items[index];
      caption.textContent = item ? item.querySelector('p').textContent : overview;
      if (controls) {
        controls.querySelector('[data-step]').textContent = item ? 'Step ' + (index + 1) + ' of ' + items.length : 'Overview';
      }
      if (!item) return;
      graph.querySelector('[data-edge="' + index + '"]').classList.add('active');
      const receiver = graph.querySelector('[data-node="' + item.dataset.target + '"]');
      receiver.classList.add('active');
      if (slider.valueAsNumber > 100) centerOnConnection();
    }

    // Reserve the tallest caption at the current width, including the overview.
    for (const paragraph of [caption, ...items.map(item => item.querySelector('p'))]) {
      const spacer = document.createElement('p');
      spacer.setAttribute('aria-hidden', 'true');
      spacer.textContent = paragraph.textContent;
      captions.append(spacer);
    }
    items.forEach((item, index) => {
      const label = item.querySelector('span');
      const action = label.firstChild.textContent.trim();
      const pair = label.querySelector('small').textContent;
      relationPicker.add(new Option(action + ' · ' + pair, String(index)));
      const button = document.createElement('button');
      button.type = 'button';
      label.replaceWith(button);
      button.append(label);
      button.addEventListener('click', () => select(index === selected ? -1 : index));
      graph.querySelector('[data-edge="' + index + '"]').addEventListener('click', () => button.click());
      item.querySelector('p').hidden = true;
    });
    if (controls) {
      controls.querySelector('[data-action="back"]').addEventListener('click', () => select(selected < 0 ? items.length - 1 : selected - 1));
      controls.querySelector('[data-action="next"]').addEventListener('click', () => select(selected === items.length - 1 ? -1 : selected + 1));
      controls.hidden = false;
    }
    slider.addEventListener('input', () => setZoom(slider.valueAsNumber));
    map.addEventListener('wheel', event => {
      if (!overlay.open || !event.ctrlKey || !event.cancelable) return;
      const mode = event.deltaMode;
      let distance = event.deltaY;
      if (distance === 0) return;
      event.preventDefault();
      if (mode === WheelEvent.DOM_DELTA_LINE) distance *= parseFloat(getComputedStyle(map).lineHeight);
      if (mode === WheelEvent.DOM_DELTA_PAGE) distance *= map.clientHeight;
      const step = Math.sign(distance) * Math.min(25, Math.max(1, Math.round(Math.abs(distance) / 5)));
      const percent = Math.max(Number(slider.min), Math.min(Number(slider.max), slider.valueAsNumber - step));
      if (percent !== slider.valueAsNumber) setZoom(percent, { x: event.clientX, y: event.clientY });
    }, { passive: false });
    relationPicker.addEventListener('change', () => select(Number(relationPicker.value)));
    tools.querySelector('[data-action="fit"]').addEventListener('click', () => {
      setZoom(100);
      placeGraphPoint(map, { x: 0.5, y: 0.5 });
    });
    tools.querySelector('[data-action="enlarge"]').addEventListener('click', () => openOverlay(map));
    captions.hidden = false;
    select(-1);
  }

  function showView() {
    const requested = views.find(panel => '#' + panel.id === location.hash);
    if (overlay.open && !requested) closeOverlay(false);
    const view = requested || views[0];
    chartMenu.value = '#' + view.id;
    views.forEach(panel => { panel.hidden = panel !== view; });
    for (const link of links) {
      if (link.hash === '#' + view.id) {
        link.setAttribute('aria-current', 'true');
        overlay.querySelector('#session-overlay-title').textContent = link.textContent;
      } else {
        link.removeAttribute('aria-current');
      }
    }
    for (const entry of charts.querySelectorAll('.diagram-legend [data-shows]')) {
      entry.hidden = !view.querySelector(entry.dataset.shows);
    }
    if (!visitedViews.has(view)) {
      placeGraphPoint(view.querySelector('.session-map'), { x: 0.5, y: 0.5 });
      visitedViews.add(view);
    }
  }

  for (const link of links) {
    chartMenu.add(new Option(link.textContent, link.hash));
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (link.hash !== location.hash) history.pushState(null, '', link.hash);
      showView();
    });
  }
  chartMenu.addEventListener('change', () => links[chartMenu.selectedIndex].click());
  window.addEventListener('hashchange', showView);
  showView();
})();
