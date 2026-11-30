/* ---------- Embedded mode: one mission inside Organelle Rangers' story ----------
   index.html?mission=<ranger id>&zone=<0-3>[&name=...][&lines=<JSON [[speaker, text], ...]>]
   Plays only that zone (3 = the boss zone), saves nothing, and reports to the page that holds it:
     {source:'cell-rescue', type:'ready'}        artwork loaded, mission starting
     {source:'cell-rescue', type:'done', answers, score, seconds}
     {source:'cell-rescue', type:'quit'}        the player left from the pause menu
   Outside embedded mode none of this runs. */
const EMBED = (() => { try { const q = new URLSearchParams(location.search), id = q.get('mission'); if (!id) return null;
  let lines = null; try { lines = JSON.parse(q.get('lines') || 'null'); } catch (e) {}
  return { id, zone: Math.max(0, Math.min(3, +q.get('zone') || 0)), name: q.get('name') || 'Ranger', lines, sent: false }; } catch (e) { return null; } })();
if (EMBED) {
  document.documentElement.classList.add('embedded');
  const post = (msg) => { try { parent.postMessage(Object.assign({ source: 'cell-rescue' }, msg), '*'); } catch (e) {} };
  const report = (type) => { if (EMBED.sent) return; EMBED.sent = true; mode = 'complete'; keys.clear(); taps.clear();
    post(type === 'done' ? { type, answers: run.answers, score: run.score, seconds: Math.round(run.seconds), ranger: ranger.id } : { type }); };
  save = function () {};                                   // the story keeps its own save
  const playZone = loadZone;
  loadZone = function (i) { if (i !== EMBED.zone) return report('done'); playZone(i); };   // leaving the zone ends the mission
  finishMission = function () { report('done'); };         // boss zones: no separate debrief question
  goHome = function () { report('quit'); };
  const firstTalk = talk;
  talk = function (lines, done) { if (EMBED.lines && !EMBED.told) { EMBED.told = true; lines = EMBED.lines.concat(lines); } return firstTalk(lines, done); };
  const begin = () => {
    const i = RANGERS.findIndex((r) => r.id === EMBED.id); if (i < 0) { post({ type: 'error', message: 'unknown ranger ' + EMBED.id }); return; }
    selected = i; ranger = RANGERS[i]; profile.name = EMBED.name;
    run = { id: Date.now(), seconds: 0, answers: [], retries: 0, score: 0 };
    for (const id of ['intro', 'title', 'missionSelect', 'loading']) { const el = $(id); if (el) el.hidden = true; }
    $('screen').hidden = false; $('controls').hidden = false; $('mobile').hidden = false; document.body?.classList?.add('playing');
    post({ type: 'ready' }); playZone(EMBED.zone); canvas.focus();
  };
  showTitle = begin; showIntroGate = begin;
  pause = function () {
    if (mode === 'play') { mode = 'pause'; showModal('PAUSED', ranger.title, 'Take a breather. The mission will wait.', [['Resume', () => { $('overlay').hidden = true; mode = 'play'; canvas.focus(); }], ['Restart mission', () => playZone(EMBED.zone)], ['Save & story map', () => report('quit')]]); }
    else if (mode === 'pause') { $('overlay').hidden = true; mode = 'play'; canvas.focus(); }
  };
  // the parent can ask for a pause (e.g. its own quit button) or hand back focus
  addEventListener('message', (e) => { const d = e.data || {}; if (d.target !== 'cell-rescue') return;
    if (d.type === 'pause' && mode === 'play') pause(); if (d.type === 'focus') canvas.focus(); });
}
