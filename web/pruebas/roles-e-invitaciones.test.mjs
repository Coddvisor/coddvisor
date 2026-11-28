// Roles (integrante, líder, administrador), invitaciones y la pestaña Configuración.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseNueva, como, conColaborador, ID_SOPORTE } from './apoyo.mjs';

const ID_ANA = '33333333-3333-4333-8333-333333333333';
const ID_LUIS = '44444444-4444-4444-8444-444444444444';
const r = (db, sql, params = [], usuario = ID_SOPORTE) =>
  como(db, 'authenticated', `SELECT ${sql} AS r`, params, { usuario }).then((x) => x.rows[0].r);
const anon = (db, sql, params = []) => como(db, 'anon', `SELECT ${sql} AS r`, params).then((x) => x.rows[0].r);
const servidor = (db, sql, params = []) => como(db, 'service_role', `SELECT ${sql} AS r`, params).then((x) => x.rows[0].r);

// Base con soporte@ (administrador), Ana (integrante) y Luis (líder), con cuenta y acceso.
async function equipoDePrueba() {
  const db = await baseNueva();
  await conColaborador(db);
  await db.query(`INSERT INTO auth.users (id, email, email_confirmed_at) VALUES ($1, 'ana@coddvisor.com', now()), ($2, 'luis@coddvisor.com', now())`, [ID_ANA, ID_LUIS]);
  await db.exec(`INSERT INTO sitio.colaboradores (correo, nombre, rol) VALUES ('ana@coddvisor.com', 'Ana', 'integrante'), ('luis@coddvisor.com', 'Luis', 'lider')`);
  await db.query(`INSERT INTO sitio.pedidos_contacto (id, nombre, whatsapp, personas, sedes, pagina, aviso_version)
                  VALUES (gen_random_uuid(), 'Rosa', '51987654321', '1 a 5', '1', '/', '2026-11-24')`);
  return db;
}

test('se entra solo con contraseña: el ingreso dice el rol y sus permisos', async () => {
  const db = await equipoDePrueba();
  const yo = await r(db, 'public.sitio_estado_ingreso()');
  assert.equal(yo.verificado, true);
  assert.equal(yo.rol, 'administrador');
  assert.ok(yo.permisos.includes('configurar'));
  const ana = await r(db, 'public.sitio_estado_ingreso()', [], ID_ANA);
  assert.deepEqual(ana.permisos, ['ver_analisis']);
  assert.equal(ana.rol_nombre, 'Integrante');
});

test('integrante: ve el análisis sin nombres de personas; no atiende, no ve el equipo ni configura', async () => {
  const db = await equipoDePrueba();
  const d = await r(db, `public.sitio_panel('dia')`, [], ID_ANA);
  assert.equal(d.pedidos.total, 1, 'la cifra sí la ve');
  assert.deepEqual(d.pedidos.lista, [], 'los nombres y WhatsApp no viajan');
  assert.equal(d.puede_atender, false);
  const id = (await db.query('SELECT id FROM sitio.pedidos_contacto')).rows[0].id;
  await assert.rejects(r(db, 'public.sitio_atender_pedido($1, true)', [id], ID_ANA), /no permite/);
  await assert.rejects(r(db, 'public.sitio_equipo()', [], ID_ANA), /no permite/);
  await assert.rejects(r(db, 'public.sitio_configuracion()', [], ID_ANA), /no permite/);
  // Las funciones viejas, sin filtro por rol, ya no se pueden llamar desde fuera.
  await assert.rejects(r(db, `public.sitio_resumen('dia')`, [], ID_ANA), /permission denied/);
  await assert.rejects(r(db, 'public.sitio_marcar_pedido($1, true)', [id], ID_ANA), /permission denied/);
});

