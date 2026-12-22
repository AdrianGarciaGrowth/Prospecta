'use strict';
// Prospect scores are transparent heuristics, not a prediction of sales.
function leadRecord(lead){const saved=crm.find(c=>c.id===lead.id);return saved?{...lead,...saved}:lead}
function phoneRecipient(value,requirePlus=false){
 const raw=String(value||'').trim();if(!raw)return '';
 if(/^https?:\/\//i.test(raw)||/^(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(raw)){
  try{const u=new URL(/^https?:/i.test(raw)?raw:'https://'+raw);if(!['wa.me','api.whatsapp.com','web.whatsapp.com'].includes(u.hostname))return '';const n=u.hostname==='wa.me'?u.pathname.replace(/^\//,'').split('/')[0]:u.searchParams.get('phone');return /^\d{8,15}$/.test(n||'')?n:''}catch{return ''}
 }
 if(requirePlus&&!raw.startsWith('+'))return '';
 if(!/^\+?[\d\s().-]+$/.test(raw))return '';const n=raw.replace(/\D/g,'');return /^\d{8,15}$/.test(n)?n:'';
}
function priorityScore(raw){
 const l=leadRecord(raw), parts=[];const add=(points,label)=>parts.push({points,label});
 if(!l.web){add(35,'Sin sitio web registrado');if(l.verifiedNoWeb||l.status==='Verificado sin web')add(15,'Ausencia de web verificada por ti')}
 if(emailUrl(l.email))add(20,'Correo comercial disponible');
 if(phoneRecipient(l.whatsapp))add(15,'WhatsApp registrado');
 else if(phoneRecipient(l.phone,true))add(8,'Teléfono internacional; WhatsApp no confirmado');
 else if(l.phone)add(5,'Teléfono registrado');
 if(socialDefs.some(([k])=>socialUrl(l[k],k)))add(10,'Presencia social registrada');
 if(['food','beauty','health','hotel','fitness','professional','auto','retail'].includes(sectorFor(l))&&sectorFor(l)!=='other')add(5,'Sector con uso comercial de una web');
 const closed=['Cliente ganado','Descartado'].includes(l.status), total=parts.reduce((s,p)=>s+p.points,0);
 return {score:closed?0:Math.min(total,100),parts,closed,label:closed?'Cerrado':total>=70?'Alta':total>=45?'Media':'Baja',level:closed?'closed':total>=70?'high':total>=45?'medium':'low'};
}
function scoreMarkup(l){const p=priorityScore(l);return '<div class="score-line"><span class="score-badge '+p.level+'" title="'+esc(p.parts.map(x=>x.label+' (+'+x.points+')').join(' · ')||'Sin señales verificadas')+'">'+(p.closed?'Cerrado':p.score+'/100 · '+p.label)+'</span><span class="score-track" aria-hidden="true"><span style="width:'+p.score+'%"></span></span></div>'}
function outreachCategory(l){const sector=sectorFor(l);return sector==='food'?['mostrar el menú y facilitar consultas o reservas','show your menu and make enquiries or reservations easier']:sector==='beauty'?['mostrar servicios y facilitar solicitudes de citas','show your services and simplify appointment enquiries']:sector==='health'?['mostrar información general, horarios y canales de citas','show general information, opening hours and appointment channels']:sector==='hotel'?['mostrar el alojamiento y facilitar consultas de disponibilidad','show accommodation and make availability enquiries easier']:sector==='fitness'?['presentar instalaciones, servicios y planes','present facilities, services and plans']:sector==='auto'?['explicar los servicios del taller y recibir solicitudes de cotización','explain workshop services and receive quote enquiries']:sector==='retail'?['mostrar productos y facilitar consultas de disponibilidad','show products and make availability enquiries easier']:['presentar sus servicios y facilitar consultas de nuevos clientes','present your services and make it easier for new customers to contact you']}
const DEFAULT_OUTREACH_SENDER='Adrian Garcia - Growth Partner';
function composeProspecting(l,opts){
 const en=opts.language==='en', isWa=opts.channel==='whatsapp', intent=opts.intent||'intro', sender=String(opts.sender||DEFAULT_OUTREACH_SENDER).trim(), name=String(l.name|| (en?'your business':'su negocio')).trim(), benefit=outreachCategory(l)[en?1:0];
 const greeting=en?'Hello '+name+' team,':'Hola, equipo de '+name+'.';
 const session=en?(sender?'I’m '+sender+'. I design websites for businesses.':'I design websites for local businesses.'):(sender?'Soy '+sender+'. Me dedico al diseño web para negocios.':'Me dedico al diseño web para negocios.');
 const finding=l.web?(en?'I came across your business and wondered whether you are considering improvements to your online presence.':'Encontré su negocio y quería consultar si están considerando mejorar su presencia digital.'):(en?'I found your business listing and didn’t see a dedicated website listed. Do you currently have one?':'Encontré su ficha comercial y no vi una página web propia registrada. ¿Actualmente cuentan con una?');
 const offer=en?'I can prepare a proposal for a simple website to '+benefit+'.':'Puedo prepararles una propuesta de página web para '+benefit+'.';
 const optout=en?'If this is not of interest, just let me know and I will not follow up.':'Si no les interesa, basta con decírmelo y no volveré a contactarles.';
 let subject, body;
 if(intent==='followup'){
  subject=en?'Following up with '+name:'Seguimiento a '+name;
  body=en?greeting+'\n\nI wanted to follow up on my earlier website message. Would a brief proposal to '+benefit+' be useful? No obligation.\n\n'+optout:greeting+'\n\nQuería retomar mi mensaje anterior sobre diseño web. ¿Les sería útil recibir una propuesta breve para '+benefit+'? Sin compromiso.\n\n'+optout;
 }else if(intent==='draft'){
  subject=en?'Website concept for '+name:'Boceto web para '+name;
  body=en?greeting+'\n\n'+session+' '+finding+' '+(opts.hasDraft?'I’ve prepared a preliminary website concept focused on how to '+benefit+'. May I send it for you to review?':'I can prepare a preliminary website concept focused on how to '+benefit+'. Would you like to see it?')+'\n\n'+optout:greeting+'\n\n'+session+' '+finding+' '+(opts.hasDraft?'He preparado un boceto preliminar orientado a '+benefit+'. ¿Puedo enviárselo para que lo revisen?':'Puedo preparar un boceto preliminar orientado a '+benefit+'. ¿Les gustaría verlo?')+'\n\n'+optout;
 }else{
  subject=en?'Website idea for '+name:'Idea de página web para '+name;
  body=en?greeting+'\n\n'+session+' '+finding+' '+offer+' Would you like me to share a short proposal?\n\n'+optout:greeting+'\n\n'+session+' '+finding+' '+offer+' ¿Les puedo compartir una propuesta breve sin costo?';
 }
 if(!isWa&&sender&&(en||intent!=='intro'))body+='\n\n'+(en?'Best regards,':'Saludos,')+'\n'+sender;
 return {subject,body};
}
let outreachLead=null, outreachChannel='email', outreachPrefs={}, outreachPreviousFocus=null;
function outreachRecipient(){const raw=$('outreachRecipient').value.trim();if(outreachChannel==='email')return emailUrl(raw)?raw.split(';')[0].trim():'';return phoneRecipient(raw)}
function outreachMessage(){return {subject:$('outreachSubject').value.trim(),body:$('outreachBody').value.trim()}}
function updateOutreachActions(){
 const rec=outreachRecipient(),msg=outreachMessage();
 $('outreachMark').disabled=!rec||priorityScore(outreachLead).closed;
 $('outreachOpen').disabled=!rec||!msg.body;
 $('outreachGmail').disabled=!rec||!msg.body;
 $('outreachGmail').classList.toggle('hide',outreachChannel!=='email');
 $('outreachSubjectWrap').classList.toggle('hide',outreachChannel!=='email');
 $('outreachOpen').textContent=outreachChannel==='email'?'Abrir correo con mensaje':'Abrir WhatsApp con mensaje';
 $('outreachRecipientHelp').textContent=outreachChannel==='email'?'Verifica que sea el correo comercial del negocio.':'Escribe el número internacional con indicativo de país. Verifica que corresponda al WhatsApp comercial; tener teléfono no lo confirma.';
 $('outreachCopy').disabled=!msg.body;
}
function generateOutreach(){
 if(!outreachLead)return;
 const opts={channel:outreachChannel,language:$('outreachLang').value,intent:$('outreachIntent').value,sender:$('outreachSender').value,hasDraft:drafts.some(d=>d.leadId===outreachLead.id&&d.values?.name)};
 if(opts.intent==='followup'&&!['Contactado','En negociación'].includes(leadRecord(outreachLead).status)&&!leadRecord(outreachLead).lastContact){
  $('outreachFollowupNote').textContent='Usa seguimiento solo después de haber contactado al negocio.';
 }else $('outreachFollowupNote').textContent='';
 const x=composeProspecting(outreachLead,opts);$('outreachSubject').value=x.subject;$('outreachBody').value=x.body;updateOutreachActions();
}
function setOutreachChannel(channel){outreachChannel=channel;
 const lead=leadRecord(outreachLead);$('outreachEmail').classList.toggle('active-mode',channel==='email');$('outreachWa').classList.toggle('active-mode',channel==='whatsapp');$('outreachEmail').setAttribute('aria-pressed',channel==='email');$('outreachWa').setAttribute('aria-pressed',channel==='whatsapp');
 $('outreachRecipientLabel').textContent=channel==='email'?'Correo comercial':'WhatsApp comercial';
 $('outreachRecipient').type=channel==='email'?'email':'tel';
 const phone=phoneRecipient(lead.whatsapp)||phoneRecipient(lead.phone,true);
 $('outreachRecipient').value=channel==='email'?(emailUrl(lead.email)?lead.email.split(';')[0].trim():''):(phone?'+'+phone:'');
 $('outreachRecipient').placeholder=channel==='email'?'correo@negocio.com':'+57…';
 generateOutreach();
}
function renderOutreachSummary(){const l=leadRecord(outreachLead),p=priorityScore(l);$('outreachName').textContent=l.name;$('outreachCategory').textContent=[l.category,l.address||l.zone].filter(Boolean).join(' · ');$('outreachScore').innerHTML=scoreMarkup(l);$('outreachReasons').replaceChildren();for(const part of p.parts){const li=document.createElement('li');li.textContent='+'+part.points+' · '+part.label;$('outreachReasons').appendChild(li)}if(!p.parts.length){const li=document.createElement('li');li.textContent='Sin datos suficientes para priorizar';$('outreachReasons').appendChild(li)}$('outreachMark').disabled=p.closed;$('outreachMark').textContent=l.lastContact?'Registrar nuevo contacto':'Marcar como contactado';$('outreachLast').textContent=l.lastContact?'Último contacto registrado: '+new Date(l.lastContact.at).toLocaleDateString('es')+' · '+(l.lastContact.channel==='email'?'Correo':'WhatsApp'):''}
function openOutreach(l,preferred){if(!l)return;outreachLead=leadRecord(l);$('outreachFeedback').textContent='';outreachPreviousFocus=document.activeElement;outreachPrefs=get('prospecta-outreach-prefs-v1',{});$('outreachSender').value=DEFAULT_OUTREACH_SENDER;$('outreachLang').value=outreachPrefs.language||'es';$('outreachIntent').value='intro';renderOutreachSummary();setOutreachChannel(preferred||(emailUrl(l.email)?'email':(phoneRecipient(l.whatsapp)||phoneRecipient(l.phone,true)?'whatsapp':'email')));$('outreachDialog').showModal();$('outreachRecipient').focus()}
function persistOutreachPrefs(){put('prospecta-outreach-prefs-v1',{sender:$('outreachSender').value.trim(),language:$('outreachLang').value})}
function openMessageClient(gmail=false){const rec=outreachRecipient(),m=outreachMessage();if(!rec||!m.body)return;persistOutreachPrefs();if(outreachChannel==='whatsapp'){window.open('https://wa.me/'+rec+'?text='+encodeURIComponent(m.body),'_blank','noopener,noreferrer')}else if(gmail){window.open('https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(rec)+'&su='+encodeURIComponent(m.subject)+'&body='+encodeURIComponent(m.body),'_blank','noopener,noreferrer')}else{location.href='mailto:'+encodeURIComponent(rec).replace(/%40/g,'@')+'?subject='+encodeURIComponent(m.subject)+'&body='+encodeURIComponent(m.body)}$('outreachFeedback').textContent='Borrador preparado. Revisa y envía desde tu aplicación.'}
function markOutreach(){if(!outreachLead||!outreachRecipient())return toast('Escribe un contacto comercial válido antes de registrar.');let l=crm.find(x=>x.id===outreachLead.id);if(l&&['Cliente ganado','Descartado'].includes(l.status))return; if(!l){l={...outreachLead,status:'Nuevo',notes:'',added:new Date().toISOString()};crm.unshift(l)}if(l.status==='Verificado sin web')l.verifiedNoWeb=true;if(!['En negociación','Cliente ganado'].includes(l.status))l.status='Contactado';if(outreachChannel==='email')l.email=outreachRecipient();else l.whatsapp='+'+outreachRecipient();l.lastContact={at:new Date().toISOString(),channel:outreachChannel};saveCRM();outreachLead=l;renderResults();renderCRM();renderOutreachSummary();$('outreachFeedback').textContent='Contacto registrado en tu CRM.'}
function outreachSetup(){
 const d=$('outreachDialog');$('outreachClose').onclick=()=>d.close();d.addEventListener('close',()=>{outreachPreviousFocus?.focus?.()});$('outreachEmail').onclick=()=>setOutreachChannel('email');$('outreachWa').onclick=()=>setOutreachChannel('whatsapp');$('outreachRegenerate').onclick=generateOutreach;$('outreachIntent').onchange=generateOutreach;$('outreachLang').onchange=()=>{persistOutreachPrefs();generateOutreach()};$('outreachSender').onchange=()=>{persistOutreachPrefs();generateOutreach()};$('outreachRecipient').oninput=updateOutreachActions;$('outreachSubject').oninput=updateOutreachActions;$('outreachBody').oninput=updateOutreachActions;$('outreachOpen').onclick=()=>openMessageClient();$('outreachGmail').onclick=()=>openMessageClient(true);$('outreachCopy').onclick=()=>{const m=outreachMessage(),t=outreachChannel==='email'?m.subject+'\n\n'+m.body:m.body;if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>{$('outreachFeedback').textContent='Mensaje copiado.'}).catch(()=>prompt('Copia el mensaje:',t));else prompt('Copia el mensaje:',t)};$('outreachMark').onclick=markOutreach;$('priorityOnly').onchange=renderResults;$('crmPriority').onchange=renderCRM;
}
