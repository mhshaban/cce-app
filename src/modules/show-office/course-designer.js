// Show Office course designer.
// Full-screen editor to design a class's course: drag fences and the
// start/finish on the arena, turn them with the gold handle (v4.68.0), and fill each fence's type,
// height, spread and distance. The plan is saved on the class
// (show_office_classes.course_plan) and printed on the Course Plan sheet.
(function () {
  'use strict';

  window.CCE = window.CCE || {};
  const showOffice = window.CCE.showOffice = window.CCE.showOffice || {};
  const OVERLAY_ID = 'soCourseDesigner';

  const text = value => String(value == null ? '' : value).trim();
  const esc = value => text(value).replace(/[&<>'"]/g, character => (
    {'&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'}[character]));
  const forms = () => showOffice.scoringForms;

  let state = null;

  function numberOrNull(value) {
    const raw = text(value);
    if (!raw) return null;
    const number = Number(raw);
    return Number.isFinite(number) ? number : null;
  }

  function overlay() {
    let element = document.getElementById(OVERLAY_ID);
    if (!element) {
      element = document.createElement('div');
      element.id = OVERLAY_ID;
      element.className = 'so-course-overlay';
      document.body.appendChild(element);
    }
    return element;
  }

  function selectedFence() {
    const match = /^f(\d+)$/.exec(state?.selected || '');
    return match ? state.plan.fences[Number(match[1])] : null;
  }

  function selectedItem() {
    if (!state) return null;
    if (state.selected === 'start') return state.plan.start;
    if (state.selected === 'finish') return state.plan.finish;
    return selectedFence();
  }

  function renderArena() {
    const holder = document.getElementById('soCourseArena');
    if (!holder) return;
    holder.innerHTML = forms().courseSvg(state.plan, {interactive: state.canEdit, selected: state.selected});
    const svg = holder.querySelector('svg');
    if (!svg || !state.canEdit) return;
    svg.insertAdjacentHTML('beforeend', rotateHandleSvg());
    attachDrag(svg);
  }

  // v4.68.0: a gold handle on the selected fence (or start/finish). Drag it
  // around the fence to turn it, no need for the rotate buttons. It sits in
  // front of the fence (jumping side) and flips behind it near the arena edge.
  const HANDLE_REACH = {fence: 6.2, marker: 5};
  const round2 = value => Math.round(value * 100) / 100;

  function handleGeometry(item, sign) {
    const reach = state.selected.startsWith('f') ? HANDLE_REACH.fence : HANDLE_REACH.marker;
    const ring = state.selected.startsWith('f') ? 3.3 : 2.2;
    const radians = Number(item.angle || 0) * Math.PI / 180;
    const dx = Math.sin(radians) * -sign;
    const dy = Math.cos(radians) * sign;
    return {
      x: item.x + dx * reach, y: item.y + dy * reach,
      fromX: item.x + dx * ring, fromY: item.y + dy * ring
    };
  }

  function handleSign(item) {
    const {width, length} = state.plan.arena;
    const inside = point => point.x >= 0.5 && point.x <= width - 0.5 && point.y >= 0.5 && point.y <= length - 0.5;
    return inside(handleGeometry(item, -1)) || !inside(handleGeometry(item, 1)) ? -1 : 1;
  }

  function rotateHandleSvg() {
    const item = selectedItem();
    if (!item) return '';
    const sign = state.rotate?.sign || handleSign(item);
    const {x, y, fromX, fromY} = handleGeometry(item, sign);
    const hx = round2(x);
    const hy = round2(y);
    // Rotate arrow drawn as a path (an emoji glyph renders differently on iPhone).
    const arc = `M${round2(hx + 0.62)} ${round2(hy - 0.15)} A.64 .64 0 1 1 ${round2(hx + 0.12)} ${round2(hy - 0.62)}`;
    const head = `M${round2(hx + 0.78)} ${round2(hy - 0.78)} L${round2(hx + 0.7)} ${round2(hy - 0.05)} L${round2(hx + 0.03)} ${round2(hy - 0.3)} Z`;
    return `<g data-rotate="1" data-sign="${sign}" class="so-course-rotate${state.rotate ? ' is-turning' : ''}">
<line x1="${round2(fromX)}" y1="${round2(fromY)}" x2="${hx}" y2="${hy}" stroke="#C9A24C" stroke-width=".18" stroke-dasharray=".45 .3"/>
<circle cx="${hx}" cy="${hy}" r="1.5" fill="#C9A24C" stroke="#fff" stroke-width=".25"/>
<path d="${arc}" fill="none" stroke="#1E2B4A" stroke-width=".24" stroke-linecap="round"/><path d="${head}" fill="#1E2B4A"/>
<circle cx="${hx}" cy="${hy}" r="3.6" fill="transparent"/></g>`;
  }

  // Snap to 5°, and to the nearest 45° when within 3° of it. Shift snaps to 15°.
  function snapAngle(degrees, coarse = false) {
    const step = coarse ? 15 : 5;
    let angle = ((degrees % 360) + 360) % 360;
    const nearest45 = Math.round(angle / 45) * 45;
    angle = Math.abs(angle - nearest45) <= 3 ? nearest45 : Math.round(angle / step) * step;
    return angle % 360;
  }

  function angleLabel(item) {
    return `${Math.round(Number(item?.angle || 0))}°`;
  }

  function renderSummary() {
    const target = document.getElementById('soCourseSummary');
    if (!target) return;
    const measured = forms().measuredLength(state.plan);
    const length = numberOrNull(state.plan.length);
    const speed = numberOrNull(state.plan.speed);
    const calculated = forms().allowedTimeFor(length || 0, speed || 0);
    const configured = state.classRow.allowed_time_seconds;
    target.innerHTML = `<div>Straight-line measure · القياس المستقيم: <b>${measured} m</b>${state.canEdit ? ` <button type="button" class="btn so-course-mini" onclick="courseDesignerUseMeasured()">Use · استخدم</button>` : ''}</div>
<div>Allowed time from length ÷ speed · الوقت المحسوب: <b>${calculated ? `${calculated} s` : '—'}</b> · Class setting · إعداد الكلاس: <b>${configured ? `${esc(configured)} s` : '—'}</b></div>
<small>The real riding line is longer than straight lines: measure the track with a wheel for the official length. · المسار الحقيقي أطول من الخطوط المستقيمة.</small>`;
  }

  function renderSelectionTools() {
    const target = document.getElementById('soCourseSelection');
    if (!target) return;
    const item = selectedItem();
    if (!item || !state.canEdit) {
      target.innerHTML = state.canEdit
        ? '<span class="so-course-hint">Drag a fence to move it. Tap it, then drag the gold ↻ to turn it. · اسحب الحاجز عشان تحركه، واضغط عليه ثم اسحب الدائرة الذهبية ↻ عشان تدوّره.</span>'
        : '<span class="so-course-hint">View only · عرض فقط</span>';
      return;
    }
    const label = state.selected === 'start' ? 'Start · البداية' : state.selected === 'finish' ? 'Finish · النهاية' : `Fence ${esc(selectedFence().no)}`;
    target.innerHTML = `<strong>${label}</strong><span class="so-course-angle" id="soCourseAngle">${angleLabel(item)}</span>
<span class="so-course-tip">Drag the gold ↻ to turn · اسحب الدائرة الذهبية للتدوير</span>
<span class="so-course-tools">
<button type="button" class="btn so-course-mini" onclick="courseDesignerRotate(-15)" title="Turn left 15°" aria-label="Turn left 15°">⟲ 15°</button>
<button type="button" class="btn so-course-mini" onclick="courseDesignerRotate(15)" title="Turn right 15°" aria-label="Turn right 15°">⟳ 15°</button>
${selectedFence() ? '<button type="button" class="btn so-course-mini so-delete" onclick="courseDesignerRemoveSelected()">🗑️ Remove · حذف</button>' : ''}
</span>`;
  }

  function fenceRow(fence, index) {
    const disabled = state.canEdit ? '' : ' disabled';
    const types = forms().FENCE_TYPES.map(([id, en, ar]) =>
      `<option value="${id}" title="${ar}"${fence.type === id ? ' selected' : ''}>${en}</option>`).join('');
    const active = state.selected === `f${index}` ? ' is-active' : '';
    return `<tr class="so-course-row${active}" onclick="courseDesignerSelect('f${index}', event)">
<td data-label="No."><input class="so-course-no" value="${esc(fence.no)}" maxlength="6" oninput="courseDesignerField(${index},'no',this.value)"${disabled}></td>
<td class="so-course-type" data-label="Type · النوع"><select onchange="courseDesignerField(${index},'type',this.value)"${disabled}>${types}</select></td>
<td data-label="Height · الارتفاع"><input type="number" min="0" max="250" step="5" value="${fence.height ?? ''}" placeholder="cm" oninput="courseDesignerField(${index},'height',this.value)"${disabled}></td>
<td data-label="Spread · العرض"><input type="number" min="0" max="400" step="5" value="${fence.spread ?? ''}" placeholder="cm" oninput="courseDesignerField(${index},'spread',this.value)"${disabled}></td>
<td data-label="Distance · المسافة"><input type="number" min="0" max="500" step="0.5" value="${fence.distance ?? ''}" placeholder="m" oninput="courseDesignerField(${index},'distance',this.value)"${disabled}></td>
${state.canEdit ? `<td class="so-course-order"><button type="button" title="Move up" onclick="courseDesignerMove(${index},-1,event)">▲</button><button type="button" title="Move down" onclick="courseDesignerMove(${index},1,event)">▼</button></td>` : ''}
</tr>`;
  }

  function renderFenceTable() {
    const target = document.getElementById('soCourseFences');
    if (!target) return;
    target.innerHTML = `<table class="so-course-table"><thead><tr><th>No.</th><th>Type · النوع</th><th>Height · الارتفاع</th><th>Spread · العرض</th><th>Distance · المسافة</th>${state.canEdit ? '<th></th>' : ''}</tr></thead>
<tbody>${state.plan.fences.map(fenceRow).join('')}</tbody></table>`;
  }

  function renderAll() {
    renderArena();
    renderSelectionTools();
    renderFenceTable();
    renderSummary();
  }

  function render() {
    const {classRow, plan, canEdit} = state;
    const disabled = canEdit ? '' : ' disabled';
    const twoPhase = Boolean(window.CCE?.showOffice?.scoringForms?.classRules?.(classRow)?.twoPhase);
    const jumpOff = classRow.jump_off && !twoPhase ? `<fieldset class="so-course-box"><legend>Jump-Off · الجولة الفاصلة</legend>
<label>Fences (in order) · الحواجز بالترتيب<input value="${esc(plan.jump_off.fences)}" placeholder="1, 4, 6, 8, 10" oninput="courseDesignerJumpOff('fences',this.value)"${disabled}></label>
<label>Length · الطول (m)<input type="number" min="0" step="5" value="${plan.jump_off.length ?? ''}" oninput="courseDesignerJumpOff('length',this.value)"${disabled}></label></fieldset>` : '';
    overlay().innerHTML = `<div class="so-course-shell" role="dialog" aria-label="Course designer">
<header class="so-course-head">
  <div><span class="show-office-kicker">COURSE DESIGNER · مصمم الكورس</span><h2>Class ${esc(classRow.class_number)} · ${esc(classRow.class_name)}</h2></div>
  <div class="so-course-actions">
    ${canEdit ? '<button type="button" class="btn" onclick="courseDesignerAddFence()">＋ Fence · حاجز</button>' : ''}
    <button type="button" class="btn" onclick="courseDesignerPrint()">🖨️ Print · طباعة</button>
    ${canEdit ? '<button type="button" class="btn btn-amber" id="soCourseSave" onclick="courseDesignerSave()">💾 Save · حفظ</button>' : ''}
    <button type="button" class="btn so-course-close" aria-label="Close" onclick="closeCourseDesigner()">✕</button>
  </div>
</header>
<div class="so-course-body">
  <section class="so-course-left">
    <div class="so-course-selection" id="soCourseSelection"></div>
    <div class="so-course-arena" id="soCourseArena"></div>
    <div class="so-course-legend">1 square · المربع = 5 m · Arrow = jumping direction · السهم = اتجاه القفز · S start · F finish</div>
  </section>
  <aside class="so-course-right">
    <fieldset class="so-course-box"><legend>Arena &amp; course · الساحة والكورس</legend>
      <div class="so-course-grid">
        <label>Width · العرض (m)<input type="number" min="10" max="200" value="${plan.arena.width}" onchange="courseDesignerArena('width',this.value)"${disabled}></label>
        <label>Length · الطول (m)<input type="number" min="10" max="200" value="${plan.arena.length}" onchange="courseDesignerArena('length',this.value)"${disabled}></label>
        <label>Speed · السرعة (m/min)<input type="number" min="100" max="600" step="25" value="${plan.speed ?? ''}" oninput="courseDesignerValue('speed',this.value)"${disabled}></label>
        <label>Course length · طول الكورس (m)<input type="number" min="0" step="5" id="soCourseLength" value="${plan.length ?? ''}" oninput="courseDesignerValue('length',this.value)"${disabled}></label>
      </div>
      <div class="so-course-summary" id="soCourseSummary"></div>
    </fieldset>
    ${jumpOff}
    <div class="so-course-fences" id="soCourseFences"></div>
    <label class="so-course-notes">Notes · ملاحظات<input maxlength="300" value="${esc(plan.notes)}" oninput="courseDesignerValue('notes',this.value)"${disabled}></label>
    <p class="so-form-error" id="soCourseError"></p>
  </aside>
</div></div>`;
    renderAll();
  }

  function svgPoint(svg, event) {
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    const matrix = svg.getScreenCTM();
    return matrix ? point.matrixTransform(matrix.inverse()) : {x: 0, y: 0};
  }

  function attachDrag(svg) {
    svg.addEventListener('pointerdown', event => {
      state.pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
      // A second finger while a fence is held: twist both fingers to turn it.
      if (state.pointers.size === 2 && selectedItem()) {
        const [first, second] = [...state.pointers.values()];
        state.drag = null;
        state.rotate = null;
        state.twist = {start: Math.atan2(second.y - first.y, second.x - first.x), base: Number(selectedItem().angle || 0)};
        event.preventDefault();
        return;
      }
      const handle = event.target.closest('[data-rotate]');
      if (handle && selectedItem()) {
        state.rotate = {pointerId: event.pointerId, sign: Number(handle.getAttribute('data-sign')) || -1};
        event.preventDefault();
        renderArena();
        return;
      }
      const group = event.target.closest('[data-drag]');
      if (!group) {
        state.selected = '';
        renderAll();
        return;
      }
      const key = group.getAttribute('data-drag');
      state.selected = key;
      const item = selectedItem();
      if (!item) return;
      const start = svgPoint(svg, event);
      state.drag = {key, offsetX: item.x - start.x, offsetY: item.y - start.y, pointerId: event.pointerId};
      event.preventDefault();
      renderAll();
    });
  }

  function updateAngleLabel(item) {
    const label = document.getElementById('soCourseAngle');
    if (label) label.textContent = angleLabel(item);
  }

  function onPointerMove(event) {
    if (!state) return;
    if (state.pointers.has(event.pointerId)) state.pointers.set(event.pointerId, {x: event.clientX, y: event.clientY});
    if (state.twist && state.pointers.size >= 2) {
      const item = selectedItem();
      if (!item) return;
      const [first, second] = [...state.pointers.values()];
      const now = Math.atan2(second.y - first.y, second.x - first.x);
      item.angle = snapAngle(state.twist.base + (now - state.twist.start) * 180 / Math.PI);
      state.dirty = true;
      renderArena();
      updateAngleLabel(item);
      return;
    }
    if (state.rotate && event.pointerId === state.rotate.pointerId) {
      const svg = document.querySelector('#soCourseArena svg');
      const item = selectedItem();
      if (!svg || !item) return;
      const point = svgPoint(svg, event);
      if (Math.hypot(point.x - item.x, point.y - item.y) < 0.6) return;
      // The handle sits on the fence's local -y (sign -1) or +y (sign 1) axis.
      const pointer = Math.atan2(point.y - item.y, point.x - item.x) * 180 / Math.PI;
      item.angle = snapAngle(pointer + (state.rotate.sign === 1 ? -90 : 90), event.shiftKey);
      state.dirty = true;
      renderArena();
      updateAngleLabel(item);
      return;
    }
    if (!state.drag) return;
    const svg = document.querySelector('#soCourseArena svg');
    const item = selectedItem();
    if (!svg || !item) return;
    const point = svgPoint(svg, event);
    item.x = Math.round(Math.min(state.plan.arena.width, Math.max(0, point.x + state.drag.offsetX)) * 2) / 2;
    item.y = Math.round(Math.min(state.plan.arena.length, Math.max(0, point.y + state.drag.offsetY)) * 2) / 2;
    state.dirty = true;
    renderArena();
    renderSummary();
  }

  function onPointerUp(event) {
    if (!state) return;
    state.pointers.delete(event?.pointerId);
    if (state.twist && state.pointers.size < 2) state.twist = null;
    if (state.drag && state.drag.pointerId === event?.pointerId) state.drag = null;
    if (state.rotate && state.rotate.pointerId === event?.pointerId) {
      state.rotate = null;
      renderArena();
    }
  }

  function onKey(event) {
    if (!state || event.target.closest('input,select,textarea')) return;
    if (event.key === 'Escape') window.closeCourseDesigner();
    if (!state.canEdit) return;
    if (event.key === 'r' || event.key === 'R') window.courseDesignerRotate(event.shiftKey ? -15 : 15);
    if ((event.key === 'Delete' || event.key === 'Backspace') && selectedFence()) window.courseDesignerRemoveSelected();
  }

  function open(options = {}) {
    if (!forms()) throw new Error('Course designer is not available. Refresh and try again.');
    const classRow = options.classRow || {};
    const saved = forms().normalizeCoursePlan(classRow.course_plan);
    state = {
      classRow,
      competition: options.competition || {},
      canEdit: options.canEdit === true,
      onSave: options.onSave,
      onPrint: options.onPrint,
      plan: saved || forms().defaultCoursePlan(classRow),
      selected: '',
      drag: null,
      rotate: null,
      twist: null,
      pointers: new Map(),
      dirty: !saved
    };
    overlay().classList.add('is-open');
    document.documentElement.classList.add('so-course-lock');
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKey);
    render();
  }

  window.closeCourseDesigner = async function closeCourseDesigner(force = false) {
    if (!state) return;
    if (!force && state.canEdit && state.dirty
        && !await cceConfirm('Close without saving the course? · تقفل بدون حفظ الكورس؟')) return;
    state = null;
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    window.removeEventListener('keydown', onKey);
    document.documentElement.classList.remove('so-course-lock');
    const element = document.getElementById(OVERLAY_ID);
    if (element) {
      element.classList.remove('is-open');
      element.innerHTML = '';
    }
  };

  window.courseDesignerSelect = function courseDesignerSelect(key, event) {
    if (!state || event?.target?.closest('input,select,button')) {
      if (state && state.selected !== key) {
        state.selected = key;
        renderArena();
        renderSelectionTools();
      }
      return;
    }
    state.selected = key;
    renderAll();
  };

  window.courseDesignerRotate = function courseDesignerRotate(step) {
    const item = selectedItem();
    if (!item || !state.canEdit) return;
    item.angle = ((Number(item.angle || 0) + Number(step)) % 360 + 360) % 360;
    state.dirty = true;
    renderArena();
    updateAngleLabel(item);
  };

  window.courseDesignerAddFence = function courseDesignerAddFence() {
    if (!state?.canEdit) return;
    const numbers = state.plan.fences.map(fence => Number.parseInt(fence.no, 10)).filter(Number.isFinite);
    const next = numbers.length ? Math.max(...numbers) + 1 : 1;
    state.plan.fences.push({no: String(next), type: 'vertical', height: null, spread: null, distance: null,
      x: state.plan.arena.width / 2, y: state.plan.arena.length / 2, angle: 0});
    state.selected = `f${state.plan.fences.length - 1}`;
    state.dirty = true;
    renderAll();
  };

  window.courseDesignerRemoveSelected = function courseDesignerRemoveSelected() {
    const match = /^f(\d+)$/.exec(state?.selected || '');
    if (!match || !state.canEdit) return;
    state.plan.fences.splice(Number(match[1]), 1);
    state.selected = '';
    state.dirty = true;
    renderAll();
  };

  window.courseDesignerMove = function courseDesignerMove(index, direction, event) {
    event?.stopPropagation();
    if (!state?.canEdit) return;
    const target = index + direction;
    if (target < 0 || target >= state.plan.fences.length) return;
    const fences = state.plan.fences;
    [fences[index], fences[target]] = [fences[target], fences[index]];
    state.selected = `f${target}`;
    state.dirty = true;
    renderAll();
  };

  window.courseDesignerField = function courseDesignerField(index, field, value) {
    const fence = state?.plan.fences[index];
    if (!fence || !state.canEdit) return;
    fence[field] = ['height', 'spread', 'distance'].includes(field) ? numberOrNull(value) : String(value).slice(0, 6);
    state.dirty = true;
    renderArena();
    if (field === 'no') renderSelectionTools();
  };

  window.courseDesignerArena = function courseDesignerArena(field, value) {
    if (!state?.canEdit) return;
    const number = numberOrNull(value);
    if (number == null || number < 10 || number > 200) return;
    state.plan.arena[field] = number;
    state.plan = forms().normalizeCoursePlan(state.plan);
    state.dirty = true;
    renderAll();
  };

  window.courseDesignerValue = function courseDesignerValue(field, value) {
    if (!state?.canEdit) return;
    state.plan[field] = field === 'notes' ? String(value) : numberOrNull(value);
    state.dirty = true;
    renderSummary();
  };

  window.courseDesignerJumpOff = function courseDesignerJumpOff(field, value) {
    if (!state?.canEdit) return;
    state.plan.jump_off[field] = field === 'length' ? numberOrNull(value) : String(value);
    state.dirty = true;
  };

  window.courseDesignerUseMeasured = function courseDesignerUseMeasured() {
    if (!state?.canEdit) return;
    state.plan.length = forms().measuredLength(state.plan);
    const input = document.getElementById('soCourseLength');
    if (input) input.value = state.plan.length;
    state.dirty = true;
    renderSummary();
  };

  window.courseDesignerSave = async function courseDesignerSave() {
    if (!state?.canEdit || typeof state.onSave !== 'function') return;
    const button = document.getElementById('soCourseSave');
    const error = document.getElementById('soCourseError');
    if (error) error.style.display = 'none';
    if (button) button.disabled = true;
    try {
      const plan = forms().normalizeCoursePlan(state.plan);
      await state.onSave(plan);
      state.plan = plan;
      state.dirty = false;
      if (button) button.textContent = '✓ Saved · تم الحفظ';
      setTimeout(() => { if (button && state) button.textContent = '💾 Save · حفظ'; }, 1800);
    } catch (saveError) {
      if (error) {
        error.textContent = saveError?.message || String(saveError);
        error.style.display = 'block';
      }
    } finally {
      if (button) button.disabled = false;
    }
  };

  window.courseDesignerPrint = function courseDesignerPrint() {
    if (!state || typeof state.onPrint !== 'function') return;
    state.onPrint(forms().normalizeCoursePlan(state.plan));
  };

  showOffice.courseDesigner = Object.freeze({open});
})();