test('líder: ve pedidos, atiende y ve el equipo, pero no invita, ni ve el historial, ni configura', async () => {
  const db = await equipoDePrueba();
  const d = await r(db, `public.sitio_panel('dia')`, [], ID_LUIS);
  assert.equal(d.pedidos.lista[0].nombre, 'Rosa');
  const id = d.pedidos.lista[0].id;
  assert.equal((await r(db, 'public.sitio_atender_pedido($1, true)', [id], ID_LUIS)).atendido_por, 'luis@coddvisor.com');
  const e = await r(db, 'public.sitio_equipo()', [], ID_LUIS);
  assert.equal(e.puede_administrar, false);
  assert.deepEqual(e.historial, []);
  assert.deepEqual(e.invitaciones, []);
  assert.equal(e.personas.length, 3);
  await assert.rejects(r(db, `public.sitio_equipo_invitar('x@y.com', 'X', 'integrante')`, [], ID_LUIS), /no permite/);
  await assert.rejects(r(db, `public.sitio_equipo_cambiar_rol('ana@coddvisor.com', 'lider')`, [], ID_LUIS), /no permite/);
  await assert.rejects(r(db, 'public.sitio_configuracion()', [], ID_LUIS), /no permite/);
});

test('invitación: enlace de un solo uso; el servidor crea la cuenta y la acepta; queda con su rol', async () => {
  const db = await equipoDePrueba();
  const inv = await r(db, `public.sitio_equipo_invitar(' Maria@Coddvisor.com ', 'María', 'lider')`);
  assert.equal(inv.tipo, 'invitar');
  assert.equal(inv.correo, 'maria@coddvisor.com');
  assert.match(inv.enlace, /^[A-Za-z0-9_-]{30,}$/);
  // En la base no queda el enlace, solo su huella.
  assert.equal((await db.query('SELECT count(*)::int AS n FROM sitio.invitaciones WHERE huella = $1', [inv.enlace])).rows[0].n, 0);

  assert.deepEqual(await anon(db, 'public.sitio_invitacion_ver($1)', [inv.enlace]),
    { estado: 'vigente', tipo: 'invitar', correo: 'maria@coddvisor.com', nombre: 'María', rol: 'Líder' });
  assert.deepEqual(await anon(db, `public.sitio_invitacion_ver('inventado-inventado-123')`), { estado: 'no_sirve' });
  // Solo el servidor (llave secreta) ve la cuenta y acepta.
  await assert.rejects(anon(db, 'public.sitio_invitacion_aceptar($1)', [inv.enlace]), /permission denied/);
  await assert.rejects(r(db, 'public.sitio_invitacion_cuenta($1)', [inv.enlace]), /permission denied/);
  assert.equal((await servidor(db, 'public.sitio_invitacion_cuenta($1)', [inv.enlace])).usuario_id, null);

  // El servidor crea la cuenta en Supabase Auth y después acepta.
  const ID_MARIA = '55555555-5555-4555-8555-555555555555';
  await db.query(`INSERT INTO auth.users (id, email, email_confirmed_at) VALUES ($1, 'maria@coddvisor.com', now())`, [ID_MARIA]);
  assert.deepEqual(await servidor(db, 'public.sitio_invitacion_aceptar($1)', [inv.enlace]), { ok: true, correo: 'maria@coddvisor.com', tipo: 'invitar' });
  assert.equal((await r(db, 'public.sitio_estado_ingreso()', [], ID_MARIA)).rol, 'lider');
  assert.deepEqual(await anon(db, 'public.sitio_invitacion_ver($1)', [inv.enlace]), { estado: 'usada' });
  await assert.rejects(servidor(db, 'public.sitio_invitacion_aceptar($1)', [inv.enlace]), /ya no sirve/);
  const hist = (await r(db, 'public.sitio_equipo()')).historial.map((h) => h.accion);
  assert.deepEqual(hist.slice(0, 2), ['aceptar_invitacion', 'invitar']);
});

