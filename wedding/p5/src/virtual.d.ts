declare module 'virtual:brass-names' {
  /** One entry for each part (name, ampersand, name): drawing commands such as ['L', x, y]. */
  const parts: (string | number)[][][];
  export default parts;
}
declare module 'opentype.js' {
  export interface Font { getPath(text: string, x: number, y: number, size: number): { commands: Record<string, string | number>[] } }
  const opentype: { parse(data: ArrayBuffer): Font };
  export default opentype;
}
