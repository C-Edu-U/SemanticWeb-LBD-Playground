"use strict";

// These proportions illustrate the teaching scene and are independent of RDF topology.
const floorLayouts = {
  level1: {
    caption: "Ground floor",
    rooms: [
      ["living", [0, 0, 57, 64], [["rug", 23, 35, 54, 45], ["window", 24, 0, 48, 3], ["door", 65, 80, 16, 20]]],
      ["kitchen", [57, 0, 43, 49], [["counter", 68, 12, 25, 65], ["counter", 30, 69, 63, 14], ["window", 27, 0, 41, 4]]],
      ["stairs", [57, 49, 43, 21], [["steps", 38, 18, 53, 63]]],
      ["foyer", [0, 64, 57, 36], [["fixture", 10, 62, 28, 16], ["door", 59, 51, 18, 47]]],
      ["bath1", [57, 70, 43, 30], [["fixture", 63, 19, 25, 38], ["fixture", 72, 63, 16, 20]]],
    ],
    marker: "sofa",
  },
  level2: {
    caption: "Upper floor",
    rooms: [
      ["bedroom1", [0, 0, 51, 59], [["bed", 24, 39, 34, 49], ["fixture", 62, 47, 14, 17], ["window", 20, 0, 48, 3]]],
      ["bedroom2", [51, 0, 49, 59], [["bed", 34, 36, 33, 46], ["fixture", 71, 45, 13, 18], ["window", 22, 0, 49, 3]]],
      ["hall", [0, 59, 68, 41], [["steps", 10, 48, 49, 30], ["door", 70, 0, 15, 50]]],
      ["bath2", [68, 59, 32, 41], [["fixture", 60, 18, 29, 52], ["fixture", 25, 62, 22, 22]]],
    ],
    marker: "wall",
    wallSegment: { room: "bedroom2", from: 38, to: 59 },
  },
};

const sofaPositions = { living: [34, 42], kitchen: [75, 29] };
const lessons = [
  {
    floor: "level1", node: "living",
    title: "A room is a node in the graph",
    text: "Select a room and follow the highlighted relationship from the storey to the space. Switch to Python to see how RDFLib expresses the same triple.",
  },
  {
    floor: "level1", node: "sofa",
    title: "What changes when the sofa moves?",
    text: "Drop the sofa in another room or move it with the arrow keys. Follow its new room in the building tree and compare the removed and added triples in the inspector.",
  },
  {
    floor: "level2", node: "wall",
    title: "Follow a wall to its evidence",
    text: "SiteGraph links the planned wall to a simulated camera observation. Read the two named graphs and look for the shared wall identifier.",
  },
];

const predicates = {
  "bot:Building": "hasBuilding", "bot:Storey": "hasStorey", "bot:Space": "hasSpace",
  "sg:Furniture": "containsElement", "sg:Wall": "containsElement",
};

const byId = (id) => document.getElementById(id);
const plan = byId("floor-plan");
const hierarchy = byId("hierarchy");
const floorButtons = document.querySelectorAll("[data-floor]");
const languageButtons = document.querySelectorAll("[data-language]");
const lessonButtons = document.querySelectorAll("[data-step]");

function initialState() {
  return { floor: "level1", selected: "site", step: 0, language: "rdf", sofaRoom: entities.sofa.parent, sofaPosition: sofaPositions.living, move: null };
}

let state = initialState();
let drawnFloor;
let expanded = new Set(["site", "building"]);
let treePage = 0;
let codePage = 0;
const canvas = byId("cutaway");
const mode = byId("scene-mode");
const cutaway = createCutaway(canvas, floorLayouts, select);
mode.addEventListener("change", render);
byId("zoom-in").onclick = () => cutaway.magnify(1.15);
byId("zoom-out").onclick = () => cutaway.magnify(1/1.15);
byId("reset-camera").onclick = cutaway.reset;

function setView(view) {
  document.querySelector(".workspace").dataset.view = view;
  document.querySelectorAll("button[data-view]").forEach(button =>
    button.setAttribute("aria-pressed", String(button.dataset.view === view)));
}

function updatePager(prefix, page, count) {
  byId(prefix + "-page").textContent = (page + 1) + " / " + count;
  byId(prefix + "-prev").disabled = page === 0;
  byId(prefix + "-next").disabled = page >= count - 1;
  byId(prefix + "-pager").classList.toggle("single", count <= 1);
}