test('invitación: una nueva anula la anterior; vencida no sirve; a quien ya tiene cuenta se le da acceso al momento', async () => {
  const db = await equipoDePrueba();
  const a = await r(db, `public.sitio_equipo_invitar('pepe@coddvisor.com', 'Pepe', 'integrante')`);
  const b = await r(db, `public.sitio_equipo_invitar('pepe@coddvisor.com', 'Pepe', 'integrante')`);
  assert.deepEqual(await anon(db, 'public.sitio_invitacion_ver($1)', [a.enlace]), { estado: 'no_sirve' });
  assert.equal((await anon(db, 'public.sitio_invitacion_ver($1)', [b.enlace])).estado, 'vigente');
  await db.exec(`UPDATE sitio.invitaciones SET creada_en = now() - interval '9 days', vence_en = now() - interval '2 days' WHERE anulada_en IS NULL`);
  assert.deepEqual(await anon(db, 'public.sitio_invitacion_ver($1)', [b.enlace]), { estado: 'vencida' });

  await assert.rejects(r(db, `public.sitio_equipo_invitar('ana@coddvisor.com', 'Ana', 'lider')`), /ya tiene acceso/);
  await db.query(`INSERT INTO auth.users (id, email, email_confirmed_at) VALUES (gen_random_uuid(), 'externa@coddvisor.com', now())`);
  assert.deepEqual(await r(db, `public.sitio_equipo_invitar('externa@coddvisor.com', 'Externa', 'integrante')`),
    { ya_tiene_cuenta: true, correo: 'externa@coddvisor.com' });
  await assert.rejects(r(db, `public.sitio_equipo_invitar('x@y.com', 'X', 'dueño')`), /Elija un rol/);
});

test('administrador: cambia roles (no el suyo), quita y devuelve el acceso, restablece contraseñas', async () => {
  const db = await equipoDePrueba();
  let e = await r(db, `public.sitio_equipo_cambiar_rol('ana@coddvisor.com', 'lider')`);
  assert.equal(e.personas.find((p) => p.correo === 'ana@coddvisor.com').rol, 'lider');
  await assert.rejects(r(db, `public.sitio_equipo_cambiar_rol('soporte@coddvisor.com', 'integrante')`), /propio rol/);

  await r(db, `public.sitio_equipo_quitar_acceso('ana@coddvisor.com')`);
  await assert.rejects(r(db, `public.sitio_panel('dia')`, [], ID_ANA), /no permite/);
  e = await r(db, `public.sitio_equipo_devolver_acceso('ana@coddvisor.com')`);
  assert.equal((await r(db, 'public.sitio_estado_ingreso()', [], ID_ANA)).rol, 'lider', 'vuelve con el rol que tenía');

  const rest = await r(db, `public.sitio_equipo_restablecer('ana@coddvisor.com')`);
  assert.equal(rest.tipo, 'restablecer');
  assert.equal((await servidor(db, 'public.sitio_invitacion_cuenta($1)', [rest.enlace])).usuario_id, ID_ANA);
  await servidor(db, 'public.sitio_invitacion_aceptar($1)', [rest.enlace]);
  assert.equal((await r(db, 'public.sitio_estado_ingreso()', [], ID_ANA)).rol, 'lider', 'restablecer no cambia el rol');
});

