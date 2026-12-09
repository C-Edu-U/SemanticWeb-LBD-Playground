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
    walls: [
      ["living-north", 0,0,57,0, "living"], ["kitchen-north", 57,0,100,0, "kitchen"],
      ["living-west", 0,0,0,64, "living"], ["foyer-west", 0,64,0,100, "foyer"],
      ["kitchen-east", 100,0,100,49, "kitchen"], ["stairs-east", 100,49,100,70, "stairs"],
      ["bath1-east", 100,70,100,100, "bath1"], ["bath1-south", 57,100,100,100, "bath1"],
      ["foyer-south", 0,100,57,100, "foyer"],
      ["living-kitchen", 57,0,57,49, "living","kitchen"], ["living-stairs", 57,49,57,64, "living","stairs"],
      ["living-foyer", 0,64,57,64, "living","foyer"], ["kitchen-stairs", 57,49,100,49, "kitchen","stairs"],
      ["stairs-foyer", 57,64,57,70, "stairs","foyer"], ["stairs-bath1", 57,70,100,70, "stairs","bath1"],
      ["foyer-bath1", 57,70,57,100, "foyer","bath1"],
    ],
  },
  level2: {
    caption: "Upper floor",
    camera: {key: "camera_2", position: [78, 35, 7], feature: "wall"},
    rooms: [
      ["bedroom1", [0, 0, 51, 59], [["bed", 24, 39, 34, 49], ["fixture", 62, 47, 14, 17], ["window", 20, 0, 48, 3]]],
      ["bedroom2", [51, 0, 49, 59], [["bed", 34, 36, 33, 46], ["fixture", 71, 45, 13, 18], ["window", 22, 0, 49, 3]]],
      ["hall", [0, 59, 68, 41], [["steps", 10, 48, 49, 30], ["door", 70, 0, 15, 50]]],
      ["bath2", [68, 59, 32, 41], [["fixture", 60, 18, 29, 52], ["fixture", 25, 62, 22, 22]]],
    ],
    walls: [
      ["bedroom1-north", 0,0,51,0, "bedroom1"], ["bedroom2-north", 51,0,100,0, "bedroom2"],
      ["bedroom1-west", 0,0,0,59, "bedroom1"], ["hall-west", 0,59,0,100, "hall"],
      ["bedroom2-east", 100,0,100,59, "bedroom2"], ["bath2-east", 100,59,100,100, "bath2"],
      ["bath2-south", 68,100,100,100, "bath2"], ["hall-south", 0,100,68,100, "hall"],
      ["bedroom-divider", 51,0,51,38, "bedroom1","bedroom2"], ["wall", 51,38,51,59, "bedroom1","bedroom2"],
      ["bedroom1-hall", 0,59,51,59, "bedroom1","hall"], ["bedroom2-hall", 51,59,68,59, "bedroom2","hall"],
      ["bedroom2-bath2", 68,59,100,59, "bedroom2","bath2"], ["hall-bath2", 68,59,68,100, "hall","bath2"],
    ],
  },
};

const sofaPositions = { living: [34, 42], kitchen: [75, 29] };
// Each shared edge occurs once. Local identifiers denote authored teaching geometry.
const zonePairs = [];
const boundaryPairs = [];
for (const [floor, layout] of Object.entries(floorLayouts)) {
  for (const [key, , , , , room, neighbor] of layout.walls) {
    if (!entities[key]) {
      const side = key.split("-").at(-1);
      const name = neighbor ? entities[room].name + " / " + entities[neighbor].name
        : entities[room].name + " · " + side;
      entities[key] = {name, id: "schematic-" + key, type: "sg:Wall", parent: floor, schematic: true};
    }
    boundaryPairs.push([room, key]);
    if (neighbor) {
      boundaryPairs.push([neighbor, key]);
      if (!zonePairs.some(pair => otherZone(pair, room) === neighbor)) zonePairs.push([room, neighbor]);
    }
  }
}
function isWall(key) { return entities[key]?.type === "sg:Wall"; }
function otherZone(pair, key) {
  if (pair[0] === key) return pair[1];
  if (pair[1] === key) return pair[0];
}
const lessons = [
  {
    floor: "level1", node: "living", name: "Read the hierarchy", term: "RDF triple",
    title: "A room is a node in the graph",
    text: "Select a room and follow the highlighted relationship from the storey to the space. Switch to Python to see how RDFLib expresses the same triple.",
  },
  {
    floor: "level1", node: "sofa", name: "Move an element", term: "Containment",
    title: "What changes when the sofa moves?",
    text: "Drop the sofa in another room or move it with the arrow keys. Follow its new room in the building tree and compare the removed and added triples in the inspector.",
  },
  {
    floor: "level1", node: "living", name: "Link neighboring rooms", term: "Adjacency",
    title: "Can the kitchen be adjacent to the living room?",
    text: "Choose bot:adjacentZone. Preview two neighboring rooms and apply the link. Select the other room to inspect the same triple. Undo removes the teaching link.",
  },
  {
    floor: "level1", node: "sofa", name: "Query and validate", term: "SHACL",
    title: "What happens if the containment triple is missing?",
    text: "Predict how many rooms the SPARQL query will return. Compare the original plan with a copy missing the sofa’s container, then reveal the checked result for each.",
  },
  {
    floor: "level2", node: "wall", name: "Trace the evidence", term: "Named graph",
    title: "Follow a wall to its evidence",
    text: "Find the wall in the planned graph. Follow sg:evidence to obs_076 in the derived graph. In the observed graph, find the camera and the time of its simulated result.",
  },
];

