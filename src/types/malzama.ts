export type CurriculumTrack = 'arabic' | 'distinguished_en' | 'bilingual';

export type ArrangementMode = 'stacked' | 'numbered' | 'inline_spaced' | 'custom';

export type MalzamaFontFamily = 'readex' | 'cairo' | 'amiri';

export type MalzamaFontSize = 'compact' | 'standard' | 'large';

export type MalzamaFrameStyle = 'clean' | 'academic_box' | 'shaded_headers' | 'classic_lines';

export type StudioStep = 'subject' | 'upload' | 'style' | 'arrangement';

export interface SubjectConfig {
  track: CurriculumTrack;
  subjectId: string;
  subjectName: string;
  customSubjectName: string;
  gradeLevel: string;
  malzamaTitle: string;
  authorName: string;
}

export interface UploadedSource {
  id: string;
  file: File;
  name: string;
  size: number;
  kind: 'image' | 'pdf';
  previewUrl?: string;
  addedAt: number;
}

export interface MalzamaColorPalette {
  topicColor: string;
  subheadingColor: string;
  questionColor: string;
  answerColor: string;
  definitionColor: string;
  noteColor: string;
  pageBackground: string;
  accentSurface: string;
}

export interface MalzamaStyleConfig {
  presetId: string;
  colors: MalzamaColorPalette;
  fontFamily: MalzamaFontFamily;
  fontSize: MalzamaFontSize;
  frameStyle: MalzamaFrameStyle;
  includeCover: boolean;
  includeToc: boolean;
  includePageNumbers: boolean;
  topicOnNewPage: boolean;
}

export interface ArrangementConfig {
  mode: ArrangementMode;
  customInstructions: string;
  inlineGap: 'normal' | 'wide' | 'split_columns';
  numberingStyle: 'arabic_qa' | 'numeric' | 'bullets';
}

export type BlockKind =
  | 'subheading'
  | 'qa'
  | 'definition'
  | 'points'
  | 'paragraph'
  | 'note'
  | 'table';

export interface MalzamaBlock {
  id: string;
  kind: BlockKind;
  label?: string;
  heading?: string;
  body?: string;
  items?: string[];
  tableHeaders?: string[];
  tableRows?: string[][];
}

export interface MalzamaTopic {
  id: string;
  title: string;
  subtitle?: string;
  blocks: MalzamaBlock[];
}

export interface MalzamaDocument {
  id: string;
  isSample: boolean;
  generatedAt: string;
  sourceFileCount: number;
  topics: MalzamaTopic[];
}

export interface ProcessingState {
  status: 'idle' | 'compressing' | 'processing' | 'done' | 'error';
  currentBatch: number;
  totalBatches: number;
  processedFiles: number;
  totalFiles: number;
  currentLabel: string;
  errorMessage?: string;
}