function renderTree(reveal = false) {
  const rows = byId("tree-rows");
  const focused = rows.contains(document.activeElement) ? document.activeElement.dataset : null;
  const visible = [];
  function visit(key, depth) {
    const children = Object.keys(entities).filter(child => parentOf(child) === key);
    visible.push({ key, depth, hasChildren: children.length > 0 });
    if (expanded.has(key)) children.forEach(child => visit(child, depth + 1));
  }
  visit("site", 0);
  const capacity = Math.max(1, Math.floor(rows.clientHeight / 34));
  const pages = Math.ceil(visible.length / capacity);
  const index = visible.findIndex(row => row.key === state.selected);
  if (reveal && index >= 0) treePage = Math.floor(index / capacity);
  treePage = Math.min(treePage, pages - 1);
  rows.replaceChildren();
  for (const { key, depth, hasChildren } of visible.slice(treePage * capacity, (treePage + 1) * capacity)) {
    const row = element("div", "tree-row");
    row.style.setProperty("--depth", depth);
    row.classList.toggle("selected", key === state.selected);
    if (hasChildren) {
      const toggle = element("button", "tree-toggle", expanded.has(key) ? "▾" : "▸");
      toggle.dataset.branch = key;
      toggle.setAttribute("aria-label", "Toggle children of " + entities[key].name);
      toggle.setAttribute("aria-expanded", String(expanded.has(key)));
      toggle.onclick = () => {
        if (expanded.has(key)) expanded.delete(key);
        else expanded.add(key);
        renderTree();
      };
      row.append(toggle);
    } else row.append(element("span", "tree-spacer"));
    const button = element("button", "tree-name", entities[key].name);
    button.dataset.node = key;
    button.setAttribute("aria-pressed", String(state.selected === key));
    button.onclick = () => select(key);
    row.append(button);
    rows.append(row);
  }
  updatePager("tree", treePage, pages);
  if (focused?.node) rows.querySelector('[data-node="' + focused.node + '"]')?.focus();
  if (focused?.branch) rows.querySelector('[data-branch="' + focused.branch + '"]')?.focus();
}

function paginateCode() {
  const block = byId("code-block");
  if (!block.clientHeight) return;
  const style = getComputedStyle(block);
  const available = block.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  const pages = [[]];
  let height = 0;
  for (const line of byId("code").children) {
    line.hidden = false;
    const size = line.getBoundingClientRect().height;
    if (height && height + size > available) {
      pages.push([]);
      height = 0;
    }
    pages.at(-1).push(line);
    height += size;
  }
  codePage = Math.min(codePage, pages.length - 1);
  pages.forEach((lines, index) => lines.forEach(line => { line.hidden = index !== codePage; }));
  updatePager("code", codePage, pages.length);
}

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

function place(node, [x, y, width, height]) {
  setPosition(node, [x, y]);
  node.style.width = `${width}%`;
  node.style.height = `${height}%`;
}

function setPosition(node, [x, y]) {
  node.style.left = `${x}%`;
  node.style.top = `${y}%`;
}

function drawFloor() {
  const layout = floorLayouts[state.floor];
  plan.replaceChildren();
  plan.setAttribute("aria-label", `${entities[state.floor].name} floor plan`);
  byId("floor-caption").textContent = layout.caption;

  for (const [key, box, fixtures] of layout.rooms) {
    const room = element("button", `room room-${key}`);
    room.type = "button";
    room.dataset.node = key;
    room.classList.toggle("edge-right", box[0] + box[2] === 100);
    room.classList.toggle("edge-bottom", box[1] + box[3] === 100);
    place(room, box);
    const label = element("span", "room-label");
    label.append(element("strong", "", entities[key].name), element("small", "", entities[key].number));
    const details = element("span", "room-detail");
    details.setAttribute("aria-hidden", "true");
    for (const [kind, ...bounds] of fixtures) {
      const fixture = element("span", `fixture ${kind}`);
      place(fixture, bounds);
      details.append(fixture);
    }
    room.append(details, label);
    room.addEventListener("click", () => select(key));
    plan.append(room);
  }

  const key = layout.marker;
  const marker = element("button", `object-marker ${key}`);
  marker.type = "button";
  marker.dataset.node = key;
  marker.setAttribute("aria-label", entities[key].name);
  const icon = element("span", `${key}-icon`);
  icon.setAttribute("aria-hidden", "true");
  marker.append(icon, key === "sofa" ? "Sofa" : "Wall");
  if (key === "sofa") enableSofaDrag(marker);
  else marker.addEventListener("click", () => select(key));
  if (key === "sofa") setPosition(marker, state.sofaPosition);
  else {
    const segment = layout.wallSegment;
    const [, bounds] = layout.rooms.find(([room]) => room === segment.room);
    setPosition(marker, [bounds[0], (segment.from + segment.to) / 2]);
  }
  plan.append(marker);
  drawnFloor = state.floor;
  animate(plan, "entering");
}