const predicates = {
  "bot:Building": "hasBuilding", "bot:Storey": "hasStorey", "bot:Space": "hasSpace",
  "sg:Furniture": "containsElement", "sg:Wall": "containsElement",
};

const byId = (id) => document.getElementById(id);
const citedObservation = wallObservations.find(obs => obs.evidence);
const observationMenu = byId("observation");
for (const obs of wallObservations) {
  observationMenu.add(new Option(obs.id + " · " + obs.time.slice(11, 16) + " UTC", obs.id));
}
const plan = byId("floor-plan");
const hierarchy = byId("hierarchy");
const floorButtons = document.querySelectorAll("[data-floor]");
const languageButtons = document.querySelectorAll("[data-language]");
const lessonMenu = byId("lesson-menu");
lessons.forEach((lesson, index) => lessonMenu.add(new Option((index + 1) + ". " + lesson.name, index)));

function initialState() {
  return { floor: "level1", selected: "site", step: 0, language: "rdf", sofaRoom: entities.sofa.parent, sofaPosition: sofaPositions.living, move: null, preview: null, history: [], zoneLinks: [] };
}

let state = initialState();
let drawnFloor;
let expanded = new Set(["site", "building"]);
let treeRevealPending = false;
let codePage = 0;
const canvas = byId("cutaway");
const mode = byId("scene-mode");
const cutaway = createCutaway(canvas, floorLayouts, select, sceneMarker, updateCaption);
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

const treeIcons = {
  "bot:Site": "site", "bot:Building": "building", "bot:Storey": "storey", "bot:Space": "entry",
  "sg:Wall": "wall", "sg:Furniture": "sofa", "sosa:Sensor": "camera",
  living: "living", kitchen: "kitchen", stairs: "stairs", foyer: "entry", hall: "hall",
  bedroom1: "bedroom", bedroom2: "bedroom", bath1: "bath", bath2: "bath",
};

function treeIcon(key) {
  const name = key.startsWith("walls-") ? "walls" : treeIcons[key] || treeIcons[entities[key].type];
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "tree-icon");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const use = document.createElementNS(ns, "use");
  use.setAttribute("href", "#icon-" + name);
  svg.append(use);
  return svg;
}

function revealTreeSelection() {
  const rows = byId("tree-rows");
  treeRevealPending = !rows.clientHeight;
  if (treeRevealPending) return;
  const selected = rows.querySelector(".selected");
  if (!selected) return;
  const viewport = rows.getBoundingClientRect();
  const row = selected.getBoundingClientRect();
  if (row.top < viewport.top) rows.scrollTop += row.top - viewport.top;
  else if (row.bottom > viewport.bottom) rows.scrollTop += row.bottom - viewport.bottom;
}

