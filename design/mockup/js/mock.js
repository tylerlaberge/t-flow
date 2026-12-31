// Mockup behaviour only: enough to click through the design. None of this is the app's logic.
(() => {
  const params = new URLSearchParams(location.search);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // ── Which state of the whole app is shown: default, empty, offline, restored ──────────────
  const state = params.get('state') || 'default';
  document.body.dataset.state = state;
  const inList = (list) => list.split(' ').includes(state);
  for (const el of $$('[data-when]')) el.hidden = !inList(el.dataset.when);
  for (const el of $$('[data-unless]')) el.hidden = inList(el.dataset.unless);
  for (const a of $$('[data-state-link]')) a.classList.toggle('is-on', a.dataset.stateLink === state && !document.body.dataset.view);

  // ── Which piece of work is open (work.html?w=431) ────────────────────────────────────────
  const scenes = $$('[data-work]');
  if (scenes.length) {
    const wanted = params.get('w');
    const open = scenes.find((s) => s.dataset.work === wanted) ?? scenes[0];
    for (const s of scenes) s.hidden = s !== open;
    for (const item of $$('[data-rail]')) item.classList.toggle('is-open', item.dataset.rail === open.dataset.work);
    document.title = open.dataset.title ?? document.title;
  }

  // ── Tabs: a [data-tabs] group, [data-tab] buttons, [data-panel] panels ───────────────────
  // Under 960 wide there is room for one pane, and the Session is the first of the tabs beside it.
  const onePane = matchMedia('(max-width: 959px)');
  const drawTabs = (group) => {
    const { side, front } = group.dataset;
    const panes = group.closest('.tf-panes');
    const picked = onePane.matches && front === 'session' ? 'session' : side;
    for (const tab of $$('[data-tab]', group)) tab.setAttribute('aria-selected', String(tab.dataset.tab === picked));
    for (const panel of $$('[data-panel]', group)) panel.hidden = panel.dataset.panel !== side;
    if (!panes) return;
    // The side pane is wide for reading (a handoff, attachments) and narrow otherwise.
    panes.classList.toggle('is-reading', ['handoff', 'attachments'].includes(side));
    if (onePane.matches) panes.dataset.front = front;
    else delete panes.dataset.front;
  };
  const selectTab = (group, name) => {
    if (name !== 'session') group.dataset.side = name;
    group.dataset.front = name === 'session' ? 'session' : 'side';
    drawTabs(group);
  };
  for (const group of $$('[data-tabs]')) {
    const wanted = params.get('tab');
    const first = $$('[data-tab][aria-selected="true"]', group)[0];
    group.dataset.side = first?.dataset.tab ?? '';
    // What waits on the human is in front, or else the agent.
    const inFront = $$('[data-tab]', group).some((t) => t.dataset.tab === wanted) ? wanted : first?.matches('.is-you') ? first.dataset.tab : 'session';
    selectTab(group, inFront);
    onePane.addEventListener('change', () => drawTabs(group));
    group.addEventListener('click', (event) => {
      const tab = event.target.closest('[data-tab]');
      if (tab && group.contains(tab)) selectTab(group, tab.dataset.tab);
    });
  }
  // A link elsewhere in a piece of work that opens one of its tabs.
  document.addEventListener('click', (event) => {
    const jump = event.target.closest('[data-goto-tab]');
    const group = jump?.closest('[data-work]')?.querySelector('[data-tabs]');
    if (group) selectTab(group, jump.dataset.gotoTab);
  });

  // A row whose timeline cannot fit beside its text gives the timeline a line of its own.
  // The app does the same: this and the marks of a header are the two places where the layout measures.
  const fitRows = () => {
    for (const row of $$('.tf-row')) {
      row.classList.remove('tf-row--stacked');
      const track = row.querySelector(':scope > .tf-timeline');
      if (track && track.scrollWidth > track.clientWidth + 1) row.classList.add('tf-row--stacked');
    }
  };
  fitRows();
  addEventListener('resize', fitRows);
  document.fonts?.ready.then(fitRows);

  // The timeline over a piece of work shows its marks alone where the names of its steps have no room.
  const fitMarks = () => {
    const isSmall = matchMedia('(max-width: 719px), (max-height: 599px)').matches;
    for (const head of $$('.tf-whead')) {
      const { paddingLeft, paddingRight } = getComputedStyle(head);
      const width = head.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight);
      head.classList.toggle('has-marks', isSmall || width < $$('.tf-step', head).length * 60);
    }
  };
  fitMarks();
  addEventListener('resize', fitMarks);

  // The session follows its newest line.
  for (const log of $$('[data-follow]')) log.scrollTop = log.scrollHeight;

  // ── Dialogs and popovers ─────────────────────────────────────────────────────────────────
  const show = (id, on) => {
    const el = document.getElementById(id);
    if (el) el.hidden = !on;
  };
  document.addEventListener('click', (event) => {
    const opener = event.target.closest('[data-open]');
    if (opener) return show(opener.dataset.open, true);
    const closer = event.target.closest('[data-close]');
    if (closer) return (closer.closest('.tf-scrim').hidden = true);
    if (event.target.classList.contains('tf-scrim')) return (event.target.hidden = true);
    const toggle = event.target.closest('[data-toggle]');
    for (const pop of $$('.tf-pop')) {
      if (toggle && pop.id === toggle.dataset.toggle) {
        pop.hidden = !pop.hidden;
        toggle.setAttribute('aria-expanded', String(!pop.hidden));
      } else if (!pop.contains(event.target)) pop.hidden = true;
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      for (const scrim of $$('.tf-scrim')) scrim.hidden = true;
      for (const pop of $$('.tf-pop')) pop.hidden = true;
    }
    const typing = event.target.closest('input, textarea, [contenteditable]');
    if (!typing && event.key.toLowerCase() === 'a' && document.getElementById('dialog-add')) show('dialog-add', true);
  });
  if (location.hash === '#add') show('dialog-add', true);
  if (location.hash === '#attn') show('attn-pop', true);

  // ── A gate's decision: approve, or ask for changes with a note ───────────────────────────
  for (const gate of $$('[data-gate]')) {
    const setMode = (mode) => (gate.dataset.mode = mode);
    gate.addEventListener('click', (event) => {
      const act = event.target.closest('[data-decide]');
      if (!act) return;
      const what = act.dataset.decide;
      if (what === 'changes') {
        setMode('changes');
        gate.querySelector('textarea')?.focus();
      } else if (what === 'cancel') setMode('open');
      else if (what === 'approve') setMode('approved');
      else if (what === 'send') {
        const note = gate.querySelector('textarea');
        if (note && !note.value.trim()) return note.classList.add('is-invalid');
        setMode('returned');
      }
    });
    if (params.get('decide')) {
      setMode(params.get('decide'));
      const note = gate.querySelector('textarea');
      if (note && gate.dataset.sampleNote) note.value = gate.dataset.sampleNote;
    }
  }

  // ── The composer: a message sent while the agent works is queued ─────────────────────────
  for (const composer of $$('[data-composer]')) {
    const input = composer.querySelector('textarea');
    const queue = composer.querySelector('[data-queue]');
    const send = () => {
      const text = input.value.trim();
      if (!text || !queue) return;
      const chip = queue.querySelector('.tf-queued__item').cloneNode(true);
      chip.querySelector('.tf-queued__text').textContent = text;
      queue.append(chip);
      queue.hidden = false;
      input.value = '';
    };
    composer.addEventListener('click', (event) => {
      if (event.target.closest('[data-send]')) send();
      const cancel = event.target.closest('[data-unqueue]');
      if (cancel) cancel.closest('.tf-queued__item').remove();
    });
    input?.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        send();
      }
    });
  }

  // ── An answer to the agent's question ────────────────────────────────────────────────────
  document.addEventListener('click', (event) => {
    const answer = event.target.closest('[data-answer]');
    if (!answer) return;
    const ask = answer.closest('.tf-ask');
    ask.classList.add('is-answered');
    ask.querySelector('[data-answered]').textContent = answer.dataset.answer;
  });

  // ── The player ───────────────────────────────────────────────────────────────────────────
  document.addEventListener('click', (event) => {
    const play = event.target.closest('[data-play]');
    if (play) play.closest('.tf-player').classList.toggle('is-playing');
    const thumb = event.target.closest('[data-pick]');
    if (thumb) for (const t of $$('[data-pick]', thumb.parentElement)) t.classList.toggle('is-picked', t === thumb);
  });

  // ── The rail beside an open piece of work can fold to a strip ────────────────────────────
  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-fold-rail]')) document.querySelector('.tf-work')?.classList.toggle('is-rail-folded');
  });
})();
