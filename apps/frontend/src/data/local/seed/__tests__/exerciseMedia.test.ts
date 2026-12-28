import { readFileSync } from 'fs';
import { cwd } from 'node:process';
import { join } from 'path';
import { exerciseMedia } from '@/assets/exercises';

const assets = join(cwd(), 'src/assets/exercises');

it.each(Object.keys(exerciseMedia))(
  '%s has a 512 px animation and a 256 px list preview',
  key => {
    // GIF logical screen dimensions and PNG IHDR dimensions.
    const gif = readFileSync(join(assets, `${key}.gif`));
    const png = readFileSync(join(assets, `${key}_preview.png`));
    expect([gif.readUInt16LE(6), gif.readUInt16LE(8)]).toEqual([512, 512]);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([256, 256]);
  },
);