function renderTree() {
  const rows = byId("tree-rows");
  const focused = rows.contains(document.activeElement) ? document.activeElement.dataset : null;
  const visible = [];
  function visit(key, depth) {
    const children = key.startsWith("walls-")
      ? floorLayouts[key.slice(6)].walls.map(([wall]) => wall)
      : Object.keys(entities).filter(child => !isWall(child) && parentOf(child) === key);
    if (floorLayouts[key]) children.push("walls-" + key);
    visible.push({ key, depth, hasChildren: children.length > 0 });
    if (expanded.has(key)) children.forEach(child => visit(child, depth + 1));
  }
  visit("site", 0);
  const fragment = document.createDocumentFragment();
  for (const { key, depth, hasChildren } of visible) {
    const row = element("div", "tree-row");
    row.style.setProperty("--depth", depth);
    row.classList.toggle("selected", key === state.selected);
    row.classList.toggle("preview-source", linkedHighlights().includes(key));
    const group = key.startsWith("walls-");
    const label = group ? "Walls (" + floorLayouts[key.slice(6)].walls.length + ")" : entities[key].name;
    if (hasChildren) {
      const toggle = element("button", "tree-toggle", expanded.has(key) ? "▾" : "▸");
      toggle.dataset.branch = key;
      toggle.setAttribute("aria-label", group ? label + ", " + entities[key.slice(6)].name : "Toggle children of " + label);
      toggle.setAttribute("aria-expanded", String(expanded.has(key)));
      toggle.onclick = () => {
        if (expanded.has(key)) expanded.delete(key);
        else expanded.add(key);
        renderTree();
      };
      if (group) {
        toggle.classList.add("tree-group");
        toggle.append(treeIcon(key), label);
      }
      row.append(toggle);
    } else row.append(element("span", "tree-spacer"));
    fragment.append(row);
    if (group) continue;
    const button = element("button", "tree-name");
    button.append(treeIcon(key), label);
    button.title = label;
    button.dataset.node = key;
    button.setAttribute("aria-pressed", String(state.selected === key));
    button.onclick = () => select(key);
    row.append(button);
  }
  rows.replaceChildren(fragment);
  if (focused?.node) rows.querySelector('[data-node="' + focused.node + '"]')?.focus({preventScroll: true});
  if (focused?.branch) rows.querySelector('[data-branch="' + focused.branch + '"]')?.focus({preventScroll: true});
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

function sceneMarker(key) {
  const camera = key === "camera_2";
  const button = element("button", camera ? "scene-marker sensor-marker" : "scene-marker wall-dot");
  button.type = "button";
  button.dataset.node = key;
  button.setAttribute("aria-label", camera ? "Camera 2, schematic position" : "Wall: " + entities[key].name);
  return button;
}

function updateCaption(wall) {
  const key = wall || state.selected;
  byId("drawing-caption").textContent = isWall(key) ? "Wall · " + entities[key].name
    : key === "camera_2" ? "Camera 2 · Schematic position"
    : mode.value === "cutaway" ? "Drag to orbit · Click to inspect" : "Schematic plan";
}

function planMarker(key) {
  const button = sceneMarker(key);
  button.onclick = event => {
    const hit = event.detail ? closestPlanDot(event) : button;
    if (hit !== button) hit.focus({preventScroll: true});
    select(hit.dataset.node);
  };
  button.onfocus = () => updateCaption(key);
  button.onblur = () => updateCaption();
  return button;
}

function drawPlanWall([key, x, y, endX, endY]) {
  const line = element("div", "wall-line");
  place(line, [x, y, endX - x, endY - y]);
  line.append(planMarker(key));
  plan.append(line);
}

function drawPlanCamera(layout) {
  const {key, position, feature} = layout.camera;
  const [,x,y,endX,endY] = layout.walls.find(([id]) => id === feature);
  const ns = "http://www.w3.org/2000/svg";
  const overlay = document.createElementNS(ns, "svg");
  overlay.setAttribute("class", "observation-line");
  overlay.setAttribute("aria-hidden", "true");
  overlay.setAttribute("viewBox", "0 0 100 100");
  overlay.setAttribute("preserveAspectRatio", "none");
  const line = document.createElementNS(ns, "line");
  line.setAttribute("x1", position[0]);
  line.setAttribute("y1", position[1]);
  line.setAttribute("x2", (x + endX) / 2);
  line.setAttribute("y2", (y + endY) / 2);
  overlay.append(line);
  const marker = planMarker(key);
  setPosition(marker, position);
  plan.append(overlay, marker);
}

// On a compact plan, adjacent dots can share part of their touch targets.
function closestPlanDot(event) {
  let closest = event.target;
  let distance = Infinity;
  for (const dot of plan.querySelectorAll(".scene-marker")) {
    const rect = dot.getBoundingClientRect();
    const dx = event.clientX - rect.left - rect.width / 2;
    const dy = event.clientY - rect.top - rect.height / 2;
    const d = Math.hypot(dx, dy);
    if (Math.abs(dx) <= rect.width / 2 && Math.abs(dy) <= rect.height / 2 && d < distance) {
      closest = dot;
      distance = d;
    }
  }
  return closest;
}

function pointAtPlanDot(dot) {
  const previous = plan.querySelector(".scene-marker.pointed");
  if (previous === dot) return;
  previous?.classList.remove("pointed");
  dot?.classList.add("pointed");
  updateCaption(dot?.dataset.node);
}
plan.addEventListener("pointermove", event =>
  pointAtPlanDot(event.target.matches(".scene-marker") ? closestPlanDot(event) : null));
plan.addEventListener("pointerleave", () => pointAtPlanDot(null));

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

  layout.walls.forEach(drawPlanWall);
  if (layout.camera) drawPlanCamera(layout);
  if (state.floor === "level1") {
    const marker = element("button", "object-marker sofa");
    marker.type = "button";
    marker.dataset.node = "sofa";
    const icon = element("span", "sofa-icon");
    icon.setAttribute("aria-hidden", "true");
    marker.append(icon, "Sofa");
    enableSofaDrag(marker);
    setPosition(marker, state.sofaPosition);
    plan.append(marker);
  }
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
  const obs = state.observation || citedObservation;
  const wall = rdfTerm("wall");
  if (state.language === "rdf") {
    const lines = [["graph:observed {"], ["  inst:camera_2 a sosa:Sensor ."],
      [`  inst:${obs.id} a sosa:Observation ;`], ["    sosa:madeBySensor inst:camera_2 ;", "active"],
      [`    sosa:hasFeatureOfInterest ${wall} ;`, "active"],
      [`    sosa:resultTime "${obs.time}"^^xsd:dateTime .`], ["}"]];
    if (obs.evidence) {
      const derived = [["graph:derived {"], [`  ${wall} sg:evidence inst:${obs.id} ;`, "active"], ["    sg:status sg:Confirmed ."], ["}"]];
      if (state.selected === "wall") lines.unshift(...derived);
      else lines.push(...derived);
    }
    if (state.selected === "wall") lines.unshift(["graph:planned {"], [`  ${wall} a sg:Wall .`], ["}"]);
    return lines;
  }
  const lines = [
    ['observed = dataset.graph(GRAPH["observed"])'],
    [`wall = ${pythonTerm("wall")}`], [`obs = INST["${obs.id}"]`],
    ['assert (obs, SOSA.madeBySensor, INST["camera_2"]) in observed', "active"],
    ["assert (obs, SOSA.hasFeatureOfInterest, wall) in observed", "active"],
    ["time = observed.value(obs, SOSA.resultTime)"],
  ];
  if (obs.evidence) lines.push(['assert (wall, SG.evidence, obs) in dataset.graph(GRAPH["derived"])']);
  return lines;
}

