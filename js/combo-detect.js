import {detectFoods} from '../assets/vision/food-vision.js';
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function sharpBand(source) {
  const w=180,h=Math.min(1000,Math.max(80,Math.round(source.height/source.width*w))),c=canvas(w,h),ctx=c.getContext('2d');
  ctx.drawImage(source,0,0,w,h);const p=ctx.getImageData(0,0,w,h).data,rows=[];
  const lum=i=>p[i]*0.3+p[i+1]*0.59+p[i+2]*0.11;
  for(let y=1;y<h;y++){
    let sum=0;
    for(let x=1;x<w;x++){const i=(y*w+x)*4;sum+=Math.abs(lum(i)-lum(i-4))+Math.abs(lum(i)-lum(i-w*4));}
    rows.push(sum/(w-1));
  }
  const smooth=rows.map((_,i)=>{let s=0,n=0;for(let j=Math.max(0,i-4);j<=Math.min(rows.length-1,i+4);j++){s+=rows[j];n++;}return s/n;});
  const peak=Math.max(...smooth),threshold=peak*0.38;
  let runs=[],a=-1;
  for(let i=0;i<=smooth.length;i++){
    if(i<smooth.length&&smooth[i]>=threshold){if(a<0)a=i;}
    else if(a>=0){runs.push([a,i-1]);a=-1;}
  }
  runs.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
  if(!runs.length||runs[0][1]-runs[0][0]<h*0.2)return [0,source.height*0.15,source.width,source.height*0.7];
  const [top,bottom]=runs[0],pad=Math.round(h*0.025);
  const y=Math.max(0,(top-pad)/h*source.height),end=Math.min(source.height,(bottom+pad+1)/h*source.height);
  return [0,y,source.width,end-y];
}
function iou(a,b){
  const x=Math.max(a[0],b[0]),y=Math.max(a[1],b[1]),r=Math.min(a[0]+a[2],b[0]+b[2]),d=Math.min(a[1]+a[3],b[1]+b[3]);
  const overlap=Math.max(0,r-x)*Math.max(0,d-y);
  return overlap/(a[2]*a[3]+b[2]*b[3]-overlap||1);
}
export async function detectArtwork(source) {
  const band=sharpBand(source),[bx,by,bw,bh]=band;
  const regions=[
    band,
    [bx,by+bh*0.34,bw*0.76,bh*0.60],
    [bx+bw*0.64,by+bh*0.18,bw*0.36,bh*0.64],
    [0,source.height*0.24,source.width,source.height*0.47]
  ];
  const found=[];
  for(const [rx,ry,rw,rh] of regions){
    if(rw<30||rh<30)continue;
    const c=canvas(Math.round(rw),Math.round(rh));c.getContext('2d').drawImage(source,rx,ry,rw,rh,0,0,c.width,c.height);
    const detections=await detectFoods(c);
    for(const item of detections){
      if(item.score<0.48)continue;
      const [x,y,w,h]=item.box;
      const box=[rx+x/c.width*rw,ry+y/c.height*rh,w/c.width*rw,h/c.height*rh];
      if(box[2]<20||box[3]<20)continue;
      found.push({...item,box});
    }
  }
  found.sort((a,b)=>b.score-a.score);
  const unique=[];
  for(const item of found){
    if(unique.some(other=>iou(item.box,other.box)>0.42))continue;
    unique.push(item);if(unique.length>=6)break;
  }
  return unique;
}
