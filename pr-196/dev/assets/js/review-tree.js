// Each row has a unique path even when definitions in different modules share a name.
function checklistNodes(modules) {
  const nodes = new Map();
  const roots = [];
  function add(key, label, parent, module, item) {
    if (!nodes.has(key)) {
      const node = {key, label, parent, module, item, children: [], id: "review-node-" + nodes.size};
      nodes.set(key, node);
      (parent ? parent.children : roots).push(node);
    }
    return nodes.get(key);
  }
  for (const module of modules) {
    const parts = module.path.split("/");
    const filename = parts.pop();
    let parent;
    for (const folder of parts) {
      parent = add((parent ? parent.key : "") + folder + "/", folder, parent);
    }
    const file = add(module.path, filename, parent, module);
    for (const item of module.items) {
      const dot = item.name.lastIndexOf(".");
      const owner = dot < 0 ? file : nodes.get(file.key + "#" + item.name.slice(0, dot));
      add(file.key + "#" + item.name, item.name.slice(dot + 1), owner, module, item);
    }
  }
  // Put subpackages before files while keeping definitions in source order.
  for (const node of nodes.values()) {
    if (!node.module) node.children.sort((a, b) => Number(!!a.module) - Number(!!b.module));
  }
  return {roots, nodes};
}

export function setupReviewTree(picker, modules, current, select) {
  const input = picker.querySelector("input");
  const toggle = picker.querySelector("button");
  const popup = picker.querySelector(".review-picker-popup");
  const tree = picker.querySelector('[role="tree"]');
  const empty = picker.querySelector('[role="status"]');
  const {roots, nodes} = checklistNodes(modules);
  const expanded = new Set(roots);
  let openBranches = expanded;
  let matches = null;
  let ancestors = new Set();
  let visible = [];
  let active;

  function highlight(node, scroll = false) {
    tree.querySelector(".is-active")?.classList.remove("is-active");
    active = node;
    if (!node) {
      input.removeAttribute("aria-activedescendant");
      return;
    }
    const row = document.getElementById(node.id);
    row.classList.add("is-active");
    input.setAttribute("aria-activedescendant", node.id);
    if (scroll) row.firstElementChild.scrollIntoView({block: "nearest"});
  }

  function render(preferred) {
    visible = [];
    function branch(children, showAll) {
      const fragment = document.createDocumentFragment();
      for (const node of children) {
        const matched = matches?.has(node);
        if (!showAll && !matched && !ancestors.has(node)) continue;
        visible.push(node);
        const li = document.createElement("li");
        li.id = node.id;
        li.dataset.key = node.key;
        li.setAttribute("role", "treeitem");
        li.setAttribute("aria-label", node.label);
        if (node.module && !node.item) li.setAttribute("aria-selected", String(node.module === current()));
        const row = document.createElement("span");
        row.className = "review-tree-row";
        const marker = document.createElement("span");
        marker.className = "review-tree-marker";
        marker.setAttribute("aria-hidden", "true");
        row.append(marker, node.label + (node.module ? "" : "/"));
        li.append(row);
        if (node.children.length) {
          const open = openBranches.has(node);
          li.setAttribute("aria-expanded", String(open));
          marker.textContent = open ? "▾" : "▸";
          if (open) {
            const group = document.createElement("ul");
            group.setAttribute("role", "group");
            group.append(branch(node.children, showAll || matched));
            li.append(group);
          }
        }
        fragment.append(li);
      }
      return fragment;
    }
    tree.replaceChildren(branch(roots, !matches));
    empty.hidden = visible.length > 0;
    const firstMatch = matches && visible.find(node => matches.has(node));
    highlight(visible.includes(preferred) ? preferred : firstMatch || visible[0]);
  }

  function filter(query) {
    const term = query.trim().toLowerCase();
    matches = null;
    ancestors = new Set();
    openBranches = expanded;
    if (term) {
      matches = new Set();
      for (const node of nodes.values()) {
        const name = node.item ? node.item.name : node.key;
        if (!name.toLowerCase().includes(term)) continue;
        matches.add(node);
        for (let parent = node.parent; parent; parent = parent.parent) ancestors.add(parent);
      }
      openBranches = new Set([...expanded, ...ancestors]);
    }
    render(term ? null : nodes.get(current()?.path));
  }

  function open() {
    if (!popup.hidden) return;
    const selected = nodes.get(current()?.path);
    for (let parent = selected?.parent; parent; parent = parent.parent) expanded.add(parent);
    popup.hidden = false;
    input.setAttribute("aria-expanded", "true");
    input.value = "";
    filter("");
    if (active) document.getElementById(active.id).firstElementChild.scrollIntoView({block: "nearest"});
  }

  function close() {
    popup.hidden = true;
    input.setAttribute("aria-expanded", "false");
    input.removeAttribute("aria-activedescendant");
    input.value = current()?.path || "";
  }

  function toggleBranch(node) {
    if (openBranches.has(node)) openBranches.delete(node);
    else openBranches.add(node);
    render(node);
  }

  function choose(node) {
    if (!node.module) return toggleBranch(node);
    close();
    select(node.module, node.item);
  }

  input.addEventListener("click", open);
  input.addEventListener("focus", () => input.select());
  input.addEventListener("input", () => {
    const query = input.value;
    open();
    input.value = query;
    const exact = nodes.get(query);
    if (exact?.module && !exact.item) select(exact.module);
    filter(query);
  });
  toggle.addEventListener("mousedown", event => event.preventDefault());
  toggle.addEventListener("click", () => {
    input.focus();
    if (popup.hidden) open();
    else close();
  });
  tree.addEventListener("mousedown", event => event.preventDefault());
  tree.addEventListener("click", event => {
    const row = event.target.closest(".review-tree-row");
    if (!row) return;
    const node = nodes.get(row.parentElement.dataset.key);
    if (event.target.closest(".review-tree-marker") && node.children.length) toggleBranch(node);
    else choose(node);
  });
  input.addEventListener("blur", close);
  document.addEventListener("pointerdown", event => {
    if (!popup.hidden && !picker.contains(event.target)) close();
  });
  input.addEventListener("keydown", event => {
    if (event.isComposing || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (popup.hidden) return open();
      const index = visible.indexOf(active) + (event.key === "ArrowDown" ? 1 : -1);
      highlight(visible[Math.max(0, Math.min(visible.length - 1, index))], true);
    } else if (!popup.hidden && event.key === "Escape") {
      event.preventDefault();
      close();
      input.select();
    } else if (!popup.hidden && active) {
      if (event.key === "Enter") {
        event.preventDefault();
        choose(active);
      } else if (!input.value && event.key === "ArrowRight" && active.children.length) {
        event.preventDefault();
        if (openBranches.has(active)) highlight(active.children[0], true);
        else toggleBranch(active);
      } else if (!input.value && event.key === "ArrowLeft") {
        event.preventDefault();
        if (openBranches.has(active)) toggleBranch(active);
        else if (active.parent) highlight(active.parent, true);
      }
    }
  });
}