function codeLines(key) {
  if (key === "camera_2") return evidenceCode();
  if (isWall(key) && state.wallFact) {
    const [source, predicate, target, graph] = state.wallFact;
    const triple = [source, predicate, target];
    const term = key => entities[key] ? rdfTerm(key) : key;
    const py = key => entities[key] ? pythonTerm(key) : key.replace(/^(\w+):(.+)$/, (_, ns, local) => ns.toUpperCase() + '["' + local + '"]');
    return state.language === "rdf"
      ? [["graph:" + graph + " {"], ["  " + triple.map(term).join(" ") + " .", "active"], ["}"]]
      : [['graph = dataset.graph(GRAPH["' + graph + '"])'], ["assert (" + triple.map(py).join(", ") + ") in graph", "active"]];
  }
  const change = state.preview || state.move;
  if (key === "sofa" && change) {
    const { from, to } = change;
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
  const lines = key === "wall" ? evidenceCode() : [[declaration]];
  if (state.preview?.zone) lines.push(["# Proposed schematic adjacency"], [relationCode(state.preview.from, adjacencyPredicate(state.preview.to), state.preview.to), "added"]);
  for (const pair of state.zoneLinks.filter(pair => otherZone(pair, key))) {
    lines.push(["# Applied schematic adjacency"], [relationCode(pair[0], adjacencyPredicate(pair[1]), pair[1]), "active"]);
  }
  if (parent) lines.push([""], [relationCode(parent, predicates[type], key), "active"]);
  return lines;
}

function linkedHighlights() {
  if (state.preview) return [state.preview.to];
  if (state.observation) return [state.selected === "wall" ? "camera_2" : "wall"];
  if (state.wallFact) return [state.wallFact[0], state.wallFact[2]];
  return state.zoneLinks.map(pair => otherZone(pair, state.selected)).filter(Boolean);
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
  byId("code-format").textContent = language === "python" ? "RDFLib excerpt" : selected === "wall" || state.observation || state.wallFact ? "TriG excerpt" : "Turtle excerpt";
  languageButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.language === language)));
}

function nextSofaRoom() {
  return state.sofaRoom === "living" ? "kitchen" : "living";
}

