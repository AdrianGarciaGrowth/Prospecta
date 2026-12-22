'use strict';
// Google Places content is transient and kept separate from the user's own audit and strategy.
let reviewLeadRecord=null,reviewChoices=[],reviewEpoch=0,reviewPlanText='',reviewApiPromise=null;
function reviewText(id){return $(id).value.trim()}
function reviewSafeURL(value){try{const u=new URL(value);return u.protocol==='https:'?u.href:''}catch{return ''}}
function reviewElem(tag,text,cls){const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el}
function reviewLink(label,url){const safe=reviewSafeURL(url);if(!safe)return reviewElem('span',label);const a=reviewElem('a',label);a.href=safe;a.target='_blank';a.rel='noopener noreferrer';return a}
function reviewList(){const all=new Map();for(const l of [...results,...crm])if(l?.id)all.set(String(l.id),leadRecord(l));return [...all.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),'es'))}
function refreshReviewLeads(){const sl=$('reviewLead'),current=sl.value;sl.replaceChildren(new Option('Escribir manualmente',''),...reviewList().map(l=>new Option(l.name+' · '+(l.address||l.zone||'Sin ubicación'),String(l.id))));if([...sl.options].some(o=>o.value===current))sl.value=current}
function clearReviewGoogle(){reviewEpoch++;reviewChoices=[];for(const id of ['reviewCandidates','reviewGoogleResults']){$(id).replaceChildren();$(id).classList.add('hide')}$('reviewApiStatus').textContent='Selecciona la ficha correcta antes de cargar opiniones.';$('reviewFind').disabled=false}
function updateReviewMaps(){const q=[reviewText('reviewName'),reviewText('reviewAddress')].filter(Boolean).join(' ');$('reviewMaps').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q||'negocios');$('reviewMaps').setAttribute('aria-disabled',q?'false':'true')}
function clearReviewPlan(){reviewPlanText='';$('reviewPlan').replaceChildren(reviewElem('div','Genera la estrategia con los datos actuales.','subtitle'));$('reviewCopyPlan').classList.add('hide');$('reviewMessageWrap').classList.add('hide')}
function fillReviewLead(l){reviewLeadRecord=l||null;$('reviewName').value=l?.name||'';$('reviewAddress').value=l?.address||l?.zone||'';$('reviewSector').value=l?.category||'';for(const id of ['reviewRating','reviewCount','reviewRequestLink'])$(id).value='';$('reviewOpportunity').value='unknown';clearReviewGoogle();clearReviewPlan();updateReviewMaps()}
function openReviews(l){if(!l)return;switchPage('reviews');refreshReviewLeads();$('reviewLead').value=String(l.id);fillReviewLead(l);window.scrollTo({top:0,behavior:'instant'})}
function reviewAttribution(target,p){target.append(reviewElem('div','Google Maps','google-attribution'));for(const a of (p?.attributions||[])){if(typeof a==='string'){target.append(reviewElem('div',a,'review-date'));continue}const name=a?.provider||a?.displayName||a?.name;if(name)target.append(reviewLink(name,a.providerURI||a.uri||''))}}
async function reviewLoadPlaces(){
 if(window.google?.maps?.importLibrary)return window.google.maps.importLibrary('places');
 if(reviewApiPromise)return reviewApiPromise;
 const key=reviewText('reviewApiKey');if(!key)throw Error('Introduce una clave de navegador restringida.');
 reviewApiPromise=new Promise((resolve,reject)=>{
  const script=document.createElement('script'),cb='prospectiumPlacesReady';
  function finish(error){clearTimeout(timer);delete window[cb];if(error){script.remove();reviewApiPromise=null;reject(error)}else resolve(window.google.maps.importLibrary('places'))}
  const timer=setTimeout(()=>finish(Error('Google no respondió. Revisa la clave y la conexión.')),20000);
  window[cb]=()=>finish();script.onerror=()=>finish(Error('No se pudo conectar a Google Places.'));
  script.async=true;script.src='https://maps.googleapis.com/maps/api/js?key='+encodeURIComponent(key)+'&v=weekly&loading=async&callback='+cb;
  document.head.append(script);
 }).catch(e=>{reviewApiPromise=null;throw e});
 return reviewApiPromise;
}
async function findReviewBusiness(){
 const name=reviewText('reviewName'),address=reviewText('reviewAddress');if(!name){toast('Escribe el nombre del negocio.');return}
 clearReviewGoogle();const epoch=reviewEpoch;$('reviewFind').disabled=true;$('reviewApiStatus').textContent='Consultando Google Places…';
 try{
  const {Place}=await reviewLoadPlaces();if(epoch!==reviewEpoch)return;
  const out=await Place.searchByText({textQuery:[name,address].filter(Boolean).join(', '),fields:['id','displayName','formattedAddress'],maxResultCount:5,language:'es'});if(epoch!==reviewEpoch)return;
  reviewChoices=out.places||[];const container=$('reviewCandidates');container.classList.remove('hide');container.replaceChildren();
  container.append(reviewElem('strong','Confirma el negocio correcto'));
  if(!reviewChoices.length){container.append(reviewElem('p','No se encontraron fichas. Ajusta el nombre o ubicación.'));reviewAttribution(container);$('reviewApiStatus').textContent='Sin coincidencias.';return}
  for(const p of reviewChoices){const button=reviewElem('button',undefined,'google-choice');button.type='button';button.append(reviewElem('strong',p.displayName||'Negocio'),reviewElem('div',p.formattedAddress||'Dirección no disponible'));button.onclick=()=>fetchBusinessReviews(p,epoch);container.append(button);if(p.attributions?.length)reviewAttribution(container,p)}
  reviewAttribution(container);$('reviewApiStatus').textContent='Elige una ficha para consultar sus opiniones. Esta segunda consulta puede generar cargos.';
 }catch(e){if(epoch===reviewEpoch)$('reviewApiStatus').textContent='No se pudo consultar Google Places. Verifica la clave, sus restricciones, las APIs y la facturación. Puedes seguir usando Google Maps directamente.'}
 finally{if(epoch===reviewEpoch)$('reviewFind').disabled=false}
}
async function fetchBusinessReviews(p,epoch){
 if(epoch!==reviewEpoch)return;const panel=$('reviewGoogleResults'),buttons=$('reviewCandidates').querySelectorAll('button');buttons.forEach(b=>b.disabled=true);$('reviewFind').disabled=true;panel.classList.remove('hide');panel.replaceChildren(reviewElem('p','Cargando opiniones de Google…'));$('reviewApiStatus').textContent='Consultando detalles…';
 try{
  await p.fetchFields({fields:['displayName','formattedAddress','rating','userRatingCount','reviews','googleMapsURI']});if(epoch!==reviewEpoch)return;
  panel.replaceChildren();panel.append(reviewElem('h3',p.displayName||'Negocio'),reviewElem('p',p.formattedAddress||''),reviewElem('strong',(p.rating!=null?p.rating+' / 5':'Calificación no disponible')+(p.userRatingCount!=null?' · '+p.userRatingCount.toLocaleString('es')+' opiniones':'')));
  if(p.googleMapsURI)panel.append(reviewLink('Ver ficha completa en Google Maps',p.googleMapsURI));
  const reviews=p.reviews||[];panel.append(reviewElem('p',reviews.length?'Muestra de hasta cinco opiniones facilitadas por Google, no todas las reseñas.':'Google Places no devolvió opiniones. Esto no prueba que la ficha no tenga reseñas.','review-date'));
  for(const r of reviews){
   const item=reviewElem('article',undefined,'review-entry'),author=r.authorAttribution||{};
   item.append(reviewLink(author.displayName||'Autor no disponible',author.uri),reviewElem('strong',r.rating!=null?'★ '+r.rating+' / 5':'Sin calificación'));
   if(r.relativePublishTimeDescription)item.append(reviewElem('span',r.relativePublishTimeDescription,'review-date'));
   if(r.text)item.append(reviewElem('p',typeof r.text==='string'?r.text:r.text.text||''));
   if(r.googleMapsURI)item.append(reviewLink('Abrir opinión en Google Maps',r.googleMapsURI));panel.append(item)
  }
  reviewAttribution(panel,p);$('reviewApiStatus').textContent='Ficha consultada. No se guarda el contenido recuperado.';
 }catch(e){if(epoch===reviewEpoch){panel.replaceChildren(reviewElem('p','No se pudieron cargar las opiniones. Revisa Google Places o abre la ficha directamente.'));$('reviewApiStatus').textContent='No se pudieron cargar los detalles.'}}
 finally{if(epoch===reviewEpoch){buttons.forEach(b=>b.disabled=false);$('reviewFind').disabled=false}}
}
function buildReviewStrategy(data){
 const name=data.name,sector=String(data.sector||'').toLowerCase(),rate=data.rating,count=data.count,op=data.opportunity,clients=data.clients,conversion=data.conversion;
 const estimate=Math.floor(clients*conversion/100),link=data.link||'[enlace oficial de reseñas]';
 let moment='después de completar la compra o prestar el servicio',service='la experiencia y el servicio recibido';
 if(/inmobil|real estate|propied|bienes ra[íi]ces/.test(sector)){moment='después de una visita asesorada, firma de contrato, entrega del inmueble o cierre de una gestión';service='la atención, la claridad de la asesoría y el acompañamiento'}
 else if(/restaur|caf[eé]|comida|food|bar/.test(sector)){moment='al finalizar la visita o al entregar un pedido';service='la comida, el trato y la experiencia'}
 else if(/salud|m[eé]dic|dent|clinic|health/.test(sector)){moment='después de la atención, sin revelar información personal ni clínica';service='la atención general y la experiencia, sin compartir información sensible'}
 else if(/hotel|aloj/.test(sector)){moment='después del check-out';service='la estancia y el servicio'}
 else if(/belleza|peluquer|spa|gimnas|fitness/.test(sector)){moment='después de la cita o de una sesión completada';service='la atención y la experiencia'}
 let focus='Completar el diagnóstico: confirma la ficha, el volumen de opiniones, la frecuencia y las respuestas del negocio.';
 if(op==='service'||(rate!=null&&rate<3.8))focus='Atender las causas recurrentes de insatisfacción, corregir procesos y responder con empatía, sin presionar por cambios de calificación. Continúa pidiendo opiniones a todos los clientes elegibles.';
 else if(op==='reply')focus='Establecer una rutina de atención: responder reseñas nuevas y pendientes de manera personalizada, con seguimiento de incidencias.';
 else if(op==='recent')focus='Recuperar continuidad: incorporar una invitación después de cada servicio real y medir las nuevas opiniones por semana.';
 else if(op==='few'||(count!=null&&count<20))focus='Aumentar el volumen inicial de opiniones auténticas mediante solicitudes constantes a clientes reales; comparar con negocios similares solo tras revisar datos verificables.';
 else if(op==='strong'||rate!=null||count!=null)focus='Mantener la reputación con un proceso regular de solicitud, respuesta y mejora, sin perseguir una calificación concreta.';
 const request='Hola, [nombre]. Gracias por confiar en '+name+'. Nos gustaría conocer tu opinión honesta sobre '+service+'. Si quieres compartirla, puedes dejar una reseña aquí: '+link+'. Tu experiencia nos ayuda a mejorar. ¡Gracias!';
 const reminder='Hola, [nombre]. Solo queríamos recordarte que, si deseas compartir tu experiencia con '+name+', puedes hacerlo aquí: '+link+'. Si ya dejaste tu opinión o prefieres no hacerlo, muchas gracias igualmente.';
 const steps=[
 ['Diagnóstico y oportunidad',focus+(rate!=null||count!=null?'\nDatos anotados por ti: '+(rate!=null?rate.toFixed(1)+' / 5':'calificación sin anotar')+' · '+(count!=null?count+' opiniones':'cantidad sin anotar')+'.':'\nNo se dispone de una evaluación anotada. No se inventan calificaciones ni reseñas.')],
 ['Semana 1 · Preparar el proceso','Confirmar o reclamar el Perfil de Empresa con el propietario. Obtener su enlace oficial y QR. Revisar la atención, definir el momento de solicitud '+moment+' y asignar una persona responsable. Incluir enlace en recibos, correo de agradecimiento o cierre de conversación.'],
 ['Semana 2 · Activar solicitudes','Invitar a todos los clientes reales elegibles, independientemente de su nivel de satisfacción. Enviar un mensaje personalizado tras la prestación del servicio únicamente por un canal autorizado. No pedir cinco estrellas ni ofrecer incentivos.'],
 ['Semana 3 · Seguimiento y respuesta','Enviar un único recordatorio respetuoso tras 3–7 días a quienes acepten comunicaciones y no hayan respondido. Responder opiniones sin publicar datos privados; agradecer el comentario y ofrecer resolver problemas por un canal privado.'],
 ['Semana 4 · Medición y mejora','Registrar solicitudes realizadas, nuevas reseñas, porcentaje de respuesta, tiempo medio de respuesta del negocio y temas de mejora. Comparar con el punto de partida. Ajustar el momento y canal de solicitud, no la calificación exigida.'],
 ['WhatsApp o correo · Solicitud',request],
 ['Recordatorio opcional',reminder],
 ['Respuestas sugeridas','Positiva: ¡Gracias por compartir tu experiencia! Valoramos tu tiempo y tus comentarios.\nMixta: Gracias por tus comentarios. Tomamos nota de lo que podemos mejorar y agradecemos que nos lo hayas contado.\nNegativa: Lamentamos que tu experiencia no haya sido la esperada. Nos gustaría comprender lo sucedido y buscar una solución. Por favor, contáctanos por nuestro canal oficial.'],
 ['Compromiso de calidad','No comprar reseñas, ofrecer premios, pedir a empleados que simulen clientes ni seleccionar únicamente personas satisfechas. No solicitar que se cambien o eliminen críticas a cambio de beneficios. Respetar la decisión de quien no desee opinar.']
 ];
 const pitch='Hola, equipo de '+name+'.\n\nSoy Adrian Garcia - Growth Partner. Además del diseño web, ayudo a negocios a mejorar su reputación online con una estrategia para conseguir más reseñas reales en Google. Puedo prepararles un plan breve de 30 días para solicitar opiniones de sus clientes y mejorar el seguimiento y la atención. ¿Les puedo compartir una propuesta breve sin costo?';
 const scenario=clients+' clientes elegibles al mes × '+conversion+' % de respuesta hipotética = '+estimate+' opiniones potenciales. Es una simulación, no una garantía; depende de la participación real y del permiso de contacto.';
 return {steps,estimate,scenario,pitch,text:'Estrategia de adquisición de reseñas · '+name+'\n\n'+scenario+'\n\n'+steps.map(([title,body])=>title+'\n'+body).join('\n\n')};
}
function reviewNumber(id,min,max,integer=false){const raw=reviewText(id);if(!raw)return null;const n=Number(raw);if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error('Revisa los valores numéricos del diagnóstico.');return n}
function generateReviewPlan(){try{
 const name=reviewText('reviewName');if(!name)throw Error('Escribe o selecciona un negocio.');
 const raw=reviewText('reviewRequestLink'),link=reviewSafeURL(raw);if(raw&&!link)throw Error('El enlace debe ser una URL HTTPS válida.');
 const data={name,sector:reviewText('reviewSector'),rating:reviewNumber('reviewRating',0,5),count:reviewNumber('reviewCount',0,10000000,true),opportunity:reviewText('reviewOpportunity'),clients:reviewNumber('reviewCustomers',0,100000,true)??0,conversion:Number(reviewText('reviewConversion')),link};
 const p=buildReviewStrategy(data),node=$('reviewPlan');node.replaceChildren();const card=reviewElem('div',undefined,'review-estimate');card.append(reviewElem('strong',p.estimate+' opiniones potenciales / mes'),reviewElem('p',p.scenario,'subtitle'));node.append(card);
 for(const [title,body] of p.steps){const step=reviewElem('article',undefined,'review-step');step.append(reviewElem('h3',title),reviewElem('p',body));node.append(step)}
 reviewPlanText=p.text;$('reviewPitch').value=p.pitch;$('reviewCopyPlan').classList.remove('hide');$('reviewMessageWrap').classList.remove('hide')
 }catch(e){toast(e.message)}}
