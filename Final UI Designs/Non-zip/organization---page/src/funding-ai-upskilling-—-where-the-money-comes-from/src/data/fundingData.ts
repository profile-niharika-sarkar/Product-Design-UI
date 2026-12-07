import { FundingRoute, StateGrantInfo } from '../types';

export const FUNDING_ROUTES: FundingRoute[] = [
  {
    id: 'sec-127',
    title: 'IRC Section 127 Educational Assistance',
    statute: '26 U.S. Code § 127',
    entityType: 'corporate',
    shortDesc: '$5,250 per employee per year in non-taxable educational benefits.',
    fullDesc:
      'Under Internal Revenue Code Section 127, an employer can offer up to $5,250 in non-taxable educational assistance benefits per employee annually. This applies directly to AI upskilling, credential programs, and certifications without the employee incurring taxable income or the employer incurring payroll tax on that sum.',
    capAmount: '$5,250 / employee / year',
    keyRequirements: [
      'Must have a separate formal written plan document for the educational assistance program (EAP).',
      'The plan must not discriminate in favor of highly compensated employees (HCEs).',
      'No more than 5% of amounts paid can benefit shareholders/owners with >5% stock or capital interest.',
      'Eligible employees must receive reasonable notification of the availability and terms of the program.',
      'Coursework does not strictly need to be job-related under Section 127, making forward-looking AI upskilling fully covered.',
    ],
    watchOuts: [
      'Cannot offer employees a choice between educational assistance and taxable cash compensation.',
      'Benefits over $5,250 in a single calendar year are taxable as wages unless qualifying under Section 132(d) working condition fringe benefit.',
    ],
    stackableWith: [
      'State workforce training grants (e.g. Ohio TechCred, California ETP)',
      'IRS Section 41 R&D Credit (for qualifying development activities)',
    ],
  },
  {
    id: 'sec-41',
    title: 'IRS Section 41 Research & Development Credit',
    statute: '26 U.S. Code § 41',
    entityType: 'corporate',
    shortDesc: 'Possible credit if team upskilling directly supports qualified research activities.',
    fullDesc:
      'If your company is actively building, customizing, or developing new or improved AI software, algorithmic models, or automated engineering processes, engineering time and technical upskilling directly linked to qualified research activities (QRAs) may satisfy the IRS 4-Part Test.',
    capAmount: 'Up to 6% - 14% of Qualified Research Expenses (QREs)',
    keyRequirements: [
      'Permitted Purpose: Developing a new or improved product, process, formula, technique, or software.',
      'Technological in Nature: Rooted in computer science, software engineering, or mathematical logic.',
      'Elimination of Uncertainty: The capability or method is not known or established at the outset.',
      'Process of Experimentation: Systematic trial, model evaluation, benchmarking, or algorithmic testing.',
    ],
    watchOuts: [
      'General soft-skills or casual prompt engineering training does not qualify.',
      'Training must be tied to specific technical personnel performing or directly supervising R&D projects.',
      'Contemporaneous documentation, time tracking, and Git/design commits are essential.',
    ],
    stackableWith: [
      'IRC Section 127 Educational Assistance',
      'State-level R&D tax credit programs',
    ],
  },
  {
    id: 'corporate-state-grants',
    title: 'State Workforce & Credential Grants',
    statute: 'State Workforce Development Agencies',
    entityType: 'corporate',
    shortDesc: 'State programs like Ohio TechCred, Michigan Going PRO, Iowa 260F, and California ETP.',
    fullDesc:
      'Most state economic development authorities have active, dedicated funds specifically earmarked to upskill in-state workers in high-tech and emerging technologies like Artificial Intelligence, data automation, and machine learning.',
    capAmount: 'Typically $1,000 – $2,000+ per employee credential / round',
    keyRequirements: [
      'Employer must be registered and in good standing with state tax and unemployment authorities.',
      'Training must yield an approved, industry-recognized credential or technology certificate.',
      'Application must be submitted and approved before training commencement.',
      'Trainees must be W-2 employees resident or working within the state.',
    ],
    watchOuts: [
      'Grants operate on competitive, time-limited application windows (often quarterly or semi-annually).',
      'Training providers frequently must appear on the state-approved provider list or meet stringent accreditation criteria.',
    ],
    stackableWith: [
      'IRC Section 127 (employer pays net or reimburses difference)',
      'Internal L&D budget allocations',
    ],
  },
  {
    id: 'sec-162',
    title: 'IRC Section 162 Trade or Business Expense',
    statute: '26 U.S. Code § 162 & Treas. Reg. § 1.162-5',
    entityType: 'solopreneur',
    shortDesc: 'Direct deduction against business revenue if training maintains or improves current skills.',
    fullDesc:
      'Solopreneurs and single-member LLCs reporting on Schedule C can fully deduct educational and training expenses under Section 162 if the education maintains or sharpens skills required in their current trade or profession.',
    capAmount: '100% ordinary & necessary deduction against Schedule C income',
    keyRequirements: [
      'The education must maintain or improve skills required in your current business trade.',
      'The education must not qualify you for a new trade or business (e.g., an accountant taking AI accounting courses qualifies; taking law school to become an attorney does not).',
      'The education cannot be taken to meet the minimum educational requirements to enter the field.',
      'Must be directly connected to generating business revenue and operations.',
    ],
    watchOuts: [
      'If you pivot to an entirely separate line of business, the IRS may reclassify the training as non-deductible personal or capital expenditure.',
      'Retain receipts, syllabi, course agendas, and certificates of completion.',
    ],
    stackableWith: [
      'Section 199A Qualified Business Income (QBI) net calculation adjustments',
      'State-specific adult education grants (e.g. Idaho LAUNCH)',
    ],
  },
  {
    id: 'solo-state-grants',
    title: 'Direct Adult Workforce Vouchers (e.g. Idaho LAUNCH)',
    statute: 'State Individual Training Vouchers (ITAs / State Vouchers)',
    entityType: 'solopreneur',
    shortDesc: 'Idaho LAUNCH for Adults offers up to $3,500 once for qualifying in-demand skills.',
    fullDesc:
      'While many traditional state grants require W-2 employer payroll accounts, progressive states offer direct-to-adult workforce vouchers. For example, Idaho LAUNCH for Adults provides up to $3,500 (80% tuition match up to cap) for targeted training in high-growth technology pathways.',
    capAmount: 'Up to $3,500 one-time grant voucher',
    keyRequirements: [
      'Must be a state resident and meet program age/status guidelines.',
      'Training program must be on the state approved provider and course catalog.',
      'Focuses on high-demand technology, data, and digital operations certificates.',
    ],
    watchOuts: [
      'Owner draws in single-member LLCs disqualify solopreneurs from employer W-2-based grants.',
      'Often one-time lifetime allotment per adult participant.',
    ],
    stackableWith: [
      'IRC Section 162 deduction for the remaining out-of-pocket balance (e.g. 20% match)',
    ],
  },
  {
    id: 'public-modernization',
    title: 'Modernization & Tech Line Items',
    statute: 'Municipal & Agency IT Capital & Operating Budgets',
    entityType: 'public_sector',
    shortDesc: 'Appropriation lines earmarked for IT modernizations and workforce transformation.',
    fullDesc:
      'Public sector entities and government agencies do not pay federal corporate income taxes, so federal credits like IRC 127 or Section 41 do not apply directly. Instead, funding is secured through state IT modernization initiatives, capital tech improvement funds, and departmental transformation line items.',
    capAmount: 'Allocated per agency fiscal year line item',
    keyRequirements: [
      'Tie AI upskilling directly to software procurements and modern system deployments (e.g. AI-assisted procurement, constituent CRM modernization).',
      'Bundle training as an approved component of IT vendor implementation services.',
      'Document anticipated public service delivery efficiency gains and cost savings.',
    ],
    watchOuts: [
      'Requires alignment with annual fiscal budget cycles and municipal appropriation timelines.',
      'Procurement rules may require competitive bids or existing Master Services Agreements (MSAs).',
    ],
    stackableWith: [
      'Federal Title I / Title II Workforce Innovation and Opportunity Act (WIOA) grants',
      'State IT agency centralized training allocations',
    ],
  },
  {
    id: 'public-frameworks',
    title: 'U.S. DOL AI Literacy & State IT Directives',
    statute: 'U.S. Department of Labor & State CIO Directives',
    entityType: 'public_sector',
    shortDesc: 'Strategic alignment with federal guidelines and state executive technology orders.',
    fullDesc:
      'Public agencies that align training programs with the U.S. Department of Labor AI Literacy Framework and state Chief Information Officer (CIO) directives unlock specialized inter-agency grants and cross-departmental modernization funds.',
    capAmount: 'Cross-agency grant pools & central IT allocations',
    keyRequirements: [
      'Curriculum structured around ethical AI use, data privacy, accessibility, and human-in-the-loop oversight.',
      'Demonstrated compliance with state AI safety guidelines and federal EO on safe, secure, and trustworthy AI.',
      'Standardized skill assessment metrics for civil service roles.',
    ],
    watchOuts: [
      'Strict compliance with government data protection and security classifications (no uploading sensitive citizen PII to public models).',
    ],
    stackableWith: [
      'Public agency IT modernization funds',
      'Regional council of government (COG) training consortiums',
    ],
  },
];

