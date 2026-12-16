// 3D PRINT MANAGER V3.0.3 — Hermannpro#17 — see LICENSE

const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const euro=v=>Number(v).toLocaleString('en-GB',{style:'currency',currency:'EUR'});
const n=v=>Number(String(v??'').replace(',','.'));
const round=v=>Math.round((v+Number.EPSILON)*100)/100;
const mat=()=>({Nome:'PLA',Grammi:0,Extra:0,Prezzo:0,Bobina:'',Alimentazione:''});
const part=()=>({Origine:'',Minuti:0,Pezzi:1,Ripetizioni:1,Materiali:[mat()]});
const fresh=()=>({...part(),Titolo:'',Cliente:'',Stato:'bozza',Profilo:'Bambu Lab A1',ProdottiFiniti:1,StampeAggiuntive:[],Componenti:[],Watt:0,WattAms:0,Tariffa:0,Acquisto:0,Vita:3000,Lavoro:0,Paga:0,PostMinuti:0,PostTariffa:0,Altro:0,Ricarico:0,Iva:0});
const blank=()=>({prossimo:1,bobine:[],preventivi:[],profili:[]});
let data=blank(),tab='home',q=fresh(),active=false,initialSync=true;
const id=v=>String(v).padStart(4,'0');
const value=(path)=>path.split('.').reduce((o,k)=>o[k],q);
function set(path,v){const a=path.split('.');const key=a.pop();a.reduce((o,k)=>o[k],q)[key]=v}
let msgTimer,originalQuote=null;
function msg(s){$('#message').textContent=s;clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('#message').textContent='',7500)}
const storageKey='calcolo-stampa-3d.pubblico.v1';
function emptyArchive(){return {prossimo:1,bobine:[],preventivi:[],profili:[]};}
function normalizeSpoolCounter(d, floor=1){
 const ids=[...(d.bobine??[]),...(d.bobineStorico??[])].map(b=>Number(b.Id)).filter(x=>Number.isSafeInteger(x)&&x>0);
 d.prossimo=Math.max(1,floor,Number.isSafeInteger(d.prossimo)?d.prossimo:1,...ids.map(x=>x+1));
}
function sync(){
 try{
  const raw=localStorage.getItem(storageKey);
  data=raw?JSON.parse(raw):emptyArchive();
  normalizeSpoolCounter(data);
  active=true;
  if(initialSync){const m=data.profili.find(p=>p.nome===q.Profilo);if(m)applyProfile(m);else if(!data.profili.length)q.Profilo='Manual printer settings';initialSync=false}
  $('#sync').textContent='Archive on this device';render();
 }catch(e){active=false;$('#sync').textContent='Archive unavailable';msg(e.message)}
}
async function save(change){
 if(!active)throw Error('Local archive unavailable.');
 const current=localStorage.getItem(storageKey);
 const next=current?JSON.parse(current):emptyArchive();
 normalizeSpoolCounter(next);
 const floor=next.prossimo;
 change(next);
 normalizeSpoolCounter(next,floor);
 localStorage.setItem(storageKey,JSON.stringify(next));
 data=next;
}

function stileColore(value){
 let hex=String(value??'').trim();
 if(/^#[0-9a-f]{3}$/i.test(hex))hex='#'+[...hex.slice(1)].map(c=>c+c).join('');
 if(!/^#[0-9a-f]{6}$/i.test(hex))return '';
 const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4));
 const luminance=channels[0]*0.2126+channels[1]*0.7152+channels[2]*0.0722;
 return 'background-color:'+hex+';color:'+(luminance>0.179?'#000000':'#FFFFFF')+';font-weight:600';
}


const campiDueDecimali=new Set(['Minuti','Grammi','Extra','Prezzo','Acquistato','Lordo','Tara','Tariffa','Acquisto','Paga','PostTariffa','Altro','BudgetRiparazioni','ValoreResiduo','Migliorie']);
function formattaNumero(value){return Number.isFinite(n(value))?n(value).toFixed(2):value}
function formattaCampi(root){
 for(const el of root.querySelectorAll('input')){
  const path=el.dataset.bind,key=path?.split('.').at(-1)??el.name;
  const prezzoRicambio=el.hasAttribute('data-prezzo');
  if((campiDueDecimali.has(key)||prezzoRicambio)&&el.value.trim()!==''){
   el.value=formattaNumero(el.value);el.step='0.01';
   if(path)set(path,el.value);
  }
 }
}


function valoriRichiamabili(values){
 const entries=new Map();
 for(const value of values){const text=String(value??'').trim();if(text&&!entries.has(text.toLocaleLowerCase()))entries.set(text.toLocaleLowerCase(),text)}
 return [...entries.values()].sort((a,b)=>a.localeCompare(b));
}
function coloriSalvati(){
 const materiali=[...data.preventivi,q].flatMap(p=>[p,...(p.StampeAggiuntive??[])].flatMap(parte=>parte.Materiali??[]));
 return valoriRichiamabili([...data.bobine.map(b=>b.Colore),...materiali.map(m=>m.Colore)]);
}
function codiciSalvati(tipo){
 return valoriRichiamabili(tipo==='bobine'?data.bobine.map(b=>b.Codice):articoli(tipo).map(a=>a.Codice));
}

