let view = 'plan';
function setView(next) {
  view = next;
  render();
}

const dimensions = [
  {key: 'w', slider: $('widthSlider'), output: $('widthValue')},
  {key: 'h', slider: $('depthSlider'), output: $('depthValue')}
];
for (const {key, slider} of dimensions) {
  let editing = false;
  slider.oninput = () => {
    const element = plan.find(item => item.id === selected);
    if (!element) return;
    if (!editing) checkpoint();
    editing = true;
    element[key] = Math.round(Number(slider.value) * scale);
    render();
  };
  slider.onchange = slider.onblur = () => { editing = false; };
}

function updateWorkspace() {
  const element = plan.find(item => item.id === selected);
  $('elementName').textContent = element?.type || 'Select an element';
  $('props').hidden = !element;
  $('measurementHint').hidden = Boolean(element);
  if (element) {
    for (const {key, slider, output} of dimensions) {
      slider.max = Math.max(20, Math.ceil(element[key] / scale));
      slider.value = element[key] / scale;
      output.value = Number((element[key] / scale).toFixed(3)) + ' m';
    }
  }
  document.querySelectorAll('[data-mode]').forEach(button =>
    button.setAttribute('aria-pressed', button.dataset.mode === view));
  $('calculations').hidden = view !== 'calculations';
  $('viewport').hidden = view === 'calculations';
  $('drawing').toggleAttribute('hidden', view !== 'plan');
  $('daylight').hidden = view !== 'plan';
  $('camera').hidden = $('model').hidden = view !== 'model';
  $('modelError').hidden = true;
  if (view === 'model') drawModel();
  if (view === 'calculations') renderCalculations();
}

function renderCalculations() {
  const spaces = plan.filter(item => rooms.includes(item.type));
  const rows = spaces.map(room => {
    const width = room.w / scale, depth = room.h / scale;
    return `<tr class="${room.id === selected ? 'selected' : ''}"><td><button data-room="${esc(room.id)}">${room.type}</button></td>
      <td>${width.toFixed(2)}</td><td>${depth.toFixed(2)}</td>
      <td>${(width * depth).toFixed(2)}</td><td>${(2 * (width + depth)).toFixed(2)}</td></tr>`;
  });
  const total = spaces.reduce((sum, room) => sum + room.w * room.h / scale ** 2, 0);
  $('calculations').innerHTML = `<div class="eyebrow">ROOM SCHEDULE</div><h2>${total.toFixed(2)} m² total room area</h2>
    ${rows.length ? '<table><thead><tr><th>Room</th><th>Width (m)</th><th>Depth (m)</th><th>Area (m²)</th><th>Perimeter (m)</th></tr></thead><tbody>' + rows.join('') + '</tbody></table><p class="small">Each room contributes its full area, including any overlap.</p>' : '<p>Add a room to calculate its area and perimeter.</p>'}`;
}
$('calculations').onclick = event => {
  const button = event.target.closest('[data-room]');
  if (button) { selected = button.dataset.room; render(); }
};
