/* Recorded ambience and licensed magic effects. No oscillator beeps. */
window.MagicAudio = (() => {
  let enabled=localStorage.getItem('quizArena.sound')!=='off', unlocked=false, phase='home';
  let volume=Number(localStorage.getItem('quizArena.volume')??.35);
  if(!Number.isFinite(volume))volume=.35;volume=Math.min(1,Math.max(0,volume));
  const tracks={}, voices=new Set();let fadeTimer, lastEffect=0;
  function track(id,file,loop){const a=document.createElement('audio');a.id=id;a.src='assets/audio/'+file;a.loop=loop;a.preload='metadata';a.hidden=true;document.body.append(a);return a;}
  function status(){const b=document.querySelector('#audio-toggle');if(b){b.textContent=enabled?'Atmosphäre an':'Atmosphäre aus';b.setAttribute('aria-pressed',String(enabled));}}
  function play(a){return a.play().catch(()=>{document.querySelector('#audio-message').textContent='Ton konnte nicht starten. Atmosphäre erneut einschalten.';});}
  function targets(){const quiet=phase==='question'?.32:['reveal','board'].includes(phase)?.55:1;return [volume*.32*quiet,volume*.2*quiet];}
  function blend(){
    clearInterval(fadeTimer);if(!unlocked||!enabled)return;
    const list=[tracks.hall,tracks.fire],goal=targets();list.forEach(a=>{if(a.paused)play(a);});
    let step=0;const start=list.map(a=>a.volume);
    fadeTimer=setInterval(()=>{step++;list.forEach((a,i)=>a.volume=start[i]+(goal[i]-start[i])*Math.min(1,step/20));if(step>=20)clearInterval(fadeTimer);},60);
  }
  // iPads der Kinder: keine Atmosphäre, keine Effekte, kein Klang-Menü (nur der Punkte-Zauber, siehe index.html)
  function isStudent(){return new URLSearchParams(location.search).has('join')||document.body.classList.contains('student');}
  function unlock(){if(unlocked||!enabled||isStudent())return;unlocked=true;blend();}
  function setEnabled(value){enabled=value;localStorage.setItem('quizArena.sound',value?'on':'off');status();
    if(!value){clearInterval(fadeTimer);Object.values(tracks).forEach(a=>a.pause());voices.forEach(a=>a.pause());voices.clear();}
    else {unlocked=true;blend();}
  }
  // Jedes Ereignis hat einen eigenen Klang (alle Dateien CC0/CC BY, siehe sound-credits.html)
  const FX={
    start:['wand-spell.mp3',.6], question:['magic-shimmer.mp3',.35], select:['magic-shimmer.mp3',.25],
    join:['fx/beitritt.mp3',.55], hat:['fx/hut.mp3',.9], sorted:['fx/zauber-lang.mp3',1],
    reveal:['fx/aufloesen.mp3',.85], winner:['fx/gewinner.mp3',.95], fanfare:['fx/fanfare.mp3',.95],
    draw:['fx/los.mp3',.5], drawn:['fx/runde.mp3',.85], tick:['fx/tick.mp3',.55]
  };
  const lastPlay={};
  function fx(name){
    const d=FX[name];if(!d)return;
    unlock();if(!unlocked)return;
    const now=Date.now();if(now-(lastPlay[name]||0)<90)return;lastPlay[name]=now;lastEffect=now;
    const a=new Audio('assets/audio/'+d[0]);a.volume=Math.min(1,volume*d[1]*1.6);
    if(voices.size>=5){const old=voices.values().next().value;old.pause();voices.delete(old);}
    voices.add(a);a.onended=()=>voices.delete(a);a.onerror=()=>voices.delete(a);play(a);
  }
  function effect(name){
    if(!enabled||isStudent())return;
    if(name==='end'){fx('fanfare');setTimeout(()=>fx('winner'),700);setTimeout(()=>fx('sorted'),1600);return;}
    fx(name);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    tracks.hall=track('hall-audio','hall-ambience.mp3',true);tracks.fire=track('fire-audio','fireplace.mp3',true);
    Object.values(tracks).forEach(a=>{a.volume=0;a.addEventListener('error',()=>{document.querySelector('#audio-message').textContent='Eine Tondatei konnte nicht geladen werden.';});});
    const dock=document.createElement('div');dock.className='audio-dock';
    dock.innerHTML='<button id="audio-toggle" type="button" onclick="toggleSound()"></button><details><summary aria-label="Lautstärke und Tonquellen">Klang</summary><div class="audio-panel"><label for="ambience-volume">Lautstärke</label><input id="ambience-volume" type="range" min="0" max="100" value="'+Math.round(volume*100)+'"><p>Leise Hallenatmosphäre, Kaminfeuer und Zaubereffekte. Während der Fragen wird der Hintergrund leiser.</p><a href="sound-credits.html" target="_blank" rel="noopener">Tonquellen</a><p id="audio-message" role="status"></p></div></details>';
    document.body.append(dock);status();
    document.querySelector('#ambience-volume').addEventListener('input',e=>{volume=Number(e.target.value)/100;localStorage.setItem('quizArena.volume',volume);blend();});
  });
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.audio-dock'))unlock();},{passive:true});
  document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')unlock();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInterval(fadeTimer);Object.values(tracks).forEach(a=>a.pause());voices.forEach(a=>a.pause());voices.clear();}else blend();});
  return {effect,setEnabled,scene(next){phase=next;blend();}};
})();