function input(label,path,type='number'){return '<label'+(path.split('.').at(-1)==='Origine'?' class="nome-file-esteso"':'')+'>'+label+'<input data-bind="'+path+'" style="'+(path.endsWith('.Colore')?stileColore(value(path)):'')+'" type="'+type+'" '+(path.endsWith('.Fornitore')?'list="fornitori" ':path.endsWith('.Colore')?'list="colori-salvati" ':path.startsWith('Componenti.')&&path.endsWith('.Codice')?'list="codici-extra" ':'')+' '+(type==='number'?'min="0" step="any" inputmode="decimal"':'')+' value="'+esc(campiDueDecimali.has(path.split('.').at(-1))?formattaNumero(value(path)):value(path))+'"></label>'}
const fields=items=>'<div class="fields">'+items.join('')+'</div>';
const btn=(label,action,primary=false)=>'<button type="button" data-action="'+action+'" '+(primary?'class="primary"':'')+'>'+label+'</button>';
function select(label,path,options){return '<label>'+label+'<select data-bind="'+path+'">'+options.map(([v,name])=>'<option value="'+esc(v)+'" '+(String(v)===String(value(path)??(path.endsWith('.PrezzoIvato')?false:''))?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>'}
const machine=[['Average power (W)','Watt'],['Additional AMS (W)','WattAms'],['Printer purchase price (€)','Acquisto'],['Useful life (h)','Vita']];
function maintenance(m){
 const ricambi=(m.Usura??[]).reduce((total,r)=>total+prezzoNetto(r.prezzo,r.iva,r.prezzoIvato===true||r.prezzoIvato==='true')/n(r.ore),0);
 return ricambi+(n(m.BudgetOre)>0?n(m.BudgetRiparazioni)/n(m.BudgetOre):0);
}
function ammortamento(m){
 if(n(m.OreResidue)>0)return (n(m.ValoreResiduo)+n(m.Migliorie))/n(m.OreResidue);
 return n(m.Acquisto)/n(m.Vita);
}
const numeroPreventivo=v=>Number.isSafeInteger(v)&&v>0?'No. '+String(v).padStart(4,'0'):'Number assigned on save';
function assegnaNumeri(archivio){
 let prossimo=Math.max(1,n(archivio.prossimoPreventivo),...archivio.preventivi.map(p=>n(p.Numero)+1));
 for(const p of [...archivio.preventivi].reverse()){
  if(!Number.isSafeInteger(p.Numero)||p.Numero<=0)p.Numero=prossimo++;
 }
 archivio.prossimoPreventivo=prossimo;
}
function fotoHtml(img,nome){
 return typeof img==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(img)
  ?'<img class="foto-parte" src="'+img+'" alt="'+esc(nome||'Part photo')+'">' : '';
}
async function preparaFoto(file){
 if(!file.type.startsWith('image/'))throw Error('Choose a photo.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();
  const canvas=document.createElement('canvas');
  let lato=480;
  while(lato>=120){
   const scale=Math.min(1,lato/Math.max(img.width,img.height));
   canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const foto=canvas.toDataURL('image/jpeg',0.68);
   if(foto.length<=26000)return foto;
   lato=Math.floor(lato*0.75);
  }
  throw Error('Photo too large. Choose a simpler image.');
 }finally{URL.revokeObjectURL(url)}
}
function datiStampante(p){
 const m=p.Macchina??q;
 return esc(m.nome??q.Profilo)+' · '+esc(m.Watt)+' W (printer) · '+esc(m.WattAms)+' W (AMS) · '+euro(m.Acquisto)+' (purchase) · '+esc(m.Vita)+' h · '+esc(m.Tariffa??q.Tariffa)+' €/kWh';
}

function prezzoNetto(prezzo,iva,inclusa){return n(prezzo)/(inclusa?1+n(iva)/100:1)}
const tipiFilamento=['PLA','PLA+','PLA Matte','PLA Silk','PLA-CF','PETG','PETG HF','PETG-CF','TPU 95A','TPU 85A','TPE','ABS','ABS+','ASA','ASA-CF','PA6','PA12','PA-CF','PA-GF','PC','PC-ABS','PCTG','PET','PVA','BVOH','HIPS','PP','PEI','PEEK'];
function articoli(tipo){
 const items=[];
 if(tipo==='componente')for(const p of data.preventivi)for(const c of p.Componenti??[])items.push({tipo,Nome:c.Nome,Codice:c.Codice??'',Fornitore:c.Fornitore??'',DataAcquisto:c.DataAcquisto??'',Prezzo:c.Prezzo,Iva:c.Iva??0,PrezzoIvato:c.PrezzoIvato??false});
 if(tipo==='ricambio')for(const p of data.profili)for(const r of p.Usura??[])items.push({tipo,Nome:r.nome,Codice:r.codice??'',Fornitore:r.fornitore??'',DataAcquisto:r.dataAcquisto??'',Prezzo:r.prezzo,Iva:r.iva??0,PrezzoIvato:r.prezzoIvato??false,Ore:r.ore});
 items.push(...(data.catalogo??[]).filter(x=>x.tipo===tipo));
 const unique=new Map();for(const x of items)if(x.Nome)unique.set(stockKey(x),x);
 return [...unique.values()].filter(x=>!(data.stockHidden??[]).some(k=>k.split('|').map(v=>v.trim().replace(/\s+/g,' ').toLowerCase()).join('|')===stockKey(x)));
}
function fornitori(){
 return [...new Set([...data.bobine.map(b=>b.Fornitore),...articoli('componente').map(c=>c.Fornitore),...articoli('ricambio').map(c=>c.Fornitore)].filter(Boolean))].sort();
}
function suggerimenti(id,values){return '<datalist id="'+id+'">'+values.map(v=>'<option value="'+esc(v)+'">').join('')+'</datalist>'}
function menuArticoli(tipo,attribute){
 return '<label>Recall item<select '+attribute+'><option value="">Choose a saved item</option>'+articoli(tipo).map((a,i)=>'<option value="'+i+'">'+esc([a.Nome,a.Codice,a.Fornitore].filter(Boolean).join(' · '))+'</option>').join('')+'</select></label>';
}
function memorizzaArticolo(d,a){
 d.catalogo??=[];const key=stockKey;
 const old=d.catalogo.find(x=>key(x)===key(a));d.catalogo=d.catalogo.filter(x=>key(x)!==key(a));d.catalogo.push({...old,...a});
}


const consumiInCorso=new Set();
function preparaConsumi(){
 for(const [index,parte] of [...q.StampeAggiuntive,q].entries()){
  if(!parte.ConsumoId)parte.ConsumoId=q.Numero?'preventivo:'+q.Numero+':parte:'+index:crypto.randomUUID();
 }
}
function consumoRegistrato(parte,db=data){
 return !!(parte.ConsumoRegistrato||parte.ConsumoId&&db.consumiregistrati?.[parte.ConsumoId]);
}

function ordineConfermato(db=data){
 return !!(q.Numero&&db.preventivi.some(p=>p.Numero===q.Numero&&p.Stato==='confermato'));
}
function statoPreventivo(p){
 return p.Stato==='confermato'?'Confirmed / Order':'Draft';
}

function pulsanteConsumo(parte,index){
 const registered=consumoRegistrato(parte),pending=consumiInCorso.has(parte.ConsumoId),confirmed=ordineConfermato();
 return '<button type="button" data-action="consume:'+index+'" '+(registered||pending||!confirmed?'disabled aria-disabled="true"':'')+'>'+
  (registered?'Usage recorded':pending?'Recording…':!confirmed?'Confirm the quote first':'Record usage')+'</button>';
}
function applicaConsumo(db,parte,numero){
 const archived=db.preventivi.find(p=>p.Numero===numero);
 if(!archived||archived.Stato!=='confermato')throw Error('Confirm the quote or order before deducting successful print usage.');

 if(consumoRegistrato(parte,db))throw Error('Usage for this part has already been recorded.');
 const current=pianoConsumi([parte],db,false);
 if(current.warnings.length)throw Error(current.warnings.join('\n'));
 if(!current.used.size)throw Error('Enter filament usage in grams.');
 for(const [key,g] of current.used){
  const bobina=db.bobine.find(b=>id(b.Id)===key);
  bobina.Lordo=n(bobina.Lordo)-g;
 }
 db.consumiregistrati??={};
 const receipt={Data:new Date().toISOString(),Bobine:Object.fromEntries(current.used)};
 db.consumiregistrati[parte.ConsumoId]=receipt;
 if(archived){
  for(const [index,p] of [...(archived.StampeAggiuntive??[]),archived].entries()){
   const key=p.ConsumoId??'preventivo:'+numero+':parte:'+index;
   if(key===parte.ConsumoId){p.ConsumoId=key;p.ConsumoRegistrato=receipt}
  }
 }
 return receipt;
}


function storicoFallimenti(parte){
 const rows=(data.stampefallite??[]).filter(r=>r.ParteId===parte.ConsumoId);
 return rows.length?'<details class="parametri-stampante"><summary>Recorded failed prints ('+rows.length+')</summary>'+rows.map(r=>'<p>'+esc(r.Data)+' · '+r.Minuti.toFixed(2)+' min · '+esc(r.Metodo)+' · '+r.Bobine.map(b=>'#'+esc(b.Id)+': '+b.Grammi.toFixed(2)+' g').join(' · ')+'</p>').join('')+'</details>':'';
}
function registraFallimento(db,record){
 if((db.stampefallite??[]).some(r=>r.Id===record.Id))throw Error('This attempt has already been recorded.');
 if(!Number.isFinite(record.Minuti)||record.Minuti<0)throw Error('Check the attempt duration.');
 const grouped=new Map();
 for(const entry of record.Bobine){
  if(!Number.isFinite(entry.Grammi)||entry.Grammi<0)throw Error('Check consumed grams.');
  if(entry.Grammi>0)grouped.set(entry.Id,(grouped.get(entry.Id)??0)+entry.Grammi);
 }
 if(!grouped.size)throw Error('Enter used grams for at least one spool.');
 const actual=[];
 for(const [key,grams] of grouped){
  const b=db.bobine.find(b=>id(b.Id)===key);
  if(!b||residuo(b)+0.000001<grams)throw Error('Insufficient stock or missing spool #'+key);
  actual.push({Id:key,Grammi:grams,Nome:[b.Materiale,b.Colore].join(' · '),PrezzoKg:prezzoNetto(b.Prezzo,b.Iva,b.PrezzoIvato===true)*1000/n(b.Acquistato)});
 }
 const m=record.Macchina;
 const cost=actual.reduce((sum,b)=>sum+b.Grammi*b.PrezzoKg/1000,0)+record.Minuti/60*((n(m.Watt)+n(m.WattAms))*n(m.Tariffa)/1000+ammortamento(m)+maintenance(m));
 if(!Number.isFinite(cost))throw Error('Check printer parameters and spool prices.');
 const saved={...record,Bobine:actual,Costo:cost};
 for(const entry of actual){const b=db.bobine.find(b=>id(b.Id)===entry.Id);b.Lordo=n(b.Lordo)-entry.Grammi}
 db.stampefallite??=[];db.stampefallite.push(saved);
 return saved;
}
function apriStampaFallita(parte){
 preparaConsumi();
 const dialog=document.createElement('dialog'),recordId=crypto.randomUUID(),m=parte.Macchina??q;
 const ids=[...new Set(parte.Materiali.flatMap(f=>[f.Bobina,f.Riserva]).filter(Boolean))];
 if(!ids.length){msg('Assign spools to the filaments before recording a failed attempt.');return}
 const bobine=ids.map(key=>data.bobine.find(b=>id(b.Id)===key)).filter(Boolean);
 if(!bobine.length){msg('The assigned spools are no longer in inventory.');return}
 dialog.innerHTML='<form class="card"><h2>Record failed print</h2><p>Enter material actually consumed, including waste. For multicolour or AMS backup, enter the grams used from each spool.</p><div class="fields"><label>Actual duration (min)<input type="number" name="minuti" min="0" step="0.01" value="0" required></label><label>Quantity determined by<select name="metodo"><option value="Pesata">Weighing</option><option value="Stimata">Estimate</option></select></label></div>'+
 bobine.map(b=>'<label class="row">#'+id(b.Id)+' · '+esc(b.Materiale)+' · '+esc(b.Colore)+' · remaining '+residuo(b).toFixed(2)+' g<input type="number" data-failed-spool="'+id(b.Id)+'" min="0" step="0.01" value="0.00" required aria-label="Grams used from spool '+id(b.Id)+'"></label>').join('')+
 '<label>Reason / notes<input name="note" maxlength="500"></label><label style="display:flex;align-items:center;gap:10px;margin:16px 0"><input style="width:auto" name="costo" type="checkbox" checked>Include in internal production cost</label><p>The attempt cost appears in the internal summary. The customer price remains the quoted amount.</p><p role="alert"></p><div class="actions"><button class="primary">Deduct from spools and record</button><button type="button">Cancel</button></div></form>';
 document.body.append(dialog);const form=dialog.querySelector('form'),submit=form.querySelector('button.primary');
 form.querySelector('button[type="button"]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>dialog.remove());
 let pending=false;
 form.onsubmit=async e=>{
  e.preventDefault();if(pending)return;
  const rows=Array.from(form.querySelectorAll('[data-failed-spool]'),el=>({Id:el.dataset.failedSpool,Grammi:n(el.value)}));
  const mins=n(form.elements.minuti.value);
  const record={Id:recordId,ParteId:parte.ConsumoId,NumeroPreventivo:q.Numero??null,Oggetto:q.Titolo,Parte:parte.Origine,Data:new Date().toLocaleString('en-GB'),Minuti:mins,Metodo:form.elements.metodo.value,Note:form.elements.note.value.trim(),IncludiCosto:form.elements.costo.checked,Bobine:rows,Macchina:{...structuredClone(m),Tariffa:m.Tariffa??q.Tariffa}};
  if(parte.Materiali.filter(f=>n(f.Grammi)+n(f.Extra)>0).every(f=>f.Alimentazione==='EXT'))record.Macchina.WattAms=0;
  if(!rows.some(r=>r.Grammi>0)){form.querySelector('[role=alert]').textContent='Enter at least one consumption greater than zero.';return}
  if(!confirm('Confirm deduction of these grams for this failed attempt?\n'+rows.filter(r=>r.Grammi>0).map(r=>'#'+r.Id+': '+r.Grammi.toFixed(2)+' g').join('\n')))return;
  pending=true;submit.disabled=true;
  try{
   const register=()=>save(db=>registraFallimento(db,record));
   if(navigator.locks?.request)await navigator.locks.request(storageKey+':consumi',register);else await register();
   dialog.close();render();msg('Failed print recorded and grams deducted from the spools.');
  }catch(err){form.querySelector('[role=alert]').textContent=err.message}
  finally{pending=false;submit.disabled=false}
 };
 dialog.showModal();
}

function printEditor(p,j){
 const prefix=j===q.StampeAggiuntive.length?'':'StampeAggiuntive.'+j+'.';
 const machines=[['','Quote’s default printer'],...data.profili.map(m=>[m.nome,m.nome])];
 if(p.Macchina&&!machines.some(([v])=>v===p.Macchina.nome))machines.push([p.Macchina.nome,p.Macchina.nome+' (from archive)']);
 const machineSelect='<label>Printer for this part<select data-machine="'+j+'">'+machines.map(([v,l])=>'<option value="'+esc(v)+'" '+(v===(p.Macchina?.nome??'')?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select></label>';
 const prefissoMacchina=p.Macchina?prefix+'Macchina.':'';
 const parametriMacchina='<details class="parametri-stampante"><summary>Printer parameters</summary>'+fields([...machine,['Electricity (€/kWh)','Tariffa']].map(([label,key])=>input(label,prefissoMacchina+key)))+'</details>';
 const materials=p.Materiali.map((m,i)=>{
  const k=prefix+'Materiali.'+i+'.';
  const options=[['','No spool'],...data.bobine.filter(b=>!nascondiEsaurite||residuo(b)>0||id(b.Id)===m.Bobina).map(b=>[id(b.Id),id(b.Id)+' · '+b.Materiale+' · '+b.Colore+(b.Codice?' · '+b.Codice:'')+' · '+(n(b.Lordo)-n(b.Tara)).toFixed(2)+' g'])];
  if(m.Bobina&&!options.some(([v])=>v===m.Bobina))options.push([m.Bobina,'Spool '+m.Bobina+' rimossa']);
  const primary=data.bobine.find(b=>id(b.Id)===m.Bobina);
  const compatible=data.bobine.filter(b=>stessaBobina(primary,b)&&residuo(b)>0);
  const reserves=[['','No backup'],...compatible.map(b=>[id(b.Id),id(b.Id)+' · '+b.Materiale+' · '+b.Colore+' · '+residuo(b).toFixed(2)+' g'])];
  if(m.Riserva&&!reserves.some(([v])=>v===m.Riserva))reserves.push([m.Riserva,'Check backup '+m.Riserva]);
  return '<div class="row">'+(m.Slot?'<strong>'+(m.Alimentazione==='EXT'?'External spool (EXT) · ':'' )+'File filament '+esc(m.Slot)+'</strong>':'')+fields([input('Filament',k+'Nome','text'),input('Colour / HEX',k+'Colore','text'),input('Grams',k+'Grammi'),input('Additional waste (g)',k+'Extra'),input('€/kg',k+'Prezzo'),select('Spool',k+'Bobina',options),select('Filament feed',k+'Alimentazione',[['','Not specified'],['AMS','AMS'],['EXT','External spool (EXT)']]),...(m.Alimentazione==='AMS'?[select('Identical AMS backup spool',k+'Riserva',reserves)]:[])])+(m.Alimentazione==='AMS'?'<small>Backup requires a second identical spool with filament remaining. Enable automatic switching on the printer too.</small>'+(primary?btn('Add identical spool','backupSpool:'+j+':'+i):'<p>Select the primary spool first.</p>')+(!compatible.length?'<p role="status">No matching spool available in inventory.</p>':'')+'':'')+btn('Remove filament','rmMat:'+j+':'+i)+'</div>';
 }).join('');
 return '<fieldset class="parte-stampa"><legend>Part '+(j+1)+'</legend>'+fields([input('Name or file',prefix+'Origine','text'),input('Duration (min)',prefix+'Minuti'),input('Pieces per run',prefix+'Pezzi'),input('Runs',prefix+'Ripetizioni'),machineSelect])+(p.AvvisoImportazione?'<p role="alert">'+esc(p.AvvisoImportazione)+'</p>':'')+'<p data-printer-summary="'+j+'"><strong>Printer used for this part:</strong> <span>'+datiStampante(p)+'</span></p>'+parametriMacchina+'<div class="foto-controllo">'+fotoHtml(p.Foto,p.Origine)+'<label>Part photo<input type="file" accept="image/*" data-photo="'+j+'"></label>'+(p.Foto?btn('Remove photo','rmPhoto:'+j):'')+'</div>'+materials+'<div class="actions">'+btn('Add filament','mat:'+j)+pulsanteConsumo(p,j)+btn('Failed print','failed:'+j)+btn('Delete part','rmPart:'+j)+'</div>'+storicoFallimenti(p)+'</fieldset>';
}
function quoteFulfilmentButton(){const i=data.preventivi.findIndex(p=>p.Numero===q.Numero&&p.Stato==='confermato');return i>=0&&orderCategory(data.preventivi[i])==='active'?btn(tr('Evasione ordine','Fulfil order'),'orderFulfil:'+i,true):'';}
function quote(){
 preparaConsumi();
 const profiles=data.profili.map(p=>[p.nome,p.nome]);if(!profiles.some(([v])=>v===q.Profilo))profiles.push([q.Profilo,q.Profilo]);
 return '<section class="card"><h2>Quote · '+numeroPreventivo(q.Numero)+'</h2><p><strong>Status: '+statoPreventivo(q)+'</strong></p><div class="actions">'+btn('New quote','new')+'</div>'+fields([input('Product name','Titolo','text'),input('Customer','Cliente','text'),input('Finished products','ProdottiFiniti'),select('Default printer','Profilo',profiles)])+'<div class="actions">'+btn('Manage printers','managePrinters')+'</div>'+'<div class="import-panel"><label for="files"><strong>Import print files</strong><span>Select one or more sliced G-code or 3MF files.</span></label><input id="files" type="file" multiple accept=".gcode,.3mf"></div></section>'+
  [...q.StampeAggiuntive,q].map(printEditor).join('')+btn('Add part','part')+
  '<fieldset class="settore-extra"><legend>Extra materials</legend><p>New purchases default to VAT included. Set the VAT rate or choose VAT excluded. Previous entries keep their original net price.</p>'+q.Componenti.map((c,i)=>'<div class="row">'+menuArticoli('componente','data-component="'+i+'"')+fields([input('Component','Componenti.'+i+'.Nome','text'),input('Item code','Componenti.'+i+'.Codice','text'),input('Supplier','Componenti.'+i+'.Fornitore','text'),input('Purchase date','Componenti.'+i+'.DataAcquisto','date'),input('Purchase VAT (%)','Componenti.'+i+'.Iva'),select('Price type','Componenti.'+i+'.PrezzoIvato',[['true','VAT included'],['false','VAT excluded']]),input('Quantity','Componenti.'+i+'.Quantita'),input('Unit price (€)','Componenti.'+i+'.Prezzo')])+btn('Save item','remember:'+i)+btn('Remove component','rmComp:'+i)+'</div>').join('')+btn('Add component','comp')+btn('Issue order extras','extraUse')+'</fieldset>'+
  '<fieldset class="settore-lavorazioni"><legend>Labour and pricing</legend>'+fields([['Setup (min)','Lavoro'],['Setup (€/h)','Paga'],['Cleaning and finishing (min)','PostMinuti'],['Post-processing (€/h)','PostTariffa'],['Other costs (€)','Altro'],['Markup (%)','Ricarico'],['VAT (%)','Iva']].map(([a,b])=>input(a,b)))+'</fieldset>'+
  '<section class="card"><h2>Summary</h2><div id="total"></div><div class="actions">'+btn('Calculate','calc')+btn('Save quote','save',true)+btn(q.Numero?'Export quote':'Save and export','export')+btn('Print / PDF','pdf',true)+(!ordineConfermato()?btn('Confirm quote / Order','confirmOrder',true):'')+quoteFulfilmentButton()+'</div></section>';
}

function eliminaParte(index){
 if(index<q.StampeAggiuntive.length){q.StampeAggiuntive.splice(index,1);return}
 if(index!==q.StampeAggiuntive.length)return;
 const sostituta=q.StampeAggiuntive.pop()??part();
 for(const key of ['Origine','Minuti','Pezzi','Ripetizioni','Materiali','Foto','Macchina','AvvisoImportazione','ConsumoId','ConsumoRegistrato']){
  if(Object.prototype.hasOwnProperty.call(sostituta,key))q[key]=sostituta[key];else delete q[key];
 }
}

function costs(check=true){
 if(check&&(!q.Titolo.trim()||!Number.isInteger(n(q.ProdottiFiniti))||n(q.ProdottiFiniti)<1||n(q.Vita)<=0))throw Error('Check the product name, finished product count and printer useful life.');
 const lines=[...q.StampeAggiuntive,q].map((p,i)=>{
  const time=n(p.Minuti),rep=n(p.Ripetizioni??1),pieces=n(p.Pezzi);
  if(check&&(!(time>0)||!(rep>0)||!(pieces>0)||!Number.isInteger(rep)||!Number.isInteger(pieces)||!p.Materiali.some(m=>n(m.Grammi)>0)))throw Error('Check duration, quantity and filament grams for part '+(i+1)+'.');
  const film=p.Materiali.reduce((s,m)=>s+(n(m.Grammi)+n(m.Extra))*n(m.Prezzo)/1000,0);
  const m=p.Macchina??q, tariffa=m.Tariffa??q.Tariffa;
  const ore=rep*time/60;
  const quotaAcquisto=n(m.Acquisto)/n(m.Vita);
  const materialiUsati=p.Materiali.filter(f=>n(f.Grammi)+n(f.Extra)>0);
  const soloEsterno=materialiUsati.length>0&&materialiUsati.every(f=>f.Alimentazione==='EXT');
  const potenzaAms=soloEsterno?0:n(m.WattAms);
  const stampa=rep*film+ore*((n(m.Watt)+potenzaAms)*n(tariffa)/1000+quotaAcquisto);
  const costiInterni=ore*(maintenance(m)+ammortamento(m)-quotaAcquisto);
  return [(p.Origine||'Part '+(i+1))+' · '+(m.nome??q.Profilo),pieces*rep,stampa,p.Foto,costiInterni];
 });
 const costoEsercizio=lines.reduce((s,r)=>s+r[4],0);
 for(const c of q.Componenti)lines.push([c.Nome+(c.Codice?' · Code '+c.Codice:''),n(c.Quantita),prezzoNetto(c.Prezzo,c.Iva,c.PrezzoIvato===true||c.PrezzoIvato==='true')*n(c.Quantita)]);
 if(n(q.Lavoro))lines.push(['Setup',q.Lavoro+' min',n(q.Lavoro)*n(q.Paga)/60]);
 if(n(q.PostMinuti))lines.push(['Cleaning and finishing',q.PostMinuti+' min',n(q.PostMinuti)*n(q.PostTariffa)/60]);
 if(n(q.Altro))lines.push(['Other costs','',n(q.Altro)]);
 if(lines.some(x=>!Number.isFinite(x[2])||x[2]<0))throw Error('Enter valid numeric values.');
 let acc=0,net=0;const rows=lines.map(([name,qty,price,foto])=>{acc+=price*(1+n(q.Ricarico)/100);const next=round(acc), amount=round(next-net);net=next;return [name,qty,amount,foto]});
 net=round(acc+costoEsercizio*(1+n(q.Ricarico)/100));
 const tax=round(net*n(q.Iva)/100),total=round(net+tax);
 const partIds=new Set([...q.StampeAggiuntive,q].map(p=>p.ConsumoId).filter(Boolean));
 const failedCost=(data.stampefallite??[]).filter(r=>r.IncludiCosto&&partIds.has(r.ParteId)).reduce((sum,r)=>sum+n(r.Costo),0);
 const productionCost=lines.reduce((sum,row)=>sum+row[2],costoEsercizio)+failedCost;
 return {rows,net,tax,total,unit:total/n(q.ProdottiFiniti),productionCost,productionUnit:productionCost/n(q.ProdottiFiniti),failedCost};
}
function showTotal(x){
 const verifica=pianoConsumi([...q.StampeAggiuntive,q]);
 $('#total').innerHTML='<p><strong>Production cost: '+euro(x.productionCost)+'</strong> · '+euro(x.productionUnit)+' per finished product<br><small>Internal use, before markup and VAT</small></p><div class="total">'+euro(x.total)+'</div><p>'+euro(x.unit)+' per finished product · VAT '+euro(x.tax)+'</p>'+x.rows.map(([a,b,c])=>'<div class="row">'+esc(a)+' · '+esc(b)+' · '+euro(c)+'</div>').join('');
 if(x.failedCost>0)$('#total').insertAdjacentHTML('beforeend','<p><strong>Failed prints included in internal cost: '+euro(x.failedCost)+'</strong></p>');
 if(verifica.warnings.length)$('#total').insertAdjacentHTML('afterbegin','<div role="alert" style="padding:14px;border:2px solid #b84e25;background:#fff3e9;margin-bottom:16px"><strong>Check filament availability</strong><ul>'+verifica.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>');
}

let nascondiEsaurite=false;
const residuo=b=>Math.max(0,n(b.Lordo)-n(b.Tara));
function stessaBobina(a,b){
 const norm=v=>String(v??'').trim().toLocaleLowerCase();
 return !!a&&!!b&&a.Id!==b.Id&&['Produttore','Materiale','Colore','Diametro'].every(k=>norm(a[k])!==''&&norm(a[k])===norm(b[k]))&&
  ((!a.Codice&&!b.Codice)||norm(a.Codice)===norm(b.Codice));
}
function pianoConsumi(stampe,db=data,ripetute=true){
 const available=new Map(db.bobine.map(b=>[id(b.Id),residuo(b)])),used=new Map(),warnings=[];
 for(const [i,p] of stampe.entries())for(const m of p.Materiali){
  let g=(n(m.Grammi)+n(m.Extra))*(ripetute?n(p.Ripetizioni??1):1);
  if(!(g>0))continue;
  const first=db.bobine.find(b=>id(b.Id)===m.Bobina);
  if(!first){warnings.push('Part '+(i+1)+' · '+m.Nome+': assign a spool to check availability');continue}
  const ids=[m.Bobina];
  if(m.Riserva){
   const backup=db.bobine.find(b=>id(b.Id)===m.Riserva);
   if(m.Alimentazione!=='AMS'||!stessaBobina(first,backup))warnings.push('Invalid AMS backup for '+m.Nome);
   else ids.push(m.Riserva);
  }
  for(const key of ids){
   const amount=Math.min(g,available.get(key)??0);
   if(amount>0){available.set(key,available.get(key)-amount);used.set(key,(used.get(key)??0)+amount);g-=amount}
  }
  if(g>0.000001)warnings.push('Insufficient filament: '+m.Nome+' · missing '+g.toFixed(2)+' g');
 }
 return {used,warnings};
}
function csvCell(value){
 let text=String(value??'');
 if(/^[\s]*[=+@-]/.test(text))text="'"+text;
 return '"'+text.replace(/"/g,'""')+'"';
}
function esportaCsv(tipo){
 const bobine=tipo==='bobine',headers=bobine?['ID','Brand','Filament type','Colour','Code','Supplier','Purchase date','Purchased net g','Gross g','Tare g','Remaining g','Density g/cm3','Purchase price EUR','IVA %','VAT included']:
 ['Item','Code','Supplier','Purchase date','Unit price EUR','IVA %','VAT included'];
 const rows=bobine?ordered('bobine').map(b=>[id(b.Id),b.Produttore,b.Materiale,b.Colore,b.Codice,b.Fornitore,b.Data,n(b.Acquistato).toFixed(2),n(b.Lordo).toFixed(2),n(b.Tara).toFixed(2),residuo(b).toFixed(2),b.Densita??'',n(b.Prezzo).toFixed(2),b.Iva??0,b.PrezzoIvato===true]):
 articoli(tipo).map(a=>[a.Nome,a.Codice,a.Fornitore,a.DataAcquisto,n(a.Prezzo).toFixed(2),a.Iva??0,a.PrezzoIvato===true]);
 const csv='\ufeff'+[headers,...rows].map(row=>row.map(csvCell).join(';')).join('\r\n');
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 link.href=url;link.download=(bobine?'filamenti':tipo==='ricambio'?'ricambi':'materiale-extra')+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function spools(){return '<section class="card compact"><h2>'+tr('Bobine','Spools')+'</h2><p><strong>'+tr('Valore residuo netto totale','Total net remaining value')+': '+euro(spoolTotal())+'</strong></p><div class="actions">'+btn(tr('Nuova bobina','New spool'),'spool',true)+btn(tr('Stampa elenco','Print list'),'print:bobine')+btn('CSV','csv:bobine')+btn(nascondiEsaurite?tr('Mostra esaurite','Show empty'):tr('Nascondi esaurite','Hide empty'),'toggleEmpty')+'</div>'+listControls('bobine')+compactTable([tr('N. registrazione','Registration no.'),tr('Colore','Colour'),tr('Materiale','Material'),tr('Fornitore','Supplier'),tr('Marca / codice','Brand / code'),tr('Residuo g','Remaining g'),tr('Valore netto','Net value'),tr('Azioni','Actions')],ordered('bobine').map(b=>[esc(id(b.Id)),esc(b.Colore),esc(b.Materiale),esc(b.Fornitore),esc([b.Produttore,b.Codice].filter(Boolean).join(' · ')),formattaNumero(residuo(b)),n(b.Acquistato)>0?euro(spoolValue(b)):'—',btn(tr('Modifica','Edit'),'spool:'+b.Id)+btn(tr('Elimina','Delete'),'rmSpool:'+b.Id)]),'bobine',['Id','Colore','Materiale','Fornitore','Produttore','qty','value',''])+'</section>';}


function eliminaPreventivo(db,target){
 const index=db.preventivi.findIndex(p=>target.Numero?p.Numero===target.Numero:p.Titolo===target.Titolo&&p.Data===target.Data);
 if(index<0)throw Error('The quote was already removed. Refresh the archive.');
 assegnaNumeri(db);
 if(db.preventivi[index].Produzione)throw Error(tr("Ordine in gestione","Managed order"));
 db.preventivi.splice(index,1);
}


function preventiviOrdinati(){
 return data.preventivi.map((preventivo,index)=>({preventivo,index})).sort((a,b)=>{
  const an=Number(a.preventivo.Numero),bn=Number(b.preventivo.Numero);
  if(Number.isFinite(an)&&an>0&&Number.isFinite(bn)&&bn>0)return an-bn;
  if(Number.isFinite(an)&&an>0)return -1;
  if(Number.isFinite(bn)&&bn>0)return 1;
  return b.index-a.index;
 });
}


function archivioFallimenti(){
 const rows=data.stampefallite??[];
 return '<section class="card"><h2>Failed prints</h2>'+(!rows.length?'<p>No failed attempts recorded.</p>':rows.map(r=>'<div class="row"><strong>'+esc(r.Oggetto||r.Parte)+'</strong><p>'+esc(r.Data)+' · '+esc(r.Parte)+' · '+r.Minuti.toFixed(2)+' min · '+r.Bobine.map(b=>'#'+esc(b.Id)+': '+b.Grammi.toFixed(2)+' g').join(' · ')+'</p><p>'+esc(r.Note??'')+' · Internal cost '+euro(r.Costo)+'</p></div>').join(''))+'</section>';
}

function duplicateQuote(source){
 const copy={...fresh(),...structuredClone(source)};
 for(const key of ['Numero','Data','DataConferma','Esito','Ordine','Produzione','StatoGestione'])delete copy[key];
 copy.Stato='bozza';
 for(const p of orderParts(copy)){delete p.ConsumoId;delete p.ConsumoRegistrato;}
 return copy;
}
function archive(){return '<section class="card"><h2>Saved quotes</h2>'+btn('Print quote list','print:preventivi')+preventiviOrdinati().map(({preventivo:p,index:i})=>'<div class="row"><strong>'+numeroPreventivo(p.Numero)+' · '+esc(p.Titolo)+'</strong><p>'+esc(p.Cliente)+' · '+esc(p.Data)+' · '+statoPreventivo(p)+' · '+euro(p.Esito?.Totale??0)+'</p>'+btn('Open','open:'+i)+btn(tr('Scheda tecnica','Technical sheet'),'orderDetails:'+i)+btn(tr('Duplica preventivo','Duplicate quote'),'duplicateQuote:'+i)+(!p.Esito?.Commerciale?btn(tr('Recupera prezzi storici','Recover historical prices'),'recoverHistorical:'+i):'')+btn('Delete quote','deleteQuote:'+i)+'</div>').join('')+'</section>'+archivioFallimenti()}
const printerFields=[...machine,['Electricity rate (€/kWh)','Tariffa']];
const costFields=[
 ['Repair budget (€)','BudgetRiparazioni'],['Hours covered by budget','BudgetOre'],
 ['Book value before improvements (€)','ValoreResiduo'],['Capitalisable improvement cost (€)','Migliorie'],['Remaining useful life (hours)','OreResidue']
];
function applyProfile(profile){
 for(const [,key] of machine)q[key]=profile[key];
 if(profile.Tariffa!=null)q.Tariffa=profile.Tariffa;
 q.Usura=structuredClone(profile.Usura??[]);
 for(const [,key] of costFields)q[key]=profile[key]??0;
}
function printerForm(existing){
 const dialog=document.createElement('dialog');
 dialog.innerHTML='<form class="card"><h2>'+(existing?'Edit printer':'Add printer')+'</h2>'+fields([
  '<label>Printer name<input name="nome" required maxlength="100" value="'+esc(existing?.nome??'')+'"></label>',
  ...printerFields.map(([label,key])=>'<label>'+label+'<input type="number" inputmode="decimal" min="'+(key==='Vita'?1:0)+'" step="any" name="'+key+'" required value="'+esc(existing?.[key]??(key==='Vita'?3000:0))+'"></label>')
 ])+'<fieldset><legend>Repair budget and depreciation</legend>'+fields(costFields.map(([label,key])=>'<label>'+label+'<input type="number" min="0" step="any" required name="'+key+'" value="'+esc(existing?.[key]??0)+'"></label>'))+'<p>Use the repair budget for work not covered by the parts listed below. Enter book value, improvements and remaining hours to recalculate depreciation.</p></fieldset><fieldset><legend>Maintenance and spare parts</legend><div data-usura></div><button type="button" data-add-usura>Add part or service</button><p><output></output> maintenance per print hour</p></fieldset><p>Use average power during printing. Enter additional AMS power only if measured separately.</p><p role="alert"></p><div class="actions"><button class="primary">Save printer</button><button type="button">Cancel</button></div></form>';
 document.body.append(dialog);
 const form=dialog.querySelector('form');
 const usura=form.querySelector('[data-usura]');form.insertAdjacentHTML('beforeend',suggerimenti('fornitori-ricambi',fornitori())+suggerimenti('codici-ricambi',codiciSalvati('ricambio')));
 const leggiUsura=()=>Array.from(usura.children,row=>({fornitore:row.querySelector('[data-fornitore]').value.trim(),dataAcquisto:row.querySelector('[data-data]').value,iva:n(row.querySelector('[data-iva]').value),nome:row.querySelector('[data-nome]').value.trim(),codice:row.querySelector('[data-codice]').value.trim(),prezzoIvato:row.querySelector('[data-prezzo-ivato]').value==='true',prezzo:n(row.querySelector('[data-prezzo]').value),ore:n(row.querySelector('[data-ore]').value)}));
 const aggiornaUsura=()=>{
  const righe=leggiUsura().filter(r=>r.ore>0);
  form.querySelector('output').textContent=euro(maintenance({Usura:righe,BudgetRiparazioni:form.elements.BudgetRiparazioni.value,BudgetOre:form.elements.BudgetOre.value}));
 };
 function aggiungiUsura(r={}){
  const row=document.createElement('div');row.className='row';
  row.innerHTML=menuArticoli('ricambio','data-recall')+fields([
   '<label>Part or service<input required data-nome value="'+esc(r.nome??'')+'"></label>',
   '<label>Item code<input data-codice list="codici-ricambi" value="'+esc(r.codice??'')+'"></label>',
   '<label>Supplier<input data-fornitore list="fornitori-ricambi" value="'+esc(r.fornitore??'')+'"></label>',
   '<label>Purchase date<input data-data type="date" value="'+esc(r.dataAcquisto??'')+'"></label>',
   '<label>Purchase VAT (%)<input data-iva type="number" min="0" max="100" step="any" value="'+esc(r.iva??22)+'"></label>',
   '<label>Price type<select data-prezzo-ivato><option value="true" '+(r.prezzoIvato!==false?'selected':'')+'>VAT included</option><option value="false" '+(r.prezzoIvato===false?'selected':'')+'>VAT excluded</option></select></label>',
   '<label>Cost (€)<input type="number" min="0" step="any" required data-prezzo value="'+esc(r.prezzo??'')+'"></label>',
   '<label>Interval (hours)<input type="number" min="0.01" step="any" required data-ore value="'+esc(r.ore??'')+'"></label>'
  ])+'<button type="button">Remove spare part</button>';
  row.querySelector('[data-recall]').onchange=e=>{
   const a=articoli('ricambio')[n(e.target.value)];if(e.target.value===''||!a)return;
   for(const [key,v] of Object.entries({nome:a.Nome,codice:a.Codice,fornitore:a.Fornitore,prezzo:a.Prezzo,ore:a.Ore,iva:a.Iva??0,'prezzo-ivato':String(a.PrezzoIvato??false)}))row.querySelector('[data-'+key+']').value=v??'';
   row.querySelector('[data-data]').value='';aggiornaUsura();
  };
  row.querySelector('button').onclick=()=>{row.remove();aggiornaUsura()};
  usura.append(row);aggiornaUsura();
 }
 form.querySelector('[data-add-usura]').onclick=()=>aggiungiUsura();
 form.addEventListener('input',aggiornaUsura);
 for(const r of existing?.Usura??[])aggiungiUsura({...r,prezzoIvato:r.prezzoIvato??false});
 aggiornaUsura();
 dialog.querySelector('.actions button[type=button]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>dialog.remove());
 form.onsubmit=async e=>{
  e.preventDefault();
  const values=Object.fromEntries(new FormData(form));
  const nome=values.nome.trim();
  const profile={nome,Usura:leggiUsura(),...Object.fromEntries([...printerFields,...costFields].map(([,k])=>[k,n(values[k])]))};
  try{
   if(!nome)throw Error('Enter the printer name.');
   if(profile.BudgetRiparazioni>0&&profile.BudgetOre<=0)throw Error('Enter the hours covered by the repair budget.');
   if((profile.Migliorie>0||profile.ValoreResiduo>0)&&profile.OreResidue<=0)throw Error('Enter the remaining useful life in hours.');
   if(profile.Usura.some(r=>!r.nome||!(r.ore>0)))throw Error('Check the name and interval of each spare part.');
   await save(d=>{
    if(d.profili.some(p=>p.nome!==existing?.nome&&p.nome.toLocaleLowerCase('it')===nome.toLocaleLowerCase('it')))throw Error('A printer with that name already exists.');
    if(existing){profile.OreTotali=existing.OreTotali;for(const r of profile.Usura){const old=(existing.Usura??[]).find(x=>x.nome===r.nome&&x.codice===r.codice);if(old)r.OreUltimoIntervento=old.OreUltimoIntervento;}d.profili=d.profili.filter(p=>p.nome!==existing.nome);}
    d.profili.push(profile);
    for(const r of profile.Usura)memorizzaArticolo(d,{tipo:'ricambio',Nome:r.nome,Codice:r.codice,Fornitore:r.fornitore,Prezzo:r.prezzo,Iva:r.iva,PrezzoIvato:r.prezzoIvato,Ore:r.ore});
   });
   q.Profilo=nome;applyProfile(profile);dialog.close();render();msg('Profile saved and selected in the quote.');
  }catch(err){dialog.querySelector('[role=alert]').textContent=err.message}
 };
 formattaCampi(dialog);
 dialog.showModal();
}

function stampaElenco(tipo){
 const preventivi=tipo==='preventivi';
 const bobine=tipo==='bobine',titolo=preventivi?'Quote list':bobine?'Spool inventory':tipo==='ricambio'?'Spare parts list':'Extra materials list';
 const headers=preventivi?['Number','Date','Product','Customer','Total (€)']:bobine?['ID','Brand','Filament','Colour','Code','Supplier','Purchase date','Gross g','Tare g','Net g','Purchase price','IVA %','Price type','Net remaining value']:['Item','Code','Supplier','Purchase date','Unit price','IVA %','Price type','Stock','Unit','Net value'];
 const tipoPrezzo=v=>v?'VAT included':'VAT excluded';
 const rows=preventivi?preventiviOrdinati().map(({preventivo:p})=>[numeroPreventivo(p.Numero),p.Data,p.Titolo,p.Cliente,euro(p.Esito?.Totale??0)]):bobine?ordered('bobine').map(b=>[id(b.Id),b.Produttore,b.Materiale,b.Colore,b.Codice,b.Fornitore,b.Data,formattaNumero(b.Lordo),formattaNumero(b.Tara),formattaNumero(n(b.Lordo)-n(b.Tara)),euro(b.Prezzo),b.Iva??0,tipoPrezzo(b.PrezzoIvato===true),n(b.Acquistato)>0?euro(spoolValue(b)):'—']):ordered(tipo).map(a=>[a.Nome,a.Codice,a.Fornitore,a.DataAcquisto,euro(a.Prezzo),a.Iva??0,tipoPrezzo(a.PrezzoIvato===true),a.Giacenza==null?'—':stockQty(a),a.Unita??'pz',a.Giacenza==null?'—':euro(stockValue(a))]);
 if(tipo==='ricambio'){headers.splice(1,0,"Printer model");ordered(tipo).forEach((a,i)=>rows[i].splice(1,0,a.Stampante||'—'));}
 const html='<!doctype html><html lang="en"><meta charset="utf-8"><title>'+titolo+'</title><style>body{font:11px system-ui;color:#14243c;margin:24px}table{width:100%;border-collapse:collapse}th,td{padding:4px;text-align:left;border-bottom:1px solid #ccd5e2}th{background:#edf2fa}button{padding:10px}@media print{button{display:none}@page{size:landscape;margin:12mm}thead{display:table-header-group}tr{break-inside:avoid}}</style><h1>'+titolo+'</h1><p>'+new Date().toLocaleDateString('en-GB')+' · '+rows.length+' items</p><button onclick="window.print()">Print / Save PDF</button><table><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+esc(v??'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></html>';
 const page=window.open('','_blank');if(!page)throw Error('Allow the print window to open in your browser.');
 page.document.open();page.document.write(html);page.document.close();
}

function settings(){return '<section class="card"><h2>CSV export</h2><div class="actions">'+btn('Filaments','csv:bobine')+btn('Spare parts','csv:ricambio')+btn('Extra materials','csv:componente')+'</div></section>'+ '<section class="card"><h2>Printable lists</h2><div class="actions">'+btn('Spools','print:bobine')+btn('Spare parts','print:ricambio')+btn('Extra materials','print:componente')+'</div></section>'+ '<section class="card"><h2>Printers</h2>'+btn('Add printer','printer',true)+data.profili.map((p,i)=>'<div class="row"><strong>'+esc(p.nome)+'</strong><p>'+esc(p.Watt)+' W printer · '+esc(p.WattAms)+' W Additional AMS · '+euro(p.Acquisto)+' purchase · '+esc(p.Vita)+' hours of useful life · '+euro(maintenance(p))+'/h maintenance'+(p.Tariffa==null?'':' · '+esc(p.Tariffa)+' €/kWh')+'</p>'+btn(tr('Gestisci manutenzione','Manage maintenance'),'maintService:'+i,true)+btn('Edit printer','printer:'+i)+btn('Delete profile','rmPrinter:'+i)+'</div>').join('')+'</section><section class="card"><h2>Backup and data transfer</h2> <p>'+btn('Download backup','backup')+'</p><label>Restore a backup<input id="restore" type="file" accept=".json"></label><label>Select bobine.json, profili.json and quote JSON files<input id="legacy" type="file" multiple accept=".json"></label><p>Windows data is in the folder %LOCALAPPDATA%\\CalcoloStampa3D.</p></section>'}
function render(){
 $('#view').innerHTML={quote,spools,archive,settings,home,extra:()=>inventory('componente'),parts:()=>inventory('ricambio'),moves,warehouse,orders:orderPage,maint:maintPage,about:aboutPage}[tab]()+suggerimenti('fornitori',fornitori())+suggerimenti('colori-salvati',coloriSalvati())+suggerimenti('codici-extra',codiciSalvati('componente'));
 formattaCampi($('#view'));
 for(const b of document.querySelectorAll('[data-tab]')){if(b.dataset.tab===tab)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}
}
function dataCalendario(value){
 const s=String(value??'').trim();
 if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;
 const match=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
 return match?match[3]+'-'+match[2].padStart(2,'0')+'-'+match[1].padStart(2,'0'):'';
}
function spoolForm(existing,modello=null,onCreated=null){
 const initial=existing??(modello?{...modello,Data:'',Lordo:n(modello.Acquistato)+n(modello.Tara)}:null);
 const dialog=document.createElement('dialog');
 const props=[['Produttore','Brand'],['Materiale','Filament type'],['Colore','Colour'],['Fornitore','Supplier'],['Diametro','Diameter (mm)'],['Densita','Density (g/cm³, optional)'],['Codice','Item code'],['Lotto','Batch'],['Data','Purchase date'],['Acquistato','Purchased net weight (g)'],['Lordo','Current gross weight (g)'],['Tara','Tare (g)'],['Prezzo','Price per spool (€)'],['Iva','Purchase VAT (%)'],['Note','Notes']];
 const numeric=['Acquistato','Lordo','Tara','Prezzo','Diametro','Iva'];
 dialog.innerHTML='<form class="card"><h2>'+(existing?'Edit spool':'New spool')+'</h2>'+fields(props.map(([k,l])=>{
  const options=k==='Colore'?coloriSalvati():k==='Codice'?codiciSalvati('bobine'):['Produttore','Materiale','Fornitore'].includes(k)?valoriRichiamabili([...(k==='Materiale'?tipiFilamento:[]),...(k==='Fornitore'?fornitori():data.bobine.map(b=>b[k]).filter(Boolean))]):[];
  return '<label>'+l+'<input name="'+k+'" value="'+esc(k==='Data'?dataCalendario(initial?.[k]):initial?.[k]??(k==='Diametro'?1.75:''))+'" '+(k==='Data'?'type="date"':k==='Densita'?'type="number" min="0.001" step="any" inputmode="decimal"':numeric.includes(k)?'type="number" min="0" step="any" required':(['Produttore','Materiale','Colore'].includes(k)?'required':''))+(options.length?' list="opt'+k+'"':'')+'>'+ (options.length?'<datalist id="opt'+k+'">'+options.map(o=>'<option value="'+esc(o)+'">').join('')+'</datalist>':'')+'</label>';
 }))+'<label>Price type<select name="PrezzoIvato"><option value="true" '+(!initial||initial.PrezzoIvato===true?'selected':'')+'>VAT included</option><option value="false" '+(initial&&initial.PrezzoIvato!==true?'selected':'')+'>VAT excluded</option></select></label>'+(existing?'':'<label>Identical spools<input name="quantita" type="number" min="1" max="999" value="1" required></label>')+'<p>Remaining net weight: <output></output></p><p class="error" role="alert"></p><div class="actions"><button class="primary">Save</button><button type="button">Cancel</button></div></form>';
 document.body.append(dialog);const form=dialog.querySelector('form');
 
 let pesoAcquistatoManuale=!!existing;
 form.elements.Acquistato.addEventListener('input',()=>{pesoAcquistatoManuale=true});
 const nettoOutput=dialog.querySelector('output');
 nettoOutput.style.cssText='display:block;font-size:1.3rem;font-weight:700;padding:10px;background:#eaf1fc;border-radius:8px';
 const update=()=>{
  form.elements.Colore.style.cssText=stileColore(form.elements.Colore.value);
  const lordo=form.elements.Lordo,tara=form.elements.Tara;
  const completo=lordo.value.trim()!==''&&tara.value.trim()!=='';
  const netto=n(lordo.value)-n(tara.value);
  lordo.setCustomValidity(completo&&netto<0?'Gross weight must be at least equal to tare.':'');
  nettoOutput.textContent=completo&&netto>=0?netto.toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})+' g':'—';
  if(completo&&netto>=0&&!pesoAcquistatoManuale)form.elements.Acquistato.value=Number(netto.toFixed(6));
 };

 form.addEventListener('input',update);update();
 dialog.querySelector('button[type=button]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>dialog.remove());
 form.onsubmit=async e=>{
  e.preventDefault();const b=Object.fromEntries(new FormData(form)),qty=n(b.quantita||1);delete b.quantita;
  b.Densita=b.Densita.trim()===''?null:n(b.Densita);
  numeric.forEach(k=>b[k]=n(b[k]));b.PrezzoIvato=b.PrezzoIvato==='true';
  try{
   if(b.Densita!==null&&(!Number.isFinite(b.Densita)||b.Densita<=0))throw Error('Enter a positive density or leave it empty.');
   if(b.Lordo<b.Tara||b.Acquistato<=0||b.Diametro<=0)throw Error('Check gross weight, tare, purchased weight and diameter.');
   let createdId=null;
   await save(d=>{if(!existing)createdId=d.prossimo;if(existing){const i=d.bobine.findIndex(x=>x.Id===existing.Id);if(i<0)throw Error('Spool removed.');d.bobine[i]={...b,Id:existing.Id}}else for(let i=0;i<qty;i++)d.bobine.push({...b,Id:d.prossimo++})});
   if(onCreated&&createdId!==null)onCreated(data.bobine.find(b=>b.Id===createdId));
   dialog.close();render();msg('Spools saved.');
  }catch(err){dialog.querySelector('.error').textContent=err.message}
 };

 if(!existing&&data.bobine.length){
  const label=document.createElement('label');label.innerHTML='Recall a purchased filament<select><option value="">New item</option>'+data.bobine.map((b,i)=>'<option value="'+i+'">'+esc([b.Produttore,b.Materiale,b.Colore,b.Codice].filter(Boolean).join(' · '))+'</option>').join('')+'</select>';
  form.prepend(label);
  label.querySelector('select').onchange=e=>{
   if(e.target.value==='')return;const b=data.bobine[n(e.target.value)];
   for(const k of ['Produttore','Materiale','Colore','Fornitore','Diametro','Densita','Codice','Acquistato','Tara','Prezzo','Iva','Note'])if(form.elements[k])form.elements[k].value=b[k]??'';
   form.elements.Lordo.value=n(b.Acquistato)+n(b.Tara);form.elements.Data.value='';
   form.elements.PrezzoIvato.value=String(b.PrezzoIvato===true);pesoAcquistatoManuale=false;update();
  };
 }
 dialog.showModal();
}
async function salvaPreventivo(x,conferma=false){
    const preventivo={...structuredClone(q),Data:q.Data||new Date().toLocaleString('en-GB'),Esito:{Totale:x.total,Commerciale:commercialSnapshot(x)}};
    await save(d=>{
     const i=d.preventivi.findIndex(p=>preventivo.Numero?p.Numero===preventivo.Numero:
      originalQuote&&p.Titolo===originalQuote.Titolo&&p.Data===originalQuote.Data);
     if(preventivo.Numero&&i<0)throw Error('Quote not found in the archive.');

     const precedente=i>=0?d.preventivi[i]:null;
     if(precedente&&(precedente.StatoGestione||precedente.Produzione||orderLegacy(precedente,d)))throw Error(tr("Ordine in gestione: modifica bloccata","Managed order: editing locked"));
     preventivo.Stato=conferma||precedente?.Stato==='confermato'?'confermato':'bozza';
     preventivo.DataConferma=precedente?.DataConferma??(conferma?new Date().toISOString():null);
     if(preventivo.Stato==='confermato'){preventivo.Ordine=precedente?.Ordine??preventivo.Ordine;assignOrder(d,preventivo);}
     if(i>=0)d.preventivi[i]=preventivo;else d.preventivi.unshift(preventivo);

     assegnaNumeri(d);
    });
    q.Numero=preventivo.Numero;q.Data=preventivo.Data;q.Stato=preventivo.Stato;q.DataConferma=preventivo.DataConferma;originalQuote=null;
}
function dataPreventivo(value){
 const text=String(value??'').trim();
 const iso=text.match(/^(\d{4})-(\d{2})-(\d{2})/);
 if(iso)return iso[3]+'/'+iso[2]+'/'+iso[1];
 const local=text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
 if(local)return local[1].padStart(2,'0')+'/'+local[2].padStart(2,'0')+'/'+local[3];
 return text;
}
function documentoPreventivo(x){
 const saved=q.Esito?.Commerciale, c=q.Stato==='confermato'&&saved?saved:commercialSnapshot(x);
 if(q.Stato==='confermato'&&!saved&&Math.abs(c.total-Number(q.Esito?.Totale))>0.005)throw Error(tr('Il totale ricalcolato differisce dal preventivo storico. Verificare i prezzi originali.','Recalculated total differs from historical quotation. Verify original prices.'));
 const t=(a,b)=>tr(a,b), cell=v=>'<td>'+esc(v)+'</td>', line=(k,v)=>'<p><b>'+esc(k)+':</b> '+esc(v??'—')+'</p>';
 const parts=orderParts(q), o=q.Ordine??{};
 const rows=c.rows.map((r,i)=>({...r,name:i<parts.length?(parts[i].Origine||t('Componente ','Component ')+(i+1)):r.name}));
 return '<!doctype html><meta charset="utf-8"><title>'+t('Preventivo','Quotation')+' '+esc(q.Titolo)+'</title><style>@page{size:A4;margin:15mm}body{font:12px Arial;color:#14243c}h1{border-bottom:2px solid #2857a5;padding-bottom:10px}table{width:100%;border-collapse:collapse}th,td{padding:8px;border-bottom:1px solid #cbd7ea;text-align:right}th:first-child,td:first-child{text-align:left}tr{break-inside:avoid}aside{text-align:right;break-inside:avoid}p{white-space:pre-wrap}@media print{button{display:none}}thead{display:table-header-group}</style><button onclick="window.print()">'+t('Stampa / PDF','Print / PDF')+'</button>'+ '<img src="'+esc(new URL('logo-official.png',document.baseURI).href)+'" alt="3D PRINT MANAGER" style="display:block;width:45mm;max-height:22mm;object-fit:contain;object-position:left center;margin-bottom:8px">'+'<h1>'+t('PREVENTIVO','QUOTATION')+'</h1>'+line(t('Numero preventivo','Quotation number'),q.Numero?numeroPreventivo(q.Numero):t('Bozza non numerata','Unnumbered draft'))+line(t('Data','Date'),dataPreventivo(q.Data))+line(t('Fornitore','Supplier'),o.Fornitore)+line(t('Cliente','Customer'),q.Cliente)+line(t('Dati cliente','Customer details'),o.Cliente)+line(t('Oggetto','Subject'),q.Titolo)+'<table><thead><tr>'+[t('Descrizione','Description'),t('Q.tà','Qty'),t('Prezzo unitario','Unit price'),t('Importo','Amount')].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cell(r.name)+cell(r.qty)+cell(Number(r.qty)>0?euro(r.amount/Number(r.qty)):'—')+cell(euro(r.amount))+'</tr>').join('')+'</tbody></table><aside>'+line(t('Imponibile','Net total'),euro(c.net))+line('IVA / VAT ('+q.Iva+'%)',euro(c.tax))+'<h2>'+t('TOTALE PREVENTIVO','QUOTATION TOTAL')+' '+euro(c.total)+'</h2></aside>'+line(t('Pagamento','Payment'),o.Pagamento)+line(t('Note','Notes'),o.Note);
}
function exportQuote(x){
 const doc=documentoPreventivo(x);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([doc],{type:'text/html'}));a.download='Quote '+q.Titolo+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);

}
function gcode(text,name){
 const time=text.match(/total estimated time\s*:\s*([^;\r\n]+)/i)?.[1]??text.match(/^;\s*estimated printing time(?: \(normal mode\))?\s*[:=]\s*([^;\r\n]+)/im)?.[1]??'';
 const seconds=[...time.matchAll(/(\d+(?:\.\d+)?)\s*([dhms])/gi)].reduce((sum,m)=>sum+n(m[1])*({d:86400,h:3600,m:60,s:1}[m[2].toLowerCase()]),0);
 const list=key=>{
  const match=text.match(new RegExp('^;\\s*'+key+'\\s*[:=]\\s*([^\\r\\n]+)','im'));
  return match?match[1].split(/[;,]/).map(v=>v.trim().replace(/^"|"$/g,'')):[];
 };
 const types=list('filament_type'),colors=list('filament_colou?r'),density=list('filament_density').map(n);
 const weights=list('(?:total )?filament used \\[g\\]').map(n);
 const totalWeights=list('total filament weight \\[g\\]').map(n);
 const perFilament=weights.length?weights:totalWeights.length>1?totalWeights:[];
 const total=totalWeights.length===1?totalWeights[0]:totalWeights.reduce((a,b)=>a+b,0);
 let material=perFilament.map((g,i)=>({...mat(),Nome:types[i]||'Filament '+(i+1),Grammi:g,Slot:i+1,Colore:colors[i]??'',Densita:density[i]??null})).filter(m=>m.Grammi>0);
 let warning='';
 if(!material.length&&total>0){
  material=[{...mat(),Nome:types.length===1?types[0]:'Exported total',Grammi:total,Slot:types.length===1?1:null,Colore:types.length===1?colors[0]??'':'',Densita:types.length===1?density[0]??null:null}];
  if(types.length>1||colors.length>1)warning='The G-code contains only total weight. For automatic colour weights import the sliced 3MF, or split the total into colour rows manually.';
 }else if(material.length&&total>0){
  const sum=material.reduce((a,m)=>a+m.Grammi,0);
  if(Math.abs(total-sum)>Math.max(0.1,material.length*0.02))warning='Per-filament weights differ from the exported total. Check all colour weights in the slicer before calculating or recording usage.';
 }
 return {...part(),Origine:name,Minuti:seconds/60,Materiali:material.length?material:[mat()],AvvisoImportazione:warning};
}

async function zipEntries(file){
 const v=new DataView(await file.arrayBuffer()), decoder=new TextDecoder();let end=v.byteLength-22;
 while(end>=Math.max(0,v.byteLength-65557)&&v.getUint32(end,true)!==0x06054b50)end--;
 if(end<0||v.getUint32(end,true)!==0x06054b50)throw Error('Invalid 3MF archive.');
 let p=v.getUint32(end+16,true);const entries=new Map();
 for(let i=0;i<v.getUint16(end+10,true);i++){
  if(v.getUint32(p,true)!==0x02014b50)throw Error('Invalid 3MF archive.');
  const size=v.getUint32(p+20,true),plain=v.getUint32(p+24,true),l=v.getUint16(p+28,true),method=v.getUint16(p+10,true),offset=v.getUint32(p+42,true);
  const name=decoder.decode(new Uint8Array(v.buffer,p+46,l));
  if(/^Metadata\/(?:slice_info\.config|plate_\d+\.gcode)$/i.test(name))entries.set(name,async()=>{
   if(plain>256e6)throw Error('Build plate is too large.');
   const pos=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true);
   const bytes=new Uint8Array(v.buffer,pos,size);
   if(method===0)return decoder.decode(bytes);
   if(method!==8)throw Error('Unsupported 3MF compression.');
   return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  });
  p+=46+l+v.getUint16(p+30,true)+v.getUint16(p+32,true);
 }
 return entries;
}

let codaImportazioni=Promise.resolve();
const campiParte=['Origine','Minuti','Pezzi','Ripetizioni','Materiali','Foto','Macchina','AvvisoImportazione','ConsumoId','ConsumoRegistrato'];
function aggiungiPartiInOrdine(nuove){
 if(!nuove.length)return;
 const corrente=Object.fromEntries(campiParte.filter(k=>Object.prototype.hasOwnProperty.call(q,k)).map(k=>[k,q[k]]));
 const compilata=!!(q.Origine||n(q.Minuti)||q.Foto||q.Materiali.some(m=>n(m.Grammi)>0));
 const tutte=[...q.StampeAggiuntive,...(compilata?[corrente]:[]),...nuove];
 const ultima=tutte.pop();
 q.StampeAggiuntive=tutte;
 for(const key of campiParte){if(Object.prototype.hasOwnProperty.call(ultima,key))q[key]=ultima[key];else delete q[key]}
}

async function readFile(file){
 if(!file.name.toLowerCase().endsWith('.3mf'))return [gcode(await file.text(),file.name)];
 const entries=await zipEntries(file),parts=new Map();
 if(entries.has('Metadata/slice_info.config')){
  const xml=new DOMParser().parseFromString(await entries.get('Metadata/slice_info.config')(),'application/xml');
  for(const p of xml.querySelectorAll('plate')){
   const get=k=>p.querySelector('metadata[key="'+k+'"]')?.getAttribute('value');
   const idx=get('index');if(!idx)continue;
   const materials=[...p.querySelectorAll('filament')].map(f=>({...mat(),Nome:[f.getAttribute('type'),f.getAttribute('color')].filter(Boolean).join(' ')||'Filament',Slot:n(f.getAttribute('id')),Colore:f.getAttribute('color')??'',Grammi:n(f.getAttribute('used_g'))})).filter(m=>m.Grammi>0);
   if(!materials.length&&n(get('weight'))>0)materials.push({...mat(),Nome:'Exported total',Grammi:n(get('weight'))});
   parts.set(idx,{...part(),Origine:file.name+' · Plate '+idx,Minuti:n(get('prediction'))/60,Materiali:materials});
  }
 }
 for(const [name,read] of entries){
  const idx=name.match(/plate_(\d+)\.gcode$/i)?.[1];if(!idx)continue;
  const p=parts.get(idx);if(p?.Minuti&&p.Materiali.length)continue;
  const found=gcode(await read(),file.name+' · Plate '+idx);
  if(!p)parts.set(idx,found);else {p.Minuti ||= found.Minuti;if(!p.Materiali.length)p.Materiali=found.Materiali}
 }
 if(!parts.size)throw Error('The 3MF contains no sliced plates.');
 return [...parts.values()].map(p=>p.Materiali.length?p:{...p,Materiali:[mat()]});
}
async function legacy(files){
 const values=await Promise.all(Array.from(files,async f=>[f.name,JSON.parse((await f.text()).replace(/^\uFEFF/,''))]));
 await save(d=>{
  for(const [name,j] of values){
   if(Array.isArray(j.Bobine)){
    if(d.bobine.length)throw Error('Import Windows spools into an empty spool inventory to preserve their IDs.');
    d.bobine=j.Bobine;d.prossimo=Math.max(n(j.Prossimo),1,...j.Bobine.map(b=>n(b.Id)+1));
   }else if(name.toLowerCase()==='profili.json'){
    for(const [nome,p] of Object.entries(j)){if(!Array.isArray(p)||p.length!==4)throw Error('Invalid Windows printer profile.');
     d.profili=d.profili.filter(x=>x.nome!==nome);d.profili.push({nome,Watt:n(p[0]),WattAms:n(p[1]),Vita:n(p[2]),Acquisto:n(p[3])})}
   }else if(j.Titolo&&Array.isArray(j.Materiali)){
    const normalized={...fresh(),...j,ProdottiFiniti:j.ProdottiFiniti??j.Esito?.PezziTotali??j.Pezzi};
    if(!d.preventivi.some(p=>p.Titolo===j.Titolo&&p.Data===j.Data))d.preventivi.unshift(normalized);
   }else throw Error('Unrecognised Windows file: '+name);
  }
 });
}
$('#view').addEventListener('input',e=>{const el=e.target,p=el.dataset.bind;if(p&&el.tagName!=='SELECT'){
 set(p,el.value);
 if(p.endsWith('.Colore'))el.style.cssText=stileColore(el.value);
 if(['Watt','WattAms','Acquisto','Vita','Tariffa'].includes(p)){
  for(const el of document.querySelectorAll('[data-printer-summary]'))el.querySelector('span').innerHTML=datiStampante([...q.StampeAggiuntive,q][n(el.dataset.printerSummary)]);
 }
}});
$('#view').addEventListener('change',async e=>{
 const el=e.target,p=el.dataset.bind;
 try{
  if(el.dataset.machine!==undefined){
   const parte=[...q.StampeAggiuntive,q][n(el.dataset.machine)];
   const profilo=data.profili.find(m=>m.nome===el.value);
   if(profilo)parte.Macchina=structuredClone(profilo);else if(!el.value)delete parte.Macchina;
   render();return;
  }
  if(p&&el.tagName==='SELECT'){
   set(p,el.value);
   if(p.endsWith('.Bobina')||p.endsWith('.Alimentazione')){const prefix=p.slice(0,p.lastIndexOf('.')+1);set(prefix+'Riserva','')}
   if(p==='Profilo'){const m=data.profili.find(x=>x.nome===el.value);if(m)applyProfile(m)}
   if(p.endsWith('.Bobina')){const b=data.bobine.find(x=>id(x.Id)===el.value);if(b){const key=p.slice(0,-6);set(key+'Nome',b.Materiale+' · '+b.Colore);set(key+'Prezzo',prezzoNetto(b.Prezzo,b.Iva,b.PrezzoIvato===true)*1000/n(b.Acquistato))}}
   render();
  }
  if(el.dataset.component!==undefined&&el.value!==''){
   const a=articoli('componente')[n(el.value)];
   Object.assign(q.Componenti[n(el.dataset.component)],{Nome:a.Nome,Codice:a.Codice,Fornitore:a.Fornitore,Prezzo:a.Prezzo,Iva:a.Iva??0,PrezzoIvato:a.PrezzoIvato??false,DataAcquisto:''});render();return;
  }
  if(el.dataset.photo!==undefined&&el.files.length){
   const parte=[...q.StampeAggiuntive,q][n(el.dataset.photo)];
   parte.Foto=await preparaFoto(el.files[0]);render();return;
  }
  if(el.id==='files'){
   const files=Array.from(el.files);el.value='';
   codaImportazioni=codaImportazioni.catch(()=>{}).then(async()=>{
    const parts=(await Promise.all(files.map(readFile))).flat();
    aggiungiPartiInOrdine(parts);render();msg('Print files imported in order. Check weights and prices.');
   });
   await codaImportazioni;
  }
  if(el.id==='restore'&&el.files.length){
   const backup=JSON.parse(await el.files[0].text());
   if(!Array.isArray(backup?.bobine)||!Array.isArray(backup?.preventivi)||!Array.isArray(backup?.profili)||!Number.isSafeInteger(backup?.prossimo))throw Error('Invalid backup.');
   if(confirm('Replace the data on this device with the backup?')){
    await save(d=>Object.assign(d,backup));q=fresh();originalQuote=null;render();msg('Backup restored.');
   }
  }
  if(el.id==='legacy'){await legacy(el.files);render();msg('Windows data imported.')}
 }catch(err){msg(err.message)}
});
$('#view').addEventListener('click',async e=>{
 const a=e.target.closest('[data-action]')?.dataset.action;if(!a)return;
 const [action,i,j]=a.split(':'),p=[...q.StampeAggiuntive,q][n(i)];
 try{
  switch(action){
   case 'maintService':maintService(n(i));return;
   case 'maintHours':maintHours(n(i));return;
   case 'maintBase':maintBase(n(i),n(j));return;
   case 'maintReplace':maintReplace(n(i),n(j));return;
   case 'invEdit':inventoryForm(i,j);return;
   case 'invMove':movementForm(i,j);return;
   case 'invDelete':await deleteInventory(i,j);break;
   case 'extraUse':await useExtras();break;
   case 'recoverHistorical':await recoverHistorical(n(i));break;
   case 'commercialSettings':await commercialSettings(n(i));return;
   case 'commercialPrint':commercialPrint(data.preventivi[n(i)]);return;
   case 'orderFilter':orderFilter=i;break;
   case 'orderStatus':{const target=data.preventivi[n(i)];if(!target||!['sospeso','eliminato','resume'].includes(j))return;if(j==='eliminato'&&!confirm(tr('Annullare l’ordine? I consumi già registrati non saranno restituiti.','Cancel order? Recorded consumption will not be returned.')))return;await save(d=>{const a=d.preventivi.find(v=>v.Numero===target.Numero);if(!a||!['active','paused'].includes(orderCategory(a)))throw Error('Invalid order status');if(j==='resume')delete a.StatoGestione;else a.StatoGestione=j;});break;}
   case 'orderFulfil':{
 const target=data.preventivi[n(i)];if(!target||orderCategory(target)!=='active')return;
 if(target.Produzione?.Stato!=='completato'){
 if(!orderLegacy(target)){if(confirm(tr('Prima completa la produzione e registra i consumi. Aprire la registrazione?','Complete production and record consumption first. Open registration?')))orderComplete(n(i));return;}
 const missing=orderParts(target).some((p,k)=>!p.ConsumoRegistrato&&!data.consumiregistrati?.[p.ConsumoId??'preventivo:'+target.Numero+':parte:'+k])||((target.Componenti??[]).length>0&&!data.extraScaricati?.[target.Numero]);
 if(missing){msg(tr('Consumi parziali: apri l’ordine e verifica le registrazioni mancanti prima dell’evasione.','Partial consumption: open the order and verify missing records before fulfilment.'));return;}
 }
 if(!confirm(tr('Confermare la consegna dell’ordine? Nessun ulteriore scarico di magazzino.','Confirm delivery? No further stock issue.')))return;
 await save(d=>{const p=d.preventivi.find(a=>a.Numero===target.Numero);if(!p||orderCategory(p)!=='active')throw Error('Invalid order');if(p.Produzione?.Stato!=='completato'&&(orderParts(p).some((a,k)=>!a.ConsumoRegistrato&&!d.consumiregistrati?.[a.ConsumoId??'preventivo:'+p.Numero+':parte:'+k])||((p.Componenti??[]).length>0&&!d.extraScaricati?.[p.Numero])))throw Error(tr('Verificare i consumi','Check consumption'));p.Produzione={...p.Produzione,Stato:'consegnato',DataEvasione:new Date().toISOString()};});
 if(q.Numero===target.Numero){originalQuote=data.preventivi.find(a=>a.Numero===target.Numero);q={...fresh(),...structuredClone(originalQuote)}}msg(tr('Ordine evaso','Order fulfilled'));break;}
 case 'orderDetails':orderDetails(n(i));return;
   case 'orderComplete':orderComplete(n(i));return;
   case 'orderStart':case 'orderDeliver':{const target=data.preventivi[n(i)];if(!target)return;if(action==='orderDeliver'&&!confirm(tr('Confermare l’evasione e la consegna dell’ordine?','Confirm order fulfilment and delivery?')))return;await save(d=>{const a=d.preventivi.find(x=>x.Numero===target.Numero);if(!a||a.Stato!=='confermato'||orderCategory(a)!=='active')throw Error('Invalid order');if(action==='orderDeliver'&&a.Produzione?.Stato!=='completato'||action==='orderStart'&&(a.Produzione?.Stato||orderLegacy(a,d)))throw Error('Invalid state');a.Produzione={...a.Produzione,Stato:action==='orderStart'?'in produzione':'consegnato',...(action==='orderDeliver'?{DataEvasione:new Date().toISOString()}:{})};});if(q.Numero===target.Numero){q={...fresh(),...structuredClone(data.preventivi.find(x=>x.Numero===target.Numero))};originalQuote=data.preventivi.find(x=>x.Numero===target.Numero)}break;}
   case 'go':tab=i;break;
   case 'backup':{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    a.download='calcolo-stampa-3d-backup.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);return;
   }
   case 'csv':esportaCsv(i);return;
   case 'toggleEmpty':nascondiEsaurite=!nascondiEsaurite;break;
   case 'print':stampaElenco(i);return;
   case 'calc':showTotal(costs());return;
   case 'pdf':{
    const x=q.Stato==='confermato'&&q.Esito?.Commerciale?null:costs(),page=window.open('','_blank');
    if(!page)throw Error('Allow the browser to open the print window.');
    try{
     if(!q.Numero){await salvaPreventivo(x);render();showTotal(x)}
     page.document.open();page.document.write(documentoPreventivo(x));page.document.close();
     Promise.all(Array.from(page.document.images,img=>img.complete?Promise.resolve():new Promise(resolve=>{img.onload=resolve;img.onerror=resolve})))
      .then(()=>{if(!page.closed){page.focus();page.print()}});
    }catch(err){page.close();throw err}
    return;
   }
   case 'export':{const x=q.Stato==='confermato'&&q.Esito?.Commerciale?null:costs();if(!q.Numero){await salvaPreventivo(x);render();showTotal(x)}exportQuote(x);return}
   case 'confirmOrder':{
    const result=costs();
    if(!confirm('Confirm this quote as an order? Stock is deducted only when you press Record usage after printing.'))return;
    await salvaPreventivo(result,true);render();showTotal(result);
    msg('Quote confirmed. You can now record successful print usage.');return;
   }
   case 'save':{
    const x=costs();await salvaPreventivo(x);
    render();showTotal(x);msg('Quote '+numeroPreventivo(q.Numero)+' saved.');return;
   }
   case 'new':if(confirm('Start a new quote?')){q=fresh();originalQuote=null;const m=data.profili.find(x=>x.nome===q.Profilo)??data.profili[0];if(m){q.Profilo=m.nome;applyProfile(m)}else q.Profilo='Manual printer settings'}break;
   case 'part':aggiungiPartiInOrdine([part()]);break;
   case 'rmPart':{
    if(!confirm('Delete this printed part from the quote?'))return;
    eliminaParte(n(i));break;
   }
   case 'mat':p.Materiali.push(mat());break;
   case 'rmPhoto':delete p.Foto;break;
   case 'rmMat':p.Materiali.splice(n(j),1);break;
   case 'remember':{
    const c=q.Componenti[n(i)];
    if(!c.Nome?.trim()||!Number.isFinite(n(c.Prezzo))||n(c.Prezzo)<0||n(c.Iva)<0||n(c.Iva)>100)throw Error('Check item name, price and purchase VAT.');
    await save(d=>memorizzaArticolo(d,{tipo:'componente',Nome:c.Nome,Codice:c.Codice??'',Fornitore:c.Fornitore??'',DataAcquisto:c.DataAcquisto??'',Prezzo:n(c.Prezzo),Iva:n(c.Iva??0),PrezzoIvato:c.PrezzoIvato===true||c.PrezzoIvato==='true'}));
    msg('Item saved to the menu.');break;
   }
   case 'comp':q.Componenti.push({Nome:'',Quantita:1,Prezzo:0,Iva:22,PrezzoIvato:true,DataAcquisto:'',Fornitore:'',Codice:''});break;
   case 'rmComp':q.Componenti.splice(n(i),1);break;
   case 'deleteQuote':{
    const target=data.preventivi[n(i)];
    if(target?.Stato==='confermato')throw Error(tr('Gestire gli ordini dalla sezione Ordini e produzione','Manage orders from Orders and production'));if(!target||!confirm('Permanently delete this quote? '+numeroPreventivo(target.Numero)+' · '+target.Titolo))return;
    await save(db=>eliminaPreventivo(db,target));
    if(q.Numero===target.Numero&&target.Numero||originalQuote&&originalQuote.Titolo===target.Titolo&&originalQuote.Data===target.Data){q=fresh();originalQuote=null}
    msg('Quote deleted.');break;
   }
   case 'duplicateQuote':{const source=data.preventivi[n(i)];if(!source)throw Error(tr('Preventivo non trovato','Quote not found'));if(!confirm(tr('Creare una nuova bozza dal preventivo selezionato?','Create a new draft from the selected quote?')))return;q=duplicateQuote(source);originalQuote=null;tab='quote';break;}
   case 'open':originalQuote=data.preventivi[n(i)];q={...fresh(),...structuredClone(originalQuote)};tab='quote';break;
   case 'backupSpool':{
    const material=p.Materiali[n(j)];
    const primary=data.bobine.find(b=>id(b.Id)===material.Bobina);
    if(!primary)throw Error('Select the primary spool first.');
    spoolForm(null,primary,created=>{
     if(stessaBobina(primary,created)){material.Riserva=id(created.Id);material.Alimentazione='AMS'}
    });return;
   }
   case 'spool':spoolForm(data.bobine.find(b=>b.Id===n(i)));return;
   case 'rmSpool':if(confirm('Delete spool '+id(i)+'?'))await save(d=>{const b=d.bobine.find(b=>b.Id===n(i));if(b&&residuo(b)===0)(d.bobineStorico??=[]).push({...b});d.bobine=d.bobine.filter(b=>b.Id!==n(i))});break;
   case 'rmPrinter':{
    const nome=data.profili[n(i)]?.nome;
    if(!nome||!confirm('Delete the profile '+nome+'?'))return;
    await save(d=>d.profili=d.profili.filter(p=>p.nome!==nome));
    if(q.Profilo===nome&&data.profili.length){q.Profilo=data.profili[0].nome;applyProfile(data.profili[0])}
    else if(q.Profilo===nome)q.Profilo='Manual printer settings';
    msg('Profile deleted.');break;
   }
   case 'managePrinters':tab='settings';break;
   case 'printer':printerForm(i===undefined?undefined:data.profili[n(i)]);return;


   case 'failed':apriStampaFallita(p);return;
   case 'consume':{
    if(!ordineConfermato())throw Error('Confirm the quote or order first.');
    preparaConsumi();
    if(consumoRegistrato(p)||consumiInCorso.has(p.ConsumoId))return;
    const plan=pianoConsumi([p],data,false);
    if(plan.warnings.length)throw Error(plan.warnings.join('\n'));
    if(!plan.used.size)throw Error('Enter filament usage in grams.');
    if(!confirm('Record usage of one completed print?\n'+[...plan.used].map(([b,g])=>b+': '+g.toFixed(2)+' g').join('\n')))return;
    consumiInCorso.add(p.ConsumoId);render();
    try{
     let receipt;
     const register=()=>save(db=>{receipt=applicaConsumo(db,p,q.Numero)});
     if(navigator.locks?.request)await navigator.locks.request(storageKey+':consumi',register);else await register();
     p.ConsumoRegistrato=receipt;
     msg('Usage recorded.');
    }finally{consumiInCorso.delete(p.ConsumoId);render()}
    break;
   }
  }
  render();
 }catch(err){msg(err.message)}
});
$('nav').onclick=e=>{const t=e.target.dataset.tab;if(t){tab=t;render()}};
$('#reload').onclick=sync;
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
document.addEventListener('focusout',e=>{
 const el=e.target;
 if(el.tagName!=='INPUT')return;
 const key=el.dataset.bind?.split('.').at(-1)??el.name;
 if((campiDueDecimali.has(key)||el.hasAttribute('data-prezzo'))&&el.value.trim()!==''&&Number.isFinite(n(el.value))){
  el.value=formattaNumero(el.value);
  if(el.dataset.bind)set(el.dataset.bind,el.value);
  el.dispatchEvent(new Event('input',{bubbles:true}));
 }
});
const versioneApp=document.getElementById('app-version');if(versioneApp)versioneApp.textContent='Version 3.0.3';
const tr=(it,en)=>document.documentElement.lang==='en'?en:it;
const stockKey=a=>[a.tipo,a.Nome,a.Codice??'',a.Fornitore??''].map(x=>String(x??'').trim().replace(/\s+/g,' ').toLowerCase()).join('|');
const stockList=t=>articoli(t).filter(a=>!(data.stockHidden??[]).includes(stockKey(a)));
const stockQty=a=>n(a.Giacenza??0);
const stockValue=a=>stockQty(a)*prezzoNetto(a.Prezzo,a.Iva??0,a.PrezzoIvato===true||a.PrezzoIvato==='true');
const spoolValue=b=>n(b.Acquistato)>0?residuo(b)*prezzoNetto(b.Prezzo,b.Iva,b.PrezzoIvato===true)/n(b.Acquistato):0;
const spoolTotal=()=>data.bobine.reduce((sum,b)=>sum+spoolValue(b),0);
function home(){const extra=stockList('componente'),parts=stockList('ricambio'),all=[...extra,...parts],val=xs=>xs.reduce((sum,a)=>sum+stockValue(a),0),unknown=all.filter(a=>a.Giacenza==null),alerts=all.filter(a=>a.Giacenza!=null&&stockQty(a)===0);const kpis=[[tr('Filamenti','Filaments'),euro(spoolTotal()),data.bobine.length+' '+tr('bobine','spools')],[tr('Materiali extra','Extras'),euro(val(extra)),extra.length+' '+tr('articoli','items')],[tr('Ricambi','Spare parts'),euro(val(parts)),parts.length+' '+tr('articoli','items')],[tr('Magazzino totale','Total inventory'),euro(spoolTotal()+val(all)),tr('Valore netto noto','Known net value')]];return '<div class="dash"><div class="dash-head"><img class="release-logo" src="./logo-official.png" alt="3D PRINT MANAGER by Hermannpro#17"><div><small>3D PRINT MANAGER / V3.0.3</small><h2>'+tr('Panoramica laboratorio','Workshop overview')+'</h2><p>'+tr('Produzione, materiali e manutenzione','Production, materials and maintenance')+'</p></div>'+btn(tr('+ Nuovo preventivo','+ New quote'),'go:quote',true)+'</div><div class="dash-kpis">'+kpis.map(([k,v,d],i)=>'<button type="button" class="dash-kpi dash-link" data-action="go:'+['spools','extra','parts','warehouse'][i]+'"><small>'+esc(k)+' ↗</small><strong>'+esc(v)+'</strong><span>'+esc(d)+'</span></button>').join('')+'</div>'+maintAlerts()+filamentStats()+'<div class="dash-grid"><section class="card"><h3>'+tr('Parco stampanti','Printers')+' · '+data.profili.length+'</h3>'+data.profili.map(p=>'<div class="dash-line"><strong>'+esc(p.nome)+'</strong><span>'+esc(p.Watt)+' W</span></div>').join('')+btn(tr('Gestisci stampanti','Manage printers'),'go:settings')+'</section><section class="card"><h3>'+tr('Scorte e avvisi','Stock alerts')+'</h3>'+ (alerts.map(a=>'<div class="dash-line stock-alert">'+esc(a.Nome)+' · '+stockQty(a)+' '+esc(a.Unita??'pz')+'</div>').join('')||'<p>'+tr('Nessun articolo noto esaurito','No known items out of stock')+'</p>')+(unknown.length?'<p>'+unknown.length+' '+tr('articoli con quantità da impostare','items with unknown quantity')+'</p>':'')+'</section><section class="card"><h3>'+tr('Ultimi movimenti','Recent movements')+'</h3>'+((data.movimentiStock??[]).slice(0,5).map(m=>'<div class="dash-line"><span>'+esc(m.Nome)+'</span><strong>'+ (m.Quantita>0?'+':'')+esc(m.Quantita)+' '+esc(m.Unita)+'</strong></div>').join('')||'<p>'+tr('Nessun movimento','No movements')+'</p>')+btn(tr('Tutti i movimenti','All movements'),'go:moves')+'</section><section class="card"><h3>'+tr('Preventivi','Quotes')+' · '+data.preventivi.length+'</h3>'+data.preventivi.slice(-3).reverse().map(p=>'<div class="dash-line"><span>'+esc(p.Titolo)+'</span><strong>'+euro(p.Esito?.Totale??0)+'</strong></div>').join('')+btn(tr('Archivio','Archive'),'go:archive')+'</section></div><div class="actions">'+btn(tr('Filamenti','Filaments'),'go:spools')+btn(tr('Materiali extra','Extras'),'go:extra')+btn(tr('Ricambi','Parts'),'go:parts')+btn('Backup','backup')+'</div></div>';}
const listState={};try{Object.assign(listState,JSON.parse(localStorage.getItem('3d-print-manager.sort')||'{}'))}catch{}
listState.bobine??={k:'Id',asc:true};
const listFilters={};
function listSort(t,k){const a=listState[t]??{};listState[t]={k,asc:a.k===k?!a.asc:true};try{localStorage.setItem('3d-print-manager.sort',JSON.stringify(listState))}catch{}render()}
function listFilter(t,k,v){(listFilters[t]??={})[k]=v;render()}
function listControls(t){const fields=t==='bobine'?['Colore','Materiale','Fornitore']:['Fornitore'];const names={Colore:tr('Colore','Colour'),Materiale:tr('Materiale','Material'),Fornitore:tr('Fornitore','Supplier')};const source=t==='bobine'?data.bobine:stockList(t);return '<div class="list-filters">'+fields.map(k=>'<label>'+names[k]+'<select onchange="listFilter(\''+t+'\',\''+k+'\',this.value)"><option value="">'+tr('Tutti','All')+'</option>'+[...new Set(source.map(a=>String(a[k]??'')).filter(Boolean))].sort((a,b)=>a.localeCompare(b)).map(v=>'<option '+((listFilters[t]?.[k]===v)?'selected ':'')+'value="'+esc(v)+'">'+esc(v)+'</option>').join('')+'</select></label>').join('')+'</div>'}
function ordered(t){const b=t==='bobine',f=listFilters[t]??{},a=listState[t]??{},source=b?data.bobine.filter(x=>!nascondiEsaurite||residuo(x)>0):stockList(t);const val=x=>a.k==='qty'?(b?residuo(x):stockQty(x)):a.k==='value'?(b?spoolValue(x):stockValue(x)):a.k==='Id'?n(x.Id):a.k==='Prezzo'?n(x.Prezzo):String(x[a.k]??'');return source.filter(x=>Object.entries(f).every(([k,v])=>!v||String(x[k]??'')===v)).sort((x,y)=>!a.k?0:(typeof val(x)==='number'?val(x)-val(y):val(x).localeCompare(val(y),undefined,{numeric:true,sensitivity:'base'}))*(a.asc?1:-1))}
function compactTable(headers,rows,t,keys=[]){return '<label class="table-search">'+tr('Cerca nell’elenco','Search list')+'<input type="search" oninput="const q=this.value.toLowerCase();this.parentElement.nextElementSibling.querySelectorAll(&quot;tbody tr&quot;).forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(q))"></label><div class="table-wrap"><table class="compact-table"><thead><tr>'+headers.map((h,i)=>'<th>'+(keys[i]?'<button class="sort-head" onclick="listSort(\''+t+'\',\''+keys[i]+'\')">'+esc(h)+' '+(listState[t]?.k===keys[i]?(listState[t].asc?'↑':'↓'):'↕')+'</button>':esc(h))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}

function inventory(t){return '<section class="card compact"><h2>'+ (t==='componente'?tr('Materiali extra','Extra materials'):tr('Ricambi','Spare parts'))+'</h2><div class="actions">'+btn(tr('Nuovo articolo','New item'),'invEdit:'+t,true)+btn(tr('Stampa elenco','Print list'),'print:'+t)+btn('CSV','csv:'+t)+'</div>'+listControls(t)+compactTable([tr('Articolo','Item'),tr('Fornitore','Supplier'),tr('Quantità disponibile','Available quantity'),tr('Prezzo unit.','Unit price'),tr('Valore netto','Net value'),tr('Azioni','Actions')],ordered(t).map(a=>{const i=stockList(t).findIndex(x=>stockKey(x)===stockKey(a));return [esc(a.Nome),esc(a.Fornitore)+(t==='ricambio'&&a.Stampante?'<br><small>'+esc(a.Stampante)+'</small>':''),a.Giacenza==null?'—':esc(stockQty(a)+' '+(a.Unita??'pz')),euro(a.Prezzo),a.Giacenza==null?'—':euro(stockValue(a)),btn(tr('Modifica','Edit'),'invEdit:'+t+':'+i)+btn(tr('Carico / scarico','In / out'),'invMove:'+t+':'+i)+btn(tr('Elimina','Delete'),'invDelete:'+t+':'+i)]}),t,['Nome','Fornitore','qty','Prezzo','value',''])+'</section>';}
function stockDialog(title,body,handler){const d=document.createElement('dialog');d.innerHTML='<form class="card"><h2>'+title+'</h2><div class="fields">'+body+'</div><div class="actions"><button class="primary" type="submit">'+tr('Salva','Save')+'</button><button type="button" class="cancel">'+tr('Annulla','Cancel')+'</button></div><p class="stock-alert" role="alert"></p></form>';document.body.append(d);d.querySelector('.cancel').onclick=()=>d.close();d.onclose=()=>d.remove();d.querySelector('form').onsubmit=async e=>{e.preventDefault();try{await handler(Object.fromEntries(new FormData(e.target)));d.close();render()}catch(err){d.querySelector('[role=alert]').textContent=err.message}};d.showModal();}
function sf(label,key,v='',type='text',required=false){return '<label>'+label+'<input name="'+key+'" type="'+type+'" '+(type==='number'?'min="0" step="any" ':'')+(required?'required ':'')+'value="'+esc(v)+'"></label>';}
function inventoryForm(t,i){const old=i===undefined?null:stockList(t)[n(i)],a=old??{};stockDialog(tr('Anagrafica articolo','Item details'),sf(tr('Nome','Name'),'Nome',a.Nome,'text',true)+sf(tr('Codice','Code'),'Codice',a.Codice)+sf(tr('Fornitore','Supplier'),'Fornitore',a.Fornitore)+sf(tr('Prezzo unitario','Unit price'),'Prezzo',a.Prezzo??0,'number',true)+sf('IVA / VAT %','Iva',a.Iva??22,'number',true)+'<label>'+tr('Prezzo IVA compresa','VAT included')+'<select name="PrezzoIvato"><option value="true" '+(a.PrezzoIvato!==false?'selected':'')+'>Yes / Sì</option><option value="false" '+(a.PrezzoIvato===false?'selected':'')+'>No</option></select></label>'+sf(tr('Unità','Unit'),'Unita',a.Unita??'pz','text',true)+sf(tr('Quantità disponibile','Available quantity'),'Giacenza',a.Giacenza??'','number',true)+(t==='ricambio'?sf(tr('Stampante compatibile','Compatible printer'),'Stampante',a.Stampante):'')+sf(tr('Data acquisto','Purchase date'),'DataAcquisto',a.DataAcquisto,'date'),async f=>{const item={...a,...f,tipo:t,Nome:f.Nome.trim(),Prezzo:n(f.Prezzo),Iva:n(f.Iva),Giacenza:n(f.Giacenza),PrezzoIvato:f.PrezzoIvato==='true'};if(!item.Nome||item.Iva>100)throw Error(tr('Dati non validi','Invalid data'));await save(d=>{const key=stockKey(item);if(stockList(t).some(x=>stockKey(x)===key&&(!old||stockKey(old)!==key)))throw Error(tr('Articolo già presente','Item already exists'));d.stockHidden??=[];if(old&&stockKey(old)!==key){d.catalogo=(d.catalogo??[]).filter(x=>stockKey(x)!==stockKey(old));d.stockHidden.push(stockKey(old))}d.stockHidden=d.stockHidden.filter(k=>k!==key);memorizzaArticolo(d,item);const delta=item.Giacenza-stockQty(a);if(delta!==0)(d.movimentiStock??=[]).unshift({Data:new Date().toISOString(),Nome:item.Nome,tipo:t,Quantita:delta,Unita:item.Unita,Motivo:tr('Rettifica quantità','Quantity adjustment'),Stampante:item.Stampante??'',Costo:Math.abs(delta)*prezzoNetto(item.Prezzo,item.Iva,item.PrezzoIvato)})})});}
function recordStock(d,a,delta,reason,printer=''){const current=(d.catalogo??[]).find(x=>stockKey(x)===stockKey(a))??a;const qty=stockQty(current)+delta;if(!Number.isFinite(qty)||qty< -1e-8)throw Error(tr('Giacenza insufficiente: ','Insufficient stock: ')+a.Nome);memorizzaArticolo(d,{...current,Giacenza:Math.max(0,qty)});(d.movimentiStock??=[]).unshift({Data:new Date().toISOString(),Nome:a.Nome,tipo:a.tipo,Quantita:delta,Unita:a.Unita??'pz',Motivo:reason,Stampante:printer,Costo:Math.abs(delta)*prezzoNetto(current.Prezzo,current.Iva??0,current.PrezzoIvato===true||current.PrezzoIvato==='true')});}
function movementForm(t,i){const a=stockList(t)[n(i)];stockDialog(esc(a.Nome),'<label>'+tr('Movimento','Movement')+'<select name="dir"><option value="1">'+tr('Carico','Stock in')+'</option><option value="-1">'+tr('Scarico','Stock out')+'</option></select></label>'+sf(tr('Quantità','Quantity'),'qty',1,'number',true)+sf(tr('Motivo','Reason'),'reason','','text',true)+(t==='ricambio'?sf(tr('Stampante / intervento','Printer / maintenance'),'printer',a.Stampante??''):''),async f=>{if(!(n(f.qty)>0))throw Error(tr('Quantità non valida','Invalid quantity'));await save(d=>recordStock(d,a,n(f.dir)*n(f.qty),f.reason,f.printer))});}
async function deleteInventory(t,i){const a=stockList(t)[n(i)];if(stockQty(a)>0)throw Error(tr('Scarica prima la giacenza','Issue remaining stock first'));if(!confirm(tr('Eliminare articolo?','Delete item?')))return;await save(d=>{d.catalogo=(d.catalogo??[]).filter(x=>stockKey(x)!==stockKey(a));(d.stockHidden??=[]).push(stockKey(a))});}
function moves(){return '<section class="card"><h2>'+tr('Movimenti e manutenzioni','Stock movements and maintenance')+'</h2>'+((data.movimentiStock??[]).map(m=>'<div class="row"><strong>'+esc(m.Nome)+' · '+(m.Quantita>0?'+':'')+esc(m.Quantita)+' '+esc(m.Unita)+'</strong><p>'+esc(new Date(m.Data).toLocaleString())+' · '+esc(m.Motivo)+' · '+esc(m.Stampante)+' · '+euro(m.Costo)+'</p></div>').join('')||tr('Nessun movimento','No movements'))+'</section>';}
async function useExtras(){if(!ordineConfermato())throw Error(tr('Conferma prima il preventivo','Confirm the quote first'));if(!confirm(tr('Scaricare tutti gli extra del preventivo salvato?','Issue all extras from saved quote?')))return;await save(d=>{const p=d.preventivi.find(x=>x.Numero===q.Numero);if(!p||p.Stato!=='confermato')throw Error('Order not confirmed');d.extraScaricati??={};if(d.extraScaricati[p.Numero])throw Error(tr('Extra già scaricati','Extras already issued'));if(!p.Componenti?.length)throw Error(tr('Nessun extra','No extras'));for(const c of p.Componenti){const a=(d.catalogo??[]).find(x=>stockKey(x)===stockKey({...c,tipo:'componente'}));if(!a||!(n(c.Quantita)>0))throw Error(tr('Verifica articolo e quantità: ','Check item and quantity: ')+c.Nome);recordStock(d,a,-n(c.Quantita),'Ordine / Order '+p.Numero)}d.extraScaricati[p.Numero]=true});msg(tr('Extra scaricati','Extras issued'));}

function maintRows(p){return (p.Usura??[]).map((r,i)=>{const total=p.OreTotali==null?null:n(p.OreTotali),last=r.OreUltimoIntervento==null?null:n(r.OreUltimoIntervento),used=total==null||last==null?null:Math.max(0,total-last);return {r,i,used,left:used==null?null:Math.max(0,n(r.ore)-used)}})}
function maintAlerts(){const due=data.profili.flatMap(p=>maintRows(p).filter(x=>x.used!=null&&x.used>=n(x.r.ore)*.8).map(x=>esc(p.nome)+' · '+esc(x.r.nome)+' · '+x.left+' h'));return '<section class="card"><h3>'+tr('Manutenzione programmata','Scheduled maintenance')+'</h3>'+ (due.length?due.map(x=>'<p class="stock-alert">'+x+'</p>').join(''):'<p>'+tr('Nessuna scadenza nota; verifica i contatori.','No known due items; check counters.')+'</p>')+btn(tr('Gestisci manutenzione','Manage maintenance'),'go:maint')+'</section>'}
function maintPage(){return '<section class="card"><h2>'+tr('Manutenzione stampanti','Printer maintenance')+'</h2></section>'+data.profili.map((p,i)=>'<section class="card"><h3>'+esc(p.nome)+'</h3><p>'+tr('Ore totali','Total hours')+': '+esc(p.OreTotali??'—')+'</p>'+btn(tr('Gestisci manutenzione','Manage maintenance'),'maintService:'+i,true)+btn(tr('Aggiorna ore','Update hours'),'maintHours:'+i)+'<details><summary>'+tr('Intervalli programmati','Scheduled intervals')+'</summary>'+maintRows(p).map(x=>'<p>'+esc(x.r.nome)+' · '+tr('Ore residue','Remaining hours')+': '+esc(x.left??'—')+' h '+btn(tr('Imposta ultimo intervento','Set last service'),'maintBase:'+i+':'+x.i)+'</p>').join('')+'</details><details><summary>'+tr('Storico interventi','Service history')+'</summary>'+((data.storicoManutenzione??[]).filter(m=>m.Stampante===p.nome).map(m=>'<p>'+esc(dataCalendario(m.Data.slice(0,10)).split('-').reverse().join('/'))+' · '+esc(m.Nome)+' · '+esc(m.Ore)+' h · '+tr('Durata','Lifetime')+': '+esc(m.Durata??'—')+' h · '+(m.Costo==null?'—':euro(m.Costo))+' · '+esc(m.Note??'')+'</p>').join('')||'—')+'</details></section>').join('')}
function maintService(i){
 const p=data.profili[i];if(!p)return;
 const norm=v=>String(v??'').trim().toLowerCase();
 const parts=stockList('ricambio').filter(a=>!norm(a.Stampante)||norm(a.Stampante)===norm(p.nome)||norm(a.Stampante).split(/[,;\/]+/).some(v=>v.trim()===norm(p.nome)));
 const options='<option value="">'+tr('Nessun ricambio','No spare part')+'</option>'+parts.map((a,k)=>'<option value="'+k+'">'+esc(a.Nome)+' · '+esc(a.Stampante??'')+' · '+tr('Disponibili','Available')+': '+esc(a.Giacenza==null?'—':stockQty(a))+' · '+euro(a.Prezzo)+'</option>').join('');
 const components='<option value="">'+tr('Nessun contatore associato','No linked counter')+'</option>'+(p.Usura??[]).map((a,k)=>'<option value="'+k+'">'+esc(a.nome)+'</option>').join('');
 const d=document.createElement('dialog');d.innerHTML='<form class="card"><h2>'+esc(p.nome)+'</h2><div class="fields">'+sf(tr('Ore attuali stampante','Current printer hours'),'hours',p.OreTotali??'','number',true)+sf(tr('Data intervento','Service date'),'date',new Date().toLocaleDateString('sv-SE'),'date',true)+'</div><div class="service-lines"></div><button type="button" class="add-service">'+tr('+ Aggiungi ricambio','+ Add spare part')+'</button><label>'+tr('Note','Notes')+'<textarea name="note" rows="3"></textarea></label><div class="actions"><button type="submit" class="primary">'+tr('Registra manutenzione','Record maintenance')+'</button><button type="button" class="cancel">'+tr('Annulla','Cancel')+'</button></div><p role="alert"></p></form>';
 const add=()=>{const row=document.createElement('div');row.className='row fields';row.innerHTML='<label>'+tr('Ricambio','Spare part')+'<select class="service-part">'+options+'</select></label><label>'+tr('Quantità','Quantity')+'<input class="service-qty" type="number" min="1" step="1" value="1" required></label><label>'+tr('Componente / contatore','Component / counter')+'<select class="service-counter">'+components+'</select></label><button type="button" class="remove-service">'+tr('Rimuovi','Remove')+'</button>';row.querySelector('.remove-service').onclick=()=>row.remove();row.querySelector('.service-part').onchange=e=>{const a=parts[Number(e.target.value)];if(e.target.value==='')return;const matches=(p.Usura??[]).map((v,k)=>({v,k})).filter(({v})=>norm(v.nome)===norm(a.Nome));if(matches.length===1)row.querySelector('.service-counter').value=String(matches[0].k)};d.querySelector('.service-lines').append(row)};
 add();d.querySelector('.add-service').onclick=add;d.querySelector('.cancel').onclick=()=>d.close();d.onclose=()=>d.remove();document.body.append(d);
 d.querySelector('form').onsubmit=async e=>{e.preventDefault();const submit=e.target.querySelector('[type=submit]');if(submit.disabled)return;submit.disabled=true;try{const f=Object.fromEntries(new FormData(e.target)),hours=Number(f.hours),lines=[...d.querySelectorAll('.service-lines .row')].map(row=>({part:row.querySelector('.service-part').value,qty:Number(row.querySelector('.service-qty').value),counter:row.querySelector('.service-counter').value}));await save(db=>{const profile=db.profili.find(a=>a.nome===p.nome);if(!profile||!Number.isFinite(hours)||hours<0||hours<(profile.OreTotali??0)||!f.date)throw Error(tr('Verifica ore e data','Check hours and date'));const totals=new Map(),counters=new Set();for(const l of lines){if(l.part!==''){const key=stockKey(parts[Number(l.part)]);if(!Number.isInteger(l.qty)||l.qty<1)throw Error(tr('Quantità non valida','Invalid quantity'));totals.set(key,(totals.get(key)??0)+l.qty)}if(l.counter!==''){if(counters.has(l.counter)||!profile.Usura?.[Number(l.counter)])throw Error(tr('Contatore duplicato o non valido','Duplicate or invalid counter'));counters.add(l.counter)}}for(const [key,qty] of totals){const item=(db.catalogo??[]).find(a=>stockKey(a)===key);if(!item||item.Giacenza==null||stockQty(item)<qty)throw Error(tr('Giacenza insufficiente','Insufficient stock')+': '+(item?.Nome??key))}profile.OreTotali=hours;const history=db.storicoManutenzione??=[];let recorded=false;for(const l of lines){if(l.part===''&&l.counter==='')continue;const item=l.part===''?null:(db.catalogo??[]).find(a=>stockKey(a)===stockKey(parts[Number(l.part)]));const counter=l.counter===''?null:profile.Usura[Number(l.counter)];const duration=counter?.OreUltimoIntervento==null?null:hours-counter.OreUltimoIntervento;const cost=item?l.qty*prezzoNetto(item.Prezzo,item.Iva??0,item.PrezzoIvato===true||item.PrezzoIvato==='true'):0;if(item)recordStock(db,item,-l.qty,tr('Manutenzione','Maintenance'),profile.nome);if(counter)counter.OreUltimoIntervento=hours;history.unshift({Data:f.date,Stampante:profile.nome,Nome:item?.Nome??counter.nome,Ore:hours,Durata:duration,Costo:cost,Quantita:item?l.qty:0,Note:f.note});recorded=true}if(!recorded)history.unshift({Data:f.date,Stampante:profile.nome,Nome:tr('Manutenzione ordinaria','Routine maintenance'),Ore:hours,Costo:0,Note:f.note})});d.close();render()}catch(err){d.querySelector('[role=alert]').textContent=err.message;submit.disabled=false}};d.showModal();
}
function maintHours(i){const p=data.profili[i];stockDialog(esc(p.nome),sf(tr('Ore totali effettive','Actual total hours'),'hours',p.OreTotali??'','number',true),async f=>{await save(d=>{const a=d.profili.find(a=>a.nome===p.nome);if(n(f.hours)<n(a.OreTotali))throw Error(tr('Le ore non possono diminuire','Hours cannot decrease'));a.OreTotali=n(f.hours)})})}
function maintBase(i,j){const p=data.profili[i],r=p.Usura[j];stockDialog(esc(r.nome),sf(tr('Ore stampante all’ultimo intervento','Printer hours at last service'),'hours',r.OreUltimoIntervento??'','number',true),async f=>{await save(d=>{const a=d.profili.find(a=>a.nome===p.nome);if(a.OreTotali==null||n(f.hours)>a.OreTotali)throw Error(tr('Imposta prima le ore totali corrette','Set correct total hours first'));a.Usura[j].OreUltimoIntervento=n(f.hours)})})}
function maintReplace(i,j){const p=data.profili[i],r=p.Usura[j],parts=stockList('ricambio');stockDialog(esc(r.nome),'<label>'+tr('Ricambio da scaricare (1 unità)','Part to issue (1 unit)')+'<select name="part"><option value="">'+tr('Nessuno / intervento esterno','None / external service')+'</option>'+parts.map((a,k)=>'<option value="'+k+'">'+esc(a.Nome)+' · '+stockQty(a)+'</option>').join('')+'</select></label>'+sf(tr('Note','Notes'),'note'),async f=>{await save(d=>{const a=d.profili.find(a=>a.nome===p.nome);if(a.OreTotali==null)throw Error(tr('Imposta prima le ore totali','Set total hours first'));if(f.part!==''){const part=parts[Number(f.part)];const current=(d.catalogo??[]).find(x=>stockKey(x)===stockKey(part));if(!current||stockQty(current)<1)throw Error(tr('Giacenza insufficiente','Insufficient stock'));recordStock(d,current,-1,tr('Sostituzione: ','Replacement: ')+r.nome,p.nome)}a.Usura[j].OreUltimoIntervento=a.OreTotali;(d.storicoManutenzione??=[]).unshift({Data:new Date().toISOString(),Stampante:p.nome,Nome:r.nome,Ore:a.OreTotali,Note:f.note})})})}

function orderParts(p){return [...(p.StampeAggiuntive??[]),p]}
function orderLegacy(p,d=data){return !!(d.extraScaricati?.[p.Numero]||orderParts(p).some((a,i)=>a.ConsumoRegistrato||d.consumiregistrati?.[a.ConsumoId??'preventivo:'+p.Numero+':parte:'+i]))}
function commercialSnapshot(x){
 const rows=x.rows.map(([name,qty,amount])=>({name,qty,amount}));
 const delta=round(x.net-rows.reduce((a,b)=>a+b.amount,0));
 if(delta)rows.push({name:tr('Servizi di realizzazione','Production services'),qty:1,amount:delta});
 return {rows,net:x.net,tax:x.tax,total:x.total};
}
function assignOrder(d,p){
 if(p.Ordine?.Numero)return;
 const next=Math.max(1,Number(d.prossimoOrdine)||1,...d.preventivi.map(a=>(Number(a.Ordine?.Numero)||0)+1));
 p.Ordine={...p.Ordine,Numero:next,Data:p.DataConferma??null};d.prossimoOrdine=next+1;
}
async function recoverHistorical(i){
 const p=data.preventivi[i];if(!p||p.Esito?.Commerciale)return;
 const previous=q;let c;
 try{q={...fresh(),...structuredClone(p)};c=commercialSnapshot(costs());}finally{q=previous}
 const old=Number(p.Esito?.Totale);
 if(!Number.isFinite(old)||Math.abs(c.total-old)>0.005){msg(tr('Recupero bloccato: totale originale ','Recovery blocked: original total ')+euro(old)+' · '+tr('ricalcolato ','recalculated ')+euro(c.total));return}
 const summary=c.rows.map(a=>a.name+' · '+a.qty+' · '+euro(a.amount)).join('\n');
 if(!confirm(tr('Verifica le righe ricostruite. Non sono prezzi storici certificati. Confermare il recupero?','Review reconstructed lines. These are not verified historical prices. Confirm recovery?')+'\n'+summary+'\n'+tr('Totale: ','Total: ')+euro(c.total)))return;
 await save(d=>{const a=d.preventivi.find(v=>v.Numero===p.Numero);if(!a||a.Esito?.Commerciale||Number(a.Esito?.Totale)!==old)throw Error(tr('Archivio modificato: riprovare','Archive changed: retry'));a.Esito.Commerciale={...c,Ricostruito:true};if(a.Stato==='confermato')assignOrder(d,a)});
 msg(tr('Dettaglio economico recuperato','Financial details recovered'));
}
function commercialPrint(p){
 const o=p.Ordine??{},c=p.Esito?.Commerciale;
 if(!c){msg(tr('Prezzi storici non disponibili: verificare il preventivo originale prima di emettere un ordine commerciale.','Historical prices unavailable: verify the original quotation before issuing a commercial order.'));return}
 const label=(a,b)=>tr(a,b), cell=v=>'<td>'+esc(v)+'</td>', line=(k,v)=>'<p><b>'+esc(k)+':</b> '+esc(v??'—')+'</p>';
 const date=v=>v?new Date(v).toLocaleDateString(document.documentElement.lang==='en'?'en-GB':'it-IT'):'—';
 const w=window.open('','_blank');if(!w){msg(label('Consenti popup','Allow popups'));return}
 const body='<img src="'+esc(new URL('logo-official.png',document.baseURI).href)+'" alt="3D PRINT MANAGER" style="display:block;width:45mm;max-height:22mm;object-fit:contain;object-position:left center;margin-bottom:8px">'+'<h1>'+label("CONFERMA D’ORDINE","ORDER CONFIRMATION")+'</h1>'+line(label('Numero ordine','Order number'),'ORD-'+String(o.Numero).padStart(6,'0'))+line(label('Riferimento preventivo','Quotation reference'),numeroPreventivo(p.Numero))+line(label('Data ordine','Order date'),date(o.Data))+line(label('Evasione prevista','Expected fulfilment'),o.Prevista?o.Prevista.split('-').reverse().join('/'):'—')+line(label('Evasione effettiva','Actual fulfilment'),date(p.Produzione?.DataEvasione??(p.Produzione?.Stato==='consegnato'?p.Produzione?.Data:null)))+line(label('Fornitore','Supplier'),o.Fornitore)+line(label('Cliente','Customer'),p.Cliente)+line(label('Dati cliente','Customer details'),o.Cliente)+line(label('Oggetto','Subject'),p.Titolo)+'<table><thead><tr>'+[label('Descrizione','Description'),label('Q.tà','Qty'),label('Prezzo unitario','Unit price'),label('Importo','Amount')].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+c.rows.map(a=>'<tr>'+cell(a.name)+cell(a.qty)+cell(Number(a.qty)>0?euro(a.amount/Number(a.qty)):'—')+cell(euro(a.amount))+'</tr>').join('')+'</tbody></table><aside>'+line(label('Imponibile','Net total'),euro(c.net))+line('IVA / VAT ('+p.Iva+'%)',euro(c.tax))+'<h2>'+label('TOTALE ORDINE','ORDER TOTAL')+' '+euro(c.total)+'</h2></aside>'+line(label('Pagamento','Payment'),o.Pagamento)+line(label('Note','Notes'),o.Note);
 w.document.write('<!doctype html><meta charset="utf-8"><title>ORD-'+esc(o.Numero)+'</title><style>@page{size:A4;margin:15mm}body{font:12px Arial;color:#111}h1{font-size:24px;border-bottom:2px solid #222;padding-bottom:10px}p{white-space:pre-wrap}table{width:100%;border-collapse:collapse}td,th{padding:7px;border-bottom:1px solid #bbb;text-align:right}td:first-child,th:first-child{text-align:left}tr{break-inside:avoid}aside{text-align:right;break-inside:avoid}</style>'+body);w.document.close();Promise.all(Array.from(w.document.images,img=>img.complete?Promise.resolve():new Promise(resolve=>{img.onload=resolve;img.onerror=resolve}))).then(()=>{if(!w.closed){w.focus();w.print()}});
}
async function commercialSettings(i){
 const p=data.preventivi[i];const o=p.Ordine??{};
 stockDialog(tr('Dati commerciali ordine','Commercial order details'),[['Fornitore','Supplier','Fornitore'],['Dati cliente','Customer details','Cliente'],['Evasione prevista','Expected fulfilment','Prevista'],['Pagamento','Payment','Pagamento'],['Note','Notes','Note']].map(([a,b,k])=>'<label '+(k==='Note'?'style="grid-column:1/-1"':'')+'>'+tr(a,b)+(k==='Note'?'<textarea name="Note" rows="5" style="width:100%;box-sizing:border-box;resize:vertical;font:inherit;color:inherit;background:transparent" placeholder="'+tr('Istruzioni di consegna, accordi, richieste particolari','Delivery instructions, agreements, special requests')+'">'+esc(o.Note??'')+'</textarea>':'<input name="'+k+'" value="'+esc(o[k]??'')+'" '+(k==='Prevista'?'type="date"':'')+'>')+'</label>').join(''),async f=>{await save(d=>{const a=d.preventivi.find(v=>v.Numero===p.Numero);if(!a||a.Stato!=='confermato')throw Error('Invalid order');assignOrder(d,a);Object.assign(a.Ordine,f)})});
}
function orderDetails(i){
 const p=data.preventivi[i];if(!p)throw Error(tr('Ordine non trovato','Order not found'));
 const d=document.createElement('dialog');
 const row=(k,v)=>'<p><strong>'+esc(k)+':</strong> '+esc(v)+'</p>';
 const money=v=>v==null?'—':euro(v);
 const state=p.Produzione?.Stato??p.Stato??'bozza';
 const states={bozza:tr('Bozza','Draft'),confermato:tr('Confermato','Confirmed'),'in produzione':tr('In produzione','In production'),completato:tr('Completato','Completed'),consegnato:tr('Consegnato','Delivered')};
 const body='<h2>'+esc(numeroPreventivo(p.Numero))+' · '+esc(p.Titolo)+'</h2>'+row(tr('Cliente','Customer'),p.Cliente)+row(tr('Data','Date'),p.Data)+row(tr('Stato','Status'),states[state]??state)+row(tr('Totale preventivo salvato','Saved quotation total'),money(p.Esito?.Totale))+row(tr('Prodotti finiti','Finished products'),p.ProdottiFiniti)+row(tr('Ricarico %','Markup %'),p.Ricarico)+row(tr('IVA %','VAT %'),p.Iva)+orderParts(p).map((a,j)=>'<hr><h3>'+esc(a.Origine||tr('Parte ','Part ')+(j+1))+'</h3>'+row(tr('Stampante','Printer'),a.Macchina?.nome??p.Profilo)+row(tr('Minuti per stampa','Minutes per print'),a.Minuti)+row(tr('Ripetizioni','Repeats'),a.Ripetizioni??1)+(a.Materiali??[]).map(m=>row(m.Nome||tr('Filamento','Filament'),n(m.Grammi)+' g + '+n(m.Extra)+' g · '+money(m.Prezzo)+'/kg · #'+(m.Bobina??''))).join('')).join('')+'<hr><h3>'+tr('Materiali extra','Extra materials')+'</h3>'+(p.Componenti??[]).map(c=>row(c.Nome,n(c.Quantita)+' × '+money(c.Prezzo))).join('')+(p.Produzione?'<hr>'+row(tr('Costo materiali effettivo','Actual material cost'),money(p.Produzione.CostoMateriali))+row(tr('Data completamento','Completion date'),p.Produzione.Data??'—')+(p.Produzione.Ore??[]).map(o=>row(o.Stampante,o.Ore+' h')).join('')+Object.entries(p.Produzione.Consumi?.Bobine??{}).map(([k,g])=>row('#'+k,g+' g')).join(''):'');
 d.innerHTML='<section class="card">'+body+'<div class="actions"><button type="button" class="order-print">'+tr('Stampa scheda tecnica / PDF','Print technical sheet / PDF')+'</button>'+(!p.Produzione&&!orderLegacy(p)?'<button type="button" class="order-edit">'+tr('Modifica ordine','Edit order')+'</button>':'')+'<button type="button" class="order-close">'+tr('Chiudi','Close')+'</button></div></section>';
 document.body.append(d);d.onclose=()=>d.remove();d.querySelector('.order-close').onclick=()=>d.close();
 const edit=d.querySelector('.order-edit');if(edit)edit.onclick=()=>{originalQuote=p;q={...fresh(),...structuredClone(p)};tab='quote';d.close();render()};
 d.querySelector('.order-print').onclick=()=>{const w=window.open('','_blank');if(!w){msg(tr('Consenti le finestre popup','Allow popups'));return}w.document.open();w.document.write('<!doctype html><meta charset="utf-8"><title>'+esc(p.Titolo)+'</title><style>body{font:14px system-ui;margin:24px}hr{border:0;border-top:1px solid #ccc}</style>'+body);w.document.close();w.print()};
 d.showModal();
}
let orderFilter='active';
function orderCategory(p){return p.Stato!=='confermato'?'draft':p.StatoGestione==='eliminato'?'deleted':p.StatoGestione==='sospeso'?'paused':p.Produzione?.Stato==='consegnato'?'done':'active'}
function orderPage(){
 const groups=[['active',tr('In lavorazione','In progress')],['done',tr('Evasi','Fulfilled')],['paused',tr('Sospesi','Suspended')],['deleted',tr('Annullati','Cancelled')],['all',tr('Tutti','All')]];
 const orders=data.preventivi.map((p,i)=>({p,i,c:orderCategory(p)})).filter(a=>a.c!=='draft');
 return '<section class="card"><h2>'+tr('Ordini e produzione','Orders and production')+'</h2><div class="actions">'+groups.map(([k,l])=>btn(l+' ('+orders.filter(a=>k==='all'||a.c===k).length+')','orderFilter:'+k,orderFilter===k)).join('')+'</div>'+orders.filter(a=>orderFilter==='all'||a.c===orderFilter).map(({p,i,c})=>{
 const s=p.Produzione?.Stato??p.Stato;
 const actions=c==='active'?btn(tr('Evasione ordine','Fulfil order'),'orderFulfil:'+i,true)+(s==='completato'||orderLegacy(p)?'':(s==='confermato'?btn(tr('Avvia produzione','Start production'),'orderStart:'+i):'')+btn(tr('Completa e scarica','Complete and issue'),'orderComplete:'+i))+btn(tr('Sospendi','Suspend'),'orderStatus:'+i+':sospeso')+btn(tr('Annulla ordine','Cancel order'),'orderStatus:'+i+':eliminato'):c==='paused'?btn(tr('Riprendi','Resume'),'orderStatus:'+i+':resume')+btn(tr('Annulla ordine','Cancel order'),'orderStatus:'+i+':eliminato'):'';
 return '<div class="row"><strong>'+esc(p.Ordine?.Numero?'ORD-'+String(p.Ordine.Numero).padStart(6,'0'):numeroPreventivo(p.Numero))+' · '+esc(p.Titolo)+'</strong><p>'+esc(groups.find(g=>g[0]===c)[1])+' · '+esc(s)+' · '+euro(p.Esito?.Totale??0)+'</p>'+btn(tr('Apri ordine','Open order'),'open:'+i)+actions+btn(tr('Scheda tecnica','Technical sheet'),'orderDetails:'+i)+btn(tr('Dati ordine','Order details'),'commercialSettings:'+i)+(!p.Esito?.Commerciale?btn(tr('Recupera prezzi storici','Recover historical prices'),'recoverHistorical:'+i):'')+(p.Ordine?.Numero?btn(tr('Stampa ordine commerciale','Print commercial order'),'commercialPrint:'+i):'')+'</div>';
 }).join('')+'</section>';
}
function orderComplete(i){const p=data.preventivi[i],plan=pianoConsumi(orderParts(p),data,true);if(orderLegacy(p))throw Error(tr('Scarichi precedenti presenti','Previous issues exist'));const bs=[...plan.used];const extras=(p.Componenti??[]).map(c=>({c,a:(data.catalogo??[]).find(a=>stockKey(a)===stockKey({...c,tipo:'componente'}))}));const machines=[...new Set(orderParts(p).map(a=>a.Macchina?.nome??p.Profilo))];const hours=machines.map(m=>orderParts(p).filter(a=>(a.Macchina?.nome??p.Profilo)===m).reduce((s,a)=>s+n(a.Minuti)*n(a.Ripetizioni??1)/60,0));if(plan.warnings.length)throw Error(plan.warnings.join('\n'));stockDialog(tr('Consumi effettivi (totali ordine)','Actual consumption (order totals)'),bs.map(([k,g],j)=>sf('#'+k+' · '+tr('Grammi','Grams'),'b'+j,g,'number',true)).join('')+extras.map(({c},j)=>sf(esc(c.Nome),'e'+j,c.Quantita,'number',true)).join('')+machines.map((m,j)=>sf(esc(m)+' · h','h'+j,hours[j],'number',true)).join(''),async f=>{await save(d=>{const a=d.preventivi.find(x=>x.Numero===p.Numero);if(!a||a.Stato!=='confermato'||orderCategory(a)!=='active'||['completato','consegnato'].includes(a.Produzione?.Stato)||orderLegacy(a,d))throw Error(tr('Ordine non disponibile o già scaricato','Order unavailable or already issued'));let cost=0;const receipt={Data:new Date().toISOString(),Bobine:{}};for(const [j,[k]] of bs.entries()){const g=Number(f['b'+j]),b=d.bobine.find(x=>id(x.Id)===k);if(!b||!Number.isFinite(g)||g<0||g>residuo(b))throw Error(tr('Residuo insufficiente: ','Insufficient stock: ')+k);const unit=spoolValue(b)/Math.max(residuo(b),1e-12);b.Lordo=n(b.Lordo)-g;cost+=g*unit;receipt.Bobine[k]=g;(d.movimentiStock??=[]).unshift({Data:receipt.Data,Nome:'#'+k+' '+b.Materiale+' '+b.Colore,tipo:'filamento',Quantita:-g,Unita:'g',Motivo:'Ordine '+p.Numero,Stampante:'',Costo:g*unit})}for(const [j,{c}] of extras.entries()){const qty=Number(f['e'+j]),item=(d.catalogo??[]).find(x=>stockKey(x)===stockKey({...c,tipo:'componente'}));if(!Number.isFinite(qty)||qty<0||qty>0&&(!item||item.Giacenza==null||stockQty(item)<qty))throw Error(tr('Verifica giacenza: ','Check stock: ')+c.Nome);if(qty>0){cost+=qty*prezzoNetto(item.Prezzo,item.Iva??0,item.PrezzoIvato===true);recordStock(d,item,-qty,'Ordine '+p.Numero)}}for(const [j,m] of machines.entries()){const h=Number(f['h'+j]),profile=d.profili.find(x=>x.nome===m);if(!Number.isFinite(h)||h<0||!profile||profile.OreTotali==null)throw Error(tr('Imposta prima le ore macchina: ','Set printer hours first: ')+m);profile.OreTotali=n(profile.OreTotali)+h}d.extraScaricati??={};d.extraScaricati[p.Numero]=true;d.consumiregistrati??={};orderParts(a).forEach((part,j)=>{part.ConsumoId??='preventivo:'+p.Numero+':parte:'+j;part.ConsumoRegistrato=receipt;d.consumiregistrati[part.ConsumoId]=receipt});a.Produzione={Stato:'completato',Data:receipt.Data,CostoMateriali:cost,Consumi:receipt,Ore:machines.map((m,j)=>({Stampante:m,Ore:Number(f['h'+j])}))};});if(q.Numero===p.Numero)q={...fresh(),...structuredClone(data.preventivi.find(x=>x.Numero===p.Numero))}})}

render();sync();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});

// Independent appearance preference; archive schema unchanged.
(()=>{const root=document.documentElement,b=document.getElementById('theme-toggle'),key='3d-print-manager.theme';let theme='dark';try{theme=localStorage.getItem(key)==='light'?'light':'dark'}catch{}function apply(){root.dataset.theme=theme;b.setAttribute('aria-pressed',String(theme==='dark'));b.textContent=theme==='dark'?tr('Tema chiaro','Light theme'):tr('Tema scuro','Dark theme');}apply();b.addEventListener('click',()=>{theme=theme==='dark'?'light':'dark';try{localStorage.setItem(key,theme)}catch{}apply()});})();

function filamentStats(){const rows=[...data.bobine,...(data.bobineStorico??[])];const groups=[['Colore',tr('Colori più utilizzati','Most used colours')],['Produttore',tr('Consumo per marca','Consumption by brand')],['Materiale',tr('Consumo per tipologia','Consumption by material')]];return '<section class="card"><h3>'+tr('Statistiche filamenti','Filament statistics')+'</h3><p>'+tr('Consumo stimato: peso acquistato meno residuo. Include bobine esaurite e archiviate.','Estimated consumption: purchased weight minus remaining weight. Includes empty and archived spools.')+'</p><div class="stats-grid">'+groups.map(([key,title])=>{const sums=new Map();for(const b of rows){const g=Math.max(0,n(b.Acquistato)-residuo(b));if(!g)continue;const label=String(b[key]||tr('Non specificato','Unspecified')).trim();const k=label.toLowerCase();const old=sums.get(k)||{label,g:0};old.g+=g;sums.set(k,old)}const values=[...sums.values()].sort((a,b)=>b.g-a.g);return '<div class="stats-panel"><h4>'+esc(title)+'</h4>'+ (values.map(a=>'<div class="stats-label"><span>'+esc(a.label)+'</span><strong>'+formattaNumero(a.g/1000)+' kg</strong></div><div class="stats-track"><div style="width:'+(100*a.g/values[0].g)+'%"></div></div>').join('')||'<p>'+tr('Nessun consumo disponibile','No consumption available')+'</p>')+'</div>'}).join('')+'</div></section>'}
function warehouse(){const groups=[[tr('Filamenti','Filaments'),data.bobine.map(b=>[[b.Materiale,b.Colore,b.Produttore].filter(Boolean).join(' · '),residuo(b)+' g',spoolValue(b)])],[tr('Materiali extra','Extras'),stockList('componente').map(a=>[a.Nome,a.Giacenza==null?'—':stockQty(a)+' '+(a.Unita??'pz'),a.Giacenza==null?null:stockValue(a)])],[tr('Ricambi','Parts'),stockList('ricambio').map(a=>[a.Nome,a.Giacenza==null?'—':stockQty(a)+' '+(a.Unita??'pz'),a.Giacenza==null?null:stockValue(a)])]];return '<section class="card warehouse"><h2>'+tr('Magazzino totale','Total inventory')+'</h2><p><strong>'+euro(groups.flatMap(g=>g[1]).reduce((s,r)=>s+(r[2]??0),0))+'</strong> · '+tr('Valore netto noto','Known net value')+'</p><button class="primary" onclick="window.print()">'+tr('Stampa riepilogo','Print summary')+'</button>'+groups.map(([title,rows])=>'<h3>'+esc(title)+'</h3><table class="compact-table"><thead><tr><th>'+tr('Articolo','Item')+'</th><th>'+tr('Disponibile','Available')+'</th><th>'+tr('Valore netto','Net value')+'</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r[0])+'</td><td>'+esc(r[1])+'</td><td>'+(r[2]==null?'—':euro(r[2]))+'</td></tr>').join('')+'</tbody></table>').join('')+'</section>'}

function aboutPage(){return `<section class="card release-about"><img src="./logo-official.png" alt="3D PRINT MANAGER"><h2>3D PRINT MANAGER V3.0.3</h2><p>Final Release · 2026-12-07</p><p>by <strong>Hermannpro#17</strong></p><p>Production, cost and inventory management. Local archive.</p><p><a href="./MANUAL_EN.md">User manual</a> · <a href="./LICENSE">License</a></p></section>`}
