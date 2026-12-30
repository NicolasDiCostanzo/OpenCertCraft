import type { CertBundleMeta } from '../types.ts'

export function shownCode(certs: CertBundleMeta[], examCode: string): string {
  return certs.find((cert) => cert.exam.code === examCode)?.displayCode ?? examCode
}
