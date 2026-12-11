const videos=['../assets/banner-pizza.mp4','../assets/banner-espetinho.mp4','../assets/banner-lanche.mp4'];
const video=document.getElementById('bannerVideo');
let clip=0,failures=0;
video.muted=true;
function play(){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;video.play().catch(()=>{})}
function next(){clip=(clip+1)%videos.length;video.src=videos[clip];video.load();play()}
video.addEventListener('ended',next);
video.addEventListener('playing',()=>{failures=0;video.style.visibility='visible'});
video.addEventListener('error',()=>{video.style.visibility='hidden';if(++failures<videos.length)next()});
play();
