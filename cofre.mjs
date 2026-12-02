// Tranca/destranca um arquivo com AES-256-CTR (mesmo esquema da Central Canalha). Chave em hex vem do ambiente (CHAVE), iv do nome.
// uso: node cofre.mjs trancar|abrir <entrada> <saida> <nome>
import { createCipheriv, createDecipheriv, createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

export const ivDe = (nome) => Buffer.from(createHash('sha256').update(nome).digest('hex').slice(0, 32), 'hex');
export async function cofre(modo, ent, sai, nome, chaveHex) {
  const chave = Buffer.from(chaveHex, 'hex'); if (chave.length !== 32) throw Error('chave inválida');
  const f = (modo === 'abrir' ? createDecipheriv : createCipheriv)('aes-256-ctr', chave, ivDe(nome));
  await pipeline(createReadStream(ent), f, createWriteStream(sai));
}
if (process.argv[1]?.endsWith('cofre.mjs')) { const [modo, ent, sai, nome] = process.argv.slice(2); await cofre(modo, ent, sai, nome, process.env.CHAVE ?? ''); }
