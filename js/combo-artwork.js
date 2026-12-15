const labels={pizza:'Pizza','hot dog':'Hot dog',sandwich:'Sanduíche',cake:'Bolo',donut:'Donut',bottle:'Bebida',cup:'Bebida',bowl:'Porção','wine glass':'Bebida',banana:'Banana',apple:'Maçã',orange:'Laranja',broccoli:'Brócolis',carrot:'Cenoura'};
const terms=[
  [/\bx\s*[- ]?\s*(?:burguer|burger|hamburguer)\b/,'X-burguer'],
  [/\b(?:hamburguer|hamburger|burguer|burger)\b/,'Hambúrguer'],
  [/\bpizza(?:s)?\b/,'Pizza'],[/\bhot\s*dog(?:s)?\b/,'Hot dog'],
  [/\b(?:coca[\s-]*cola|coca)\b/,'Coca-Cola'],[/\b(?:guarana)\b/,'Guaraná'],
  [/\b(?:sprite)\b/,'Sprite'],[/\b(?:fanta)\b/,'Fanta'],[/\b(?:heineken)\b/,'Heineken'],
  [/\b(?:batata(?:s)?\s+frita(?:s)?)\b/,'Batata frita'],[/\b(?:esfiha(?:s)?)\b/,'Esfiha'],
  [/\b(?:calzone(?:s)?)\b/,'Calzone'],[/\b(?:suco(?:s)?)\b/,'Suco'],
  [/\b(?:refrigerante(?:s)?)\b/,'Refrigerante'],[/\b(?:espetinho(?:s)?)\b/,'Espetinho'],
  [/\b(?:cerveja(?:s)?)\b/,'Cerveja'],[/\b(?:sanduiche(?:s)?)\b/,'Sanduíche']
];
export function suggestName(text,foods) {
  const clean=String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const found=[];
  for (const [pattern,label] of terms) {
    const match=pattern.exec(clean);
    if (!match || (label==='Hambúrguer' && found.some(x=>x.includes('burguer')))) continue;
    const preceding=clean.slice(Math.max(0,match.index-5),match.index);
    const quantity=preceding.match(/(?:^|\s)([2-9]|1[0-9])\s*(?:x\s*)?$/)?.[1];
    found.push((quantity ? quantity+' ' : '')+label);
  }
  if (!found.length) for (const food of foods||[]) {
    const label=labels[food.label]; if(label&&!found.includes(label)) found.push(label);
  }
  return found.length ? ('Combo de '+found.slice(0,4).join(' + ')).slice(0,180) : 'Combo especial';
}
function imageFrom(data) {
  return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=data;});
}
function canvas(w,h) {const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
// Substitui a região selecionada por uma interpolação das bordas próximas.
function eraseArea(c,rect,buffer=null) {
  const ctx=c.getContext('2d',{willReadFrequently:true}), w=c.width,h=c.height;
  const x=clamp(Math.floor(rect.x),1,w-2), y=clamp(Math.floor(rect.y),1,h-2);
  const right=clamp(Math.ceil(rect.x+rect.w),x+1,w-1), bottom=clamp(Math.ceil(rect.y+rect.h),y+1,h-1);
  if(right<=x||bottom<=y)return;
  const img=buffer?.img||ctx.getImageData(0,0,w,h), data=img.data, src=buffer?.src||new Uint8ClampedArray(data);
  for(let py=y;py<bottom;py++)for(let px=x;px<right;px++){
    const dx=(px-x+1)/(right-x+1),dy=(py-y+1)/(bottom-y+1);
    const a=(py*w+x-1)*4,b=(py*w+right)*4,t=((y-1)*w+px)*4,z=(bottom*w+px)*4,i=(py*w+px)*4;
    const horizontal=1/Math.max(1,Math.min(px-x+1,right-px)), vertical=1/Math.max(1,Math.min(py-y+1,bottom-py));
    for(let k=0;k<3;k++)data[i+k]=((src[a+k]*(1-dx)+src[b+k]*dx)*horizontal+(src[t+k]*(1-dy)+src[z+k]*dy)*vertical)/(horizontal+vertical);
  }
  if(!buffer)ctx.putImageData(img,0,0);
}
export function createArtworkEditor(container, onChange) {
  container.innerHTML=`<p class="muted" id="artStatus" role="status"></p>
    <details id="artAdjust"><summary>Ajustar recortes e remover áreas</summary>
      <p class="muted">Arraste sobre a imagem para selecionar um produto ou uma área com texto, preço ou logo.</p>
      <canvas id="artSource" aria-label="Imagem para selecionar áreas"></canvas>
      <div class="actions"><button type="button" class="secondary" id="artAdd">Adicionar recorte</button>
      <button type="button" class="secondary" id="artErase">Remover área</button>
      <button type="button" class="secondary" id="artReset">Restaurar</button></div>
    </details><div id="artCrops"></div>
    <label class="product-active" id="artConfirmLabel" hidden><input type="checkbox" id="artConfirm"> Conferi a imagem e ela mostra somente os produtos.</label>`;
  const q=id=>container.querySelector('#'+id), source=q('artSource'), status=q('artStatus');
  let original=null,working=null,crops=[],selection=null,start=null,version=0,confirmed=false;
  const notify=()=>{confirmed=false;q('artConfirm').checked=false;onChange(render(),false);};
  function renderSource(){
    if(!working)return;
    source.width=working.width;source.height=working.height;
    const ctx=source.getContext('2d');ctx.drawImage(working,0,0);
    if(selection){ctx.strokeStyle='#ff9b23';ctx.lineWidth=Math.max(2,source.width/250);ctx.strokeRect(selection.x,selection.y,selection.w,selection.h);}
  }
  function render(){
    if(!working||!crops.length)return '';
    const out=canvas(900,650),ctx=out.getContext('2d'),bg=ctx.createRadialGradient(450,280,20,450,320,650);
    bg.addColorStop(0,'#604331');bg.addColorStop(1,'#1b1511');ctx.fillStyle=bg;ctx.fillRect(0,0,900,650);
    const cols=crops.length===1?1:crops.length<=4?2:3,rows=Math.ceil(crops.length/cols),cw=840/cols,ch=590/rows;
    crops.forEach((crop,i)=>{
      const sw=crop.cutout?.width||crop.w,sh=crop.cutout?.height||crop.h;
      const scale=Math.min((cw-24)/sw,(ch-24)/sh),w=sw*scale,h=sh*scale;
      const x=30+(i%cols)*cw+(cw-w)/2,y=30+Math.floor(i/cols)*ch+(ch-h)/2;
      if(crop.cutout){ctx.drawImage(crop.cutout,x,y,w,h);return;}
      ctx.save();ctx.beginPath();
      if(crop.round)ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
      else ctx.roundRect(x,y,w,h,Math.min(12,w/8,h/8));
      ctx.clip();ctx.drawImage(working,crop.x,crop.y,crop.w,crop.h,x,y,w,h);ctx.restore();
    });
    let data=out.toDataURL('image/jpeg',0.88);
    if(data.length>1133300)data=out.toDataURL('image/jpeg',0.65);
    return data;
  }
  function list(){
    const box=q('artCrops');box.replaceChildren();
    crops.forEach((crop,i)=>{
      const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Remover recorte '+(i+1);
      b.onclick=()=>{crops.splice(i,1);list();notify();};box.append(b);
    });
    q('artConfirmLabel').hidden=!crops.length;
  }
  function point(e){const r=source.getBoundingClientRect();return {x:clamp((e.clientX-r.left)*source.width/r.width,0,source.width),y:clamp((e.clientY-r.top)*source.height/r.height,0,source.height)};}
  source.onpointerdown=e=>{if(!working)return;start=point(e);selection=null;source.setPointerCapture(e.pointerId);};
  source.onpointermove=e=>{if(!start)return;const p=point(e);selection={x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(p.x-start.x),h:Math.abs(p.y-start.y)};renderSource();};
  source.onpointerup=()=>{start=null;};source.onpointercancel=()=>{start=null;selection=null;renderSource();};
  q('artAdd').onclick=()=>{if(!selection||selection.w<12||selection.h<12||crops.length>=9)return;const crop={...selection,round:false};crops.push(crop);selection=null;renderSource();list();notify();
    const current=version,src=working;
    import('./combo-segment.js?v=20261215-produtos').then(m=>m.segmentCrops(src,[crop])).then(([cut])=>{
      if(current===version&&crops.includes(crop)&&cut){crop.cutout=cut;notify();}
    }).catch(()=>{});};
  q('artErase').onclick=()=>{if(!selection||selection.w<3||selection.h<3||!working)return;eraseArea(working,selection);selection=null;renderSource();notify();};
  q('artReset').onclick=()=>{if(!original)return;working.getContext('2d').drawImage(original,0,0);crops=[];selection=null;renderSource();list();notify();};
  q('artConfirm').onchange=()=>{confirmed=q('artConfirm').checked;onChange(render(),confirmed);};
  function clear(){container.inert=false;version++;original=null;working=null;crops=[];selection=null;start=null;container.hidden=true;onChange('',false);q('artAdjust').open=false;}
  async function load(data){
    clear();const current=version;container.hidden=false;container.inert=true;status.textContent='Analisando produtos e textos da arte…';
    try {
      const img=await imageFrom(data);if(current!==version)return null;
      const scale=Math.min(1,1200/Math.max(img.width,img.height));
      original=canvas(Math.max(2,Math.round(img.width*scale)),Math.max(2,Math.round(img.height*scale)));
      original.getContext('2d').drawImage(img,0,0,original.width,original.height);
      working=canvas(original.width,original.height);working.getContext('2d').drawImage(original,0,0);
      renderSource();q('artAdjust').open=true;
      const [ocr,vision]=await Promise.allSettled([
        import('./combo-ocr.js?v=20261215-produtos').then(m=>m.readArtwork(original.toDataURL('image/png'))),
        import('../assets/vision/food-vision.js').then(m=>m.detectFoods(original))
      ]);
      if(current!==version)return null;
      const words=ocr.status==='fulfilled'?ocr.value.words:[];
      if(words.length){
        const ctx=working.getContext('2d',{willReadFrequently:true}),img=ctx.getImageData(0,0,working.width,working.height);
        const buffer={img,src:new Uint8ClampedArray(img.data)};
        for(const word of words)eraseArea(working,{x:word.x-2,y:word.y-2,w:word.w+4,h:word.h+4},buffer);
        ctx.putImageData(img,0,0);
      }
      const foods=vision.status==='fulfilled'?vision.value:[];
      crops=foods.slice(0,9).map(({box:[x,y,w,h],label})=>{
        x=clamp(x,0,working.width-1);y=clamp(y,0,working.height-1);
        return {x,y,w:Math.min(w,working.width-x),h:Math.min(h,working.height-y),round:label==='pizza'||label==='donut'};
      }).filter(c=>c.w>=12&&c.h>=12);
      if(crops.length){
        try {
          status.textContent='Separando os produtos do fundo…';
          const {segmentCrops}=await import('./combo-segment.js?v=20261215-produtos');
          const cuts=await segmentCrops(working,crops);
          if(current!==version)return null;
          crops.forEach((crop,i)=>{if(cuts[i])crop.cutout=cuts[i];});
        }catch{/* Os recortes continuam disponíveis para ajuste manual. */}
      }
      status.textContent=crops.length?'Recortes sugeridos. Confira a prévia e ajuste se houver texto ou logo.':'Não foi possível identificar produtos. Selecione cada produto e clique em Adicionar recorte.';
      renderSource();list();notify();
      return suggestName(ocr.status==='fulfilled'?ocr.value.text:'',foods);
    } catch {
      if(current===version)status.textContent='Não foi possível preparar a arte. Escolha outra imagem.';
      return null;
    } finally {if(current===version)container.inert=false;}
  }
  return {load,clear,isConfirmed:()=>confirmed};
}
