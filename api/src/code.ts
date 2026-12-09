import crypto from "node:crypto";

export const CODE_LENGTH = 7;
const BASE62 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export type RandomBytesFn = (size: number) => Buffer;

/**
 * Gera um código base62 de 7 caracteres a partir de bytes aleatórios.
 * A distribuição é levemente enviesada pelo módulo, aceitável para um
 * identificador curto não sensível.
 */
export function generateCode(randomBytes: RandomBytesFn = crypto.randomBytes): string {
  const bytes = randomBytes(CODE_LENGTH);
  if (bytes.length < CODE_LENGTH) {
    throw new Error("randomBytes retornou menos bytes que o esperado.");
  }

  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += BASE62[bytes[i] % BASE62.length];
  }
  return code;
}