async function copyReviewText(t){if(!t)return;try{await navigator.clipboard.writeText(t);toast('Copiado al portapapeles')}catch{prompt('Copia el texto:',t)}}
function reviewsSetup(){
 refreshReviewLeads();updateReviewMaps();$('reviewLead').onchange=()=>fillReviewLead(reviewList().find(x=>String(x.id)===$('reviewLead').value));
 for(const id of ['reviewName','reviewAddress'])$(id).addEventListener('input',()=>{if(reviewLeadRecord){$('reviewLead').value='';reviewLeadRecord=null}for(const x of ['reviewRating','reviewCount','reviewRequestLink'])$(x).value='';$('reviewOpportunity').value='unknown';updateReviewMaps();clearReviewGoogle();clearReviewPlan()});
 for(const id of ['reviewSector','reviewRating','reviewCount','reviewOpportunity','reviewRequestLink','reviewCustomers','reviewConversion'])$(id).addEventListener('input',clearReviewPlan);
 $('reviewMaps').onclick=e=>{if(!reviewText('reviewName')){e.preventDefault();toast('Escribe el nombre del negocio.')}};
 $('reviewFind').onclick=findReviewBusiness;$('reviewGenerate').onclick=generateReviewPlan;$('reviewCopyPlan').onclick=()=>copyReviewText(reviewPlanText);$('reviewCopyPitch').onclick=()=>copyReviewText($('reviewPitch').value);
}
