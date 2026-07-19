export type Project = {
  id: string;
  title: string;
  stage: string;
  ipId: string | null;
  ip: { id: string; name: string; avatar: string; ttsVoice: string } | null;
  config: any;
  creative: any;
  visual: any;
  output: any;
  publish: any;
};

export type DimLite = {
  id: string;
  title: string;
  group: string;
  variants: { id: string; type: string; content: string }[];
};

export type IP = {
  id: string;
  name: string;
  avatar: string;
  personality: string;
  tags: { 性格?: string[]; 适配体裁?: string[] };
  ttsVoice: string;
  sample: string;
  status: string;
};

export type Entry = { id: string; name: string; cover: string; kind: string };

export type StageProps = {
  project: Project;
  setProject: (p: Project) => void;
  reload: () => Promise<void>;
  entry: Entry;
  dims: DimLite[];
  ips: IP[];
};
