// JSON Schemas for OpenAI Structured Outputs. Strict mode requires every
// property to be listed as required and additionalProperties to be false.
const str = { type: 'string' };
const bool = { type: 'boolean' };
const list = (items) => ({ type: 'array', items });
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });

export const masterResumeSchema = obj({
  contact: obj({ fullName: str, email: str, phone: str, location: str, linkedin: str, website: str }),
  headline: str,
  summary: str,
  experiences: list(obj({
    company: str, title: str, location: str, startDate: str, endDate: str, isCurrent: bool,
    responsibilities: list(str), achievements: list(str),
  })),
  projects: list(obj({ name: str, role: str, url: str, description: str, technologies: list(str), bullets: list(str) })),
  skills: list(obj({ name: str, category: { type: 'string', enum: ['technical', 'soft'] } })),
  education: list(obj({ institution: str, degree: str, field: str, startDate: str, endDate: str, details: str })),
  certifications: list(obj({ name: str, issuer: str, issueDate: str, expiryDate: str, url: str })),
  customSections: list(obj({ title: str, items: list(str) })),
});

export const jobAnalysisSchema = obj({
  overview: str,
  seniority: str,
  minYearsExperience: { type: ['number', 'null'] },
  requiredSkills: list(str),
  preferredSkills: list(str),
  technicalRequirements: list(str),
  responsibilities: list(str),
  experienceRequirements: list(str),
  qualifications: list(str),
  industryTerms: list(str),
  atsKeywords: list(str),
  coreCompetencies: list(str),
});

const bullets = list(obj({ text: str, sourceIds: list(str) }));
export const tailoredResumeSchema = obj({
  summary: str,
  experiences: list(obj({ ref: str, include: bool, bullets })),
  projects: list(obj({ ref: str, include: bool, description: str, bullets })),
  skills: list(str),
});
export const summarySchema = obj({ text: str });
export const bulletsSchema = obj({ bullets });
