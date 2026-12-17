/** Hace una consulta y devuelve sus filas. La usan el verificador y sus revisiones. */
export type Consultar = <T>(sql: string) => Promise<T[]>;
