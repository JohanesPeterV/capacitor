import { outputFile, pathExists, readFile, remove } from 'fs-extra';
import { join } from 'path';

import { inlineSourceMaps } from '../src/tasks/sourcemaps';

import { makeConfig, mktmp } from './util';

describe('inlineSourceMaps', () => {
  let tmp: Awaited<ReturnType<typeof mktmp>>;

  beforeEach(async () => {
    tmp = await mktmp();
  });

  afterEach(() => remove(tmp.path));

  it.each([
    ['app.js', './app.js.map', '//# ', ''],
    ['app.css', './app.css.map', '/*# ', ' */\n'],
    ['app.js', 'app.js.map', 'const text = "/*# sourceMappingURL=./app.js.map */";\n//# ', ''],
  ])('inlines %s referencing %s', async (file, reference, start, end) => {
    const config = await makeConfig(tmp.path);
    const asset = join(config.android.webDirAbs, file);
    const map = '{"version":3,"sources":[],"names":[],"mappings":""}';
    await outputFile(asset, `${start}sourceMappingURL=${reference}${end}`);
    await outputFile(`${asset}.map`, map);

    await inlineSourceMaps(config, 'android');

    const url = `data:application/json;charset=utf-8;base64,${Buffer.from(map).toString('base64')}`;
    expect(await readFile(asset, 'utf8')).toBe(`${start}sourceMappingURL=${url}${end}`);
    expect(await pathExists(`${asset}.map`)).toBe(false);
  });
});
