import { texts } from '../texts/en'
import type { Question, QuestionAnswer } from '../types'

const CHATGPT_URL = 'https://chatgpt.com/?q='

export function buildExplainUrl(
  question: Question,
  answer: QuestionAnswer | null,
  certName: string | undefined,
): string {
  const given = answer?.selected.length ? answer : null
  const prompt = texts.explanationPrompt({
    question: question.question,
    options: question.options.map((option, i) => `${String.fromCharCode(65 + i)}. ${option}`).join('\n'),
    correctAnswer: [question.answers].flat().join(', '),
    pickedAnswer: given?.selected.join(', ') ?? '',
    explainMistake: given !== null && !given.correct,
    certName,
  })
  return CHATGPT_URL + encodeURIComponent(prompt)
}
