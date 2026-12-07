// Lo que empleo necesita de afuera y no importa: la consulta del RUC la da el
// paquete del país, y la conecta el servidor (dependency-cruiser lo revisa).

export type SituacionDelIdentificador = "activo_y_habido" | "no_habido" | "de_baja" | "no_existe";

export interface ConsultaDeIdentificadorTributario {
  /** La situación del identificador, o null si la consulta no respondió. */
  consultar(
    identificador: string,
  ): Promise<{ situacion: SituacionDelIdentificador; personaNatural: boolean } | null>;
}

/** Cada país del negocio, con su consulta. Un país sin consulta no publica. */
export type ConsultasPorPais = Readonly<Record<string, ConsultaDeIdentificadorTributario>>;
