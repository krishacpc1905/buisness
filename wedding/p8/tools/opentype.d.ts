declare module 'opentype.js' {
  interface Font { getAdvanceWidth(text: string, size: number): number; getPath(text: string, x: number, y: number, size: number): { toPathData(places: number): string } }
  const opentype: { parse(file: ArrayBuffer): Font };
  export default opentype;
}
