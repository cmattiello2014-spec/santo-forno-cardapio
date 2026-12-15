let taskPromise;
async function getTask() {
  if(!taskPromise)taskPromise=(async()=>{
    const base=new URL('../assets/segment/',import.meta.url);
    const {FilesetResolver,InteractiveSegmenter}=await import(new URL('vision_bundle.mjs',base).href);
    const files=await FilesetResolver.forVisionTasks(new URL('wasm',base).href);
    return InteractiveSegmenter.createFromOptions(files,{
      baseOptions:{modelAssetPath:new URL('magic_touch.tflite',base).href},
      outputConfidenceMasks:true,outputCategoryMask:false
    });
  })().catch(e=>{taskPromise=null;throw e;});
  return taskPromise;
}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
export async function segmentCrops(source,crops) {
  const task=await getTask(), results=[];
  for(const crop of crops) {
    const pad=Math.max(8,Math.round(Math.max(crop.w,crop.h)*0.12));
    const x=Math.max(0,Math.floor(crop.x-pad)),y=Math.max(0,Math.floor(crop.y-pad));
    const w=Math.min(source.width-x,Math.ceil(crop.x+crop.w+pad)-x),h=Math.min(source.height-y,Math.ceil(crop.y+crop.h+pad)-y);
    const part=canvas(w,h),ctx=part.getContext('2d');ctx.drawImage(source,x,y,w,h,0,0,w,h);
    const result=task.segment(part,{keypoint:{x:(crop.x+crop.w/2-x)/w,y:(crop.y+crop.h/2-y)/h}});
    try {
      const mask=result.confidenceMasks?.[0];
      if(!mask){results.push(null);continue;}
      const values=mask.getAsFloat32Array(),mw=mask.width,mh=mask.height;
      const mc=canvas(mw,mh),mctx=mc.getContext('2d'),pixels=mctx.createImageData(mw,mh);
      let occupied=0;
      for(let i=0;i<values.length;i++){
        const a=Math.max(0,Math.min(1,(values[i]-0.35)/0.3));
        if(a>0.5)occupied++;
        pixels.data[i*4]=255;pixels.data[i*4+1]=255;pixels.data[i*4+2]=255;pixels.data[i*4+3]=Math.round(a*255);
      }
      if(occupied<values.length*0.06||occupied>values.length*0.94){results.push(null);continue;}
      mctx.putImageData(pixels,0,0);ctx.globalCompositeOperation='destination-in';ctx.drawImage(mc,0,0,w,h);ctx.globalCompositeOperation='source-over';
      const rgba=ctx.getImageData(0,0,w,h).data;let left=w,top=h,right=0,bottom=0;
      for(let py=0;py<h;py++)for(let px=0;px<w;px++)if(rgba[(py*w+px)*4+3]>40){left=Math.min(left,px);top=Math.min(top,py);right=Math.max(right,px);bottom=Math.max(bottom,py);}
      if(right<=left||bottom<=top){results.push(null);continue;}
      const cut=canvas(right-left+1,bottom-top+1);cut.getContext('2d').drawImage(part,left,top,cut.width,cut.height,0,0,cut.width,cut.height);results.push(cut);
    } finally {result.close();}
  }
  return results;
}
