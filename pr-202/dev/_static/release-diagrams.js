export function mountReleaseDiagrams(figure, views, fileRoles) {
  const graph = figure.querySelector(":scope > .component-graph");
  const [graphTitle, graphDescription] = graph.getAttribute("aria-labelledby").split(" ");
  const captions = figure.querySelector("figcaption");
  const counter = figure.querySelector("[data-step-count]");
  const legend = figure.querySelector(":scope > .diagram-legend");
  const stepControls = figure.querySelector(".release-step-controls");
  const legendText = Array.from(legend.querySelectorAll("li"), item => item.lastChild);
  const defaultLegend = legendText.map(text => text.textContent);
  const linkedView = () => views.find(item => item.anchor && "#" + item.anchor === location.hash);
  let view = linkedView() || views[0];
  let step = 0;

  function svgElement(tag, attributes, content) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [name, value] of Object.entries(attributes)) {
      element.setAttribute(name, value);
    }
    if (content !== undefined) element.textContent = content;
    return element;
  }

  function draw(compact) {
    for (const item of views) {
      if (item.panel) item.panel.hidden = item !== view;
      if (item.reference) item.reference.hidden = item !== view;
    }
    for (const element of [graph, legend, stepControls, captions]) {
      element.toggleAttribute("hidden", Boolean(view.panel));
    }
    graph.classList.toggle("compact", compact);
    graph.classList.toggle("install-graph", Boolean(view.draw));
    if (view.panel) return;
    const labelsForLegend = view.legend || defaultLegend;
    legendText.forEach((text, index) => { text.textContent = labelsForLegend[index]; });
    if (view.draw) {
      view.draw(graph, compact);
      showStep();
      return;
    }
    const width = compact ? 218 : 214;
    const height = compact ? 74 : 84;
    let positions;
    if (view.parallel) {
      positions = compact ? [[172,40],[172,148],[172,253],[172,358],[172,479]]
                          : [[395,45],[120,155],[395,155],[670,155],[395,265]];
    } else if (compact) {
      positions = view.steps.map((_, index) => [172, 39 + index * 88]);
    } else if (view.pairedInputs) {
      positions = [[120,55],[120,189],[395,122],[670,122],[670,273],[395,273]];
    } else {
      positions = [[120,80],[395,80],[670,80],[670,228],[395,228],[120,228]];
    }

    graph.setAttribute("viewBox", compact ? "0 0 344 523" : `0 0 790 ${view.pairedInputs ? 328 : 310}`);
    const marker = svgElement("marker", {
      id: figure.id + "-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5,
      markerWidth: 6, markerHeight: 6, orient: "auto",
    });
    marker.append(svgElement("path", { d: "M0 0 L10 5 L0 10 Z", fill: "var(--muted)" }));
    const defs = svgElement("defs", {});
    defs.append(marker);
    const labels = view.steps.map(item => item.number + ". " + item.title + ". " + item.detail);
    graph.replaceChildren(
      svgElement("title", { id: graphTitle }, view.name),
      svgElement("desc", { id: graphDescription }, [view.summary, ...labels].join(" ")),
      defs,
    );

    function edge(path) {
      graph.append(svgElement("path", {
        d: path, class: "overview-edge", "marker-end": "url(#" + figure.id + "-arrow)",
      }));
    }
    if (view.parallel) {
      for (const [x, y] of positions.slice(1, 4)) {
        if (compact) {
          edge('M63 40 H35 V' + y + ' H63');
          edge('M281 ' + y + ' H309 V479 H281');
        } else {
          edge('M395 87 V101 H' + x + ' V113');
          edge('M' + x + ' 197 V210 H395 V223');
        }
      }
    } else {
      let chain = positions;
      if (view.pairedInputs) {
        if (compact) {
          edge("M63 39 H35 V215 H63");
          edge("M172 164 V178");
        } else {
          edge("M227 55 H251 V107 H288");
          edge("M227 189 H251 V137 H288");
        }
        chain = positions.slice(2);
      }
      chain.slice(1).forEach(([x, y], index) => {
        const [previousX, previousY] = chain[index];
        const dx = Math.sign(x - previousX) * width / 2;
        const dy = Math.sign(y - previousY) * height / 2;
        edge(`M${previousX + dx} ${previousY + dy} L${x - dx} ${y - dy}`);
      });
    }

    positions.forEach(([x, y], index) => {
      const item = view.steps[index];
      const left = x - width / 2;
      const group = svgElement("g", { "data-step": index + 1 });
      const path = item.files[0];
      const filename = path.split("/").pop();
      const fileLink = svgElement("a", {
        href: figure.dataset.source + "/" + path,
        "aria-label": path + ". " + fileRoles[path],
      });
      fileLink.append(
        svgElement("title", {}, path + " — " + fileRoles[path]),
        svgElement("text", { class: "step-file", x, y: y + (compact ? 30 : 32), "text-anchor": "middle" }, filename),
      );
      group.append(
        svgElement("rect", { class: "node " + item.kind, x: left, y: y - height / 2, width, height, rx: 6 }),
        svgElement("text", { class: "step-title", x: item.icon ? left + 33 : x, y: y - (compact ? 18 : 16), "text-anchor": item.icon ? "start" : "middle" }, item.number + " · " + item.title),
        svgElement("path", { class: "link", d: `M${left} ${y - 7} h${width}` }),
        svgElement("text", { class: "step-detail", x, y: y + (compact ? 8 : 11), "text-anchor": "middle" }, item.detail),
        fileLink,
      );
      if (item.icon) {
        const icon = svgElement("svg", { x: left + 8, y: y - (compact ? 34 : 32), width: 19, height: 19, class: "map-icon", "aria-hidden": "true" });
        icon.append(svgElement("use", { href: "#file-map-" + item.icon }));
        group.append(icon);
      }
      graph.append(group);
    });
    showStep();
  }

  function showStep() {
    for (const node of graph.querySelectorAll("[data-step]")) {
      node.classList.toggle("current", Number(node.dataset.step) === step);
    }
    for (const caption of captions.children) {
      caption.classList.toggle("selected", caption.dataset.view === view.name && Number(caption.dataset.step) === step);
    }
    counter.textContent = step ? `Step ${step} of ${view.steps.length}` : "Overview";
  }

  for (const diagram of views) {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = figure.id + "-view";
    if (diagram.anchor) label.id = diagram.anchor;
    input.checked = diagram === view;
    input.addEventListener("change", () => {
      view = diagram;
      if (view.anchor) history.replaceState(null, "", "#" + view.anchor);
      step = 0;
      draw(figure.clientWidth < 630);
    });
    label.append(input, diagram.name);
    figure.querySelector(".diagram-options").append(label);

    if (diagram.panel) continue;

    // Stack the captions so even the longest step fits without moving the next section.
    [{ title: diagram.name, caption: diagram.summary }, ...diagram.steps].forEach((item, index) => {
      const block = document.createElement("div");
      block.dataset.view = diagram.name;
      block.dataset.step = index;
      const title = document.createElement("strong");
      title.textContent = item.title;
      const paragraph = document.createElement("p");
      paragraph.textContent = item.caption;
      block.append(title, paragraph);
      if (item.files) {
        const list = document.createElement("ul");
        list.className = "step-files";
        list.setAttribute("aria-label", "Source files for " + item.title);
        for (const path of item.files) {
          const entry = document.createElement("li");
          const link = document.createElement("a");
          link.href = figure.dataset.source + "/" + path;
          link.textContent = path;
          entry.append(link, " — " + fileRoles[path]);
          list.append(entry);
        }
        block.append(list);
      }
      captions.append(block);
    });
  }

  function advance(direction) {
    const count = view.steps.length + 1;
    step = (step + direction + count) % count;
    showStep();
  }
  figure.querySelector('[data-action="back"]').addEventListener("click", () => advance(-1));
  figure.querySelector('[data-action="next"]').addEventListener("click", () => advance(1));
  figure.hidden = false;
  draw(figure.clientWidth < 630);
  if (views.some(item => item.anchor)) {
    function openLinkedView() {
      const linked = linkedView();
      if (!linked) return;
      view = linked;
      step = 0;
      const label = document.getElementById(linked.anchor);
      label.querySelector("input").checked = true;
      draw(figure.clientWidth < 630);
      label.scrollIntoView({ block: "start", behavior: "instant" });
    }
    window.addEventListener("hashchange", openLinkedView);
    if (linkedView()) openLinkedView();
  }
  new ResizeObserver(() => {
    requestAnimationFrame(() => {
      const compact = figure.clientWidth < 630;
      if (compact !== graph.classList.contains("compact")) draw(compact);
    });
  }).observe(figure);
}
