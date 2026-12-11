declare module 'sql-formatter' {
  export type SqlLanguage =
    | 'sql'
    | 'mysql'
    | 'mariadb'
    | 'postgresql'
    | 'sqlite'
    | 'transactsql'
    | 'plsql'
    | 'bigquery'
    | 'snowflake'
    | 'spark'
    | 'redshift'
    | 'trino'
    | 'hive'
    | 'db2'
    | 'db2i'
    | 'duckdb'
    | 'clickhouse'
    | 'tidb'
    | 'n1ql'
    | 'singlestoredb'

  export interface FormatOptions {
    language?: SqlLanguage
    tabWidth?: number
    useTabs?: boolean
    keywordCase?: 'upper' | 'lower' | 'preserve'
    indentStyle?: 'standard' | 'tabularLeft' | 'tabularRight'
    logicalOperatorNewline?: 'before' | 'after'
    expressionWidth?: number
    linesBetweenQueries?: number
    denseOperators?: boolean
    newlineBeforeSemicolon?: boolean
    params?: unknown
    paramTypes?: unknown
  }

  export function format(query: string, options?: FormatOptions): string
  export function formatDialect(
    query: string,
    options?: FormatOptions,
    dialect?: unknown
  ): string
}
