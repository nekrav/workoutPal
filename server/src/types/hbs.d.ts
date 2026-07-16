// Minimal typing for the `hbs` view engine (no official @types package).
// `hbs` uses a CommonJS `module.exports = instance`, so it is modelled with
// `export =` and imported via `import hbs = require('hbs')`.
declare module 'hbs' {
  interface Hbs {
    registerHelper(name: string, fn: (...args: any[]) => any): void;
    registerPartials(dir: string, cb?: () => void): void;
    registerPartial(name: string, source: string): void;
    handlebars: any;
  }
  const hbs: Hbs;
  export = hbs;
}
