/**
 * Single source for the /resume page and its printed PDF.
 * Dates are `YYYY-MM`; an omitted `end` means "Present".
 */

export type ResumeRole = {
  title: string;
  start: string;
  end?: string;
  /** Shown after the title, e.g. team size. */
  detail?: string;
};

export type ResumeEntry = {
  organization: string;
  location: string;
  remote?: boolean;
  /** Shown next to the organization, e.g. "Freelance, part-time". */
  arrangement?: string;
  /** Roles at this organization, most recent first. */
  roles: ResumeRole[];
  /** One line of context above the highlights. */
  context?: string;
  highlights: string[];
};

export type SkillGroup = {
  label: string;
  items: string[];
};

export const resumeProfile = {
  name: 'Brijesh Bhakta',
  headline: 'Full-stack engineer · Frontend lead',
  location: 'Birmingham, UK · Open to remote',
  email: 'brijeshbhakta30@gmail.com',
  links: [
    { label: 'brijeshbhakta.com', href: 'https://brijeshbhakta.com' },
    {
      label: 'linkedin.com/in/brijeshbhakta',
      href: 'https://www.linkedin.com/in/brijeshbhakta/',
    },
    {
      label: 'github.com/brijeshbhakta30',
      href: 'https://github.com/brijeshbhakta30',
    },
  ],
  summary:
    'Full-stack engineer with 10 years across web, mobile, and backend, including more than six years leading small engineering teams. Currently frontend lead for a business banking mobile app at Santander UK; previously led teams building mortgage lending, real-time marketplace, and workplace products.',
};

export const experience: ResumeEntry[] = [
  {
    organization: 'Santander UK',
    location: 'Milton Keynes',
    remote: true,
    roles: [
      {
        title: 'Senior Frontend Developer (Frontend Lead since Aug 2024)',
        start: '2022-09',
        detail: 'Team of 5',
      },
    ],
    // TODO: add what you own and one measurable result.
    highlights: [
      'Lead frontend engineering for the business banking mobile app on iOS and Android, built with React Native and TypeScript.',
      'Built features across accounts, transactions, payments, authentication, security, support, and native platform integrations.',
    ],
  },
  {
    organization: 'Delta Data Mandiri',
    location: 'Jakarta, Indonesia',
    remote: true,
    roles: [
      {
        title: 'Lead Engineer',
        start: '2019-09',
        end: '2022-08',
        detail: 'Team of 4',
      },
    ],
    // TODO: add what the team built, the stack, and one measurable result.
    highlights: ['Led a team of 4 engineers.'],
  },
  {
    organization: 'Arborvita',
    location: 'New York, USA',
    remote: true,
    roles: [
      {
        title: 'Lead Engineer',
        start: '2018-05',
        end: '2019-08',
        detail: 'Team of 5',
      },
    ],
    highlights: [
      'Led development of a real-time vehicle auction marketplace built with React, Node.js, and GraphQL.',
      'Delivered timed, real-time bidding alongside seller profiles, follows, activity feeds, payments, and email notifications.',
    ],
  },
  {
    organization: 'Independent',
    location: 'Remote',
    arrangement: 'Freelance, part-time',
    roles: [
      {
        title: 'Lead Engineer',
        start: '2018-05',
        end: '2022-08',
        detail: 'Teams of around 4',
      },
    ],
    context: 'Led small teams delivering mortgage lending products alongside my full-time roles.',
    highlights: [
      'Tech lead for a loan readiness platform (React, Node.js, serverless) that consolidated loans from multiple origination systems, validated MISMO data, flagged missing information, and guided loan officers through pricing, underwriting, and lender submission while keeping the source system in sync.',
      'Tech lead for a borrower-facing mortgage point-of-sale application (React, Node.js, PostgreSQL) that captured financial, employment, property, asset, liability, and co-borrower details and produced MISMO 3.4 files for loan origination systems.',
    ],
  },
  {
    organization: 'La Net Team Software Solutions',
    location: 'Surat, India',
    roles: [
      { title: 'Full Stack Developer', start: '2016-07', end: '2018-04' },
      { title: 'Software Engineering Intern', start: '2016-01', end: '2016-06' },
    ],
    highlights: [
      'Built a workplace operations platform (React, Node.js, PostgreSQL) combining calendar and recurring-event scheduling, video conferencing, attendance, leave tracking, and shared contacts.',
      'Delivered client projects across single sign-on and social authentication, SQL Server health monitoring, investment portfolio dashboards, a Stripe Connect tutoring marketplace, and mobile app backends.',
    ],
  },
];

// TODO: prune to what you are happy to be interviewed on.
export const skills: SkillGroup[] = [
  { label: 'Languages', items: ['TypeScript', 'JavaScript', 'Python', 'Java'] },
  { label: 'Frontend', items: ['React', 'Angular', 'HTML', 'CSS', 'Tailwind CSS'] },
  { label: 'Mobile', items: ['React Native', 'iOS', 'Android'] },
  { label: 'Backend', items: ['Node.js', 'GraphQL', 'REST APIs', 'Serverless'] },
  {
    label: 'Data',
    items: ['PostgreSQL', 'SQL Server', 'MySQL', 'MongoDB', 'DynamoDB'],
  },
  { label: 'Integrations', items: ['Stripe Connect', 'MISMO 3.4', 'OAuth / SSO'] },
];

export const education = {
  degree: 'B.Tech, Computer Science Engineering',
  institution: 'Uka Tarsadia University',
  year: '2016',
};

const monthFormatter = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export const formatResumeDate = (value?: string) =>
  value ? monthFormatter.format(new Date(`${value}-01T00:00:00Z`)) : 'Present';

export const formatResumeRange = (start: string, end?: string) =>
  `${formatResumeDate(start)} – ${formatResumeDate(end)}`;

/** The span an organization covers across all of its roles. */
export const entryRange = (entry: ResumeEntry) => {
  const starts = entry.roles.map((role) => role.start).toSorted();
  const ends = entry.roles.map((role) => role.end);
  const end = ends.includes(undefined)
    ? undefined
    : ends.filter((value): value is string => Boolean(value)).toSorted().at(-1);
  return formatResumeRange(starts[0], end);
};