function render() {
  if (drawnFloor !== state.floor) drawFloor();
  const is3D = mode.value === "cutaway";
  byId("cutaway-stage").hidden = !is3D;
  plan.hidden = is3D;
  plan.classList.toggle("show-observation", Boolean(state.observation));
  byId("camera-tools").hidden = !is3D;
  document.querySelector(".diagram-legend").hidden = is3D;
  updateCaption();
  if (is3D) cutaway.update(state, linkedHighlights());
  byId("scene-title").textContent = is3D ? "3D cutaway" : "Floor plan";
  const { selected, sofaRoom } = state;
  const entity = entities[selected];
  floorButtons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.floor === state.floor)));
  plan.querySelectorAll("[data-node]").forEach((button) => {
    const key = button.dataset.node;
    button.setAttribute("aria-pressed", String(key === selected));
    button.classList.toggle("is-container", selected === "sofa" && key === sofaRoom);
    button.classList.toggle("preview-source", linkedHighlights().includes(key));
  });
  const sofa = plan.querySelector(".sofa");
  if (sofa) setPosition(sofa, state.sofaPosition);
  renderHierarchy();
  renderTree();
  plan.parentElement.classList.toggle("site-selected", selected === "site");
  plan.classList.toggle("building-selected", selected === "building");

  byId("inspector-title").textContent = entity.name;
  byId("class-tag").textContent = entity.type;
  byId("global-id").textContent = entity.id;
  const cameraSelected = selected === "camera_2";
  byId("id-label").textContent = cameraSelected ? "Sensor ID" : entity.schematic ? "Schematic ID" : "IFC GlobalId";
  const relationship = byId("relationship");
  const parent = parentOf(selected);
  if (cameraSelected) relationship.textContent = "Watches Level 2 · Schematic position";
  else if (parent) relationship.replaceChildren(`${entities[parent].name} → `, element("code", "", `bot:${predicates[entity.type]}`), ` → ${entity.name}`);
  else relationship.textContent = "The site is the top-level spatial zone in this example.";
  if (isWall(selected) && state.wallFact) {
    const [from, predicate, to] = state.wallFact;
    relationship.replaceChildren(wallLabel(from) + " → ", element("code", "", predicate), " → " + wallLabel(to));
  }
  byId("inspector-action").hidden = selected !== "sofa" && !state.preview && !state.history.length;
  byId("move").hidden = selected !== "sofa" || Boolean(state.preview);
  byId("apply-edit").hidden = !state.preview;
  byId("cancel-edit").hidden = !state.preview;
  byId("undo-edit").hidden = Boolean(state.preview) || !state.history.length;
  byId("undo-edit").textContent = state.history.at(-1)?.zone ? "Undo zone link" : "Undo move";
  byId("evidence-note").hidden = selected !== "wall";
  byId("sensor-observations").hidden = !cameraSelected;
  if (cameraSelected) {
    observationMenu.value = state.observation.id;
    byId("observation-result").textContent = state.observation.evidence
      ? "Cited as evidence for the wall’s Confirmed status." : "Simulated detection of the interior wall.";
  }
  byId("move").firstChild.textContent = `Move to ${entities[nextSofaRoom()].name.toLowerCase()} `;
  byId("action-note").textContent = state.move ? `The graph now places the sofa in the ${entities[sofaRoom].name.toLowerCase()}.` : "Changes the sofa’s containment triple.";
  byId("action-note").hidden = selected !== "sofa" && !state.preview;
  if (state.preview) {
    byId("action-note").textContent = "Preview: " + entities[state.preview.from].name + " → " + entities[state.preview.to].name;
    relationship.replaceChildren("Proposed: " + entities[state.preview.to].name + " → ", element("code", "", "bot:containsElement"), " → Sofa");
    if (state.preview.zone) {
      const arrow = isWall(state.preview.to) ? " → " : " ↔ ";
      relationship.replaceChildren(entities[state.preview.from].name + arrow, element("code", "", "bot:" + adjacencyPredicate(state.preview.to)), arrow + entities[state.preview.to].name);
      byId("action-note").textContent = "Proposed link in this teaching scenario.";
    }
  }
  renderCode();

  const lesson = lessons[state.step];
  byId("lesson-title").textContent = lesson.title;
  byId("lesson-text").textContent = lesson.text;
  lessonMenu.value = String(state.step);
  byId("lesson-term").textContent = "Define " + lesson.term;
  byId("replay").textContent = lesson.term === "SHACL" ? "Try examples" : "Try in workspace";
  const lastStep = state.step === lessons.length - 1;
  byId("next").firstChild.textContent = lastStep ? "Finish " : "Next ";
  byId("next").lastElementChild.textContent = lastStep ? "✓" : "→";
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

