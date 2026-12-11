declare module 'sql.js' {
  export type SqlValue = string | number | Uint8Array | null

  export interface QueryExecResult {
    columns: string[]
    values: SqlValue[][]
  }

  export interface SqlJsDatabase {
    exec(sql: string): QueryExecResult[]
    run(sql: string): void
    close(): void
    getRowsModified(): number
  }

  export interface SqlJsStatic {
    Database: new (data?: Uint8Array) => SqlJsDatabase
  }

  export default function initSqlJs(config?: {
    locateFile?: (file: string) => string
  }): Promise<SqlJsStatic>
}
