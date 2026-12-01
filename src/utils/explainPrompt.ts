import { texts } from '../texts/en'
import type { Question, QuestionAnswer } from '../types'

const CHATGPT_URL = 'https://chatgpt.com/?q='

export function buildExplainUrl(
  question: Question,
  answer: QuestionAnswer | null,
  certName: string | undefined,
): string {
  const prompt = texts.explanationPrompt({
    question: question.question,
    options: question.options.map((option, i) => `${String.fromCharCode(65 + i)}. ${option}`).join('\n'),
    correctAnswer: [question.answers].flat().join(', '),
    pickedAnswer: answer?.selected.join(', ') ?? '',
    explainMistake: answer !== null && !answer.correct,
    certName,
  })
  return CHATGPT_URL + encodeURIComponent(prompt)
}
