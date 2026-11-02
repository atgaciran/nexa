export const ROLE_PATHS = {
  ADMIN: {
    dashboard: '/admin-dashboard',
    candidates: '/candidate',
    candidateNew: '/candidate/new',
    users: '/users',
    exams: '/exams',
    meetings: '/meetings',
    evaluations: '/evaluation',
    profile: '/profile',
  },
  TEKNIK_SORUMLU: {
    dashboard: '/supervisor-dashboard',
    candidates: '/tech-candidate',
    evaluations: '/tech-evaluation',
    exams: '/tech-exams',
    meetings: '/tech-meetings',
    profile: '/profile',
  },
  ADAY: {
    dashboard: '/my-status',
    exams: '/my-exams',
    meetings: '/my-meetings',
    kvkk: '/kvkk',
    profile: '/profile',
  },
} as const;

