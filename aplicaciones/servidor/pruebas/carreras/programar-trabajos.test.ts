// El reloj de los trabajos (R9, T16; plan de R9, decisiones 4 y 12), en la
// imagen de Supabase: el guion de plataforma prende pg_cron y pg_net, guarda
// en Vault la dirección y el secreto de la función trabajos y deja ocho
// tareas con su hora: encolar los seis trabajos que la declaran
// (trabajosDeTalento), despertar la función cada minuto solo si hay
// pendientes, y limpiar cada semana el registro del reloj. Corre con el
// «postgres» de Supabase, que no es superusuario. Repetido, no duplica nada.
//
// La hora de cada tarea la pone pg_cron; aquí se corre el comando de cada
// una, sin esperar su hora. Por eso el reloj de esta base no lanza nada solo:
// si el minuto cambiaba con algo pendiente, su pedido llegaba en medio de la
// prueba siguiente, que fallaba según el segundo en que corría.
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { CLAVE_DE_ANONIMIZAR } from "@coddvisor/empleo/servidor";
import type postgres from "postgres";
import { Network, type StartedNetwork, TestContainers } from "testcontainers";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { programarTrabajos, TAREAS_DEL_RELOJ } from "../../src/programar-trabajos.ts";
import { ENCABEZADO_DE_TRABAJOS, programadosDeTalento } from "../../src/trabajos.ts";
import { entornoDePrueba } from "../apoyo.ts";
import { type BaseDeSupabase, baseDeSupabase, conectar } from "./supabase.ts";

const SECRETO = `secreto-de-trabajos-de-prueba-${crypto.randomUUID()}`;
const REGION = "sa-east-1";

let red: StartedNetwork;
let b: BaseDeSupabase;
/** El «postgres» de Supabase: el dueño de la base, que corre el guion. */
let postgresDeSupabase: postgres.Sql;
let funcion: Server;
let funcionUrl: string;
const recibidos: { metodo: string; encabezados: IncomingHttpHeaders }[] = [];

beforeAll(async () => {
  funcion = createServer((pedido, respuesta) => {
    recibidos.push({ metodo: pedido.method ?? "", encabezados: pedido.headers });
    respuesta.writeHead(200, { "content-type": "application/json" }).end("{}");
  });
  await new Promise<void>((r) => funcion.listen(0, r));
  const puerto = (funcion.address() as AddressInfo).port;
  await TestContainers.exposeHostPorts(puerto);
  funcionUrl = `http://host.testcontainers.internal:${puerto}/functions/v1/trabajos`;
  red = await new Network().start();
  b = await baseDeSupabase(entornoDePrueba(), red);
  postgresDeSupabase = await conectar(`postgres://postgres:postgres@${b.base}`);
  await b.dueno.unsafe("alter system set cron.launch_active_jobs = off");
  await b.dueno.unsafe("select pg_reload_conf()");
}, 300_000);

afterAll(async () => {
  await postgresDeSupabase?.end();
  await b?.dueno.end();
  await b?.contenedor.stop();
  await red?.stop();
  await new Promise((r) => funcion?.close(r));
});

const programar = (secreto = SECRETO) =>
  programarTrabajos(postgresDeSupabase, {
    funcion: funcionUrl,
    secreto,
    region: REGION,
    programados: programadosDeTalento(),
  });

const tareas = () =>
  b.dueno.unsafe<{ jobname: string; schedule: string }[]>(
    "select jobname, schedule from cron.job where active order by jobname",
  );

/** Corre el comando de una tarea como lo correría pg_cron: con su usuario. */
async function correrTarea(nombre: string) {
  const [t] = await b.dueno.unsafe<{ command: string; username: string }[]>(
    "select command, username from cron.job where jobname = $1",
    [nombre],
  );
  expect(t?.username).toBe("postgres");
  await postgresDeSupabase.unsafe(t?.command ?? "");
}

const enLaCola = async (nombre: string) =>
  (
    await b.dueno.unsafe<{ n: number }[]>(
      "select count(*)::int as n from pgmq.q_trabajos where message ->> 'nombre' = $1",
      [nombre],
    )
  )[0]?.n;

/** Espera a que pg_net haga sus pedidos (es asíncrono). */
async function esperarPedidos(cuantos: number, ms = 10_000) {
  const hasta = Date.now() + ms;
  while (recibidos.length < cuantos && Date.now() < hasta)
    await new Promise((r) => setTimeout(r, 200));
}

