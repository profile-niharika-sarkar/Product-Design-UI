import { normalizeResume } from '../src/index.js';

export const master = normalizeResume({
  contact: { fullName: 'Asha Verma', email: 'asha@example.com', phone: '+91 98765 43210', location: 'Pune, India', linkedin: 'linkedin.com/in/asha' },
  headline: 'QA Engineer',
  summary: 'QA engineer with experience in web and API testing for retail platforms.',
  experiences: [
    { company: 'Northwind Retail', title: 'QA Engineer', location: 'Pune', startDate: 'Jan 2021', isCurrent: true,
      responsibilities: ['Wrote test cases for checkout and payments', 'Built Selenium scripts in Java for the regression suite'],
      achievements: ['Reduced regression time by 40% by automating smoke tests'] },
    { company: 'Contoso Labs', title: 'Manual Tester', location: 'Mumbai', startDate: 'Jun 2018', endDate: 'Dec 2020',
      responsibilities: ['Executed manual test cycles and logged defects in Jira', 'Tested REST APIs with Postman'], achievements: [] },
    { company: 'Bean Cafe', title: 'Barista', startDate: '2016', endDate: '2017', responsibilities: ['Served customers'], achievements: [] },
  ],
  projects: [{ name: 'Test Data Generator', description: 'Python tool that creates synthetic orders', technologies: ['Python'], bullets: ['Generated order data for 3 test environments'] }],
  skills: [{ name: 'Selenium' }, { name: 'Java' }, { name: 'Postman' }, { name: 'Jira' }, { name: 'Python' }, { name: 'Latte art' }, { name: 'Communication', category: 'soft' }],
  education: [{ institution: 'Pune University', degree: 'B.Tech', field: 'Computer Science', startDate: '2014', endDate: '2018' }],
  certifications: [{ name: 'ISTQB Foundation Level', issuer: 'ISTQB', issueDate: '2019' }],
});

export const analysis = {
  overview: 'QA role on a payments platform.', seniority: 'Mid-level', minYearsExperience: 4,
  requiredSkills: ['Selenium', 'API testing', 'Regression testing'], preferredSkills: ['Cypress', 'Performance testing'],
  technicalRequirements: ['Java', 'Kubernetes', 'RESTful APIs'],
  responsibilities: ['Design and execute test cases for payments', 'Automate regression suites'],
  experienceRequirements: ['4+ years in QA'], qualifications: ["Bachelor's degree in Computer Science"],
  industryTerms: ['payments'], atsKeywords: ['Selenium', 'defect tracking', 'Jira'], coreCompetencies: ['Communication'],
};