export const STATE_GRANTS: StateGrantInfo[] = [
  {
    state: 'Ohio',
    programName: 'TechCred',
    coverage: 'Up to $2,000 per credential (up to $30,000 per employer per round)',
    frequency: 'Bimonthly application windows (6 rounds/year)',
    eligibleEntities: 'Ohio employers with W-2 employees',
    websiteHint: 'techcred.ohio.gov',
    notes:
      'Reimburses credential costs for short-term, technology-focused credentials including AI, machine learning, robotics, and cyber security.',
  },
  {
    state: 'Michigan',
    programName: 'Going PRO Talent Fund',
    coverage: 'Up to $2,000 per employee for classroom training',
    frequency: 'Annual competitive cycles (Fall & Spring)',
    eligibleEntities: 'Michigan employers looking to upskill existing full-time employees',
    websiteHint: 'michigan.gov/going-pro',
    notes:
      'Prioritizes short-term credentials that lead to wage increases and high-demand tech skill attainment.',
  },
  {
    state: 'California',
    programName: 'Employment Training Panel (ETP)',
    coverage: 'Up to $2,000+ per trainee through performance-based contracts',
    frequency: 'Open year-round with monthly committee reviews',
    eligibleEntities: 'California companies facing out-of-state competition, especially manufacturing and tech',
    websiteHint: 'etp.ca.gov',
    notes:
      'Funded by an Employment Training Tax on employers; pays a fixed reimbursement rate per hour of accredited training.',
  },
  {
    state: 'Iowa',
    programName: 'Iowa 260F Accelerated Career Education / Job Training',
    coverage: 'Custom training contracts negotiated via local Community Colleges',
    frequency: 'Rolling agreements through Iowa community college districts',
    eligibleEntities: 'Iowa businesses retooling existing workforce for new technologies',
    websiteHint: 'iowaeda.com/workforce',
    notes:
      'Forgivable loans or grants designed specifically for retraining workers to keep Iowa companies technologically competitive.',
  },
  {
    state: 'Idaho',
    programName: 'Idaho LAUNCH for Adults',
    coverage: 'Up to $3,500 (covers up to 80% of approved course tuition once)',
    frequency: 'Open enrollment through approved course directory',
    eligibleEntities: 'Idaho adult residents seeking in-demand career and technology skills (ideal for Solopreneurs)',
    websiteHint: 'launch.idaho.gov',
    notes:
      'One of the few statewide grant programs directly accessible by individual sole proprietors and independent operators without requiring W-2 company payroll.',
  },
];
