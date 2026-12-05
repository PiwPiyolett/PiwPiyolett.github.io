/**
 * Runs in <head> BEFORE React hydrates, so the saved hue and language are applied
 * on the very first paint (no flash of the default red / wrong language attribute).
 * It also starts the intro: data-phase="loading" hides the content until the loader finishes.
 * Keep it tiny, dependency-free ES5.
 */
export const HUE_KEY = "ariqo:hue";
export const LANG_KEY = "ariqo:lang";

export const bootScript = `(function(){try{
var d=document.documentElement;
var h=localStorage.getItem('${HUE_KEY}');
if(h!==null&&!isNaN(+h))d.style.setProperty('--hue',h);
var l=localStorage.getItem('${LANG_KEY}');
if(l!=='id'&&l!=='en'){
  var n=((navigator.languages&&navigator.languages[0])||navigator.language||'en').toLowerCase();
  l=(n.indexOf('id')===0||n.indexOf('in')===0)?'id':'en';
}
d.lang=l;
var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
d.dataset.phase=rm?'ready':'loading';
if(!rm){
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  window.scrollTo(0,0);
  /* failsafe: never leave the page hidden if the intro breaks */
  setTimeout(function(){if(d.dataset.phase!=='ready')d.dataset.phase='ready';},9000);
}
}catch(e){}})();`;
