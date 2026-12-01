const videos=['banner-pizza.mp4','banner-espetinho.mp4','banner-lanche.mp4'];
const video=document.getElementById('bannerVideo'),toggle=document.getElementById('videoToggle');
let clip=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,failures=0;
video.muted=true;
function updateButton(){toggle.textContent=paused?'▶':'Ⅱ';toggle.title=toggle.getAttribute('aria-label')==='Pausar vídeos'&&paused?'Reproduzir vídeos':paused?'Reproduzir vídeos':'Pausar vídeos';toggle.setAttribute('aria-label',paused?'Reproduzir vídeos':'Pausar vídeos')}
function play(){if(paused)return;video.play().catch(()=>{paused=true;updateButton()})}
function next(){clip=(clip+1)%videos.length;video.src=videos[clip];video.load();if(!paused)play()}
video.addEventListener('ended',next);
video.addEventListener('playing',()=>{failures=0;video.style.visibility='visible'});
video.addEventListener('error',()=>{video.style.visibility='hidden';if(++failures<videos.length)next();else{paused=true;updateButton()}});
toggle.addEventListener('click',()=>{paused=!paused;if(paused)video.pause();else play();updateButton()});
if(paused)video.pause();else play();updateButton();
