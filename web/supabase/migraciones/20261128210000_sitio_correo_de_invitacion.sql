-- Panel del equipo: el correo de invitación y el de contraseña nueva, con la marca del sitio.
-- Pedido del equipo (28-nov-2026): que el correo se vea como Coddvisor, no como texto suelto.
-- Los textos y el diseño salen del programa: son filas de sitio.correos (asunto, texto y HTML con
-- marcas {{así}}) que se cambian sin tocar el código. El HTML lleva los colores de colores.css
-- escritos tal cual porque los programas de correo no leen hojas de estilo; es un dato de la tabla.
-- La versión de solo texto va siempre junto al HTML, para quien no ve diseño.
-- Solo agrega una tabla y una función, y reemplaza sitio.enviar_enlace. Nada se borra.

CREATE TABLE sitio.correos (
  clave       text        PRIMARY KEY CHECK (clave ~ '^[a-z_]{1,40}$'),
  asunto      text        NOT NULL CHECK (char_length(asunto) BETWEEN 1 AND 150),
  texto       text        NOT NULL CHECK (char_length(texto) BETWEEN 1 AND 4000),
  html        text        NOT NULL CHECK (char_length(html) BETWEEN 1 AND 30000),
  explicacion text        NOT NULL CHECK (char_length(explicacion) BETWEEN 1 AND 300),
  cambiado_en timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE sitio.correos IS 'Los correos que manda la base. Las marcas {{nombre}}, {{url}}... se llenan al enviar. Se cambian con una fila, sin tocar el programa.';
COMMENT ON COLUMN sitio.correos.clave IS 'Qué correo es: invitacion o contrasena_nueva.';
COMMENT ON COLUMN sitio.correos.asunto IS 'El asunto, con marcas.';
COMMENT ON COLUMN sitio.correos.texto IS 'La versión de solo texto, para quien no ve diseño.';
COMMENT ON COLUMN sitio.correos.html IS 'La versión con diseño. Estilos dentro de cada etiqueta, como piden los programas de correo.';
COMMENT ON COLUMN sitio.correos.explicacion IS 'Cuándo sale este correo, en palabras de quien lo cambia.';
COMMENT ON COLUMN sitio.correos.cambiado_en IS 'Cuándo se cambió la fila por última vez.';
ALTER TABLE sitio.correos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON sitio.correos FROM PUBLIC, anon, authenticated;

-- Llena una plantilla: cambia cada {{clave}} por su valor. En el HTML, los valores se escapan, así
-- un nombre escrito por alguien no puede volverse código dentro del correo.
CREATE FUNCTION sitio.llenar(p_plantilla text, p_valores jsonb, p_html boolean) RETURNS text
LANGUAGE plpgsql IMMUTABLE SET search_path = '' AS $$
DECLARE
  v text := p_plantilla;
  k text;
  val text;
BEGIN
  FOR k, val IN SELECT e.key, e.value FROM jsonb_each_text(p_valores) e LOOP
    val := coalesce(val, '');
    IF p_html THEN
      val := replace(replace(replace(replace(replace(val, '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;'), '''', '&#39;');
    END IF;
    v := replace(v, '{{' || k || '}}', val);
  END LOOP;
  RETURN v;
END
$$;
COMMENT ON FUNCTION sitio.llenar(text, jsonb, boolean) IS 'Llena las marcas {{clave}} de una plantilla de correo. En HTML, escapa cada valor.';

INSERT INTO sitio.correos (clave, asunto, texto, html, explicacion) VALUES
('invitacion', 'Le invitamos al panel del equipo de Coddvisor',
$texto${{hola}}:

Le invitamos al panel del equipo de Coddvisor con el rol de {{rol}}. La invitación la envió {{quien}} ({{quien_correo}}).

Para entrar, cree su contraseña en este enlace:
{{url}}

El enlace sirve una sola vez y vence en {{plazo}}. Si vence, pida otro a quien le invitó.

Si no esperaba este correo, puede ignorarlo.$texto$,
$html$<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>Le invitamos al panel del equipo de Coddvisor</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F9FC;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F7F9FC;">Cree su contraseña para entrar al panel del equipo de Coddvisor. El enlace vence en {{plazo}}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F9FC;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #D9DFEC;border-radius:16px;overflow:hidden;">
<tr><td style="background-color:#0B1841;padding:22px 28px;">
<img src="{{sitio}}/correo/coddvisor-logotipo-fondo-oscuro.png" width="180" height="27" alt="Coddvisor" style="display:block;border:0;outline:none;color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:bold;">
</td></tr>
<tr><td style="font-size:0;line-height:0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td height="6" style="height:6px;background-color:#0B1841;"></td><td height="6" style="height:6px;background-color:#1554E0;"></td><td height="6" style="height:6px;background-color:#2CB7F5;"></td><td height="6" style="height:6px;background-color:#BFE8FC;"></td><td height="6" style="height:6px;background-color:#FFD3A1;"></td><td height="6" style="height:6px;background-color:#FF8F1F;"></td><td height="6" style="height:6px;background-color:#B05008;"></td>
</tr></table>
</td></tr>
<tr><td style="padding:32px 28px 8px;font-family:'Space Grotesk',Arial,Helvetica,sans-serif;color:#0B1841;">
<p style="margin:0 0 8px;font-family:'Space Mono',Menlo,Consolas,monospace;font-size:12px;line-height:1.4;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#1554E0;">Invitación al panel del equipo</p>
<h1 style="margin:0 0 14px;font-size:26px;line-height:1.2;font-weight:bold;color:#0B1841;">{{hola}}</h1>
<p style="margin:0 0 18px;font-size:16px;line-height:1.55;color:#3A476B;">Le invitamos al panel del equipo de Coddvisor. Ahí verá las visitas del sitio y los pedidos de contacto, según su rol.</p>
<p style="margin:0 0 24px;font-size:14px;line-height:1.4;color:#3A476B;">Su rol: <span style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#E3F5FE;color:#1554E0;font-weight:bold;">{{rol}}</span></p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#FF8F1F" style="border-radius:12px;background-color:#FF8F1F;">
<a href="{{url}}" style="display:inline-block;padding:15px 28px;font-family:'Space Grotesk',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.2;font-weight:bold;color:#0B1841;text-decoration:none;border-radius:12px;">Crear mi contraseña</a>
</td></tr></table>
<p style="margin:22px 0 0;font-size:14px;line-height:1.5;color:#3A476B;">El enlace sirve una sola vez y vence en {{plazo}}. Si vence, pida otro a quien le invitó.</p>
</td></tr>
<tr><td style="padding:22px 28px 28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid #D9DFEC;padding-top:16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#5B6785;">
Si el botón no abre, copie este enlace en su navegador:<br>
<a href="{{url}}" style="color:#1554E0;word-break:break-all;">{{url}}</a>
</td></tr></table>
</td></tr>
</table>
<p style="max-width:560px;margin:16px auto 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#5B6785;text-align:center;">La invitación la envió {{quien}} ({{quien_correo}}). Si no esperaba este correo, puede ignorarlo.<br>Coddvisor, software de gestión para mypes del Perú.</p>
</td></tr>
</table>
</body>
</html>$html$,
'Invitación al panel: sale al pulsar «Invitar» o «Reenviar invitación» en la pestaña Equipo.'),

('contrasena_nueva', 'Su enlace para crear una contraseña nueva en Coddvisor',
$texto${{hola}}:

Este es su enlace para crear una contraseña nueva para el panel del equipo de Coddvisor. Lo envió {{quien}} ({{quien_correo}}).

{{url}}

El enlace sirve una sola vez y vence en {{plazo}}.

Si usted no lo esperaba, responda este correo para avisarnos.$texto$,
$html$<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>Su enlace para crear una contraseña nueva en Coddvisor</title>
</head>
<body style="margin:0;padding:0;background-color:#F7F9FC;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#F7F9FC;">Cree una contraseña nueva para el panel del equipo de Coddvisor. El enlace vence en {{plazo}}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F7F9FC;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #D9DFEC;border-radius:16px;overflow:hidden;">
<tr><td style="background-color:#0B1841;padding:22px 28px;">
<img src="{{sitio}}/correo/coddvisor-logotipo-fondo-oscuro.png" width="180" height="27" alt="Coddvisor" style="display:block;border:0;outline:none;color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:20px;font-weight:bold;">
</td></tr>
<tr><td style="font-size:0;line-height:0;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td height="6" style="height:6px;background-color:#0B1841;"></td><td height="6" style="height:6px;background-color:#1554E0;"></td><td height="6" style="height:6px;background-color:#2CB7F5;"></td><td height="6" style="height:6px;background-color:#BFE8FC;"></td><td height="6" style="height:6px;background-color:#FFD3A1;"></td><td height="6" style="height:6px;background-color:#FF8F1F;"></td><td height="6" style="height:6px;background-color:#B05008;"></td>
</tr></table>
</td></tr>
<tr><td style="padding:32px 28px 8px;font-family:'Space Grotesk',Arial,Helvetica,sans-serif;color:#0B1841;">
<p style="margin:0 0 8px;font-family:'Space Mono',Menlo,Consolas,monospace;font-size:12px;line-height:1.4;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:#1554E0;">Contraseña nueva</p>
<h1 style="margin:0 0 14px;font-size:26px;line-height:1.2;font-weight:bold;color:#0B1841;">{{hola}}</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.55;color:#3A476B;">Este es su enlace para crear una contraseña nueva para el panel del equipo de Coddvisor.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#FF8F1F" style="border-radius:12px;background-color:#FF8F1F;">
<a href="{{url}}" style="display:inline-block;padding:15px 28px;font-family:'Space Grotesk',Arial,Helvetica,sans-serif;font-size:16px;line-height:1.2;font-weight:bold;color:#0B1841;text-decoration:none;border-radius:12px;">Crear contraseña nueva</a>
</td></tr></table>
<p style="margin:22px 0 0;font-size:14px;line-height:1.5;color:#3A476B;">El enlace sirve una sola vez y vence en {{plazo}}.</p>
</td></tr>
<tr><td style="padding:22px 28px 28px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td style="border-top:1px solid #D9DFEC;padding-top:16px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#5B6785;">
Si el botón no abre, copie este enlace en su navegador:<br>
<a href="{{url}}" style="color:#1554E0;word-break:break-all;">{{url}}</a>
</td></tr></table>
</td></tr>
</table>
<p style="max-width:560px;margin:16px auto 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#5B6785;text-align:center;">El enlace lo envió {{quien}} ({{quien_correo}}). Si usted no pidió una contraseña nueva, responda este correo para avisarnos.<br>Coddvisor, software de gestión para mypes del Perú.</p>
</td></tr>
</table>
</body>
</html>$html$,
'Contraseña nueva: sale al pulsar «Contraseña nueva» en la pestaña Equipo.')
ON CONFLICT (clave) DO NOTHING;

-- ---------------------------------------------------------------------------------------------
-- La misma de antes, pero con el correo de la tabla: texto y HTML. Devuelve si el correo salió.
CREATE OR REPLACE FUNCTION sitio.enviar_enlace(p_tipo text, p_correo text, p_nombre text, p_rol text, p_quien text, p_enlace text, p_dias integer) RETURNS boolean
LANGUAGE plpgsql VOLATILE SET search_path = '' AS $$
DECLARE
  v_clave text;
  v_sitio text := sitio.ajuste('direccion_sitio', 'https://www.coddvisor.com');
  c sitio.correos;
  v_valores jsonb;
BEGIN
  SELECT decrypted_secret INTO v_clave FROM vault.decrypted_secrets WHERE name = 'resend_api_key' LIMIT 1;
  IF v_clave IS NULL OR v_clave = '' THEN RETURN false; END IF;
  SELECT * INTO c FROM sitio.correos WHERE clave = CASE WHEN p_tipo = 'invitar' THEN 'invitacion' ELSE 'contrasena_nueva' END;
  IF c.clave IS NULL THEN RETURN false; END IF;
  v_valores := jsonb_build_object(
    'hola', 'Hola' || coalesce(', ' || nullif(btrim(p_nombre), ''), ''),
    'nombre', coalesce(nullif(btrim(p_nombre), ''), ''),
    'rol', coalesce((SELECT r.nombre FROM sitio.roles r WHERE r.codigo = p_rol), p_rol, ''),
    'quien', coalesce((SELECT nullif(btrim(x.nombre), '') FROM sitio.colaboradores x WHERE x.correo = p_quien), p_quien, 'El equipo de Coddvisor'),
    'quien_correo', coalesce(p_quien, ''),
    'url', v_sitio || '/equipo/invitacion/?e=' || p_enlace,
    'plazo', p_dias || CASE WHEN p_dias = 1 THEN ' día' ELSE ' días' END,
    'sitio', v_sitio);
  PERFORM net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_clave, 'Content-Type', 'application/json'),
    body := jsonb_strip_nulls(jsonb_build_object(
      'from', sitio.ajuste('correo_remitente', 'Coddvisor <avisos@coddvisor.com>'),
      'to', jsonb_build_array(p_correo),
      'reply_to', p_quien,
      'subject', sitio.llenar(c.asunto, v_valores, false),
      'text', sitio.llenar(c.texto, v_valores, false),
      'html', sitio.llenar(c.html, v_valores, true))));
  RETURN true;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'El correo con el enlace para % no salió: %', p_correo, SQLERRM;
  RETURN false;
END
$$;

REVOKE ALL ON FUNCTION sitio.llenar(text, jsonb, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION sitio.enviar_enlace(text, text, text, text, text, text, integer) FROM PUBLIC, anon, authenticated;
