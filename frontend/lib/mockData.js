// lib/mockData.js

export const mockDocuments = [
  { id: '1', name: 'security-architecture.pdf', status: 'embedded', chunks: 47, size: '2.4 MB', uploaded: '2026-02-24' },
  { id: '2', name: 'compliance-report-2026.docx', status: 'embedded', chunks: 32, size: '1.8 MB', uploaded: '2026-02-23' },
  { id: '3', name: 'api-documentation.md', status: 'embedded', chunks: 89, size: '340 KB', uploaded: '2026-02-22' },
  { id: '4', name: 'infrastructure-runbook.pdf', status: 'processing', chunks: null, size: '5.1 MB', uploaded: '2026-02-25' },
  { id: '5', name: 'data-pipeline-spec.yaml', status: 'embedded', chunks: 15, size: '120 KB', uploaded: '2026-02-20' },
  { id: '6', name: 'gdpr-policies.pdf', status: 'error', chunks: null, size: '3.2 MB', uploaded: '2026-02-19' },
]

export const mockTenants = [
  { id: '1', name: 'Acme Corporation', plan: 'Enterprise', users: 47, storage: '12.4 GB', tokens: '284k', status: 'active', created: '2025-08-14' },
  { id: '2', name: 'Nordic Health AB', plan: 'Professional', users: 12, storage: '3.2 GB', tokens: '89k', status: 'active', created: '2025-10-22' },
  { id: '3', name: 'Volvo Digital', plan: 'Enterprise', users: 83, storage: '28.1 GB', tokens: '512k', status: 'active', created: '2025-06-01' },
  { id: '4', name: 'Klarna AI Lab', plan: 'Enterprise', users: 31, storage: '8.7 GB', tokens: '178k', status: 'active', created: '2025-09-15' },
  { id: '5', name: 'Startup Nordic', plan: 'Starter', users: 3, storage: '0.4 GB', tokens: '12k', status: 'trial', created: '2026-02-10' },
  { id: '6', name: 'Ericsson Research', plan: 'Enterprise', users: 65, storage: '19.3 GB', tokens: '423k', status: 'active', created: '2025-07-20' },
  { id: '7', name: 'Legacy Corp', plan: 'Professional', users: 0, storage: '1.1 GB', tokens: '5k', status: 'suspended', created: '2025-11-03' },
]

export const mockApiKeys = {
  production: { masked: '1mx_prod_••••••••••••••k4f2', full: '1mx_prod_sk_live_EXAMPLE_KEY_k4f2' },
  staging: { masked: '1mx_stg_••••••••••••••a8b1', full: '1mx_stg_sk_test_EXAMPLE_KEY_a8b1' },
}

export const mockUser = {
  name: 'Admin User',
  plan: 'Enterprise Plan',
  tokensUsed: 42000,
  tokensTotal: 100000,
}

export const mockMemories = [
  { id: '1', content: 'User is an Admin at an enterprise company using Azure Sweden Central', created: '2026-02-24' },
  { id: '2', content: 'Prefers detailed technical explanations with security focus', created: '2026-02-23' },
  { id: '3', content: 'Working on multi-tenant architecture with PostgreSQL RLS', created: '2026-02-22' },
  { id: '4', content: 'Infrastructure migration from on-prem to Azure is in progress', created: '2026-02-21' },
]