function parentOf(key) {
  return key === "sofa" ? state.sofaRoom : entities[key].parent;
}

function ancestry(key) {
  const nodes = [key];
  for (let parent = parentOf(key); parent; parent = parentOf(parent)) nodes.unshift(parent);
  return nodes;
}

function renderHierarchy() {
  const focused = hierarchy.contains(document.activeElement) ? document.activeElement.dataset.node : null;
  hierarchy.replaceChildren();
  ancestry(state.selected).forEach((key, index) => {
    if (index > 0) {
      const arrow = element("span", "", "›");
      arrow.setAttribute("aria-hidden", "true");
      hierarchy.append(arrow);
    }
    const button = element("button", "", entities[key].name);
    button.type = "button";
    button.dataset.node = key;
    button.setAttribute("aria-pressed", String(key === state.selected));
    button.addEventListener("click", () => select(key));
    hierarchy.append(button);
    if (key === focused) button.focus({ preventScroll: true });
  });
}

function rdfTerm(key) {
  const { id } = entities[key];
  return id.includes("$") ? `<https://example.org/duplex/${id}>` : `inst:${id}`;
}

function pythonTerm(key) {
  return `INST[${JSON.stringify(entities[key].id)}]`;
}

function relationCode(subject, predicate, object, action = "add") {
  if (state.language === "rdf") return `${rdfTerm(subject)}\n  bot:${predicate}\n  ${rdfTerm(object)} .`;
  return `graph.${action}((\n    ${pythonTerm(subject)},\n    BOT.${predicate},\n    ${pythonTerm(object)},\n))`;
}

function evidenceCode() {
  if (state.language === "rdf") {
    return [
      ["graph:planned {"], [`  ${rdfTerm("wall")} a sg:Wall .`], ["}"],
      ["graph:observed {"], ["  inst:obs_076 sosa:hasFeatureOfInterest", "active"],
      [`    ${rdfTerm("wall")} ;`, "active"], ["    sosa:madeBySensor inst:camera_2 ."], ["}"],
    ];
  }
  return [
    ['planned = dataset.graph(GRAPH["planned"])'], ['observed = dataset.graph(GRAPH["observed"])'],
    [`wall = ${pythonTerm("wall")}`], ['obs = INST["obs_076"]'], [""],
    ["assert (wall, RDF.type, SG.Wall) in planned"],
    ["assert (obs, SOSA.hasFeatureOfInterest, wall) in observed", "active"],
  ];
}

function codeLines(key) {
  if (key === "wall") return evidenceCode();
  if (key === "sofa" && state.move) {
    const { from, to } = state.move;
    return [
      [`# Removed from ${entities[from].name}`], [relationCode(from, "containsElement", key, "remove"), "removed"],
      [""], [`# Added to ${entities[to].name}`], [relationCode(to, "containsElement", key), "added"],
    ];
  }
  const { type } = entities[key];
  const [namespace, className] = type.split(":");
  const declaration = state.language === "rdf"
    ? `${rdfTerm(key)} a ${type} .`
    : `graph.add((\n    ${pythonTerm(key)},\n    RDF.type, ${namespace.toUpperCase()}.${className},\n))`;
  const parent = parentOf(key);
  return parent ? [[declaration], [""], [relationCode(parent, predicates[type], key), "active"]] : [[declaration]];
}

function renderCode() {
  const { selected, language } = state;
  const code = byId("code");
  const parts = document.createDocumentFragment();
  for (const [text, tone] of codeLines(selected)) {
    for (const line of text.split("\n")) {
      const row = element("span", `code-line${tone ? ` ${tone} emphasized` : ""}`);
      if (line.startsWith("#")) row.append(element("span", "token-comment", line));
      else {
        // Capture vocabulary tokens so highlighting preserves the original code text.
        const tokens = line.split(/((?:bot:|sg:|sosa:|BOT\.|SG\.|SOSA\.|RDF\.)[\w]+)/);
        tokens.forEach((token, index) => row.append(index % 2 ? element("span", "token-predicate", token) : token));
      }
      parts.append(row, "\n");
    }
  }
  code.replaceChildren(parts);
  codePage = 0;
  paginateCode();
  const block = byId("code-block");
  block.scrollTo(0, 0);
  block.setAttribute("aria-label", language === "rdf" ? "RDF example" : "Python example");
  byId("code-format").textContent = language === "python" ? "RDFLib excerpt" : selected === "wall" ? "TriG excerpt" : "Turtle excerpt";
  languageButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.language === language)));
}

