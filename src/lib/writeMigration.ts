import * as fs from "fs";
import * as path from "path";

import beautify from "js-beautify";

import type { MigrationOptions, MigrationState } from "./types";
import removeCurrentRevisionMigrations from "./removeCurrentRevisionMigrations";
import getMigration from "./getMigration";


export default async function writeMigration(
  currentState: MigrationState,
  migration: ReturnType<typeof getMigration>,
  options: MigrationOptions
) {
  await removeCurrentRevisionMigrations(
    currentState.revision,
    options.outDir!,
    options
  );

  const name = options.migrationName || "noname";
  const comment = options.comment || "";

  let myState = JSON.stringify(currentState);
  const searchRegExp = /'/g;
  const replaceWith = "\\'";

  myState = myState.replace(searchRegExp, replaceWith);

  const versionCommands = `
  {
    fn: "createTable",
    params: [
      "SequelizeMigrationsMeta",
      {
        "revision": {
          "primaryKey": true,
          "type": Sequelize.INTEGER
        },
        "name": {
          "allowNull": false,
          "type": Sequelize.STRING
        },
        "state": {
          "allowNull": false,
          "type": Sequelize.JSON
        },
      },
      {}
    ]
  },
  {
    fn: "bulkDelete",
    params: [
      "SequelizeMigrationsMeta",
      [
        {
          revision: info.revision
        }
      ],
      {}
    ]
  },
  {
    fn: "bulkInsert",
    params: [
      "SequelizeMigrationsMeta",
      [
        {
          revision: info.revision,
          name: info.name,
          state: '${myState}'
        }
      ],
      {}
    ]
  }`;

  const versionDownCommands = `
  {
    fn: "bulkDelete",
    params: [
      "SequelizeMigrationsMeta",
      [
        {
          revision: info.revision
        }
      ],
      {}
    ]
  }
  `;

  const commands = `
  const migrationCommands = [
    /*
     * Commands to manage revision
     */
    ${versionCommands},
    /*
     * Commands to manage database changes
     */
    ${migration.commandsUp.join(",\n")}
  ];`.replace(/^\s*\n/gm, '');  // \s will match \r in windows style line-endings \r\n

  const commandsDown = `
  const rollbackCommands = [
    /*
     * Command to rollback revision
     */
    ${versionDownCommands},
    /*
     * Commands to rollback database changes
     */
    ${migration.commandsDown.join(",\n")}
  ];`.replace(/^\s*\n/gm, '');  // \s will match \r in windows style line-endings \r\n

  const actions = ` * ${migration.consoleOut.join("\n * ")}`;

  const info = {
    revision: currentState.revision,
    name,
    created: new Date(),
    comment,
  };

  const template = beautify(
    `
    'use strict';

    const Sequelize = require('sequelize');

    /**
      * Actions summary:
      *
      ${actions}
      *
      **/

    const info = ${JSON.stringify(info, null, 4)};

    ${commands}

    ${commandsDown}

    module.exports = {
      pos: 0,
      up: function(queryInterface, Sequelize) {
        let index = this.pos;

        return new Promise(function(resolve, reject) {
          function next() {
            if (index < migrationCommands.length) {
              const command = migrationCommands[index];
              index++;
              queryInterface[command.fn].apply(queryInterface, command.params).then(next, reject);

              console.log("[#"+index+"] execute: " + command.fn);
            } else resolve();
          }

          next();
        });
      },
      down: function(queryInterface, Sequelize) {
        let index = this.pos;

        return new Promise(function(resolve, reject) {
          function next() {
            if (index < rollbackCommands.length) {
              const command = rollbackCommands[index];
              index++;
              queryInterface[command.fn].apply(queryInterface, command.params).then(next, reject);

              console.log("[#"+index+"] execute: " + command.fn);
            }
            else resolve();
          }

          next();
        });
      },
      info
    };`,
    { indent_size: 2 }
  );

  const revisionNumber = currentState.revision!.toString().padStart(8, "0");

  const filename = path.join(
    options.outDir!,
    `${revisionNumber}-${name.replace(/[\s-]/g, "_")}.js`
  );

  fs.writeFileSync(filename, template);

  return { filename, info, revisionNumber };
}
