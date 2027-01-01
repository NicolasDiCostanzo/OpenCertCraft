export interface CertFamily {
  id: string
  label: string
  codes: string[]
}

export const CERT_FAMILIES: readonly CertFamily[] = [
  { id: 'aws', label: 'AWS', codes: ['DVA-C02', 'DVA-C03', 'CLF-C02', 'AIF-C01', 'SAA-C03'] },
  { id: 'azure', label: 'Microsoft Azure', codes: ['AZ-900', 'AZ-104'] },
  { id: 'hashicorp', label: 'HashiCorp', codes: ['TA-004'] },
  { id: 'databricks', label: 'Databricks', codes: ['DBX-DEA'] },
  { id: 'anthropic', label: 'Anthropic', codes: ['CCA-F', 'CCA-F-exam-topics', 'CCAO-F', 'CCAR-P', 'CCDV-F'] },
  { id: 'gcp', label: 'Google Cloud', codes: ['GCP-ACE'] },
  { id: 'kubernetes', label: 'Kubernetes', codes: ['CKA', 'CKS'] },
  { id: 'scaleway', label: 'Scaleway', codes: ['SCW-FND', 'SCW-SA', 'SCW-SEC'] },
]

export const CERT_FAMILY: Record<string, string> = Object.fromEntries(
  CERT_FAMILIES.flatMap((family) => family.codes.map((code) => [code, family.id])),
)

export function familyCertCount(groups: { certs: { length: number } }[]): number {
  return groups.reduce((total, group) => total + group.certs.length, 0)
}
