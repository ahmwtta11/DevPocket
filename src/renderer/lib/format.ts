import type { Plugin } from 'prettier'
import type { SqlLanguage } from 'sql-formatter'
import { format as formatSql } from 'sql-formatter'
import { parse as parseToml, stringify as stringifyToml } from 'smol-toml'

export type DocumentLanguage = 'xml' | 'html' | 'css' | 'javascript' | 'yaml' | 'sql' | 'toml'

export interface DocumentFormatOptions {
  printWidth: number
  tabWidth: number
  useTabs: boolean
  semi: boolean
  singleQuote: boolean
  dialect: SqlLanguage
}

export const DEFAULT_FORMAT_OPTIONS: DocumentFormatOptions = {
  printWidth: 90,
  tabWidth: 2,
  useTabs: false,
  semi: true,
  singleQuote: true,
  dialect: 'sql'
}

const SQL_DIALECTS: Array<{ id: SqlLanguage; label: string }> = [
  { id: 'sql', label: 'Standard SQL' },
  { id: 'mysql', label: 'MySQL' },
  { id: 'mariadb', label: 'MariaDB' },
  { id: 'postgresql', label: 'PostgreSQL' },
  { id: 'sqlite', label: 'SQLite' },
  { id: 'transactsql', label: 'SQL Server (T-SQL)' },
  { id: 'plsql', label: 'Oracle PL/SQL' },
  { id: 'bigquery', label: 'BigQuery' },
  { id: 'snowflake', label: 'Snowflake' },
  { id: 'spark', label: 'Spark SQL' },
  { id: 'redshift', label: 'Redshift' },
  { id: 'trino', label: 'Trino' },
  { id: 'hive', label: 'Hive' },
  { id: 'db2', label: 'IBM Db2' },
  { id: 'duckdb', label: 'DuckDB' },
  { id: 'clickhouse', label: 'ClickHouse' }
]

export function sqlDialects(): Array<{ id: SqlLanguage; label: string }> {
  return SQL_DIALECTS
}

async function prettierFor(
  language: DocumentLanguage
): Promise<{ format: typeof import('prettier/standalone').format; plugins: Plugin[] } | null> {
  const prettier = await import('prettier/standalone')
  const plugins: Plugin[] = []

  if (language === 'xml') {
    const xml = await import('@prettier/plugin-xml')
    plugins.push(xml.default as Plugin)
    return { format: prettier.format, plugins }
  }

  if (language === 'yaml') {
    const yaml = await import('prettier/plugins/yaml')
    plugins.push(yaml as Plugin)
    return { format: prettier.format, plugins }
  }

  if (language === 'css') {
    const postcss = await import('prettier/plugins/postcss')
    plugins.push(postcss as Plugin)
    return { format: prettier.format, plugins }
  }

  if (language === 'javascript') {
    const [babel, estree] = await Promise.all([
      import('prettier/plugins/babel'),
      import('prettier/plugins/estree')
    ])
    plugins.push(babel as Plugin, estree as Plugin)
    return { format: prettier.format, plugins }
  }

  if (language === 'html') {
    const [html, babel, estree, postcss] = await Promise.all([
      import('prettier/plugins/html'),
      import('prettier/plugins/babel'),
      import('prettier/plugins/estree'),
      import('prettier/plugins/postcss')
    ])
    plugins.push(html as Plugin, babel as Plugin, estree as Plugin, postcss as Plugin)
    return { format: prettier.format, plugins }
  }

  return null
}

const PRETTIER_PARSERS: Record<'xml' | 'html' | 'css' | 'javascript' | 'yaml', string> = {
  xml: 'xml',
  html: 'html',
  css: 'css',
  javascript: 'babel',
  yaml: 'yaml'
}

export async function formatDocument(
  input: string,
  language: DocumentLanguage,
  options: DocumentFormatOptions = DEFAULT_FORMAT_OPTIONS
): Promise<string> {
  if (!input.trim()) throw new Error('Nothing to format.')

  if (language === 'sql') {
    return formatSql(input, {
      language: options.dialect,
      tabWidth: options.tabWidth,
      useTabs: options.useTabs,
      keywordCase: 'upper',
      linesBetweenQueries: 1
    })
  }

  if (language === 'toml') {
    const parsed = parseToml(input)
    return stringifyToml(parsed)
  }

  const prettier = await prettierFor(language)
  if (!prettier) throw new Error('Unsupported formatter.')

  return prettier.format(input, {
    parser: PRETTIER_PARSERS[language as keyof typeof PRETTIER_PARSERS],
    plugins: prettier.plugins,
    printWidth: options.printWidth,
    tabWidth: options.tabWidth,
    useTabs: options.useTabs,
    semi: options.semi,
    singleQuote: options.singleQuote,
    htmlWhitespaceSensitivity: 'ignore',
    embeddedLanguageFormatting: 'auto',
    endOfLine: 'lf'
  })
}