function select(key, observation = null) {
  state.observation = key === "camera_2" ? observation || citedObservation : observation;
  state.wallFact = null;
  state.preview = null;
  const floor = ancestry(key).find((node) => Object.hasOwn(floorLayouts, node));
  if (floor) state.floor = floor;
  state.selected = key;
  ancestry(key).slice(0, -1).forEach(parent => expanded.add(parent));
  if (isWall(key)) expanded.add("walls-" + floor);
  render();
  revealTreeSelection();
  highlight(key);
  announce(`Inspecting ${entities[key].name}.`);
}

observationMenu.onchange = () => select("camera_2", wallObservations.find(obs => obs.id === observationMenu.value));
function followObservation(key) {
  select(key, state.observation || citedObservation);
  setView("plan");
  const drawing = mode.value === "cutaway" ? byId("cutaway-stage") : plan;
  drawing.querySelector(`[data-node="${key}"]`)?.focus({preventScroll: true});
}
byId("show-camera").onclick = () => followObservation("camera_2");
byId("show-wall").onclick = () => followObservation("wall");

function chooseStep(step) {
  const lesson = lessons[step];
  state.step = step;
  state.floor = lesson.floor;
  select(lesson.node);
  announce(`Step ${step + 1}. ${lesson.title}`);
}

function placeSofa(to, position, previousPosition = state.sofaPosition) {
  state.preview = null;
  if (to !== state.sofaRoom) {
    state.history.push({room: state.sofaRoom, position: previousPosition, move: state.move});
    state.move = { from: state.sofaRoom, to };
  }
  state.sofaRoom = to;
  ancestry("sofa").slice(0, -1).forEach(key => expanded.add(key));
  state.sofaPosition = position;
  render();
  revealTreeSelection();
  highlight(to);
  announce(`The graph now places the sofa in the ${entities[to].name.toLowerCase()}.`);
}

function keepInPlan(marker, x, y) {
  const xMargin = marker.offsetWidth / plan.clientWidth * 50;
  const yMargin = marker.offsetHeight / plan.clientHeight * 50;
  state.sofaPosition = [Math.max(xMargin, Math.min(100 - xMargin, x)), Math.max(yMargin, Math.min(100 - yMargin, y))];
  setPosition(marker, state.sofaPosition);
}

function commitSofaPosition(previousPosition) {
  const [x, y] = state.sofaPosition;
  const room = floorLayouts.level1.rooms.find(([, [left, top, width, height]]) =>
    x >= left && x < left + width && y >= top && y < top + height);
  if (room) placeSofa(room[0], state.sofaPosition, previousPosition);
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
    if (event.type === "pointerup") commitSofaPosition(start);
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
    const previousPosition = state.sofaPosition;
    keepInPlan(marker, state.sofaPosition[0] + dx, state.sofaPosition[1] + dy);
    commitSofaPosition(previousPosition);
  });
}

function resetDemo() {
  state = initialState();
  mode.value = "cutaway";
  cutaway.reset();
  expanded = new Set(["site", "building"]);
  setView("plan");
  render();
  revealTreeSelection();
  highlight(state.selected);
  announce("The demo has reset to the site.");
}

floorButtons.forEach((button) => button.addEventListener("click", () => select(button.dataset.floor)));
languageButtons.forEach((button) => button.addEventListener("click", () => {
  state.language = button.dataset.language;
  renderCode();
}));
lessonMenu.onchange = () => chooseStep(Number(lessonMenu.value));
byId("move").addEventListener("click", () => {
  const to = nextSofaRoom();
  placeSofa(to, sofaPositions[to]);
});

const editor = byId("relationship-editor");
const sourceMenu = byId("edit-source");
const targetMenu = byId("edit-target");
const predicateMenu = byId("edit-predicate");
function editingZones() { return predicateMenu.value === "bot:adjacentZone"; }
function editingBoundary() { return predicateMenu.value === "bot:adjacentElement"; }
function adjacencyPredicate(target) { return isWall(target) ? "adjacentElement" : "adjacentZone"; }

// Recorded triples for the wall in the planned, observed and derived named graphs.
const wallFacts = [
  ["level2", "bot:containsElement", "wall", "planned"],
  ["level1", "bot:containsElement", "living-foyer", "planned"],
  ["living", "bot:adjacentElement", "living-foyer", "planned"],
  ["foyer", "bot:adjacentElement", "living-foyer", "planned"],
  ["wall", "sg:evidence", "inst:" + citedObservation.id, "derived"],
  ["wall", "sg:status", "sg:Confirmed", "derived"],
  ...wallObservations.flatMap(obs => [
    ["inst:" + obs.id, "sosa:hasFeatureOfInterest", "wall", "observed"],
    ["inst:" + obs.id, "sosa:madeBySensor", "camera_2", "observed"],
  ]),
];
function wallLabel(key) { return entities[key]?.name || key; }
function selectedWallFact() {
  return wallFacts.find(([from, predicate, to]) => from === sourceMenu.value && predicate === predicateMenu.value && to === targetMenu.value);
}
function hierarchyTargets() {
  return Object.keys(entities).filter(key => "bot:" + predicates[entities[key].type] === predicateMenu.value && entities[key].type.startsWith("bot:"));
}

