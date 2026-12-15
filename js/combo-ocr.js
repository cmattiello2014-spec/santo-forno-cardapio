let library;
function loadLibrary() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (!library) library = new Promise((resolve,reject) => {
    const script=document.createElement('script');
    script.src=new URL('assets/ocr/tesseract.min.js',document.baseURI).href;
    script.onload=()=>resolve(window.Tesseract);
    script.onerror=()=>{library=null;script.remove();reject(Error('Leitura da arte indisponível.'));};
    document.head.append(script);
  });
  return library;
}
export async function readArtwork(image) {
  const tesseract=await loadLibrary(), base=new URL('assets/ocr/',document.baseURI).href;
  const worker=await tesseract.createWorker('por',1,{workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.wasm.js',langPath:base,workerBlobURL:false});
  try {
    const images=Array.isArray(image)?image:[image],readings=[];
    for(const source of images)readings.push(await worker.recognize(source,{}, {text:true,tsv:true}));
    const data=readings[0]?.data||{text:'',tsv:''};
    const words=String(data.tsv||'').split('\n').slice(1).map(line=>line.split('\t'))
      .filter(c=>c.length>=12 && Number(c[10])>=60 && c[11].trim().length>=2)
      .map(c=>({x:+c[6],y:+c[7],w:+c[8],h:+c[9]}));
    return {text:readings.map(x=>String(x.data?.text||'')).join('\n'),words};
  } finally {await worker.terminate();}
}
