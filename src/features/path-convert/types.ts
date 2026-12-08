export type OutputFormat = "relative" | "rootRelative" | "absolute";

export type IndexMode = "directory" | "file";

export type ConvertOptions = {
  format: OutputFormat;
  origin: string;
  ownHosts: string[];
  basePath: string;
  indexMode: IndexMode;
  convertInlineStyle: boolean;
};

export type RefSource = "html" | "css" | "inline";

export type Ref = {
  start: number;
  end: number;
  value: string;
  source: RefSource;
  attr: string;
  forceAbsolute?: boolean;
};

export type Edit = {
  start: number;
  end: number;
  text: string;
};

export type Change = {
  file: string;
  source: RefSource;
  before: string;
  after: string;
};

export type WarningCode =
  | "baseTag"
  | "missingTarget"
  | "nonUtf8"
  | "unsafeEntryPath"
  | "tooLargeText"
  | "conditionalComment"
  | "topFolderRoot";

export type Warning = {
  code: WarningCode;
  file: string;
  detail?: string;
};

export type ZipErrorCode =
  | "invalidZip"
  | "emptyZip"
  | "tooManyEntries"
  | "zipTooLarge"
  | "extractedTooLarge";

export type Counts = {
  html: number;
  css: number;
  inline: number;
  total: number;
};

export type ConvertResult = {
  changes: Change[];
  warnings: Warning[];
  counts: Counts;
};
