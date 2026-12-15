import {detectFoods} from '../assets/vision/food-vision.js';

const PRODUCT_ASSETS={
  pizza:'pizza.webp',sandwich:'burger.webp','hot dog':'hotdog.webp',bottle:'cola.webp',cup:'suco.webp',bowl:'batata.webp',
  banana:'pizza.webp',apple:'pizza.webp',orange:'suco.webp',broccoli:'batata.webp',carrot:'batata.webp',cake:'pizza.webp',donut:'pizza.webp',
  esfiha:'esfiha.webp',calzone:'calzone.webp',espetinho:'espetinho.webp',hamburguer:'burger.webp',burger:'burger.webp',batata:'batata.webp',
  frango:'pizza-frango.webp',cerveja:'cerveja.webp',suco:'suco.webp',refrigerante:'cola.webp'
};
const FOOD_LABELS={pizza:'Pizza',sandwich:'Hambúrguer','hot dog':'Hot dog',bottle:'Bebida',cup:'Suco',bowl:'Porção',cake:'Bolo',donut:'Doce',esfiha:'Esfiha',calzone:'Calzone',espetinho:'Espetinho'};
const NAME_TERMS=[
  [/\bx\s*[- ]?\s*(?:burguer|burger|hamburguer)\b/,'X-burguer'],[/\b(?:hamburguer|hamburger|burguer|burger)\b/,'Hambúrguer'],[/\bpizza(?:s)?\b/,'Pizza'],[/\bhot\s*dog(?:s)?\b/,'Hot dog'],
  [/\b(?:coca[\s-]*cola|coca)\b/,'Coca-Cola'],[/\bguarana\b/,'Guaraná'],[/\bsprite\b/,'Sprite'],[/\bfanta\b/,'Fanta'],[/\bheineken\b/,'Heineken'],
  [/\bbatata(?:s)?\s+frita(?:s)?\b/,'Batata frita'],[/\besfiha(?:s)?\b/,'Esfiha'],[/\bcalzone(?:s)?\b/,'Calzone'],[/\bsuco(?:s)?\b/,'Suco'],[/\bespetinho(?:s)?\b/,'Espetinho'],[/\bcerveja(?:s)?\b/,'Cerveja']
];
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function imageFrom(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;});}
function countPrefix(text,match){const prev=text.slice(Math.max(0,match.index-9),match.index);return Number(prev.match(/(?:^|\s)([1-9]|1[0-9])\s*(?:x\s*)?$/)?.[1]||1);}
function parseContents(text,foods){
  const clean=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),out=[];
  for(const [re,label] of NAME_TERMS){const m=re.exec(clean);if(!m)continue;let name=label;
    if(label==='X-burguer')name='X-burguer';
    else if(label==='Coca-Cola'&&/\bzero\b/.test(clean))name='Coca-Cola Zero';
    else if(label==='Suco'&&/\blaranja\b/.test(clean))name='Suco de laranja';
    if(out.some(p=>p.name===name))continue;out.push({name,quantity:countPrefix(clean,m)});
  }
  if(!out.length)for(const f of foods){const name=FOOD_LABELS[f.label];if(name&&!out.some(p=>p.name===name))out.push({name,quantity:1});}
  return out.slice(0,5);
}
function suggestedTitle(contents){
  const text=contents.map(({quantity,name})=>`${quantity>1?quantity+' ':''}${name}`).join(' + ');
  return text?`Combo ${text}`:'Combo especial';
}
async function readSourceText(img){
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,areas=[];
  if(h>w*1.1){areas.push([0,.31,1,.20],[0,.36,1,.18],[0,.41,1,.17]);}
  else areas.push([0,.05,1,.90],[0,.2,1,.5]);
  const images=areas.map(([x,y,rw,rh])=>{const c=canvas(1400,Math.round(1400*rh/rw)),ctx=c.getContext('2d');ctx.fillStyle='#222';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,x*w,y*h,rw*w,rh*h,0,0,c.width,c.height);const d=ctx.getImageData(0,0,c.width,c.height),p=d.data;for(let i=0;i<p.length;i+=4){const v=p[i+1]>115&&p[i]>95?255:0;p[i]=p[i+1]=p[i+2]=v;}ctx.putImageData(d,0,0);return c.toDataURL('image/png');});
  try{const m=await import('./combo-ocr.js?v=20261215-auto');return (await m.readArtwork(images)).text||'';}catch{return '';}
}
async function makeCard(contents){
  const out=canvas(900,650),ctx=out.getContext('2d');
  const bg=ctx.createLinearGradient(0,0,900,650);bg.addColorStop(0,'#362318');bg.addColorStop(.52,'#1e1713');bg.addColorStop(1,'#0f0d0b');ctx.fillStyle=bg;ctx.fillRect(0,0,900,650);
  const glow=ctx.createRadialGradient(450,275,35,450,275,470);glow.addColorStop(0,'rgba(190,103,37,.22)');glow.addColorStop(1,'rgba(190,103,37,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,900,650);
  ctx.strokeStyle='rgba(255,175,78,.48)';ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(13,13,874,624,28);ctx.stroke();
  ctx.fillStyle='#ffb34f';ctx.font='900 56px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('COMBO',450,69);
  ctx.strokeStyle='rgba(255,188,112,.42)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(95,119);ctx.lineTo(805,119);ctx.stroke();
  const items=contents.slice(0,4),cols=items.length<3?items.length:2,rows=Math.ceil(items.length/cols),cellW=730/cols,cellH=rows===1?420:220;
  const names=items.map(({name})=>name);
  for(let i=0;i<items.length;i++){
    const {name,quantity}=items[i],row=Math.floor(i/cols),col=i%cols;
    const rowCount=Math.min(cols,items.length-row*cols),x=(900-rowCount*cellW)/2+col*cellW+(cellW-300)/2,y=137+row*cellH;
    const kind=name.toLowerCase().includes('burguer')||name.toLowerCase().includes('hamb')?'burger':name.toLowerCase().includes('esfiha')?'esfiha':name.toLowerCase().includes('calzone')?'calzone':name.toLowerCase().includes('hot dog')?'hotdog':name.toLowerCase().includes('espetinho')?'espetinho':name.toLowerCase().includes('batata')?'batata':name.toLowerCase().includes('suco')?'suco':name.toLowerCase().includes('cerveja')?'cerveja':name.toLowerCase().includes('coca')||name.toLowerCase().includes('guarana')||name.toLowerCase().includes('sprite')||name.toLowerCase().includes('fanta')?'cola':'pizza';
    const im=await imageFrom(new URL(`../assets/combo-products/${PRODUCT_ASSETS[kind]||'pizza.webp'}`,import.meta.url).href);
    const maxW=rows===1?270:235,maxH=rows===1?245:155,scale=Math.min(maxW/im.width,maxH/im.height),iw=im.width*scale,ih=im.height*scale;
    ctx.save();ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=18;ctx.drawImage(im,x+(300-iw)/2,y,iw,ih);ctx.restore();
    ctx.fillStyle='#fff3df';ctx.font=`800 ${name.length>19?23:29}px system-ui, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(`${quantity>1?quantity+' × ':''}${name}`,x+150,y+(rows===1?300:185),300);
  }
  const footer=names.join('  •  ');ctx.fillStyle='#ffb34f';ctx.font=`700 ${footer.length>52?18:22}px system-ui, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(footer,450,610,790);
  let data=out.toDataURL('image/jpeg',.9);if(data.length>1133300)data=out.toDataURL('image/jpeg',.78);return data;
}
export function suggestName(text,foods){return suggestedTitle(parseContents(text,foods||[]));}
export function createArtworkEditor(container,onChange){
  container.innerHTML='<p class="muted" role="status" id="artStatus"></p>';const status=container.querySelector('#artStatus');let generation=0;
  function clear(){generation++;container.hidden=true;status.textContent='';onChange('',false);}
  async function load(data){clear();const mine=generation;container.hidden=false;status.textContent='Lendo a arte e montando o card do combo…';
    const source=await imageFrom(data);if(mine!==generation)return null;
    const scan=canvas(1200,1200),scale=Math.min(1,1200/Math.max(source.width,source.height));scan.width=Math.max(2,Math.round(source.width*scale));scan.height=Math.max(2,Math.round(source.height*scale));scan.getContext('2d').drawImage(source,0,0,scan.width,scan.height);
    const [ocr,vision]=await Promise.allSettled([readSourceText(source),detectFoods(scan)]);if(mine!==generation)return null;
    const foods=vision.status==='fulfilled'?vision.value.filter(f=>f.score>=.32):[],contents=parseContents(ocr.status==='fulfilled'?ocr.value:'',foods);
    if(!contents.length)throw Error('Não consegui identificar os produtos e nomes da arte. Envie uma imagem mais nítida, com os itens e os nomes visíveis.');
    const dataUrl=await makeCard(contents);if(mine!==generation)return null;onChange(dataUrl,true);status.textContent=`Card pronto para o cardápio · ${contents.map(x=>`${x.quantity>1?x.quantity+' × ':''}${x.name}`).join(' · ')}`;return suggestedTitle(contents);
  }
  return {load,clear};
}
