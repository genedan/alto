import {setupReviewTree} from "./review-tree.js";

// The published checklist is the baseline. Store only edits to that revision of a definition.
(() => {
  const root = document.querySelector(".review-checklist");
  if (!root) return;
  const {header, modules} = JSON.parse(root.querySelector("#review-data").textContent);
  const pathInput = root.querySelector("#review-path");
  const statusInput = root.querySelector("#review-status");
  const statuses = [...root.querySelector("#review-statuses").options].map(option => option.value);
  const storageKey = "alto.code-review:" + location.pathname.replace(/\/$/, "");
  let edits = {};
  try {
    edits = JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch { /* The published checklist is still usable with storage disabled. */ }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(edits));
    } catch {
      root.querySelector("#review-storage-message").textContent =
        "Browser storage is unavailable. Download the checklist to keep your changes.";
    }
  }

  function checked(module, item) {
    const edit = edits[module.path]?.items?.[item.name];
    return edit?.digest === item.digest ? edit.checked : item.checked;
  }

  function itemCount(module) {
    return module.items.filter(item => checked(module, item)).length;
  }

  function manualStatus(module) {
    const edit = edits[module.path]?.status;
    return edit?.base === (module.savedStatus || module.roadmapStatus) ? edit.value : module.savedStatus;
  }

  function status(module, count) {
    const manual = manualStatus(module);
    if (manual) return manual;
    if (module.roadmapStatus === "Planned" && count > 0 && count === module.items.length) return "First pass";
    return module.roadmapStatus;
  }

  function updateTotals() {
    let total = 0, ticked = 0, reviewed = 0;
    for (const module of modules) {
      const count = itemCount(module);
      total += module.items.length;
      ticked += count;
      if (status(module, count) !== "Planned") reviewed++;
    }
    for (const [id, count, max] of [["items", ticked, total], ["modules", reviewed, modules.length]]) {
      const bar = root.querySelector("#review-" + id);
      bar.max = max || 1;
      bar.value = count;
      bar.labels[0].querySelector("output").textContent = count + " / " + max;
    }
  }

  let current;
  function updateModule() {
    const count = itemCount(current);
    statusInput.value = status(current, count);
    root.querySelector("#review-summary").textContent = current.items.length
      ? count + " of " + current.items.length + " definitions checked"
      : "No classes or functions. Set the module status after reviewing the file.";
    updateTotals();
  }

  function select(module, definition) {
    current = module;
    pathInput.value = module.path;
    root.querySelector("#review-current").textContent = module.path;
    const list = root.querySelector("#review-definitions");
    list.replaceChildren();
    for (const item of module.items) {
      const label = document.createElement("label");
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = checked(module, item);
      const name = document.createElement("code");
      name.textContent = item.name;
      label.append(box, name);
      if (item.markdown.includes(" (class)")) label.append(" (class)");
      const changed = document.createElement("span");
      if (item.changed) {
        changed.textContent = "changed since review";
        changed.hidden = box.checked;
        label.append(changed);
      }
      list.append(label);
      box.addEventListener("change", () => {
        const entry = edits[module.path] ??= {};
        const items = entry.items ??= {};
        if (box.checked === item.checked) delete items[item.name];
        else items[item.name] = {digest: item.digest, checked: box.checked};
        changed.hidden = box.checked;
        save();
        updateModule();
      });
    }
    updateModule();
    if (definition) {
      list.querySelectorAll('input')[module.items.indexOf(definition)].focus();
    }
  }
  setupReviewTree(root.querySelector(".review-picker"), modules, () => current, select);
  statusInput.addEventListener("focus", () => statusInput.select());
  function setStatus() {
    const chosen = statuses.find(value => value.toLowerCase() === statusInput.value.trim().toLowerCase());
    if (!chosen) return;
    const entry = edits[current.path] ??= {};
    entry.status = {base: current.savedStatus || current.roadmapStatus, value: chosen};
    save();
    updateModule();
  }
  statusInput.addEventListener("input", setStatus);
  statusInput.addEventListener("blur", () => { statusInput.value = status(current, itemCount(current)); });

  root.querySelector("#review-download").addEventListener("click", () => {
    const sections = [header];
    for (const module of modules) {
      const count = itemCount(module);
      const lines = ["## " + module.path, ""];
      const chosen = manualStatus(module);
      if (chosen) lines.push("Status: " + chosen, "");
      if (module.items.length) {
        lines.push(count + " of " + module.items.length + " reviewed", "");
        for (const item of module.items) {
          const ticked = checked(module, item);
          let line = item.markdown.replace(/- \[[ xX]\]/, ticked ? "- [x]" : "- [ ]");
          if (ticked) line = line.replace(" **changed since review**", "");
          lines.push(line);
        }
      } else lines.push("No classes or functions.");
      sections.push(lines.join("\n"));
    }
    const url = URL.createObjectURL(new Blob([sections.join("\n\n") + "\n"], {type: "text/markdown"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "code_review.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  if (modules.length) select(modules.find(module => module.items.length) || modules[0]);
})();
