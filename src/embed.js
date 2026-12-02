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
  try { const pa = parent.AUDIO; if (pa && pa.ctx) { audioContext = pa.ctx; if (!pa.on) muted = true; } } catch (e) {} // share Organelle Rangers' audio: a second audio context made iOS stutter and drop the music
  const post = (msg) => { try { parent.postMessage(Object.assign({ source: 'cell-rescue' }, msg), '*'); } catch (e) {} };
  const send = (type, stars) => { if (EMBED.sent) return; EMBED.sent = true; mode = 'complete'; keys.clear(); taps.clear();
    post(type === 'done' ? { type, answers: run.answers, score: run.score, seconds: Math.round(run.seconds), ranger: ranger.id, stars } : { type }); };
  // a finished mission gets a star rating first (speed through it cleanly for three)
  const report = (type) => { if (EMBED.sent || EMBED.rating) return; if (type !== 'done') return send(type);
    EMBED.rating = true; const stars = arcadeStars(world?.shooter), mins = Math.floor(run.seconds / 60), secs = String(Math.round(run.seconds % 60)).padStart(2, '0');
    mode = 'complete'; keys.clear(); taps.clear(); tone(660, .12, 'triangle'); setTimeout(() => tone(880, .18, 'triangle'), 140);
    showModal('MISSION COMPLETE', '★'.repeat(stars) + '☆'.repeat(3 - stars), 'Score ' + run.score + ' · Time ' + mins + ':' + secs + (run.retries ? ' · ' + run.retries + ' rewind' + (run.retries > 1 ? 's' : '') : '') + '. ' + (stars === 3 ? 'Perfect run!' : 'Fewer mistakes earns more stars.') + ' Your stars show on the story map.', [['Back to the story', () => { $('overlay').hidden = true; send('done', stars); }]]); };
  save = function () {};                                   // the story keeps its own save
  const plainMakeWorld = makeWorld;
  makeWorld = function (i) { const w = plainMakeWorld(i), def = ARCADE[ranger.id + ':' + i]; return def ? arcadeSetup(w, def) : w; };   // arcade versions of the errand missions
  const playZone = loadZone;
  loadZone = function (i) { if (i !== EMBED.zone) return report('done'); playZone(i); };   // leaving the zone ends the mission
  finishMission = function () { report('done'); };         // boss zones: no separate debrief question
  goHome = function () { report('quit'); };
  // landscape phones: hide the on-screen controls while a text box or panel is up, and let a tap anywhere on the text box continue
  const watchTalk = () => { const sp = $('speech'), ov = $('overlay'); if (!sp || !ov || typeof MutationObserver === 'undefined') return;
    const sync = () => { document.body.classList.toggle('talking', !sp.hidden || !ov.hidden); document.body.classList.toggle('bases', !!(world && world.shooter && world.shooter.def === ARCADE['dna:0'])); document.body.classList.toggle('wheel', !!(world && world.shooter && (world.shooter.phase === 'build' || [SHOOTERS.ribosome, SHOOTERS.mitosis, SHOOTERS.mito, SHOOTERS.smoother, SHOOTERS.lysosome, ARCADE['dna:0']].includes(world.shooter.def)))); };   // missions played by touching the screen (first-person shooters, the mtDNA ring, detox spray, the base-pair diamond): no D-pad or buttons over the picture
    new MutationObserver(sync).observe(sp, { attributes: true, attributeFilter: ['hidden'] }); new MutationObserver(sync).observe(ov, { attributes: true, attributeFilter: ['hidden'] }); setInterval(sync, 150); sync();
    sp.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; e.preventDefault(); nextLine(); }); };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', watchTalk); else watchTalk();
  const firstTalk = talk;
  talk = function (lines, done) { if (EMBED.lines && !EMBED.told) { EMBED.told = true; lines = EMBED.lines.concat(lines); }
    const def = world?.shooter?.def; if (def && Object.values(ARCADE).includes(def) && !EMBED.arcadeTold) { EMBED.arcadeTold = true; lines = [[ranger.id, def.line], ['crispr', def.controls]]; }
    return firstTalk(lines, done); };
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