describe("RF-TAL-04, RF-TAL-20: el guion del reloj de los trabajos", () => {
  it("RF-TAL-04, RF-TAL-20, RF-TAL-52, RF-TAL-55, RF-TAL-65: deja ocho tareas con su hora, y repetido no duplica nada", async () => {
    await programar();
    await programar(`${SECRETO}-otro`);
    await programar();
    expect(await tareas()).toEqual([
      { jobname: TAREAS_DEL_RELOJ.anonimizar_vencidos, schedule: "30 * * * *" },
      { jobname: TAREAS_DEL_RELOJ.cuidar_el_equipo, schedule: "45 * * * *" },
      { jobname: TAREAS_DEL_RELOJ.despertar, schedule: "* * * * *" },
      { jobname: TAREAS_DEL_RELOJ.enviar_correos, schedule: "* * * * *" },
      { jobname: TAREAS_DEL_RELOJ.limpiar_codigos, schedule: "15 * * * *" },
      { jobname: TAREAS_DEL_RELOJ.limpiar, schedule: expect.stringMatching(/^\d+ \d+ \* \* \d$/) },
      { jobname: TAREAS_DEL_RELOJ.medir_respuestas, schedule: "15 8 * * *" },
      { jobname: TAREAS_DEL_RELOJ.planear_revision_de_ruc, schedule: "0 * * * *" },
    ]);
    const secretos = await b.dueno.unsafe<{ name: string; n: number }[]>(
      "select name, count(*)::int as n from vault.decrypted_secrets where name like 'trabajos_%' group by name order by name",
    );
    expect(secretos).toEqual([
      { name: "trabajos_funcion", n: 1 },
      { name: "trabajos_secreto", n: 1 },
    ]);
  });

  it("RF-TAL-04: la tarea de un trabajo lo encola con su clave: dos veces seguidas dejan uno", async () => {
    await correrTarea(TAREAS_DEL_RELOJ.planear_revision_de_ruc);
    await correrTarea(TAREAS_DEL_RELOJ.planear_revision_de_ruc);
    expect(await enLaCola("planear_revision_de_ruc")).toBe(1);
    await correrTarea(TAREAS_DEL_RELOJ.anonimizar_vencidos);
    const [m] = await b.dueno.unsafe<{ clave: string }[]>(
      "select message ->> 'clave' as clave from pgmq.q_trabajos where message ->> 'nombre' = 'anonimizar_vencidos'",
    );
    expect(m?.clave).toBe(CLAVE_DE_ANONIMIZAR);
    await b.dueno.unsafe("select pgmq.purge_queue('trabajos')");
  });

  it("RF-TAL-52: los correos se encolan solo si hay alguno por mandar, y dos minutos seguidos dejan uno", async () => {
    await correrTarea(TAREAS_DEL_RELOJ.enviar_correos);
    expect(await enLaCola("enviar_correos")).toBe(0);
    // Una invitación que espera, con su correo en la bandeja.
    const [invitacion, cuenta] = [crypto.randomUUID(), crypto.randomUUID()];
    const [correo, quien] = [`${invitacion}@example.com`, `${cuenta}@example.com`];
    await b.dueno.begin(async (t) => {
      await t`insert into control.alta_permitida (id, correo, vigente_desde) values (gen_random_uuid(), ${quien}, now() - interval '1 minute')`;
      await t`insert into control.cuenta (id, nombre, correo, tiene_correo_verificado) values (${cuenta}, 'Quien invita', ${quien}, true)`;
      await t`insert into control.invitacion_al_equipo (id, sistema, correo, nombre, rol_del_equipo, huella_del_enlace, vence_en, invitada_por)
        values (${invitacion}, 'talento', ${correo}, 'Lucía', 'revisor', repeat('a', 64), now() + interval '7 days', ${cuenta})`;
      await t`insert into control.envio_de_correo (id, motivo, invitacion_id, numero_de_envio)
        values (gen_random_uuid(), 'invitacion_al_equipo', ${invitacion}, 1)`;
    });
    await correrTarea(TAREAS_DEL_RELOJ.enviar_correos);
    await correrTarea(TAREAS_DEL_RELOJ.enviar_correos);
    expect(await enLaCola("enviar_correos")).toBe(1);
    await b.dueno.unsafe("select pgmq.purge_queue('trabajos')");
    // Ya mandado, o esperando su próximo intento, no despierta a nadie.
    await b.dueno`update control.envio_de_correo set proximo_intento_en = now() + interval '1 hour' where invitacion_id = ${invitacion}`;
    await correrTarea(TAREAS_DEL_RELOJ.enviar_correos);
    expect(await enLaCola("enviar_correos")).toBe(0);
  });

  it("RF-TAL-04, RF-TAL-20: sin pendientes no despierta la función", async () => {
    recibidos.length = 0;
    await correrTarea(TAREAS_DEL_RELOJ.despertar);
    await esperarPedidos(1, 3_000);
    expect(recibidos).toEqual([]);
  });

  // La cabecera x-region lleva la región de los datos. RNF-PRI-04 se acredita
  // con su constancia, no con esta prueba (arquitectura/requerimientos/LEEME.md).
  it("RF-TAL-04, RF-TAL-20: con pendientes, despierta la función con su secreto y x-region", async () => {
    recibidos.length = 0;
    await b.dueno.begin(async (tx) => {
      await tx.unsafe("set local role coddvisor_trabajos");
      await tx.unsafe("select cola.encolar('revisar_ruc', $1::jsonb, null)", [
        tx.json({ negocio: crypto.randomUUID() }),
      ]);
    });
    await correrTarea(TAREAS_DEL_RELOJ.despertar);
    await esperarPedidos(1);
    expect(recibidos).toHaveLength(1);
    expect(recibidos[0]?.metodo).toBe("POST");
    expect(recibidos[0]?.encabezados[ENCABEZADO_DE_TRABAJOS]).toBe(SECRETO);
    expect(recibidos[0]?.encabezados["x-region"]).toBe(REGION);
    await b.dueno.unsafe("select pgmq.purge_queue('trabajos')");
  });

  it("RF-TAL-20: la limpieza borra solo el registro del reloj de más de una semana", async () => {
    const [t] = await b.dueno.unsafe<{ command: string }[]>(
      "select command from cron.job where jobname = $1",
      [TAREAS_DEL_RELOJ.limpiar],
    );
    expect(t?.command).toMatch(/delete from cron\.job_run_details/i);
    expect(t?.command).toMatch(/7 days|7 días|interval '7/i);
    await correrTarea(TAREAS_DEL_RELOJ.limpiar);
  });
});
