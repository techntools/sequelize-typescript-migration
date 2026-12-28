export interface Json {
  [key: string]: any;
}

export interface MigrationState {
  revision: number;
  version?: number;
  tables: Json;
}

export interface SequelizeMigrations {
  name: string;
  date: Date;
}

export interface SequelizeMigrationsMeta {
  revision: number;
  name: string;
  state: MigrationState;
  date: Date;
}

export interface ReverseModelsOptions {
  useSnakeCase?: boolean;
}

export interface MigrationOptions extends ReverseModelsOptions {
  /**
   * directory where migration file saved. We recommend that you specify this
   * path to sequelize migration path.
   */
  outDir?: string;

  /**
   * if true, it doesn't generate files but just prints result action.
   */
  preview?: boolean;

  /**
   * migration file name, default is "noname"
   */
  migrationName?: string;

  /**
   * comment of migration.
   */
  comment?: string;

  debug?: boolean;
  verbose?: boolean;
}

export interface MigrationAction {
  actionType:
    | "addColumn"
    | "addIndex"
    | "changeColumn"
    | "createTable"
    | "dropTable"
    | "removeColumn"
    | "removeIndex";
  tableName: string;
  attributes?: any;
  attributeName?: any;
  options?: any;
  columnName?: any;
  fields?: any[];
  depends: string[];
}
