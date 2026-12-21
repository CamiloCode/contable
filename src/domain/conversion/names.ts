/**
 * Separa en la primera palabra y el resto:
 * "LAURA DEL CARMEN" -> ["LAURA", "DEL CARMEN"]; "LUISA" -> ["LUISA", undefined].
 */
export const splitFirstWord = (
  text: string | undefined,
): [string | undefined, string | undefined] => {
  const words = (text ?? '').trim().split(/\s+/).filter(Boolean);
  const [first, ...rest] = words;
  return [first, rest.length > 0 ? rest.join(' ') : undefined];
};