function eligiblePairs(predicate) {
  const pairs = relationshipPairs(predicate);
  return isWall(state.selected) || state.selected === "camera_2" ? pairs.filter(pair => pair.includes(state.selected)) : pairs;
}

function relationshipPairs(predicate) {
  if (predicate === "bot:adjacentZone" || predicate === "bot:adjacentElement") {
    const pairs = predicate === "bot:adjacentZone"
      ? zonePairs.flatMap(([a, b]) => [[a, b], [b, a]])
      : boundaryPairs;
    return pairs.filter(([from, to]) => !state.zoneLinks.some(pair => otherZone(pair, from) === to));
  }

  const pairs = wallFacts.filter(fact => fact[1] === predicate).map(([from,,to]) => [from, to]);
  if (predicate === "bot:containsElement") {
    for (const [key, entity] of Object.entries(entities)) {
      if (entity.schematic) pairs.push([entity.parent, key]);
    }
    for (const [room] of floorLayouts.level1.rooms) {
      if (room !== state.sofaRoom) pairs.push([room, "sofa"]);
    }
  } else {
    for (const [key, entity] of Object.entries(entities)) {
      if (entity.type.startsWith("bot:") && "bot:" + predicates[entity.type] === predicate)
        pairs.push([parentOf(key), key]);
    }
  }
  return pairs;
}

function fillOptions(menu, keys, preferred) {
  menu.replaceChildren();
  for (const key of new Set(keys)) {
    const label = [wallLabel(key), entities[key]?.number].filter(Boolean).join(" · ");
    menu.add(new Option(label, key));
  }
  if (keys.includes(preferred)) menu.value = preferred;
}

function populateTargets(pairs, preferred) {
  const targets = pairs.filter(([source]) => source === sourceMenu.value).map(([,target]) => target);
  fillOptions(targetMenu, targets, preferred);
}

function populateEditor() {
  const pairs = eligiblePairs(predicateMenu.value);
  const preferred = pairs.find(([from]) => from === state.selected)
    || pairs.find(([,to]) => to === state.selected)
    || pairs.find(([from]) => entities[from]?.parent === state.floor)
    || pairs[0];
  fillOptions(sourceMenu, pairs.map(([from]) => from), preferred?.[0]);
  populateTargets(pairs, preferred?.[1]);
}

function validateEdit() {
  const valid = eligiblePairs(predicateMenu.value).some(([from, to]) =>
    from === sourceMenu.value && to === targetMenu.value);
  const recorded = Boolean(hierarchyTargets().length || selectedWallFact());
  const schematicContainment = predicateMenu.value === "bot:containsElement" && entities[targetMenu.value]?.schematic;
  byId("preview-edit").disabled = !valid;
  byId("preview-edit").textContent = recorded ? "Inspect source link" : schematicContainment ? "Inspect schematic link" : "Preview change";
  let feedback = "Preview the containment change before applying it.";
  if (!valid) feedback = "Choose an available relationship.";
  else if (recorded) feedback = "This relationship is recorded in the Duplex dataset.";
  else if (schematicContainment) feedback = "This storey contains the wall in the teaching plan.";
  else if (editingBoundary()) feedback = "Preview a teaching link from the room to its boundary wall in the schematic.";
  else if (editingZones()) feedback = "These rooms share a boundary in the schematic. Preview a two-way adjacency link for this session.";
  byId("edit-feedback").textContent = feedback;
  return valid;
}

