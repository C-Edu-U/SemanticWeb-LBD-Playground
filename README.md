# Duplex Lab

If you move a sofa from the living room to the kitchen, what changes in the building’s data? The sofa keeps its identifier. One statement about which room contains it is removed, and another takes its place. Duplex Lab lets you make that move in a two-storey apartment and see both statements in the graph inspector.

I built Duplex Lab to help people learn the Semantic Web and Linked Building Data through a building they can explore. It’s for students, educators, architects, engineers, and developers who want to see what a graph means in practice. You can start with the drawing and learn the vocabulary as you go.

## Try it

**[Open Duplex Lab in your browser →](https://c-edu-u.github.io/SemanticWeb-LBD-Playground/)**

Or download or clone the repository and open `index.html` in a browser. The Level 1 cutaway opens in 3D. Drag to orbit, switch to the 2D plan, or pick an object in the **Building tree**. Selecting the same object in either drawing opens its record in the **Graph inspector**, where you can switch between RDF and Python.

For a first exercise, open **Guided steps**, choose **Move an element**, and select **Try in workspace**. Drag the sofa into the kitchen. Watch its entry move in the tree, then inspect the two containment statements. **Undo move** takes it back. All edits belong to the current session, and **Reset demo** restores the starting building.

## What you can learn

| Guided step | What to explore |
| --- | --- |
| Read the hierarchy | Follow the site, building, storey, and room in the tree. See how the Building Topology Ontology (BOT) expresses each connection as an RDF triple with a subject, predicate, and object. |
| Move an element | Compare the removed and added `bot:containsElement` triples with the corresponding Python operations in RDFLib. |
| Link neighboring rooms | Preview, apply, and undo a relationship between rooms that share a boundary. Select a wall dot to explore how `bot:adjacentElement` links a room to that particular wall. |
| Query and validate | Predict which room a SPARQL query will return for the sofa. Compare the original graph with a prepared example missing its containment triple, then reveal the checked query result and SHACL validation outcome. |
| Trace the evidence | On Level 2, select the interior wall and choose **Show camera**. Camera 2 made two simulated observations of that wall. Follow them across the observed and derived named graphs to see why only `obs_076` is cited as evidence for its confirmed status. |

The glossary is available from any view. Use it to look up a term as it appears, or open **Sources** to find the underlying model, notebook, and vocabulary references.

## Continue with the guided project

Duplex Lab is the visual companion to my hands-on Jupyter project. Here you can explore a prepared graph and see the consequences of a change immediately. In the notebook, you build a graph from the Duplex IFC model, run the Python yourself, validate the data, and query the evidence behind a result. You can use the two together or start with whichever matches how you like to learn. [Semantic Web for Linked Building Data: A Hands-On Guided Project](https://github.com/C-Edu-U/Semantic-Web-for-LBD-A-Hands-On-Guided-Project)

## How the playground works

The app uses HTML, CSS, and JavaScript with one fixed teaching dataset. It runs entirely in the browser without an account, database, or installation. The RDF and Python excerpts describe the current selection. The query and validation lesson uses results checked in advance with RDFLib and pySHACL. To package the static site for GitHub Pages, run `python build_site.py` and open `dist/index.html`.

The floor plans simplify the apartment for teaching. The inspector distinguishes original IFC identifiers from schematic wall identifiers. Camera 2’s observations come from the simulated dataset, and its position in the drawing is illustrative. The source graph is produced by the companion data pipeline. [SiteGraph](https://github.com/C-Edu-U/SiteGraph)

## Help improve the lessons

Community feedback can shape how this project develops. If an explanation is unclear, a control is difficult to use, or you have an idea for an exercise, please open a GitHub issue. For example, if an observation link surprised you, tell me which wall you selected, what you expected the inspector to show, and what you saw. Notes from classroom use and accessibility feedback are especially welcome.

## License and credits

- **Duplex Lab software** is © 2026 Carlos Eduardo Ugarteche Virhuez and is released under the [MIT License](LICENSE).
- **Building model.** The schematic adapts a subset of *Duplex Apartment Test Files*, BSI (2020), buildingSMART International. The teaching version simplifies the layout and adds interactive elements. [Original Duplex Apartment files](https://github.com/buildingsmart-community/Community-Sample-Test-Files/tree/main/IFC%202.3.0.1%20%28IFC%202x3%29/Duplex%20Apartment) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- **Companion glossary.** The full *Semantic Web and LBD Glossary* by Carlos Eduardo Ugarteche Virhuez accompanies the guided project. [Download the glossary](https://github.com/C-Edu-U/Semantic-Web-for-LBD-A-Hands-On-Guided-Project/blob/main/SemanticWeb_LBD_Glossary.pdf) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
