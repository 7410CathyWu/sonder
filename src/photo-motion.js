// Keep the current decoded photograph visible while preparing its replacement.
export const PHOTO_DEVELOP_MS=2400;
const transitions=new WeakMap(),pending=new WeakMap();
const reducedMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.dataset.motion==='reduced';
// Lift the shadows first, then let colour emerge across the whole print.
const exposure=[
  {filter:'grayscale(1) brightness(.30) contrast(.72)',offset:0},
  {filter:'grayscale(1) brightness(.83) contrast(.91)',offset:.23},
  {filter:'grayscale(.62) brightness(.96) contrast(.98)',offset:.52},
  {filter:'grayscale(.14) brightness(1) contrast(1)',offset:.81},
  {filter:'grayscale(0) brightness(1) contrast(1)',offset:1}
];
// A new print can develop from black on entry. Subsequent prints keep
// their luminance as they pick up colour so paging never pulses dark.
const pageExposure=[{filter:'grayscale(1)'},{filter:'grayscale(0)'}];
function develop(image,previousReady=false,browsing=false){
  if(previousReady)return image.animate(pageExposure,{duration:browsing?480:1050,easing:'ease-out',fill:'both'});
  return image.animate(exposure,{duration:PHOTO_DEVELOP_MS,easing:'ease-in-out',fill:'both'});
}
// The opening film can outlast the gallery's first paint.
export function revealCurrentPhoto(image){
  if(!image.isConnected||!image.naturalWidth||pending.has(image)||transitions.has(image)||reducedMotion()||!image.animate)return;
  const animation=develop(image);
  const state={cancel:()=>animation.cancel()};
  transitions.set(image,state);
  const finish=()=>{
    if(transitions.get(image)===state)transitions.delete(image);
    animation.cancel();
  };
  animation.finished.then(finish,finish);
  return animation.finished.catch(()=>{});
}
export function cancelPhotoTransition(image){
  pending.get(image)?.cancel();
  transitions.get(image)?.cancel();
}
export function preparePhoto(url, priority='high'){
  const image=new Image();
  image.decoding='async';
  image.fetchPriority=priority;
  image.src=url;
  return {url,image,ready:image.decode().then(()=>true,()=>false)};
}
export async function transitionPhoto(image,nextURL,mode='fade',preload){
  // A new request supersedes pending decodes, not the photo still on screen.
  pending.get(image)?.cancel();
  let cancelled=false,overlay=null,prepared=null,animations=[],release;
  const stopped=new Promise(resolve=>{release=resolve;});
  const state={
    cancel(){
      if(cancelled)return;
      cancelled=true;
      prepared?.removeAttribute('src');
      overlay?.remove();
      for(const a of animations)a.cancel();
      release(false);
    }
  };
  pending.set(image,state);
  try{
    const hasSource=Boolean(image.getAttribute('src'));
    if(hasSource&&image.src===new URL(nextURL,document.baseURI).href&&image.complete&&image.naturalWidth)return true;
    const request=preload?.url===nextURL?preload:preparePhoto(nextURL);
    prepared=request.image;
    prepared.fetchPriority='high';
    const decoded=await Promise.race([request.ready,stopped]);
    if(!decoded||cancelled||(!image.isConnected&&hasSource))return false;
    // An initially empty photo may be prepared during the synchronous page mount.
    // Its owner must call cancelPhotoTransition on dispose, just as for later changes.
    const previousReady=hasSource&&image.complete&&image.naturalWidth>0;
    const previousFilter=previousReady?getComputedStyle(image).filter:'none';
    pending.delete(image);
    transitions.get(image)?.cancel();
    transitions.set(image,state);
    if(reducedMotion()||typeof image.animate!=='function'){image.src=nextURL;return true;}
    if(previousReady){
      // A portrait and a landscape do not share a crop. Fade the outgoing
      // print in its own frame while the new one takes its natural size.
      const old=image.cloneNode();
      old.alt='';old.removeAttribute('id');old.style.filter=previousFilter;old.decoding='sync';
      const frame=image.parentElement;
      if(frame.matches('.idol-film-frame')&&mode!=='deal-print'&&mode!=='deal'){
        overlay=document.createElement('span');
        overlay.className='idol-film-frame';
        overlay.append(old);
        Object.assign(overlay.style,{position:'absolute',left:frame.offsetLeft+'px',top:frame.offsetTop+'px',
          width:frame.offsetWidth+'px',height:frame.offsetHeight+'px',pointerEvents:'none',zIndex:'3'});
        frame.after(overlay);
      }else{
        const style=getComputedStyle(image);overlay=old;
        Object.assign(overlay.style,{position:'absolute',left:image.offsetLeft+'px',top:image.offsetTop+'px',width:image.clientWidth+'px',height:image.clientHeight+'px',objectFit:style.objectFit,objectPosition:style.objectPosition,pointerEvents:'none',zIndex:'1'});
        frame.append(overlay);
      }
      overlay.setAttribute('aria-hidden','true');
    }
    image.src=nextURL;
    const options={duration:mode==='browse'?260:mode==='deal'?220:mode==='fade'?600:mode==='slide'?500:420,easing:'cubic-bezier(.22,.7,.2,1)',fill:'both'};
    if(mode==='develop'||mode==='deal-print'||mode==='browse-print'){
      animations.push(develop(image,hasSource,mode==='browse-print'));
      if(overlay)animations.push(overlay.animate([{opacity:1},{opacity:0}],{duration:mode==='browse-print'?110:mode==='deal-print'?180:320,easing:'ease-in-out',fill:'both'}));
    }else if(!overlay){
      animations.push(image.animate([{opacity:0},{opacity:1}],options));
    }else if(mode==='browse'||mode==='fade'||mode==='deal'){
      animations.push(overlay.animate([{opacity:1},{opacity:0}],options));
    }else{
      const axis=mode==='slide'?'X':'Y';
      animations.push(image.animate([{transform:`translate${axis}(100%)`},{transform:`translate${axis}(0)`}],options),overlay.animate([{transform:`translate${axis}(0)`},{transform:`translate${axis}(-100%)`}],options));
    }
    if(overlay){
      const fading=overlay;
      animations.at(-1).finished.then(()=>fading.remove(),()=>fading.remove());
    }
    await Promise.race([Promise.allSettled(animations.map(a=>a.finished)),stopped]);
    return !cancelled;
  }catch{return false;}
  finally{
    prepared=null;overlay?.remove();for(const a of animations)a.cancel();
    if(pending.get(image)===state)pending.delete(image);
    if(transitions.get(image)===state)transitions.delete(image);
  }
}
