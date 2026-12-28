import * as fs from "fs";

import { MigrationOptions } from './types';


export default function removeCurrentRevisionMigrations(
  revision: number,
  migrationsPath: string,
  options: MigrationOptions
): Promise<boolean> {
  /*
   * Even if old files can't be deleted, we will still continue the execution by
   * not throwing/rejecting the promise.
   */
  return new Promise<boolean>((resolve, _reject) => {
    try {
      const files: string[] = fs.readdirSync(migrationsPath);
      if (files.length === 0) resolve(false);

      let i = 0;
      files.forEach((file) => {
        i += 1;
        if (file.split("-")[0].endsWith(revision.toString())) {
          fs.unlinkSync(`${migrationsPath}/${file}`);
          if (options.verbose) {
            console.log(`Successfully deleted ${file}`);
            resolve(true);
          }
        }
        if (i === files.length) resolve(false);
      });
    } catch (err) {
      if (options.debug) console.error(`Error Occurred: ${err}`);
      resolve(false);
    }
  });
}
