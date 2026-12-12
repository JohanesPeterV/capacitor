import { readdirSync, existsSync, readFileSync, writeFileSync, unlinkSync, lstatSync } from 'fs-extra';
import { join, extname } from 'path';

import type { Config } from '../definitions';
import { logger } from '../log';

function walkDirectory(dirPath: string) {
  const files = readdirSync(dirPath);
  files.forEach((file) => {
    const targetFile = join(dirPath, file);
    if (existsSync(targetFile) && lstatSync(targetFile).isDirectory()) {
      walkDirectory(targetFile);
    } else {
      const mapName = `${file}.map`;
      const mapFile = join(dirPath, mapName);
      if ((extname(file) === '.js' || extname(file) === '.css') && existsSync(mapFile)) {
        const bufMap = readFileSync(mapFile).toString('base64');
        const bufFile = readFileSync(targetFile, 'utf8');
        const inlineURL = 'sourceMappingURL=data:application/json;charset=utf-8;base64,' + bufMap;
        const relativeMap = /sourceMappingURL=\.\/([^\r\n*]+\.map)(?=(?:[ \t]*\*\/)?\s*$)/;
        const result =
          bufFile.match(relativeMap)?.[1] === mapName
            ? bufFile.replace(relativeMap, inlineURL)
            : bufFile.replace(`sourceMappingURL=${mapName}`, inlineURL);
        writeFileSync(targetFile, result);
        unlinkSync(mapFile);
      }
    }
  });
}

export async function inlineSourceMaps(config: Config, platformName: string): Promise<void> {
  let buildDir = '';

  if (platformName == config.ios.name) {
    buildDir = await config.ios.webDirAbs;
  }

  if (platformName == config.android.name) {
    buildDir = await config.android.webDirAbs;
  }

  if (buildDir) {
    logger.info('Inlining sourcemaps');
    walkDirectory(buildDir);
  }
}
