declare module 'pdf-parse' {
  interface PDFParseResult {
    text: string;
    numpages: number;
    info: Record<string, unknown>;
  }

  interface PDFParseOptions {
    data: Buffer;
  }

  class PDFParse {
    constructor(options: PDFParseOptions);
    getText(): Promise<PDFParseResult>;
  }

  export { PDFParse, PDFParseResult, PDFParseOptions };
}
