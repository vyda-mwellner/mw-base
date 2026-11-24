/** Audio imported `with { loader: 'binary' }` arrives as its bytes. */
declare module '*.m4a' {
  const bytes: Uint8Array;
  export default bytes;
}
