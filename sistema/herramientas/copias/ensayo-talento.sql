-- Gente inventada para el ensayo de la copia de Talento. Nunca para una base
-- real. Una base sin cuentas ni avisos se restauraba siempre, y por eso el ensayo
-- no veía que una con una sola cuenta no se restauraba.
--
-- Deja lo que frenaba o cambiaba la restauración:
--   - cuatro cuentas: la dueña de un negocio, quien revisa, una persona cuya alta
--     venció después de entrar y otra que pidió que la olviden;
--   - el negocio con su local, y su aviso revisado y publicado, con su dirección;
--   - una postulación respondida.
--
-- Pasa por las puertas que usa el servidor, así los disparadores de verdad hacen
-- su parte. Lo corre el administrador de la base del ensayo
-- (.github/workflows/copias-de-respaldo.yml), una sola vez.
begin;
do $$
declare
  -- Un RUC de prueba, de nadie (paquetes/paises/pe/consulta.ts).
  c_ruc constant text := '20600000013';
  c_llave constant text := 'llave-del-ensayo-que-no-protege-nada';
  v_duena uuid := gen_random_uuid();
  v_revisora uuid := gen_random_uuid();
  v_persona uuid := gen_random_uuid();
  v_olvidada uuid := gen_random_uuid();
  v_cuenta uuid;
  v_sesion uuid := gen_random_uuid();
  v_negocio uuid;
  v_local uuid;
  v_aviso uuid := gen_random_uuid();
  v_opcion record;
  v_consentimiento integer;
  v_postulacion uuid;
begin
  foreach v_cuenta in array array[v_duena, v_revisora, v_persona, v_olvidada] loop
    insert into control.alta_permitida (id, correo, vigente_desde)
      values (gen_random_uuid(), 'ensayo-' || v_cuenta || '@example.com', now() - interval '1 day');
    insert into control.cuenta (id, nombre, correo, tiene_correo_verificado)
      values (v_cuenta, 'Persona del Ensayo', 'ensayo-' || v_cuenta || '@example.com', true);
  end loop;

  -- El negocio y su aviso.
  perform nucleo.firmar_contexto(null, v_duena);
  v_negocio := identidad.abrir_negocio(gen_random_uuid(), 'Negocio del ensayo', c_ruc, 'PE',
    'Local del ensayo', 'Calle Inventada 1', 'Lima', '150101', 'America/Lima');
  perform nucleo.firmar_contexto(v_negocio, v_duena);
  select e.id into strict v_local from nucleo.establecimiento e where e.tenant_id = v_negocio;
  perform empleo.anotar_verificacion(c_ruc, 'activo_y_habido', false, 'ensayo', now());
  perform empleo.guardar_aviso(gen_random_uuid(), v_aviso, v_local, 'cocina', 'Ayudante de cocina', 'Tareas', false,
    '[{"sueldo":"1500.00","unidad":"mes","horasPorSemana":48,"diasPorSemana":6,"personas":1}]', null);

  -- El primer aviso de un negocio espera a que el equipo lo revise.
  if empleo.publicar_aviso(gen_random_uuid(), v_aviso, 'borrador') = 'en_revision' then
    perform nucleo.firmar_contexto(null, null);
    -- El de una empresa espera además a que la carga del padrón mire su razón social.
    perform empleo.padron_anotar_razones_sociales('PE', array[c_ruc], array['EMPRESA INVENTADA S.A.C.']);
    insert into control.equipo_coddvisor (id, cuenta_id, rol_del_equipo, vigente_desde, sistema, origen)
      values (gen_random_uuid(), v_revisora, 'revisor', now() - interval '1 hour', 'talento', 'piso');
    -- El equipo entra con Google: otra sesión no abre su panel (RF-TAL-55).
    insert into control.sesion (id, cuenta_id, token_resumido, vence_en, entro_con)
      values (v_sesion, v_revisora, encode(sha256(v_sesion::text::bytea), 'hex'), now() + interval '1 hour', 'google');
    insert into control.segundo_paso_dado (id, cuenta_id, sesion_id, vence_en)
      values (gen_random_uuid(), v_revisora, v_sesion, now() + interval '1 hour');
    perform portero.poner_llave(encode(sha256(c_llave::bytea), 'hex'));
    if not portero.abrir_equipo(c_llave, v_revisora, v_sesion) then
      raise exception 'El ensayo no pudo entrar como el equipo';
    end if;
    perform empleo.resolver_revision(r.id, true, null)
      from control.revision_del_equipo r where r.aviso_id = v_aviso and r.situacion = 'pendiente';
  end if;

  -- Dos personas postulan. El negocio le responde a una; la otra pide que la olviden.
  select o.id, p.numero_de_version into strict v_opcion
    from empleo.opcion_publicada o join empleo.aviso_publicado p on p.id = o.aviso_publicado_id
    where p.id = v_aviso;
  select max(numero) into v_consentimiento from empleo.consentimiento_version where vigente_desde <= now();
  foreach v_cuenta in array array[v_olvidada, v_persona] loop
    perform nucleo.firmar_contexto(null, v_cuenta);
    perform empleo.guardar_perfil(gen_random_uuid(), '{"nombre":"Persona del Ensayo","fechaNacimiento":"1995-04-10","distrito":"Lima","celular":"987654321","presentacion":"Texto inventado","oficios":["cocina"],"experiencia":"Dos años"}', null);
    v_postulacion := empleo.postular(gen_random_uuid(), v_opcion.id, v_opcion.numero_de_version, v_consentimiento);
  end loop;
  perform nucleo.firmar_contexto(v_negocio, v_duena);
  perform empleo.responder(gen_random_uuid(), l.id, 'esta_vez_no', 'otra_persona', l.version)
    from empleo.leer_postulaciones(gen_random_uuid(), array[v_postulacion]) l;
  perform nucleo.firmar_contexto(null, v_olvidada);
  perform empleo.olvidar_persona(gen_random_uuid());
  perform nucleo.firmar_contexto(null, null);

  -- El alta de quien ya entró vence: su cuenta sigue, y la copia la trae.
  update control.alta_permitida set vigente_hasta = now() where correo = 'ensayo-' || v_persona || '@example.com';

  -- Si falta algo, el ensayo no probaría lo que dice.
  if (select count(*) from control.cuenta where id in (v_duena, v_revisora, v_persona)) <> 3
     or not exists (select 1 from control.cuenta where id = v_olvidada and estado = 'eliminado')
     or not exists (select 1 from control.alta_permitida where vigente_hasta <= now())
     or not exists (select 1 from empleo.direccion_de_aviso where id = v_aviso)
     or not exists (select 1 from empleo.postulacion where id = v_postulacion and situacion = 'esta_vez_no') then
    raise exception 'Al ensayo le falta una cuenta, la persona olvidada, el alta vencida, el aviso con su dirección o la postulación respondida';
  end if;
end
$$;
commit;
