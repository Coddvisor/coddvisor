# Las pruebas con dos conexiones

PGlite, la base en memoria de las demás pruebas, tiene una sola conexión: no
puede mostrar que una puerta espera a otra. Estas pruebas abren dos conexiones a
un Postgres de verdad, dejan una transacción abierta en la primera, lanzan otra
puerta en la segunda, comprueban que la segunda espera y miran cómo termina.
Prueban lo que la sección 15 de
[comunidad-etapa-2.md](../../../arquitectura/propuestas/comunidad-etapa-2.md)
pide y lo que dejó pendiente la etapa 1.

Corren solas en el ensayo de cada solicitud
(`.github/workflows/ensayo-en-supabase.yml`), sobre la base del runner que el
migrador acaba de dejar como la de Supabase, donde quien migra no es
superusuario.

## En esta computadora

Necesitan una base de prueba recién migrada. Escriben filas y no las borran:
nunca van contra una base real, y se niegan a correr si la dirección no es de
esta computadora.

Con el Postgres 17 de Homebrew (`/opt/homebrew/opt/postgresql@17/bin`), en una
carpeta que se tira al terminar, desde `sistema/`:

```bash
export LC_ALL=C.UTF-8 PATH="/opt/homebrew/opt/postgresql@17/bin:$PATH"
initdb -D /tmp/coddvisor-ensayo -U postgres --auth=trust --encoding=UTF8
pg_ctl -D /tmp/coddvisor-ensayo -o "-p 55433 -c unix_socket_directories='' -c listen_addresses=localhost" -w start
for f in base-de-datos/migraciones/*.sql; do psql postgresql://postgres@localhost:55433/postgres -q -v ON_ERROR_STOP=1 -f "$f" || break; done
CODDVISOR_ENSAYO_CONEXION=postgresql://postgres@localhost:55433/postgres node --test base-de-datos/ensayo/dos-conexiones.ensayo.mjs
pg_ctl -D /tmp/coddvisor-ensayo stop && rm -rf /tmp/coddvisor-ensayo
```

Sin `LC_ALL`, Postgres no arranca en una Mac («postmaster became multithreaded
during startup»).
