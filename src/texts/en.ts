import { appName } from '../brand.ts'

export const texts = {
  appTitle: 'Home',
  seoSiteTitle: `${appName} | Free certification practice tests and mock exams`,
  seoSiteDescription:
    'Free practice tests and mock exams for IT certifications, with a real exam simulation, topic filters and explanations. No account required, with optional sign-in to sync your progress across devices.',
  seoPageTitle: (label: string) => `${label} | ${appName}`,
  seoCertTitle: (name: string, code: string) => `${code} practice test: ${name} | ${appName}`,
  seoCertHeading: (name: string, code: string) =>
    `${name.includes(`(${code})`) ? name : `${name} (${code})`} practice test`,
  seoCertDomainsTitle: 'Exam domains',
  aboutExamTitle: (code: string) => `About the ${code} exam`,
  officialGuideLabel: 'Official exam guide',
  mockExamTipTitle: 'New to this certification? Start with a mock exam.',
  mockExamTipBody:
    'Take a mock exam first (Exam mode) to find your biggest gaps. Your results are broken down by exam domain and by theme, so you can see precisely which concepts to work on first and start there.',
  sampleQuestionsTitle: 'Example practice questions',
  showAnswer: 'Show answer',
  relatedCertsTitle: 'More certifications from the same provider',
  seoCertDomainItem: (topic: string, weight: number | null) => (weight === null ? topic : `${topic} (${weight}%)`),
  seoRouteTitles: {
    'cert-selector': 'Choose your certification',
    auth: 'Sign in',
    'quiz-configure': 'Configure your quiz',
    'quiz-session': 'Quiz in progress',
    'quiz-review': 'Quiz results',
    'quiz-history-review': 'Quiz history',
    'topic-review': 'Question review',
    'theme-review': 'Question review',
    'flagged-review': 'Flagged questions',
    'wrong-review': 'Wrong questions',
    'not-found': 'Page not found',
  } as Record<string, string>,
  headerBrand: appName,
  selectCertification: 'Choose your certification',
  favoriteAdd: 'Add to favorites',
  favoriteRemove: 'Remove from favorites',
  favorites: 'Favorites',
  favoriteEmptyState: 'Tap the heart on a certification to add it here.',
  emptyStateBefore: 'No certification bundles loaded. Valid bundles placed in',
  emptyStateHighlight: 'src/assets/',
  emptyStateAfter: 'are discovered automatically at build time.',
  questionBankLabel: 'Question bank',
  realExamLabel: 'Real exam',
  realExamValue: (count: number) => `${count} question${count === 1 ? '' : 's'}`,
  timeLimitLabel: 'Time limit',
  timeLimitValue: (minutes: number) => `${minutes} minute${minutes === 1 ? '' : 's'}`,
  passingScoreLabel: 'Passing score',
  startQuizCta: 'New quiz →',
  defaultsHint: 'Your default settings for this certification is applied each time you open this page. It is stored in this browser only.',
  defaultsSave: 'Save these settings as default',
  defaultsSaved: 'Saved as default',
  defaultsReset: 'Restore saved default',
  defaultsClear: 'Delete saved default',
  viewDashboardCta: 'View dashboard →',
  retiredNotice: (date: string) => `Retired, will be removed after ${date}.`,
  retiredWarning: (code: string, date: string) => `${code} is retired and will be removed after ${date}.`,
  retiredReplacement: (code: string) => `${code} will still be available.`,
  certNameWithCode: (name: string, code: string) => `${name} (${code})`,
  retiredContactBefore: 'Questions about this?',
  retiredContactLink: 'Open a GitHub issue',
  requestNoticeBefore: 'A bug? An issue with a question? Missing a certification?',
  requestNoticeLink: 'open a GitHub issue',
  modeLabel: 'Mode',
  modePreparation: 'Prep',
  modePreparationDescription: 'Optional timer. Can click "Submit answer" to reveal the answer.',
  modeExam: 'Exam',
  modeExamDescription: 'Real exam conditions: fixed settings, answers revealed once the quiz is over.',
  examSettingsLabel: 'Real exam settings',
  examReplayUnavailable: (needed: number, available: number) => `needs ${needed}, but ${available} available`,
  examReadyValue: (count: number) => `${count} question${count === 1 ? '' : 's'}, sampled at random`,
  examPoolTooSmallWarning: 'Not enough questions to build a full exam.',
  replayLabel: 'Replay mode',
  replayAll: 'All questions',
  replayWrong: 'I got wrong',
  replayFlagged: 'Flagged',
  replayWrongOrFlagged: 'I got wrong + flagged',
  replayWrongOrFlaggedDescription: 'Every question in either list, each once.',
  replayUnattempted: 'Unattempted',
  timerLabel: 'Timer',
  timerEnable: 'Time this quiz',
  timerMinutesLabel: 'Duration in minutes',
  timerMinutesUnit: 'minutes',
  countLabel: 'Number of questions',
  countAll: (n: number) => `All matching (${n})`,
  countCustomLabel: 'Custom count',
  includeLabel: 'Include themes',
  excludeLabel: 'Exclude themes',
  topicsLabel: 'Topics',
  topicsAllOption: 'All',
  matchTagsLabel: 'Match tags',
  matchGroupsLabel: 'Match groups',
  quickSetupLabel: 'Quick setup',
  filterQuestionsLabel: 'Filter questions',
  matchAny: 'Match any',
  matchAll: 'Match all',
  matchAnyGroups: 'Match any group',
  matchAllGroups: 'Match all groups',
  matchingCountValue: (n: number) => `${n} question${n === 1 ? '' : 's'} match your filters`,
  noMatchWarning: 'No question matches your filters — widen them.',
  repoLinkLabel: 'GitHub repository',
  sponsorLinkLabel: 'Sponsor the project',
  themeToggle: (dark: boolean) => (dark ? 'Switch to light mode' : 'Switch to dark mode'),
  questionOf: (n: number, total: number) => `Question ${n} of ${total}`,
  previous: 'Previous',
  next: 'Next',
  finish: 'Finish quiz',
  flag: 'Flag for review',
  unflag: 'Remove flag',
  flagged: 'Flagged',
  promptImageAlt: 'Prompt image',
  correct: 'Correct',
  incorrect: 'Incorrect',
  explanation: 'Explanation',
  explainWithAi: 'Explain with AI',
  explanationPrompt: ({ question, options, correctAnswer, pickedAnswer, explainMistake, certName }: {
    question: string
    options: string
    correctAnswer: string
    pickedAnswer: string
    explainMistake: boolean
    certName?: string
  }) => {
    const sections: [string, string][] = [
      ['Correct Answer', 'Identify the correct answer and explain WHY it is correct in 2-3 sentences.'],
      ...(explainMistake
        ? [['Why My Answer Is Wrong', `Focus particularly on my selected answer (${pickedAnswer}) but also quickly explain why other options are wrong. Say which of my selected options are wrong and why, which correct options I missed, and what misconception or key detail I overlooked. Be direct and concise.`] as [string, string]]
        : []),
      ['Other Options', 'Briefly explain why the remaining incorrect options are wrong. One short sentence per option.'],
      ['Exam Takeaway', 'Give me the essential concept or rule to remember for the exam in 1-2 sentences.'],
    ]
    const structure = sections.map(([title, body], i) => `### ${i + 1}. ${title}\n${body}`).join('\n\n')
    return `
Act as an experienced ${certName || "IT"} certification instructor.

Explain the following exam question to help me understand the correct answer and learn from my mistakes.

## Question
${question}

## Answer Options
${options}

## My Selected Answer
${pickedAnswer || "No answer selected"}

## Correct Answer
${correctAnswer}

## Instructions

Structure your explanation using these sections:

${structure}

## STRICT LENGTH AND STYLE RULES
- Maximum 150 words for the entire explanation (excluding the question and answer options).
- Be SHORT, direct, and precise.
- Prioritize the reasoning behind the correct answer and why my selected answer is wrong.
- Focus exclusively on the crucial exam concepts.
- Do not provide lengthy introductions or conclusions.
- Do not repeat information across sections.
- No lengthy workflows, step-by-step breakdowns, or unnecessary examples.
- No tables.
- Avoid explaining basic concepts unless necessary to understand the answer.
- Use simple language while preserving technical accuracy.
- Every sentence must provide meaningful learning value.

Think of this as a concise exam revision note, NOT a textbook explanation.

The objective is to understand the mistake, grasp the key concept, and remember what matters for the certification exam.
`
  },
  topic: 'Topic',
  yourAnswer: 'Your answer',
  correctAnswer: 'Correct answer',
  noAnswer: 'No answer selected',
  timeUp: 'Time is up',
  submit: 'Submit answer',
  reviewTitle: 'Quiz review',
  passed: 'Passed',
  failed: 'Did not pass',
  correctCount: (n: number, total: number) => `${n} of ${total} correct`,
  projectedScaledScore: (score: number, scale: number) => `Projected scaled score: ${score} / ${scale}`,
  scaledScoreDisclaimer: 'This projected score is a linear projection and does not reflect the official certification scoring algorithm.',
  scoreBreakdownByTopic: 'Score by topic',
  scoreBreakdownByTheme: 'Score by theme',
  selectQuestionHint: 'Select a question to review its details.',
  themeGroupDisplay: (groupLabel: string, values: string[]) => `${groupLabel}: ${values.join(', ')}`,
  toCertsList: '← Certifications list',
  quizzesTaken: 'Quizzes taken',
  overallAccuracy: 'Overall accuracy',
  correctAnswers: 'Correct answers',
  quizHistory: 'Quiz history',
  noQuizzesTaken: 'No quizzes taken yet.',
  historyPageSizeLabel: 'Per page',
  historyPageSizeAll: 'All',
  previousPage: 'Previous',
  nextPage: 'Next',
  pageGap: '...',
  pageLabel: (page: number) => `Page ${page}`,
  completedIn: (duration: string) => `Completed in ${duration} `,
  replayToggleWrong: (count: number) => `Wrong (${count})`,
  replayToggleFlagged: (count: number) => `Flagged (${count})`,
  replayStart: 'Replay',
  replayConfirmTitle: 'Abandon the current quiz?',
  replayConfirmMessage: (certCode?: string) =>
    `Your unfinished ${certCode ? `${certCode} ` : ''}quiz will be lost if you start this replay.`,
  questionsCount: (count: number) => `${count} question${count === 1 ? '' : 's'}`,
  review: 'Review',
  flaggedOnly: 'Review flagged only',
  wrongOnly: 'Review wrong only',
  reviewWrong: 'Review wrong questions only',
  delete: 'Delete',
  deleteQuizTitle: 'Delete quiz',
  deleteQuizMessage: 'Are you sure you want to delete this quiz from your history? This can change which questions count as wrong or unattempted.',
  mergeQuizzes: 'Merge',
  mergeSelected: (count: number) => `Merge selected (${count})`,
  mergeQuizzesTitle: 'Merge quizzes',
  mergeQuizzesMessage: (count: number, overlap: number) =>
    `Merge these ${count} quizzes into one? The originals will be replaced by a single entry.` +
    (overlap > 0
      ? ` ${overlap} question${overlap === 1 ? ' appears' : 's appear'} in more than one of them: each is counted once, using your most recent attempt, so your all-time totals may decrease.`
      : ''),
  mergeInvalidDates: 'These quizzes cannot be merged: at least two of them need valid start and finish dates, and their durations must add up to a valid total. Nothing was changed.',
  resetAllTitle: 'Reset all progress',
  resetAllMessage: 'This will delete all quiz history and reset per-question progress for this certification. This cannot be undone.',
  resetAllHidesCert: (code: string) => `${code} is retired: after this reset, it will no longer appear in your certification lists.`,
  resetAll: 'Reset all',
  cancel: 'Cancel',
  quizNotFoundTitle: 'Quiz not found',
  quizNotFoundMessage: 'This quiz is no longer in your history. It may have been deleted or reset.',
  noQuestionsFoundMessage: 'No questions found for this topic or theme.',
  topicReviewTitle: (topic: string) => `Topic: ${topic} `,
  themeReviewTitle: (theme: string, value: string) => `${theme}: ${value} `,
  flaggedReviewTitle: 'Flagged questions',
  reviewWrongTitle: 'Wrong questions',
  questionsForTopic: (topic: string) => `Questions for topic "${topic}"`,
  questionsForTheme: (value: string) => `Questions for theme "${value}"`,
  flaggedQuestions: 'Questions you have flagged for review',
  goBackToDashboard: '← To dashboard',
  questionBankValue: (n: number) => `${n} questions`,
  questionBankTotal: (n: number) => `${n.toLocaleString('en-US')} questions`,
  examsIncluded: (n: number) => `${n} certifications available`,
  collapseAllLabel: 'Collapse all',
  expandAllLabel: 'Expand all',
  familyCertCount: (n: number) => `${n} certification${n === 1 ? '' : 's'} `,
  welcomeEyebrowPoints: ['100% free', 'No account required', 'Tailor practice tests to the topics you need'],
  welcomeIntroTitle: 'Free certification practice tests and mock exams',
  welcomeHowItWorksTitle: 'How it works',
  welcomeNoAccount: 'Start practicing now',
  welcomeNoAccountDesc:
    'No account needed. Progress stays in this browser — sign in later to sync it everywhere.',
  welcomeNoAccountDescNoSync:
    'No account needed. Progress stays in this browser only — clearing site data or using private browsing erases it.',
  welcomeNoAccountCta: 'Choose your certification →',
  welcomeNewAccountCta: 'Create an account →',
  welcomeExistingAccountCta: 'Sign in →',
  welcomeSyncTitle: 'Want your progress on every device?',
  welcomeSyncDesc: 'Create a free account, or sign in to an existing one, to sync your progress across devices.',
  welcomeSyncDescNoSync: 'Sync is not enabled yet, but you can still create an account on this device.',
  welcomeUploadData: 'Upload my local data',
  welcomeUploadDataDesc: 'This browser has saved progress. Sign in to merge it into your account and sync it everywhere.',
  welcomeUploadDataCta: 'Upload my data →',
  authSignInTitle: 'Sign in',
  authSignUpTitle: 'Create an account',
  authEmailLabel: 'Email',
  authPasswordLabel: 'Password',
  authSignInCta: 'Sign in →',
  authSignUpCta: 'Create account →',
  authConfirmTitle: 'Check your inbox',
  authConfirmHint: 'We sent a verification code to your email address. Enter it below to activate your account.',
  authConfirmCodeLabel: 'Verification code',
  authConfirmCta: 'Verify and continue →',
  authSwitchToSignUp: 'No account yet? Create one',
  authSwitchToSignIn: 'Already have an account? Sign in',
  authUploadHint: 'The progress saved in this browser will be merged into the account you sign in with.',
  authSwitchToReset: 'Forgot your password?',
  authSwitchToConfirm: 'Never confirmed your account? Send a new code',
  authResetTitle: 'Reset your password',
  authResetHint: 'Enter your account email address and we will send you a reset code.',
  authResetCta: 'Send reset code →',
  authResetRequestError: 'Could not send the reset code. Check the email address and try again.',
  authResetConfirmTitle: 'Enter your reset code',
  authResetConfirmHint: 'We sent a reset code to your email address. Enter it below together with your new password.',
  authNewPasswordLabel: 'New password',
  authResetConfirmCta: 'Set new password and sign in →',
  authResetConfirmError: 'Password reset failed. Check the code and your new password, then try again.',
  authResetCompleted: 'Your password has been reset. Sign in with your new password.',
  authResendCode: "Didn't get the code? Send it again",
  authCodeResent: 'A new code was sent to your email address.',
  authResendError: 'Could not resend the code. Try again in a moment.',
  authSignInError: 'Sign-in failed. Check your email and password, then try again.',
  authUnconfirmedNotice: 'Your account still needs to be verified. Enter the code we emailed you.',
  signIn: 'Sign in',
  authSignUpError: 'Account creation failed. Check your details and try again.',
  authWeakPasswordError: 'Password must be at least 6 characters.',
  authConfirmError: 'Verification failed. Check the code and try again.',
  authConfirmCompleted: 'Your account is verified. Sign in with your password.',
  signOut: 'Sign out',
  notFoundTitle: 'Page not found',
  notFoundDescription:
    'This page does not exist. The link may be broken, or the address may have a typo.',
  notFoundPathLabel: 'Requested path',
  notFoundHomeCta: '← Back to home',
  notFoundCertsCta: 'Browse certifications →',
  syncFailed: 'Synchronization failed. Your local data is safe; try again later.',
  dismiss: 'Dismiss',
}
