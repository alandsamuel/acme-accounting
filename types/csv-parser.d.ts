// types/csv-parser.d.ts
declare module 'csv-parser' {
  import { Transform } from 'stream';
  export interface CSVParser<T = any> extends Transform {
    on(event: 'data', listener: (row: T) => void): this;
  }
  export default function csvParser<T = any>(options?: unknown): CSVParser<T>;
}