function nextSofaRoom() {
  return state.sofaRoom === "living" ? "kitchen" : "living";
}

function render() {
  if (drawnFloor !== state.floor) drawFloor();
  const is3D = mode.value === "cutaway";
  canvas.hidden = !is3D;
  plan.hidden = is3D;
  byId("camera-tools").hidden = !is3D;
  document.querySelector(".diagram-legend").hidden = is3D;
  byId("drawing-caption").textContent = is3D ? "Drag to orbit · Click to inspect" : "Schematic plan";
  if (is3D) cutaway.update(state);
  byId("scene-title").textContent = is3D ? "3D cutaway" : "Floor plan";
  const { selected, sofaRoom } = state;
  const entity = entities[selected];
  floorButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.floor === state.floor)));
  plan.querySelectorAll("[data-node]").forEach((button) => {
    const key = button.dataset.node;
    button.setAttribute("aria-pressed", String(key === selected));
    button.classList.toggle("is-container", selected === "sofa" && key === sofaRoom);
  });
  const sofa = plan.querySelector(".sofa");
  if (sofa) setPosition(sofa, state.sofaPosition);
  renderHierarchy();
  renderTree(true);
  plan.parentElement.classList.toggle("site-selected", selected === "site");
  plan.classList.toggle("building-selected", selected === "building");

  byId("inspector-title").textContent = entity.name;
  byId("class-tag").textContent = entity.type;
  byId("global-id").textContent = entity.id;
  const relationship = byId("relationship");
  const parent = parentOf(selected);
  if (parent) relationship.replaceChildren(`${entities[parent].name} → `, element("code", "", `bot:${predicates[entity.type]}`), ` → ${entity.name}`);
  else relationship.textContent = "The site is the top-level spatial zone in this example.";
  byId("inspector-action").hidden = selected !== "sofa";
  byId("evidence-note").hidden = selected !== "wall";
  byId("move").firstChild.textContent = `Move to ${entities[nextSofaRoom()].name.toLowerCase()} `;
  byId("action-note").textContent = state.move ? `The graph now places the sofa in the ${entities[sofaRoom].name.toLowerCase()}.` : "Changes the sofa’s containment triple.";
  renderCode();

  const lesson = lessons[state.step];
  byId("lesson-title").textContent = lesson.title;
  byId("lesson-text").textContent = lesson.text;
  lessonButtons.forEach((button, index) => {
    if (index === state.step) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  const lastStep = state.step === lessons.length - 1;
  byId("next").firstChild.textContent = lastStep ? "Start again " : "Next ";
  byId("next").lastElementChild.textContent = lastStep ? "↺" : "→";
}

function announce(text) {
  byId("status").textContent = text;
}

function animate(node, className) {
  if (!node) return;
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
}

function highlight(key) {
  animate(plan.querySelector(`[data-node="${key}"]`), "highlighting");
}

function select(key) {
  const floor = ancestry(key).find((node) => Object.hasOwn(floorLayouts, node));
  if (floor) state.floor = floor;
  state.selected = key;
  ancestry(key).slice(0, -1).forEach(parent => expanded.add(parent));
  render();
  highlight(key);
  announce(`Inspecting ${entities[key].name}.`);
}

function chooseStep(step) {
  const lesson = lessons[step];
  state.step = step;
  state.floor = lesson.floor;
  select(lesson.node);
  announce(`Step ${step + 1}. ${lesson.title}`);
}

function placeSofa(to, position) {
  if (to !== state.sofaRoom) state.move = { from: state.sofaRoom, to };
  state.sofaRoom = to;
  ancestry("sofa").slice(0, -1).forEach(key => expanded.add(key));
  state.sofaPosition = position;
  render();
  highlight(to);
  announce(`The graph now places the sofa in the ${entities[to].name.toLowerCase()}.`);
}

function keepInPlan(marker, x, y) {
  const xMargin = marker.offsetWidth / plan.clientWidth * 50;
  const yMargin = marker.offsetHeight / plan.clientHeight * 50;
  state.sofaPosition = [Math.max(xMargin, Math.min(100 - xMargin, x)), Math.max(yMargin, Math.min(100 - yMargin, y))];
  setPosition(marker, state.sofaPosition);
}

function commitSofaPosition() {
  const [x, y] = state.sofaPosition;
  const room = floorLayouts.level1.rooms.find(([, [left, top, width, height]]) =>
    x >= left && x < left + width && y >= top && y < top + height);
  if (room) placeSofa(room[0], state.sofaPosition);
}

function enableSofaDrag(marker) {
  const directions = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] };
  let drag;
  let wasDragged = false;

  marker.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, start: state.sofaPosition };
    wasDragged = false;
    marker.setPointerCapture(event.pointerId);
  });
  marker.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!wasDragged && Math.hypot(dx, dy) < 5) return;
    if (!wasDragged) {
      wasDragged = true;
      marker.classList.add("dragging");
      select("sofa");
    }
    keepInPlan(marker, drag.start[0] + dx / plan.clientWidth * 100, drag.start[1] + dy / plan.clientHeight * 100);
  });

  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const start = drag.start;
    drag = null;
    marker.classList.remove("dragging");
    if (!wasDragged) return;
    if (event.type === "pointerup") commitSofaPosition();
    else {
      state.sofaPosition = start;
      setPosition(marker, start);
    }
  }
  marker.addEventListener("pointerup", finishDrag);
  marker.addEventListener("pointercancel", finishDrag);
  marker.addEventListener("lostpointercapture", finishDrag);
  marker.addEventListener("click", (event) => {
    if (wasDragged && event.detail > 0) return;
    select("sofa");
  });
  marker.addEventListener("keydown", (event) => {
    if (!Object.hasOwn(directions, event.key)) return;
    event.preventDefault();
    if (state.selected !== "sofa") select("sofa");
    const [dx, dy] = directions[event.key];
    keepInPlan(marker, state.sofaPosition[0] + dx, state.sofaPosition[1] + dy);
    commitSofaPosition();
  });
}

