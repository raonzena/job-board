export type JobSource = "jobkorea" | "saramin" | "rallit" | "jumpit" | "wanted";

export type Job = {
  id: string;
  source: JobSource;
  url: string;
  title: string;
  company: string;
  logoUrl: string | null;
  location: string | null;
  experienceLabel: string | null;
  experienceMin: number | null;
  experienceMax: number | null;
  experienceIrrelevant: boolean;
  newcomer: boolean;
  salaryLabel: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  tags: string[];
  postedAt: string | null;
  deadline: string | null;
  isOpen: boolean;
  sortKey: number;
};

export type SourceResult = {
  source: JobSource;
  jobs: Job[];
  error?: string;
};

export type JobsResponse = {
  jobs: Job[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  sources: Record<JobSource, { ok: boolean; count: number; error?: string }>;
};
