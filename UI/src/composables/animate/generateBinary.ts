export function generateBinary(length: number): string {
  let result = "";
  for (let i = 0; i < length; i++) result += Math.random() > 0.5 ? "1" : "0";
  return result;
}
