// Los casos que encontró la revisión, para repetirlos después de cada cambio. Con la maqueta abierta, en la consola:
//   fetch('pruebas/casos.js').then(r => r.text()).then(eval).then(console.log)
// Cada línea dice OK o MAL. Al terminar deja la maqueta como estaba.
(async () => {
const out=[]; const ok=(n,c,x='')=>out.push((c?'OK  ':'MAL ')+n+(c?'':' → '+x));
const w=(ms=60)=>new Promise(r=>setTimeout(r,ms));
const go=async h=>{ if(location.hash===h){render()} else location.hash=h; await w(120); };
const set=(s,v)=>{const i=$(s); i.value=v; i.dispatchEvent(new Event('input',{bubbles:true})); i.dispatchEvent(new Event('change',{bubbles:true}));};
const txt=()=>document.body.innerText;
const guardado=JSON.stringify(S);
const errs=[]; window.addEventListener('error',e=>errs.push(e.message));
Object.keys(turnos).forEach(k=>delete turnos[k]); // cada corrida empieza por el primer consejo
arribaAbierto=true; // los casos leen lo de arriba abierto: en un celular, plegado, su texto no se ve
try{
 S=estadoVacio('ropa'); S.reglas={costo:true,stock:true,talla:true,medida:false}; S.modo='productos';
 // color y talla sin tocar Agregar
 await go('#productos/nuevo'); set('#f-nombre','Polo  lila'); set('#f-precio','25');
 $('#f-var').open=true; $('[data-talla="S"]').click(); $('[data-talla="M"]').click(); $$('[data-color]').find(b=>b.dataset.color==='Negro').click();
 $('#f-color-otro').value='lila'; $('#f-talla-otra').value='3xl'; $('#form-prod').requestSubmit(); await w();
 ok('avisa antes de crear',S.productos.length===0&&/Agregamos 3XL y lila/i.test($('#f-var-e').textContent),$('#f-var-e').textContent);
 $('#form-prod').requestSubmit(); await w(120);
 let p=S.productos[0]; ok('crea 6 con lila y 3XL',p&&p.variantes.length===6&&p.variantes.some(v=>v.talla==='3XL'&&v.color==='Lila'),JSON.stringify(p?.variantes.map(v=>v.talla+v.color)));
 ok('nombre limpio',p?.nombre==='Polo lila',p?.nombre);
 // editar sin tocar conserva precios por color
 const v0=p.variantes.find(v=>v.talla==='S'&&v.color==='Negro'); v0.precio=3000; p.variantes=p.variantes.filter(v=>!(v.talla==='3XL'&&v.color==='Negro'));
 await go('#productos/'+p.id+'/editar'); ok('abre editar',!!$('#form-prod'),location.hash);
 if($('#form-prod')){ $('#form-prod').requestSubmit(); await w(120);}
 ok('editar sin tocar no cambia precios',p.variantes.find(v=>v.talla==='S'&&v.color==='Negro').precio===3000&&!p.variantes.find(v=>v.talla==='S'&&v.color==='Lila').precio,JSON.stringify(p.variantes.map(v=>[v.talla,v.color,v.precio])));
 ok('editar sin tocar no inventa',p.variantes.length===5,p.variantes.length);
 // hoja con una talla nueva
 cambiarPrecio(p,2500,'x'); anotarCosto(p.id,150000,'x');
 const fila=o=>normalizarFila({fila:2,nombre:'',talla:'',color:'',precio:'',categoria:'',codigo:'',unidad:'',costo:'',cantidad:'',...o});
 guardarFilas([fila({nombre:'polo lila',talla:'xl',color:'negro',precio:'40',costo:'22'})].map(filaLista),'Hoja');
 ok('una XL no cambia el precio de todas',p.precio===2500&&p.variantes.find(v=>v.talla==='XL').precio===4000,p.precio);
 ok('una XL no cambia el costo',costoVigente(p)===150000,costoVigente(p));
 const n0=p.variantes.length; guardarFilas([fila({nombre:'Polo lila',talla:'s',color:'NEGRO',precio:'30'})].map(filaLista),'Hoja');
 ok('s/NEGRO es la misma',p.variantes.length===n0);
 // producto nuevo por hoja
 guardarFilas([fila({nombre:'Blusa Ana',talla:'S',color:'rojo',precio:'50',costo:'20',cantidad:'3'}),fila({nombre:'blusa ana',talla:'M',color:'Rojo',precio:'55',costo:'20',cantidad:'4'}),fila({nombre:'Blusa Ana',talla:'L',color:'Rojo',precio:'50',costo:'20',cantidad:'1'})].map(filaLista),'Hoja');
 const b=S.productos.find(x=>/blusa ana/i.test(x.nombre)); ok('blusa 1 producto 3 tallas',b&&b.variantes.length===3&&b.precio===5000&&b.variantes[1].precio===5500&&stock(b)===8000,JSON.stringify(b&&[b.precio,b.variantes,stock(b)]));
 ok('un solo costo',S.costos?S.costos.filter(c=>c.producto===b.id).length===1:true,'');
 // corregir costo por hoja completa
 const r=guardarFilas(['S','M','L'].map(t=>fila({nombre:'Blusa Ana',talla:t,color:'Rojo',precio:t==='M'?'55':'50',costo:'24'})).map(filaLista),'Hoja',{costoMal:true}); ok('corrige costo',costoVigente(b)===240000&&b.vendio30Costo===240000,costoVigente(b));
 // correa sin tallas con cantidad
 await go('#productos/nuevo'); ok('correa: hay dónde decir cuántas',!!$('#f-tiene')&&!$('#f-tiene-campo').hidden);
 set('#f-nombre','Correa'); set('#f-precio','30'); set('#f-tiene','7'); $('#form-prod').requestSubmit(); await w(120);
 const c=S.productos.find(x=>x.nombre==='Correa'); ok('correa con 7',c&&stock(c)===7000,c&&stock(c));
 await go('#productos/nuevo'); ok('recuerda lila',!!$$('[data-color]').find(x=>x.dataset.color==='Lila')); ok('recuerda 3XL',!!$('[data-talla="3XL"]'));
 $('[data-talla="S"]').click(); ok('con talla se esconde',$('#f-tiene-campo').hidden);
 // parecido
 set('#f-nombre','Polos lila'); set('#f-precio','20'); $('#form-prod').requestSubmit(); await w(); ok('pregunta si es el mismo',/¿Es el mismo\?/.test($('#f-nombre-e').textContent)&&!!$('#f-nombre-p [data-distinto]'),$('#f-nombre-e').textContent);
 const np=S.productos.length; $('#f-nombre-p [data-distinto]').click(); await w(120); ok('No, es otro: lo crea',S.productos.length===np+1);
 borrador=null; await go('#productos/nuevo'); set('#f-nombre','polo lila'); set('#f-precio','20'); $('#form-prod').requestSubmit(); await w(); ok('igual: Ver',/Ver Polo lila/.test($('#f-nombre-p').textContent)); $('#f-nombre-p [data-ver]').click(); await w(120); ok('lleva al producto',location.hash==='#productos/'+p.id,location.hash);
 // código por combinación
 const i=$('[data-codigo]'); ok('casilla de código',!!i); if(i){ i.value='775123'; i.dispatchEvent(new Event('change')); ok('código de combinación',duenoDeCodigo('775123')?.v?.codigo==='775123'); }
 ok('ficha sin undefined',!/undefined|NaN/.test(txt()));
 // stock apagado
 S.reglas.stock=false; await go('#productos/'+p.id); ok('sin stock no dice Cantidad',!/Cantidad/.test($('#d-var-t').closest('section').innerText));
 // diario
 registroRubro=null; await go('#registro'); ok('registro empieza por cómo',!!$('[data-como]')); $('[data-como=cuaderno]').click(); await w(120); ok('va a Hoy',location.hash==='#dia');
 const anota=async(t,m,{todo,ayer}={})=>{ $('#dia-'+t).click(); await w(); set('#dg-monto',String(m)); if(ayer){const a=$('input[name=dg-dia][value=ayer]');a.checked=true;a.dispatchEvent(new Event('change',{bubbles:true}));} if(todo){const q=$$('#capas input[type=radio]').find(x=>x.value==='todo'||/Todo el día/.test(x.parentElement.innerText)); q.checked=true; q.dispatchEvent(new Event('change',{bubbles:true}));} $('#capas form').requestSubmit(); await w(); };
 await anota('venta',20); await anota('venta',30); await anota('venta',100,{todo:true}); await anota('venta',220,{ayer:true}); await anota('gasto',400);
 const t=txt(); ok('negativo dicho bien',/Gastó más de lo que vendió, por/i.test(t),t.slice(0,400)); ok('semana suma 320',/Vendió S\/ 320\.00 y gastó S\/ 400\.00, con lo de hoy/.test(t),t.match(/Sus últimos[\s\S]{0,200}/)?.[0]);
 const m20=S.diario.find(x=>x.monto===2000); $(`[data-quitar="${m20.id}"]`).click(); await w(); ok('avisa al quitar',/anótelo otra vez/.test(txt()),$('.aviso-flotante,.toast,[role=status]')?.innerText);
 ok('se puede quitar lo de ayer',!!$('details[data-dia] [data-quitar]'));
 // el consejero llega a «pasar a productos»
 const buscaConsejo=async re=>{ for(let i=0;i<8;i++){ if(re.test($('#cj-texto')?.innerText||'')) return true; const b=$('[data-consejo-otro]'); if(!b) return false; b.click(); await w(); } return false; };
 ok('pasar a productos es un consejo',await buscaConsejo(/qué producto le deja más/));
 const nd=S.diario.length; $('[data-consejo-hacer]').click(); await w(120); ok('Agregar productos no esconde Hoy',S.modo==='cuaderno'&&S.diario.length===nd&&!!$('a[href="#dia"]'));
 // registro ropa
 await go('#registro/rubro'); $('[data-rubro=ropa]').click(); await w(120); ok('ropa: sin pregunta de kilo',$$('[data-regla]').length===3,$$('[data-regla]').length);
 // ---- lo que va ganando (RF-REP-06 y RF-REP-09)
 const nace=o=>{ S=estadoVacio('ropa'); S.reglas={costo:true,stock:true,talla:true,medida:false,...o}; filtro={categoria:null,vista:null,q:'',orden:'vendido'}; borrador=null; };
 const pon=(nombre,precio,costo,vendio,mas={})=>{ const p=crearProducto({nombre,precio,...mas}); p.vendio30=vendio*1000; p.vendio30Precio=precio; if(costo!=null) anotarCosto(p.id,costo*100,'x'); return p; };
 const gana=()=>$('.ganando')?.innerText||'';
 nace(); const polo=pon('Polo',2500,1200,34), jean=pon('Jean',7900,4000,14); await go('#productos');
 ok('suma lo que le dejó',/S\/ 988\.00/.test(gana())&&/Sin restar alquiler ni otros gastos/.test(gana()),gana());
 $('#gn-cuenta').open=true; ok('la cuenta cuadra',/S\/ 1,956\.00[\s\S]*S\/ 968\.00[\s\S]*S\/ 988\.00/.test($('.cuenta').innerText),$('.cuenta').innerText);
 ok('una sola cifra grande',$$('.ganando .cifra__valor').length===1);
 cambiarPrecio(polo,9900,'x'); anotarCosto(polo.id,10000,'x'); render(); ok('cambiar hoy no cambia lo ya vendido',/S\/ 988\.00/.test(gana()),gana());
 jean.estado='inactivo'; render(); ok('cuenta lo que ya no vende',/S\/ 988\.00/.test(gana()),gana());
 const falta=pon('Gorro',3000,null,5); falta.estado='inactivo'; render(); ok('incompleta: dice cuántos',/Cifra incompleta/.test(gana())&&/1 producto que vendió/.test(gana())&&/S\/ 988\.00/.test(gana()),gana());
 $('[data-costos]').click(); await w(); ok('se completa aunque ya no lo venda',!!$('#cs-'+falta.id)); set('#cs-'+falta.id,'doce'); $('#capas form').requestSubmit(); await w(); ok('costo que no se entiende se dice',!$('#cs-'+falta.id+'-e').hidden&&falta.vendio30Costo==null);
 set('#cs-'+falta.id,'10'); $('#capas form').requestSubmit(); await w(); ok('completa la cifra',/S\/ 1,088\.00/.test(gana())&&!/incompleta/.test(gana()),gana());
 nace(); pon('Remate',1000,1500,4); await go('#productos'); ok('pérdida en palabras',/perdió en 30 días[\s\S]*S\/ 20\.00/.test(gana())&&!/−S|-S/.test($('.ganando .cifra').innerText)&&getComputedStyle($('.ganando .cifra__valor')).color===getComputedStyle($('h1')).color,gana());
 nace(); pon('Solo',1000,null,4); await go('#productos'); ok('sin ningún costo no inventa una cifra',!$('.ganando .cifra__valor')&&/S\/ 40\.00/.test(gana()),gana());
 nace(); pon('Nuevo',1000,500,0); await go('#productos'); ok('sin ventas explica',/Todavía no tiene ventas/.test(gana())&&!$('.ganando .cifra__valor'),gana());
 nace({costo:false}); for(let i=1;i<=7;i++) pon('Producto '+i,1000*i,null,i); await go('#productos'); ok('costo apagado invita, sin cifra',/5 más vendidos/.test(gana())&&!$('.ganando .cifra__valor')&&!$$('th').some(t=>/Le dej/.test(t.innerText)),gana());
 $('[data-costos]').click(); await w(); ok('pide los 5 más vendidos',$$('[data-cs]').length===5&&/Producto 7/.test($('#capas').innerText)&&!/Producto 2/.test($('#capas').innerText)); $('#capas [data-cerrar]').click(); await w(); ok('cancelar no enciende nada',!S.reglas.costo);
 $('[data-costos]').click(); await w(); $$('[data-cs]')[0].value='10'; $('#capas form').requestSubmit(); await w(); ok('enciende el costo',S.reglas.costo&&/Cifra incompleta/.test(gana()),gana()); ok('dice que lo de antes va con el costo de hoy',/Con el costo que anotó hoy\. En 1 producto,/.test($('#gn-despues')?.innerText||''),$('#gn-despues')?.innerText); S.productos.forEach(p=>{if(p.costoDespues)p.costoDespues=new Date(Date.now()-31*864e5).toISOString()}); render(); ok('a los 30 días ya no hace falta decirlo',!$('#gn-despues')); S.productos.forEach(p=>{if(p.costoDespues)p.costoDespues=hoyISO()}); render();
 $('.aviso-flotante button').click(); await w(); ok('deshacer lo apaga',!S.reglas.costo&&!S.costos.length);
 nace(); pon('Polo',2500,1200,34,{categoria:'Polos'}); await go('#productos'); set('#buscar','polo'); await w(); ok('al buscar se esconde',$('#arriba').hidden); set('#buscar',''); await w(); ok('al borrar vuelve',!$('#arriba').hidden);
 $('[data-cat="Polos"]').click(); await w(); ok('al filtrar se esconde',$('#arriba').hidden);
 // ---- el consejero
 nace(); const top=pon('Polo',2500,1200,34); pon('Jean',7900,4000,14); const gorra=pon('Correa',3500,1500,0); gorra.creado=new Date(Date.now()-60*864e5).toISOString(); S.movimientos.push({id:nuevoId(),producto:gorra.id,variante:null,tipo:'conteo',cantidad:6000,motivo:'x',fecha:hoyISO(),por:'x'}); delete turnos.lista; await go('#productos');
 ok('un solo consejero',$$('.consejero').length===1);
 ok('vender no es dejar, con soles',await buscaConsejo(/no siempre es lo que más le deja/)&&/S\/ 442\.00/.test($('#cj-texto').innerText)&&/S\/ 546\.00/.test($('#cj-texto').innerText),$('#cj-texto')?.innerText);
 $('[data-consejo-hacer]').click(); await w(); ok('ordena por lo que le dejó',$('#orden').value==='dejo'&&/Jean/.test($('tbody tr').innerText)); filtro.orden='vendido';
 ok('de cada S/ 10',await buscaConsejo(/De cada S\/ 10/)&&/S\/ 5\.05/.test($('#cj-texto').innerText),$('#cj-texto')?.innerText);
 ok('la rebaja: 43 en vez de 34',await buscaConsejo(/rebaja/)&&/a S\/ 22\.50, le dejaría S\/ 10\.50[\s\S]*43 en 30 días, en vez de 34/.test($('#cj-texto').innerText),$('#cj-texto')?.innerText);
 ok('43 alcanza y 42 no',43*(2250-1200)>=34*(2500-1200)&&42*(2250-1200)<34*(2500-1200));
 ok('plata parada',await buscaConsejo(/S\/ 90\.00 parados/),$('#cj-texto')?.innerText);
 $('[data-consejo-callar]').click(); await w(); ok('se quita y no vuelve',!(await buscaConsejo(/parados/))&&!!$('[data-consejo-volver]')); $('[data-consejo-volver]').click(); await w(); ok('se puede volver a mostrar',await buscaConsejo(/parados/));
 $('[data-consejo-callar]').click(); await w(); $('.aviso-flotante button').click(); await w(); ok('quitarlo se deshace',!S.callados.length);
 ok('nunca dice utilidad ni margen',!/utilidad|margen/i.test(txt()));
 await go('#productos/'+top.id); ok('producto sano: su cuenta y la rebaja',/Lo vende a S\/ 25\.00, le cuesta S\/ 12\.00 y le deja S\/ 13\.00/.test($('#cj-texto')?.innerText||'')&&await buscaConsejo(/rebaja de 10 %[\s\S]*43 en 30 días/),$('#cj-texto')?.innerText);
 const malo=pon('Remate',1000,1500,1); await go('#productos/'+malo.id); ok('pérdida: primero lo urgente',/Pierde S\/ 5\.00/.test($('#cj-t').innerText)); $('[data-consejo-callar]').click(); await w(); const malo2=pon('Otro remate',1000,1500,1); await go('#productos/'+malo2.id); ok('quitarlo en uno no lo quita en otro',/Pierde/.test($('#cj-t')?.innerText||''));
 S.reglas.costo=false; await go('#productos/'+top.id); ok('sin costo, la ficha no lo nombra',!/cuesta|costo|le deja/i.test($('.contenido').innerText),$('.contenido').innerText.slice(0,300));
 nace({stock:false}); const raro='<img src=x onerror=window.pwn=1>'; await go('#productos/nuevo'); set('#f-color-otro',raro); $('#f-color-mas').click(); await w(); ok('un color con código no se ejecuta',!window.pwn&&!$('#f-grilla img'));
 set('#f-nombre','Zapatilla media'); set('#f-precio','100'); set('#f-color-otro',''); set('#f-talla-otra','38.5'); $('#f-talla-mas').click(); await w(); $('#f-precio-talla').checked=true; $('#f-precio-talla').dispatchEvent(new Event('change',{bubbles:true})); await w(); const pt=document.getElementById('pt-38.5'); if(pt){pt.value='120'; pt.dispatchEvent(new Event('input',{bubbles:true}));} $('#form-prod').requestSubmit(); await w(120); ok('la talla 38.5 con su precio se crea',S.productos[0]?.variantes[0]?.precio===12000,JSON.stringify(S.productos[0]?.variantes));
 nace(); const vt=crearProducto({nombre:'Con precios',precio:1000,nivel:'talla',tallas:['S','M'],preciosTalla:{S:2000,M:2200}}); anotarCosto(vt.id,120000,'x'); await go('#productos/'+vt.id); ok('no dice una pérdida que no hay',!/Pierde/.test($('#cj-texto')?.innerText||''),$('#cj-texto')?.innerText); vt.variantes[1].precio=1000; render(); ok('dice en qué talla pierde',/Pierde S\/ 2\.00 por unidad en M/.test($('#cj-t')?.innerText||''),$('#cj-t')?.innerText);
 nace({costo:false}); const vc=pon('Con costo',1000,500,5); pon('Sin ventas',1000,null,0); await go('#productos'); ok('no llama más vendido a lo que no vendió',!/más vendido/.test(gana())&&/ya tienen su costo/.test(gana()),gana());
 nace(); pon('A',1000,null,3); pon('B',1000,500,3); pon('C',1000,null,0); await go('#productos'); $('[data-costos]').click(); await w(); ok('pide los mismos que cuenta',/Falta el costo de 1 producto/.test(gana())&&$$('[data-cs]').length===1); cerrarCapa();
 nace(); const s1=pon('Uno',1000,500,5), s2=pon('Dos',1000,500,5), conteo=(p,n)=>S.movimientos.push({id:nuevoId(),producto:p.id,variante:null,tipo:'conteo',cantidad:n*1000,motivo:'x',fecha:hoyISO(),por:'x'}); conteo(s1,1); conteo(s2,500); await go('#productos'); ok('uno se está acabando',/Se está acabando 1 producto/.test($('#cj-t').innerText)); $('[data-consejo-callar]').click(); await w(); ok('quitado',!/acabando/.test($('#cj-t')?.innerText||'')); conteo(s2,0); render(); ok('si se acaba otro, vuelve y va primero',/acabando/.test($('#cj-t')?.innerText||''),$('#cj-t')?.innerText);
 // ---- Hoy, el mes
 cargarCuaderno(); S.diario=[]; const dd=(dias,tipo,monto,nota='')=>S.diario.push({id:nuevoId(),tipo,monto,nota,fecha:new Date(Date.now()-dias*864e5).toISOString(),estado:'activo'}); delete turnos.hoy;
 dd(0,'venta',10000); dd(0,'gasto',3000,'Mercadería'); const delMesHoy=m=>fechaTxt(Date.now()-m*864e5).slice(3)===fechaTxt(Date.now()).slice(3); await go('#dia'); ok('el mes no repite el día',!$('.ganando'));
 dd(1,'venta',20000); dd(1,'gasto',1000,'Pasajes'); dd(40,'venta',99900); render(); ok('el mes suma solo este mes',delMesHoy(1)?/Le quedó\s*S\/ 260\.00/.test($('.ganando').innerText):!$('.ganando'),$('.ganando')?.innerText);
 ok('con 2 días no hay mejor día',!(await buscaConsejo(/mejor día/))); dd(2,'venta',5000); render(); ok('con 3 días, sí',await buscaConsejo(/mejor día[\s\S]*S\/ 200\.00/),$('#cj-texto')?.innerText);
 ok('en qué gasta más',await buscaConsejo(/más gasta: Mercadería/)); ok('no es todo suyo',await buscaConsejo(/no es todo suyo/)); ok('Hoy nunca dice ganancia',!/ganancia|ganó/i.test($('.contenido').innerText));
 // ---- sus listas
 nace(); ok('Negra es Negro y Polo es Polos',nombreDe('color','Negra')==='Negro'&&nombreDe('color','NEGROS')==='Negro'&&nombreDe('color','grises')==='Gris'&&nombreDe('color','marrones')==='Marrón'&&nombreDe('categoria','Polo')==='Polos'&&nombreDe('categoria','pantalón')==='Pantalones'&&nombreDe('talla','xxl')==='XXL'&&claveDe('talla','XXL')===claveDe('talla','2xl'));
 ok('gorros no son gorras',claveDe('categoria','Gorros')!==claveDe('categoria','Gorras'));
 await go('#productos'); abrirRapido(); await w(); set('#r-nombre','Cartera negra'); set('#r-precio','60'); set('#r-cat-otra','carteras'); $('#capas form').requestSubmit(); await w(120); ok('otra categoría en el alta rápida',S.productos[0].categoria==='Carteras'&&!!valorDe('categoria','cartera')); ok('la próxima cartera va sola',adivinarCategoria('Cartera roja')==='Carteras');
 await go('#productos/nuevo'); set('#f-nombre','Bufanda'); set('#f-precio','20'); $('#f-cat').value=OTRA; $('#f-cat').dispatchEvent(new Event('change')); ok('pide escribirla',!$('#f-cat-otra-campo').hidden); set('#f-cat-otra','Bufandas'); borrador.categoria; await go('#productos'); await go('#productos/nuevo'); ok('la categoría a medias vuelve',$('#f-cat-otra').value==='Bufandas'&&!valorDe('categoria','Bufandas')); $('#form-prod').requestSubmit(); await w(120); ok('otra categoría en el formulario',S.productos[1]?.categoria==='Bufandas');
 await go('#productos/nuevo'); set('#f-nombre','Chalina'); set('#f-precio','20'); $('#f-cat').value=OTRA; $('#f-cat').dispatchEvent(new Event('change')); set('#f-cat-otra','polo'); $('#form-prod').requestSubmit(); await w(120); ok('«polo» no crea otra',S.productos[2]?.categoria==='Polos'&&valores('categoria').length===9,valores('categoria').length);
 // la hoja
 nace(); const enHoja=async csv=>{ const h=leerHoja(csv); excelEstado={paso:'revisar',filas:normalizarHoja(h.filas),saltadas:[]}; await go('#cargar/excel'); };
 await enHoja('nombre,talla,color,precio,categoria\nMochila,,,80,Mochilas\nPolo rayado,S,negra,30,polo\nPolo rayado,M,Lila,30,polo\nPolo rayado,L,lilas,30,polo\nPolo rayado,43,lila,30,polo');
 const xl=$('#xl-listas')?.innerText||''; ok('la vista previa avisa lo nuevo',/Categoría nueva: Mochilas/.test(xl)&&/Color nuevo: Lila/.test(xl)&&/Talla nueva: 43/.test(xl)&&/«polo» es su categoría Polos/.test(xl)&&!valorDe('categoria','Mochilas'),xl);
 $('#xl-ok').click(); await w(120); const ray=S.productos.find(p=>p.nombre==='Polo rayado'); ok('la hoja crea la categoría',S.productos.find(p=>p.nombre==='Mochila')?.categoria==='Mochilas'); ok('negra y lilas, sin repetir',ray?.categoria==='Polos'&&ray.variantes.map(v=>v.talla+v.color).join()==='SNegro,MLila,LLila,43Lila',JSON.stringify(ray?.variantes.map(v=>v.talla+v.color)));
 ok('43 va después de 42',nombres('talla').indexOf('43')===nombres('talla').indexOf('42')+1); ok('Lila sale con su tono',valorDe('color','lila').tono===D.tonos.Lila);
 valorDe('categoria','Polos').usa=false; await enHoja('nombre,talla,color,precio,categoria,costo\nPolo rayado,S,negra,30,polo,12'); ok('avisa que vuelve',/Vuelve a usar Polos/.test($('#xl-listas')?.innerText||'')); $('#xl-ok').click(); await w(120); ok('y vuelve de verdad',valorDe('categoria','Polos').usa);
 await enHoja('nombre,talla,color,precio,categoria\nPolo doble,S,negra,30,polo\nPolo doble,M,negra,30,Deportivo'); ok('dos categorías se dicen',/queda en Polos, no en Deportivo/.test($('#xl-dos')?.innerText||''),$('#xl-dos')?.innerText);
 // la pantalla
 await go('#listas'); ok('las tres listas',$$('.contenido section').length===3); const toca=async (t,n)=>{ $(`[data-tipo=${t}][data-valor="${valorDe(t,n).id}"]`).click(); await w(); };
 await toca('color','Lila'); set('#vl-nombre','Lavanda'); $('#capas form').requestSubmit(); await w(); ok('cambiar el nombre lo corrige en todos',ray.variantes.filter(v=>v.color==='Lavanda').length===3&&nombreDe('color','lila')==='Lavanda'); $('.aviso-flotante button').click(); await w(); ok('y se deshace',ray.variantes.filter(v=>v.color==='Lila').length===3&&!valorDe('color','Lavanda'));
 await toca('color','Lila'); set('#vl-nombre','rojos'); $('#capas form').requestSubmit(); await w(); ok('un nombre que ya tiene ofrece juntar',/Ya tiene Rojo/.test($('#vl-nombre-e').innerText)&&!!$('#vl-si')); $('#vl-si').click(); await w(); ok('junta',ray.variantes.every(v=>v.color!=='Lila')&&nombreDe('color','lilas')==='Rojo'&&S.listas.color.length===11);
 guardarFilas([fila({nombre:'Top',talla:'S',color:'lila',precio:'20'})].map(filaLista),'Hoja'); ok('la próxima hoja no lo crea de nuevo',S.productos.find(p=>p.nombre==='Top').variantes[0].color==='Rojo'&&S.listas.color.length===11);
 const doble=crearProducto({nombre:'Doble',precio:1000,nivel:'talla-color',tallas:['S'],colores:['Azul','Verde']}); await go('#productos'); await go('#listas'); await toca('color','Azul'); $('#vl-con').value=valorDe('color','Verde').id; $('#vl-juntar').click(); await w(); ok('si chocan no junta y dice cuál',/Doble/.test($('#vl-con-e').innerText)&&/quítelo en ese producto/.test($('#vl-con-e').innerText)&&$('#vl-con').getAttribute('aria-invalid')==='true'&&$('#vl-con-a').hidden&&doble.variantes[0].color==='Azul'&&!!valorDe('color','Azul'),$('#vl-con-e')?.innerText); cerrarCapa();
 await toca('categoria','Polos'); $('#vl-usar').click(); await w(); ok('dejar de usar no toca sus productos',ray.categoria==='Polos'&&!nombres('categoria').includes('Polos')&&!!$('[data-no-usa=categoria]')); await go('#productos/'+ray.id+'/editar'); $('#form-prod').requestSubmit(); await w(120); ok('editarlo no la vuelve a encender',ray.categoria==='Polos'&&!valorDe('categoria','Polos').usa); await go('#listas'); await toca('categoria','Polos'); $('#vl-usar').click(); await w(); ok('volver a usar',nombres('categoria').includes('Polos'));
 // ---- lo que encontró la revisión independiente
 ok('plurales difíciles',[['Disfraces','Disfraz'],['Bodies','Body'],['Minis','Mini'],['Arneses','Arnés'],['Dulces','Dulce'],['Tenis','tenis']].every(([a,b])=>claveDe('categoria',a)===claveDe('categoria',b))&&claveDe('talla','38,5')===claveDe('talla','38.5')&&claveDe('categoria','Moños')!==claveDe('categoria','Monos'));
 await toca('color','Rojo'); set('#vl-nombre','Rojo vino'); $('#vl-usar').click(); await w(); ok('dejar de usar no pierde lo escrito',!$('#vl-antes').hidden&&valorDe('color','Rojo').usa&&$('#vl-nombre').value==='Rojo vino'); cerrarCapa();
 await toca('color','Azul'); ok('el foco entra al diálogo',!!document.activeElement.closest('.modal')); cerrarCapa();
 valorDe('color','Beige').usa=false; await go('#listas'); await toca('color','Azul'); set('#vl-nombre','Beige'); $('#capas form').requestSubmit(); await w(); ok('renombrar a uno que dejó de usar tiene salida',!!$('#vl-si')); cerrarCapa(); valorDe('color','Beige').usa=true;
 await toca('categoria','Calzado'); $('#vl-lugar').value=''; $('#capas form').requestSubmit(); await w(); ok('ordenar: primera',nombres('categoria')[0]==='Calzado'); await toca('color','Azul'); $$('input[name=vl-tono]').find(i=>i.dataset.nombre==='Celeste').click(); $('#capas form').requestSubmit(); await w(); ok('elegir el tono',valorDe('color','Azul').tono===D.tonos.Celeste);
 nace({talla:false}); pon('Pan',100,50,1); await go('#listas'); ok('sin tallas, solo categorías',$$('.contenido section').length===1);
 // ---- en el celular, lo de arriba se muestra plegado. Se mide en el marco del celular de referencia (52.75rem de alto),
 // para que el resultado no dependa del alto de esta ventana
 const marco=$('#marco'), altoFijo=on=>{marco.style.height=on?'52.75rem':''; marco.style.maxHeight=on?'none':'';};
 const desde=e=>{const c=$('.contenido'); return Math.round(e.getBoundingClientRect().top-c.getBoundingClientRect().top+c.scrollTop);};
 const plegado=async(prep)=>{ prep(); S.vista='celular'; arribaAbierto=false; delete turnos.lista; await go('#productos'); await w(120); };
 const visible=e=>!!e?.offsetParent;
 await plegado(()=>cargarEjemplo('ropa')); altoFijo(true); await w();
 const hPleg=$('#arriba').offsetHeight, fichas=desde($('[data-cat=""]')), lista=desde($('#lista-cuerpo')), primero=desde($('#lista-cuerpo tbody tr')), pantalla=$('.contenido').clientHeight;
 ok('celular: las categorías y el comienzo de la lista caben en la primera pantalla',fichas<pantalla&&lista<pantalla,`categorías en ${fichas}, lista en ${lista}, primer producto en ${primero}, pantalla de ${pantalla}`);
 arribaAbierto=true; render(); await w(); const hAb=$('#arriba').offsetHeight; arribaAbierto=false; render(); await w(); altoFijo(false);
 ok('celular: plegado ocupa como mucho el 55 % de abierto',hPleg<=hAb*0.55,`${hPleg} de ${hAb}`);
 ok('celular: la cifra se ve con su salvedad',visible($('.ganando .cifra__valor'))&&visible($('.ganando .cifra__nota')));
 ok('celular: el consejo urgente dice «Para ver hoy» y deja su botón',/Para ver hoy/.test($('.consejero__cabeza').innerText)&&visible($('[data-consejo-hacer]'))&&!visible($('[data-consejo-otro]'))&&!visible($('.consejero__texto p')));
 ok('celular: el botón dice qué abre',/^Ver la cuenta y el consejo/.test($('#arriba-plegar').innerText.trim())&&$('#arriba-plegar').getAttribute('aria-controls')==='arriba',$('#arriba-plegar').innerText);
 let c0=$('.contenido').scrollTop; $('#arriba-plegar').focus(); $('#arriba-plegar').click(); await w();
 ok('celular: «Ver la cuenta…» abre y lleva el foco a lo abierto',arribaAbierto&&visible($('[data-consejo-otro]'))&&visible($('#gn-cuenta'))&&document.activeElement===$('#gn-t')&&$('#arriba-plegar').getAttribute('aria-expanded')==='true',document.activeElement?.id);
 $('#arriba-plegar').click(); await w(); ok('celular: «Ver menos» lo vuelve a plegar',!arribaAbierto&&!visible($('[data-consejo-otro]'))&&$('#arriba-plegar').getAttribute('aria-expanded')==='false');
 $('.contenido').scrollTop=0; c0=$('.contenido').scrollTop; const f0=document.activeElement; $('.ganando .cifra__valor').click(); await w();
 ok('celular: tocar la cifra plegada la abre sin mover la pantalla ni el foco',arribaAbierto&&visible($('#gn-cuenta'))&&$('.contenido').scrollTop===c0&&document.activeElement===f0,`scroll ${c0} → ${$('.contenido').scrollTop}`);
 // cada estado de la tarjeta, plegado, dice algo más que su título
 const estados={
  'cifra incompleta':()=>{nace(); pon('Polo',2500,1200,34); pon('Jean',7900,null,14);},
  'pérdida':()=>{nace(); pon('Polo',2500,3000,10);},
  'sin ventas':()=>{nace(); pon('Nuevo',1000,500,0);},
  'vendió sin costo':()=>{nace(); pon('Solo',1000,null,4);},
  'costo apagado':()=>{nace({costo:false}); for(let i=1;i<=7;i++) pon('Producto '+i,1000*i,null,i);}};
 for (const [n,prep] of Object.entries(estados)) {
  await plegado(prep); const g=$('.ganando'), t=g?.innerText.trim()||'', h=$('#gn-t')?.innerText.trim()||'';
  ok(`celular, ${n}: plegada no queda como un título solo`,!!g&&t!==h&&t.length>h.length+10,t);
  if (g?.querySelector('.cifra__valor')) ok(`celular, ${n}: la salvedad de la cifra se ve`,visible(g.querySelector('.cifra__nota'))&&(!g.querySelector('.ganando__falta')||visible(g.querySelector('.ganando__falta'))));
  if (g?.querySelector('[data-costos]')) ok(`celular, ${n}: su botón se ve`,visible(g.querySelector('[data-costos]')));
 }
 cargarEjemplo('ropa'); S.vista='computadora'; arribaAbierto=false; delete turnos.lista; await go('#productos'); await w(120);
 if($('#marco').clientWidth>720) ok('computadora: todo abierto y sin el botón de plegar',visible($('#arriba .consejero__botones'))&&!visible($('#arriba-plegar')));
 else out.push('SALTADO computadora: todo abierto (esta ventana es angosta; córralo a 1280 px)');
 // todas las pantallas, con y sin stock
 for (const rb of ['ropa', 'bodega', 'comida', 'otro']) for (const sinStock of [false, true]) {
   cargarEjemplo(rb); if (sinStock) S.reglas.stock = false;
   const hs = ['#productos', '#productos/nuevo', '#cargar', '#listas', '#registro', '#registro/rubro'];
   [S.productos.find(p => p.variantes.length), S.productos.find(p => !p.variantes.length)].filter(Boolean).forEach(p => hs.push('#productos/' + p.id, '#productos/' + p.id + '/editar'));
   for (const h of hs) { borrador = null; await go(h); const c = $('.contenido') || document.documentElement; if (/undefined|NaN/.test(txt()) || c.scrollWidth > c.clientWidth + 1) ok(`${rb} ${h}`, false, 'texto vacío o se desborda'); }
 }
}catch(e){ out.push('EXCEPCIÓN '+e.message+' '+(e.stack||'').slice(0,300)); }
S=JSON.parse(guardado); borrador=null; arribaAbierto=false; guardar(); location.hash='#productos'; await w(100);
return [...out, ...errs.map(e => 'ERROR ' + e)].join('\n');
})();
