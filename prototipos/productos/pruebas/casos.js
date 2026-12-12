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
 const nd=S.diario.length; $('#dia-productos').click(); await w(120); ok('Agregar productos no esconde Hoy',S.modo==='cuaderno'&&S.diario.length===nd&&!!$('a[href="#dia"]'));
 // registro ropa
 await go('#registro/rubro'); $('[data-rubro=ropa]').click(); await w(120); ok('ropa: sin pregunta de kilo',$$('[data-regla]').length===3,$$('[data-regla]').length);
 // todas las pantallas, con y sin stock
 for (const rb of ['ropa', 'bodega', 'comida', 'otro']) for (const sinStock of [false, true]) {
   cargarEjemplo(rb); if (sinStock) S.reglas.stock = false;
   const hs = ['#productos', '#productos/nuevo', '#cargar', '#registro', '#registro/rubro'];
   [S.productos.find(p => p.variantes.length), S.productos.find(p => !p.variantes.length)].filter(Boolean).forEach(p => hs.push('#productos/' + p.id, '#productos/' + p.id + '/editar'));
   for (const h of hs) { borrador = null; await go(h); const c = $('.contenido') || document.documentElement; if (/undefined|NaN/.test(txt()) || c.scrollWidth > c.clientWidth + 1) ok(`${rb} ${h}`, false, 'texto vacío o se desborda'); }
 }
}catch(e){ out.push('EXCEPCIÓN '+e.message+' '+(e.stack||'').slice(0,300)); }
S=JSON.parse(guardado); borrador=null; guardar(); location.hash='#productos'; await w(100);
return [...out, ...errs.map(e => 'ERROR ' + e)].join('\n');
})();