test('Configuración: qué ve cada rol se cambia sin tocar el programa; el administrador no pierde lo esencial', async () => {
  const db = await equipoDePrueba();
  const c = await r(db, 'public.sitio_configuracion()');
  assert.deepEqual(c.roles.map((x) => x.codigo), ['integrante', 'lider', 'administrador']);
  assert.equal(c.permisos.length, 9, 'los seis del 24-nov, responder_preguntas, anotar (fase 1) y atender_reclamos');

  await r(db, `public.sitio_configurar_permiso('integrante', 'ver_pedidos', true)`);
  assert.equal((await r(db, `public.sitio_panel('dia')`, [], ID_ANA)).pedidos.lista.length, 1);
  await r(db, `public.sitio_configurar_permiso('integrante', 'ver_pedidos', false)`);
  assert.equal((await r(db, `public.sitio_panel('dia')`, [], ID_ANA)).pedidos.lista.length, 0);

  await assert.rejects(r(db, `public.sitio_configurar_permiso('administrador', 'configurar', false)`), /siempre conserva/);
  await assert.rejects(r(db, `public.sitio_configurar_ajuste('zona_horaria', 'Lima/Peru')`), /no existe/);
  const z = await r(db, `public.sitio_configurar_ajuste('zona_horaria', 'America/Bogota')`);
  assert.equal(z.ajustes.find((a) => a.clave === 'zona_horaria').valor, 'America/Bogota');
  await assert.rejects(r(db, `public.sitio_configurar_ajuste('correo_remitente', 'x')`), /no se cambia/);
  const hist = (await r(db, 'public.sitio_equipo()')).historial.map((h) => h.accion);
  assert.deepEqual(hist.slice(0, 3), ['cambiar_ajuste', 'cambiar_permiso', 'cambiar_permiso']);
});

test('administrador: cambia el nombre de una persona (también el suyo) y queda en el historial', async () => {
  const db = await equipoDePrueba();
  let e = await r(db, `public.sitio_equipo_cambiar_nombre('ana@coddvisor.com', '  Ana María Quispe  ')`);
  assert.equal(e.personas.find((p) => p.correo === 'ana@coddvisor.com').nombre, 'Ana María Quispe', 'se guarda sin espacios sobrantes');
  assert.equal(e.personas.find((p) => p.correo === 'ana@coddvisor.com').rol, 'integrante', 'el rol no cambia');
  assert.equal(e.historial[0].accion, 'cambiar_nombre');
  assert.equal(e.historial[0].detalle, 'Ana → Ana María Quispe');
  assert.equal((await r(db, 'public.sitio_estado_ingreso()', [], ID_ANA)).rol, 'integrante', 'sigue entrando igual');

  // El suyo sí se puede (el nombre no da permisos); el mismo nombre no deja rastro.
  e = await r(db, `public.sitio_equipo_cambiar_nombre('SOPORTE@coddvisor.com', 'Equipo Coddvisor')`);
  assert.equal(e.personas.find((p) => p.correo === 'soporte@coddvisor.com').nombre, 'Equipo Coddvisor');
  const n = e.historial.length;
  e = await r(db, `public.sitio_equipo_cambiar_nombre('soporte@coddvisor.com', 'Equipo Coddvisor')`);
  assert.equal(e.historial.length, n);

  await assert.rejects(r(db, `public.sitio_equipo_cambiar_nombre('ana@coddvisor.com', '   ')`), /Escriba el nombre/);
  await assert.rejects(r(db, `public.sitio_equipo_cambiar_nombre('ana@coddvisor.com', $1)`, ['x'.repeat(81)]), /Escriba el nombre/);
  await assert.rejects(r(db, `public.sitio_equipo_cambiar_nombre('nadie@coddvisor.com', 'Nadie')`), /no está en el equipo/);
  // Quien no administra no puede, ni siquiera con el suyo.
  await assert.rejects(r(db, `public.sitio_equipo_cambiar_nombre('ana@coddvisor.com', 'Otra')`, [], ID_LUIS), /no permite/);
  await assert.rejects(r(db, `public.sitio_equipo_cambiar_nombre('ana@coddvisor.com', 'Otra')`, [], ID_ANA), /no permite/);
  await assert.rejects(anon(db, `public.sitio_equipo_cambiar_nombre('ana@coddvisor.com', 'Otra')`), /permission denied/);
});

