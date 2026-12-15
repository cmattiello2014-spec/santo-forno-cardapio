function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function imageFrom(src){return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=src;});}
function fitImage(source){
  const scale=Math.min(1,1200/source.width,800/source.height),w=Math.max(1,Math.round(source.width*scale)),h=Math.max(1,Math.round(source.height*scale));
  const c=canvas(w,h);c.getContext('2d').drawImage(source,0,0,w,h);let quality=.92,data=c.toDataURL('image/jpeg',quality);
  while(data.length>1133300&&quality>.48){quality-=.1;data=c.toDataURL('image/jpeg',quality);}
  if(data.length>1133300)throw Error('Esta imagem está muito pesada para publicar. Envie uma versão menor.');
  return data;
}
export function suggestName(){return '';}
export function createArtworkEditor(container,onChange){
  container.innerHTML='<p class="muted" role="status" id="artStatus"></p>';const status=container.querySelector('#artStatus');let generation=0;
  function clear(){generation++;container.hidden=true;status.textContent='';onChange('',false);}
  async function load(data){clear();const mine=generation;container.hidden=false;status.textContent='Ajustando a imagem ao formato do cardápio…';
    const source=await imageFrom(data);if(mine!==generation)return null;
    const output=fitImage(source);if(mine!==generation)return null;
    onChange(output,true);status.textContent='Imagem pronta para o cardápio. A arte original foi preservada.';return '';
  }
  return {load,clear};
}
