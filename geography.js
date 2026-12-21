'use strict';
const worldNames=new Intl.DisplayNames(['es'],{type:'region'});
const normalizePlace=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const countryName=code=>code==='XK'?'Kosovo':worldNames.of(code);
const worldCatalog=Object.keys(WORLD_CITIES).map(code=>({code,name:countryName(code)})).sort((a,b)=>a.name.localeCompare(b.name,'es'));
const cityQuery=(city,code)=>city+', '+countryName(code);
function getSearchLocation(){
 const raw=$('location').value.trim(),code=$('countrySelect').value;
 return raw&&code&&!raw.includes(',')&&!raw.includes(';')?cityQuery(raw,code):raw;
}
function catalogGeocode(q){
 const code=$('countrySelect').value, city=$('citySelect').value;
 if(code&&city&&normalizePlace(cityQuery(city,code))===normalizePlace(q)){
  const coords=WORLD_CITIES[code]?.[city];if(coords)return {lat:coords[0],lon:coords[1],name:q};
 }
 // Covers manual input using a fully qualified city.
 const key=normalizePlace(q);
 for(const {code:cc,name} of worldCatalog){
  if(!key.endsWith(', '+normalizePlace(name)))continue;
  const cityKey=key.slice(0,-normalizePlace(name).length-2);
  for(const [name2,coords] of Object.entries(WORLD_CITIES[cc]))if(coords&&normalizePlace(name2)===cityKey)return {lat:coords[0],lon:coords[1],name:q};
 }
 return null;
}
function zoomForRadius(rad){
 const lat=Math.max(-85,Math.min(85,center.lat));
 const size=Math.max(180,Math.min(map.clientWidth||400,map.clientHeight||340)-52);
 return Math.max(2,Math.min(18,Math.floor(Math.log2(156543.03392*Math.cos(lat*Math.PI/180)*size/(2*rad)))));
}
function drawSearchRadius(){
 const ring=$('searchRadiusRing');if(!ring)return;
 const rad=Number($('radius').value),metersPerPixel=156543.03392*Math.cos(center.lat*Math.PI/180)/2**zoom;
 const diameter=Math.min(100000,2*rad/metersPerPixel);
 ring.style.width=diameter+'px';ring.style.height=diameter+'px';
 $('radiusReadout').textContent=(rad/1000).toLocaleString('es')+' km · zoom '+zoom;
}
function geographySetup(){
 const country=$('countrySelect'),city=$('citySelect'),loc=$('location');
 country.replaceChildren(new Option('Cualquier país / manual',''),...worldCatalog.map(x=>new Option(x.name,x.code)));
 function populate(preferred=''){
  const entries=Object.keys(WORLD_CITIES[country.value]||{});
  city.replaceChildren(new Option(entries.length?'Selecciona una ciudad':'Escribe una ciudad manualmente',''),...entries.map(n=>new Option(n,n)));
  city.disabled=!entries.length;
  if(preferred&&entries.includes(preferred))city.value=preferred;
 }
 country.value='CO';populate('Pereira');
 country.addEventListener('change',()=>{
  populate();loc.value='';loc.placeholder=country.value?'Ej. ciudad, barrio o dirección':'Ciudad, país o coordenadas';updateGoogleSearch();loc.focus();
 });
 city.addEventListener('change',()=>{
  if(!city.value){loc.value='';loc.focus();updateGoogleSearch();return}
  const q=cityQuery(city.value,country.value);loc.value=q;updateGoogleSearch();
  const point=catalogGeocode(q);
  if(point){center={lat:point.lat,lon:point.lon};zone=q;$('mapLocation').textContent=q;zoom=zoomForRadius(Number($('radius').value));drawMap()}
 });
 loc.addEventListener('input',()=>{if(city.value&&normalizePlace(loc.value)!==normalizePlace(cityQuery(city.value,country.value)))city.value=''});
 $('radius').addEventListener('change',()=>{zoom=zoomForRadius(Number($('radius').value));drawMap()});
 // Keep the local server's processing limits explicit rather than silently reducing radius.
 $('sourceMode').addEventListener('change',()=>{$('radiusHint').textContent=$('sourceMode').value==='overture'?'Servidor local: hasta 5 km. Usa Overture directo o tu base para radios mayores.':'Radios amplios pueden devolver resultados parciales.'});
 if($('sourceMode').value==='overture')$('radiusHint').textContent='Servidor local: hasta 5 km. Usa Overture directo o tu base para radios mayores.';
 drawMap();
}
