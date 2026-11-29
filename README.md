# PlanSense — hackathon MVP

Run on macOS or other systems with Python 3.10+:

```sh
cd PlanSense
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --reload
```
Open http://127.0.0.1:8000 in your browser.

Features: blank student dashboard, sample dashboard, three editable full-home templates, drag to move and resize with width and depth sliders, rotate/delete, undo/redo, save/delete projects using SQLite, local version snapshots, educational score indicators, illustrative daylight overlay, rotatable 3D cutaway and live room schedule, unlocked challenges, local project review, JSON and browser print/PDF export, image reference tracing.

Limitations: single-user local prototype; no authentication or role isolation. Sketch import is a reference image, not CV recognition; reference images and version snapshots are not persisted. The 3D model assumes a 2.7 m wall height and standard furniture heights. Scores are simplistic client-side heuristics, not measured daylight, airflow, accessibility or structural performance; room polygons are rectangles, overlapping room areas are not corrected, doors and windows do not snap to wall topology. No real NBC compliance, automatic fixes, trained AI model, or structural calculations. Time slider illustrates light intensity only. Faculty review is local project-level review; no class management. No deployment configuration. Do not use for real construction decisions.
