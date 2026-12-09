"""Rebuild the single-file browser fixture with Python and RDFLib."""
import json
from hashlib import sha256
from pathlib import Path

from pyshacl import validate
from rdflib import Dataset, Graph, Literal, Namespace, RDF, RDFS, SH, XSD

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT.parent / "SiteGraphProject/build/sitegraph.trig"
BOT = Namespace("https://w3id.org/bot#")
SG = Namespace("https://example.org/sitegraph#")
INST = Namespace("https://example.org/duplex/")
SOSA = Namespace("http://www.w3.org/ns/sosa/")
GRAPH = Namespace("https://example.org/graph/")

# Stable selection keys and short display labels for the Unit A teaching model.
OBJECTS = {
    "site": ("Site", "1xS3BCk291UvhgP2a6eflN"),
    "building": ("Building", "1xS3BCk291UvhgP2a6eflK"),
    "level1": ("Level 1", "1xS3BCk291UvhgP2dvNMKI"),
    "level2": ("Level 2", "1xS3BCk291UvhgP2dvNMQJ"),
    "living": ("Living room", "0BTBFw6f90Nfh9rP1dlXr2"),
    "kitchen": ("Kitchen", "0BTBFw6f90Nfh9rP1dlXr$"),
    "foyer": ("Foyer", "0BTBFw6f90Nfh9rP1dlXrr"),
    "bath1": ("Bathroom", "0BTBFw6f90Nfh9rP1dlXru"),
    "stairs": ("Stair", "10mjSDZJj9gPS2PrQaxa3z"),
    "bedroom1": ("Bedroom 1", "0BTBFw6f90Nfh9rP1dlXrc"),
    "bedroom2": ("Bedroom 2", "0BTBFw6f90Nfh9rP1dlXrb"),
    "hall": ("Hallway", "0BTBFw6f90Nfh9rP1dlXri"),
    "bath2": ("Bathroom", "0BTBFw6f90Nfh9rP1dlXre"),
    "sofa": ("Sofa", "2OBrcmyk58NupXoVOHUtOy"),
    "wall": ("Interior wall", "3Y4YRln2r91vflHcHE5IVI"),
    "living-foyer": ("Living room / Foyer", "2O2Fr$t4X7Zf8NOew3FKGS"),
}
PARENTS = {
    BOT.Building: BOT.hasBuilding, BOT.Storey: BOT.hasStorey,
    BOT.Space: BOT.hasSpace, SG.Furniture: BOT.containsElement,
    SG.Wall: BOT.containsElement,
}


def export():
    dataset = Dataset()
    dataset.parse(SOURCE, format="trig")
    planned = dataset.graph(GRAPH.planned)
    by_uri = {INST[identifier]: key for key, (_, identifier) in OBJECTS.items()}
    entities = {}
    for uri, key in by_uri.items():
        name, identifier = OBJECTS[key]
        types = set(planned.objects(uri, RDF.type)) & ({BOT.Site} | PARENTS.keys())
        if len(types) != 1 or str(planned.value(uri, SG.globalId)) != identifier:
            raise ValueError(f"Unexpected identity or class for {key}")
        kind = types.pop()
        entry = {"name": name, "id": identifier, "type": planned.namespace_manager.qname(kind)}
        if kind in PARENTS:
            parents = list(planned.subjects(PARENTS[kind], uri))
            if len(parents) != 1 or parents[0] not in by_uri:
                raise ValueError(f"Missing or ambiguous teaching parent for {key}")
            entry["parent"] = by_uri[parents[0]]
        if kind == BOT.Space:
            entry["number"] = str(planned.value(uri, RDFS.label)).split()[0]
        entities[key] = entry

    partition = INST[OBJECTS["living-foyer"][1]]
    for room in ("living", "foyer"):
        if (INST[OBJECTS[room][1]], BOT.adjacentElement, partition) not in planned:
            raise ValueError(f"Missing recorded partition adjacency for {room}")

    observed = dataset.graph(GRAPH.observed)
    derived = dataset.graph(GRAPH.derived)
    camera = INST.camera_2
    wall = INST[OBJECTS["wall"][1]]
    if (camera, RDF.type, SOSA.Sensor) not in observed or (wall, SG.status, SG.Confirmed) not in derived:
        raise ValueError("Missing camera or wall status for the observation lesson")
    # The floor groups the sensor in the UI. Its mounting coordinates are schematic.
    entities["camera_2"] = {"name": "Camera 2", "id": "camera_2", "type": "sosa:Sensor", "parent": "level2"}
    observations = []
    for obs in sorted(observed.subjects(SOSA.hasFeatureOfInterest, wall)):
        if (obs, SOSA.madeBySensor, camera) not in observed:
            continue
        time = observed.value(obs, SOSA.resultTime, any=False)
        if (obs, RDF.type, SOSA.Observation) not in observed or (obs, SG.simulated, Literal(True)) not in observed:
            raise ValueError(f"Unexpected wall observation: {obs}")
        if not isinstance(time, Literal) or time.datatype != XSD.dateTime:
            raise ValueError(f"Missing observation timestamp: {obs}")
        observations.append({
            "id": str(obs).removeprefix(str(INST)),
            "time": str(time),
            "evidence": (wall, SG.evidence, obs) in derived,
        })
    if not observations or sum(item["evidence"] for item in observations) != 1:
        raise ValueError("Expected a cited observation for the interior wall")

    # Check two fixed teaching cases against the actual SiteGraph shapes.
    sofa = INST[OBJECTS["sofa"][1]]
    query = f"SELECT ?room WHERE {{\n  ?room bot:containsElement\n    inst:{OBJECTS['sofa'][1]} .\n}}"
    example = planned + dataset.graph(Namespace("https://example.org/graph/").ontology)
    shapes = Graph().parse(ROOT.parent / "SiteGraphProject/src/sitegraph/shapes.ttl")
    cases = {}
    for name in ("planned", "missing"):
        if name == "missing":
            example.remove((None, BOT.containsElement, sofa))
        rows = [by_uri[row.room] for row in example.query(query, initNs={"bot": BOT, "inst": INST})]
        conforms, report, _ = validate(
            example, shacl_graph=shapes, focus_nodes=[sofa],
            use_shapes=["https://example.org/sitegraph/shapes#ElementShape"],
        )
        messages = sorted(set(map(str, report.objects(None, SH.resultMessage))))
        if conforms != (name == "planned") or rows != (["living"] if name == "planned" else []):
            raise ValueError(f"Unexpected lesson result for {name}: {messages}")
        cases[name] = {"rooms": rows, "conforms": conforms, "messages": messages}

    checksum = sha256(SOURCE.read_bytes()).hexdigest()
    header = f"// Generated by export_fixture.py from sitegraph.trig (SHA-256 {checksum})."
    content = json.dumps(entities, indent=2, ensure_ascii=False)
    lesson = json.dumps({"query": query, "cases": cases}, indent=2)
    (ROOT / "duplex-data.js").write_text(
        f"{header}\nconst entities = {content};\nconst containmentLesson = {lesson};\n"
        f"const wallObservations = {json.dumps(observations, indent=2)};\n", encoding="utf-8", newline="\n"
    )


if __name__ == "__main__":
    export()
