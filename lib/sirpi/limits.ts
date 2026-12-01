/** How long a Sirpi contest problem may be (characters). Read by the form (app/(site)/studio/page.tsx and its counter in
 * ./contest.ts), the server check (lib/server/sirpi.ts postProblem) and the contest terms. */
export const PROBLEM_MAX = 500;
/** pages that show a problem in big type switch to a smaller size above this length (the problem page heading) */
export const PROBLEM_LONG = 140;