byId("edit-relationship").onclick = () => {
  const preferred = isWall(state.selected) ? "bot:adjacentElement" : "bot:adjacentZone";
  const options = [...predicateMenu.options];
  for (const option of options) {
    option.hidden = option.disabled = !eligiblePairs(option.value).length;
  }
  const available = options.filter(option => !option.disabled);
  predicateMenu.value = available.find(option => option.value === preferred)?.value || available[0].value;
  populateEditor();
  validateEdit();
  editor.showModal();
};
editor.addEventListener("change", event => {
  if (event.target === predicateMenu) populateEditor();
  if (event.target === sourceMenu) populateTargets(eligiblePairs(predicateMenu.value), targetMenu.value);
  validateEdit();
});
byId("preview-edit").onclick = () => {
  if (!validateEdit()) return;
  editor.close();
  const fact = selectedWallFact();
  if (fact) {
    const observation = wallObservations.find(obs => fact.includes("inst:" + obs.id));
    select(isWall(fact[0]) ? fact[0] : fact[2], observation);
    state.wallFact = fact;
    setView("inspect");
    render();
    byId("code-block").focus();
    return;
  }
  if (hierarchyTargets().length || (predicateMenu.value === "bot:containsElement" && isWall(targetMenu.value))) {
    select(targetMenu.value);
    setView("inspect");
    byId("code-block").focus();
    return;
  }
  if (editingZones() || editingBoundary()) {
    select(sourceMenu.value);
    state.preview = {zone: true, from: sourceMenu.value, to: targetMenu.value};
  } else {
    select("sofa");
    state.preview = {from: state.sofaRoom, to: sourceMenu.value};
  }
  setView("inspect");
  render();
  byId("apply-edit").focus();
  announce("Preview ready. Apply or cancel the proposed relationship.");
};
byId("cancel-edit").onclick = () => {
  state.preview = null;
  render();
  byId("code-block").focus();
  announce("Preview canceled.");
};
byId("apply-edit").onclick = () => {
  if (!state.preview) return;
  if (state.preview.zone) {
    const pair = [state.preview.from, state.preview.to];
    state.zoneLinks.push(pair);
    state.history.push({zone: pair});
    state.preview = null;
    render();
    byId("undo-edit").focus();
    announce(entities[pair[0]].name + " is now linked to " + entities[pair[1]].name + ".");
    return;
  }
  const to = state.preview.to;
  const [, [x, y, width, height]] = floorLayouts.level1.rooms.find(([key]) => key === to);
  placeSofa(to, sofaPositions[to] || [x + width / 2, y + height / 2]);
  byId("undo-edit").focus();
};
byId("undo-edit").onclick = () => {
  const previous = state.history.pop();
  if (!previous) return;
  if (previous.zone) {
    state.zoneLinks = state.zoneLinks.filter(pair => pair !== previous.zone);
    select(previous.zone[0]);
    byId("code-block").focus();
    announce("Adjacency link removed.");
    return;
  }
  state.move = previous.move;
  state.sofaRoom = previous.room;
  state.sofaPosition = previous.position;
  select("sofa");
  highlight(previous.room);
  byId(state.history.length ? "undo-edit" : "move").focus();
  announce("Move undone. The sofa is in the " + entities[previous.room].name.toLowerCase() + ".");
};
byId("replay").addEventListener("click", () => {
  const lesson = lessons[state.step];
  if (lesson.term === "Containment") mode.value = "plan";
  chooseStep(state.step);
  if (lesson.term === "SHACL") {
    byId("query-case").value = "planned";
    resetQuery();
    byId("query-lab").showModal();
    return;
  }
  byId("lessons").close();
  setView(lesson.node === "wall" ? "inspect" : "plan");
  if (lesson.term === "Adjacency") byId("edit-relationship").click();
});
function resetQuery() {
  byId("query-pattern").textContent = containmentLesson.query;
  byId("query-result").textContent = "Preset results checked with RDFLib and pySHACL.";
}
byId("query-case").onchange = resetQuery;
byId("reveal-query").onclick = () => {
  const result = containmentLesson.cases[byId("query-case").value];
  const rows = result.rooms.map(key => entities[key].name).join(", ") || "0 rows";
  const message = result.conforms ? "passes for the sofa." : "fails. " + result.messages.join(" ");
  byId("query-result").textContent = "SPARQL → " + rows + ". SHACL ElementShape → " + message;
};
byId("reset").addEventListener("click", resetDemo);
byId("next").addEventListener("click", () => {
  if (state.step === lessons.length - 1) {
    byId("lessons").close();
    state.step = 0;
    render();
    announce("Walkthrough complete.");
  }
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
byId("code-prev").onclick = () => { codePage--; paginateCode(); };
byId("code-next").onclick = () => { codePage++; paginateCode(); };
new ResizeObserver(() => {
  if (treeRevealPending) revealTreeSelection();
}).observe(byId("tree-rows"));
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
function openDefinition(term) {
  termMenu.selectedIndex = definitions.findIndex(node => node.textContent === term);
  showDefinition();
  byId("glossary").showModal();
}
byId("lesson-term").onclick = () => openDefinition(lessons[state.step].term);
byId("class-tag").onclick = () => openDefinition(entities[state.selected].type);
showDefinition();
byId("sources-section").onchange = event => {
  for (const section of ["credits", "links", "standards"]) byId(section).hidden = event.target.value !== section;
};
setView("plan");
render();
