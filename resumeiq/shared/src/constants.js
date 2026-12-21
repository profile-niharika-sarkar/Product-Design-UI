export const CAREER_PROFILES = [
  { id: 'general', label: 'Match the job description', focus: 'Follow the emphasis of the job description itself.' },
  { id: 'qa-engineer', label: 'QA Engineer', focus: 'Test strategy, coverage, defect prevention, release quality and collaboration with engineering.' },
  { id: 'manual-qa', label: 'Manual QA Tester', focus: 'Test case design, exploratory and regression testing, defect reporting and acceptance testing.' },
  { id: 'automation-qa', label: 'Automation QA Engineer', focus: 'Automated test frameworks, CI integration, scripting, maintainability and coverage.' },
  { id: 'aep-specialist', label: 'Adobe Experience Platform Specialist', focus: 'Data collection, schemas, identity, segmentation, activation and data governance.' },
  { id: 'digital-analytics', label: 'Digital Analytics Specialist', focus: 'Measurement strategy, tagging, reporting, data quality and insight that informs decisions.' },
  { id: 'ui-ux-designer', label: 'UI/UX Designer', focus: 'User research, flows, wireframes, prototyping, usability testing and interface design.' },
  { id: 'visual-designer', label: 'Visual Designer', focus: 'Visual systems, typography, layout, brand application and production craft.' },
  { id: 'brand-strategist', label: 'Brand Strategist', focus: 'Positioning, audience insight, messaging, campaigns and brand architecture.' },
  { id: 'product-designer', label: 'Product Designer', focus: 'End-to-end product thinking, problem framing, design systems, delivery and outcomes.' },
];
export const isCareerProfile = (id) => CAREER_PROFILES.some((p) => p.id === id);

export const APPLICATION_STATUSES = ['saved', 'applied', 'interviewing', 'offer', 'rejected', 'withdrawn'];

export const LIMITS = {
  fileBytes: 4 * 1024 * 1024,
  resumeTextChars: 30000,
  jobTextChars: 15000,
  jobTextMin: 80,
};

export const FILE_TYPES = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
};