function resetDemo() {
  state = initialState();
  mode.value = "plan";
  cutaway.reset();
  expanded = new Set(["site", "building"]);
  setView("tree");
  render();
  highlight(state.selected);
  announce("The demo has reset to the site.");
}

floorButtons.forEach((button) => button.addEventListener("click", () => select(button.dataset.floor)));
languageButtons.forEach((button) => button.addEventListener("click", () => {
  state.language = button.dataset.language;
  renderCode();
}));
lessonButtons.forEach((button, index) => button.addEventListener("click", () => chooseStep(index)));
byId("move").addEventListener("click", () => {
  const to = nextSofaRoom();
  placeSofa(to, sofaPositions[to]);
});
byId("replay").addEventListener("click", () => chooseStep(state.step));
byId("reset").addEventListener("click", resetDemo);
byId("next").addEventListener("click", () => {
  if (state.step === lessons.length - 1) resetDemo();
  else chooseStep(state.step + 1);
});
document.querySelectorAll("[data-dialog]").forEach((button) => button.addEventListener("click", () => byId(button.dataset.dialog).showModal()));
window.addEventListener("pageshow", (event) => {
  if (!event.persisted) return;
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  resetDemo();
});

document.querySelectorAll("button[data-view]").forEach(button =>
  button.addEventListener("click", () => setView(button.dataset.view)));
byId("tree-prev").onclick = () => { treePage--; renderTree(); };
byId("tree-next").onclick = () => { treePage++; renderTree(); };
byId("code-prev").onclick = () => { codePage--; paginateCode(); };
byId("code-next").onclick = () => { codePage++; paginateCode(); };
byId("lessons").addEventListener("click", event => {
  if (event.target.closest("[data-step], #next, #replay")) {
    byId("lessons").close();
    setView("plan");
  }
});
new ResizeObserver(() => renderTree(true)).observe(byId("tree-rows"));
new ResizeObserver(paginateCode).observe(byId("code-block"));
const definitions = [...byId("definitions").querySelectorAll("dt")];
const termMenu = byId("glossary-term");
definitions.forEach((term, index) => termMenu.add(new Option(term.textContent, index)));
function showDefinition() {
  definitions.forEach((term, index) => {
    term.hidden = true;
    term.nextElementSibling.hidden = index !== termMenu.selectedIndex;
  });
}
termMenu.onchange = showDefinition;
showDefinition();
byId("sources-section").onchange = event => {
  byId("credits").hidden = event.target.value !== "credits";
  byId("links").hidden = event.target.value !== "links";
};
setView("tree");
render();