test('la pestaña Equipo se lee por páginas: el tamaño es un ajuste y una página que no existe se corrige', async () => {
  const db = await equipoDePrueba();
  // De fábrica: 10, 10 y 20 por página.
  let e = await r(db, 'public.sitio_equipo_pagina(1, 1, 1)');
  assert.deepEqual(e.paginas.personas, { total: 3, pagina: 1, por_pagina: 10 });
  assert.equal(e.paginas.invitaciones.por_pagina, 10);
  assert.equal(e.paginas.historial.por_pagina, 20);

  // Con páginas de 2: tres personas = 2 y 1; la página 9 se corrige a la última.
  await db.exec(`UPDATE sitio.ajustes SET valor = '2' WHERE clave IN ('equipo_por_pagina', 'invitaciones_por_pagina', 'historial_por_pagina')`);
  e = await r(db, 'public.sitio_equipo_pagina(1, 1, 1)');
  assert.equal(e.personas.length, 2);
  const primera = e.personas.map((p) => p.correo);
  e = await r(db, 'public.sitio_equipo_pagina(2, 1, 1)');
  assert.equal(e.personas.length, 1);
  assert.ok(!primera.includes(e.personas[0].correo), 'la segunda página trae a quien faltaba, sin repetir');
  e = await r(db, 'public.sitio_equipo_pagina(9, 1, 1)');
  assert.equal(e.paginas.personas.pagina, 2);
  assert.equal(e.personas.length, 1);
  e = await r(db, 'public.sitio_equipo_pagina(0, NULL, -4)');
  assert.deepEqual([e.paginas.personas.pagina, e.paginas.invitaciones.pagina, e.paginas.historial.pagina], [1, 1, 1]);

  // Invitaciones: tres sin aceptar = 2 y 1. El historial recorre todo, sin cortarse.
  for (const c of ['a@x.com', 'b@x.com', 'c@x.com']) await r(db, `public.sitio_equipo_invitar('${c}', 'Persona', 'integrante')`);
  e = await r(db, 'public.sitio_equipo_pagina(1, 1, 1)');
  assert.equal(e.paginas.invitaciones.total, 3);
  assert.equal(e.invitaciones.length, 2);
  assert.equal((await r(db, 'public.sitio_equipo_pagina(1, 2, 1)')).invitaciones.length, 1);
  const total = e.paginas.historial.total;
  assert.equal(total, 3, 'tres invitaciones, tres cambios');
  assert.equal((await r(db, 'public.sitio_equipo_pagina(1, 1, 2)')).historial.length, 1);
  assert.equal((await r(db, 'public.sitio_equipo_pagina(1, 1, 1)')).historial[0].correo, 'c@x.com', 'lo más nuevo primero');

  // sitio_equipo() (lo que devuelven los cambios) es la primera página, no todo.
  assert.equal((await r(db, 'public.sitio_equipo()')).personas.length, 2);

  // Quien solo ve el equipo: sin invitaciones ni historial, y sin contar a los archivados.
  await r(db, `public.sitio_equipo_quitar_acceso('ana@coddvisor.com')`);
  e = await r(db, 'public.sitio_equipo_pagina(1, 1, 1)', [], ID_LUIS);
  assert.equal(e.paginas.personas.total, 2, 'Ana ya no aparece para quien no administra');
  assert.deepEqual([e.invitaciones, e.historial, e.paginas.invitaciones.total, e.paginas.historial.total], [[], [], 0, 0]);
  await assert.rejects(r(db, 'public.sitio_equipo_pagina(1, 1, 1)', [], ID_ANA), /no permite/);

  // El tamaño se cambia desde Configuración, dentro de su rango.
  const cf = await r(db, `public.sitio_configuracion()`);
  assert.ok(['equipo_por_pagina', 'invitaciones_por_pagina', 'historial_por_pagina'].every((k) => cf.ajustes.some((a) => a.clave === k)));
  await r(db, `public.sitio_configurar_ajuste('historial_por_pagina', '50')`);
  await assert.rejects(r(db, `public.sitio_configurar_ajuste('historial_por_pagina', '0')`), /entre 1 y 100/);
  await assert.rejects(r(db, `public.sitio_configurar_ajuste('equipo_por_pagina', '101')`), /entre 1 y 100/);
});
