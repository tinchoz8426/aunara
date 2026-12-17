// Empaqueta extension/ en public/aunara-dibujo.zip, para descargarla desde la Ayuda. Corre solo antes de dev y build.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';

const root = new URL('..', import.meta.url);
const dir = new URL('extension/', root);
const parts = [], index = [];
let offset = 0;

for (const file of readdirSync(dir).sort()) {
  const data = readFileSync(new URL(file, dir));
  const name = Buffer.from(`aunara-dibujo/${file}`);
  const meta = Buffer.alloc(26); // datos comunes a las dos cabeceras: sin comprimir, fecha fija
  meta.writeUInt16LE(20, 0);
  meta.writeUInt16LE(0x21, 8); // 1/1/1980
  meta.writeUInt32LE(crc32(data), 10);
  meta.writeUInt32LE(data.length, 14);
  meta.writeUInt32LE(data.length, 18);
  meta.writeUInt16LE(name.length, 22);
  const local = Buffer.concat([Buffer.from('PK\x03\x04', 'latin1'), meta, name, data]);
  const tail = Buffer.alloc(14);
  tail.writeUInt32LE(offset, 10);
  index.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00', 'latin1'), meta, tail, name]));
  parts.push(local);
  offset += local.length;
}
const central = Buffer.concat(index);
const end = Buffer.alloc(22);
end.write('PK\x05\x06', 'latin1');
end.writeUInt16LE(index.length, 8);
end.writeUInt16LE(index.length, 10);
end.writeUInt32LE(central.length, 12);
end.writeUInt32LE(offset, 16);
writeFileSync(new URL('public/aunara-dibujo.zip', root), Buffer.concat([...parts, central, end]));
