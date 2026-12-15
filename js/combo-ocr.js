let library;
function loadLibrary() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (!library) library = new Promise((resolve,reject) => {
    const script = document.createElement('script');
    script.src = new URL('assets/ocr/tesseract.min.js',document.baseURI).href;
    script.onload = () => resolve(window.Tesseract);
    script.onerror = () => { library = null; script.remove(); reject(Error('Leitura da arte indisponível.')); };
    document.head.append(script);
  });
  return library;
}
export async function readArtwork(image) {
  const tesseract = await loadLibrary();
  const base = new URL('assets/ocr/',document.baseURI).href;
  const worker = await tesseract.createWorker('por',1,{
    workerPath:base+'worker.min.js',
    corePath:base+'tesseract-core-lstm.wasm.js',
    langPath:base,
    workerBlobURL:false
  });
  try {
    const {data} = await worker.recognize(image);
    return String(data.text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).join(' · ').replace(/\s+/g,' ').slice(0,500);
  } finally { await worker.terminate(); }
}
