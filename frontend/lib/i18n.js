'use client'
// lib/i18n.js

import { createContext, useContext, useState } from 'react'

export const translations = {
  en: {
    // Nav
    newChat: 'New Chat',
    chatHistory: 'Chat History',
    documents: 'Documents',
    memory: 'Memory',
    usage: 'Usage',
    settings: 'Settings',
    admin: 'Admin',
    recent: 'Recent',
    tokensUsed: 'Tokens used',

    // TopBar
    secureRAG: 'Secure RAG enabled',

    // Chat
    howCanIHelp: 'How can I help you today?',
    chatSubtitle: 'Ask me anything about your documents, infrastructure, or compliance requirements.',
    askAnything: 'Ask anything...',
    dataNotUsed: 'Data never used for training · Hosted in Sweden',
    groundedIn: 'Grounded in',
    sources: 'sources',
    memoryContextUsed: 'Memory context used',
    copy: 'Copy',
    regenerate: 'Regenerate',
    suggestions: [
      'Explain our multi-tenant security architecture',
      'Summarize the compliance report for 2026',
      'What does the infrastructure runbook say about incident response?',
      'Review our data pipeline specification',
    ],

    // Chat History
    chatHistoryTitle: 'Chat History',
    conversations: 'conversations',
    conversation: 'conversation',
    searchConversations: 'Search conversations…',
    noResults: 'No results found',
    nothingMatched: 'Nothing matched',
    noConversations: 'No conversations yet',
    startNewChat: 'Start a new chat to get going',
    messages: 'messages',
    grounded: 'grounded',
    justNow: 'just now',
    yesterday: 'Yesterday',
    today: 'Today',
    last7Days: 'Last 7 days',
    older: 'Older',
    deleteChat: 'Delete chat',

    // Documents
    documentsTitle: 'Documents',
    documentsSubtitle: 'Manage your knowledge base for RAG-powered responses',
    upload: 'Upload',
    searchDocuments: 'Search documents...',
    dragDrop: 'Drag & drop files here, or',
    clickToBrowse: 'click to browse',
    fileTypes: 'PDF, DOCX, MD, TXT, YAML up to 50MB',
    name: 'Name',
    status: 'Status',
    chunks: 'Chunks',
    size: 'Size',
    uploaded: 'Uploaded',
    actions: 'Actions',
    embedded: 'Embedded',
    processing: 'Processing',
    error: 'Error',

    // Memory
    memoryTitle: 'Memory',
    memorySubtitle: 'Context Claude remembers from your previous conversations',

    // Usage
    usageTitle: 'Usage',
    usageSubtitle: 'Token consumption and resource usage for your workspace',
    tokensUsedStat: 'Tokens Used',
    docsEmbedded: 'Documents Embedded',
    activeChats: 'Active Chats',
    thisMonth: 'This month',
    totalChunks: 'total chunks',
    ofTotal: 'of',
    tokenUsage: 'Token Usage',

    // Settings
    settingsTitle: 'Settings',
    apiKeys: 'API Keys',
    productionKey: 'Production Key',
    stagingKey: 'Staging Key',
    reveal: 'Reveal',
    hide: 'Hide',
    notifications: 'Notifications',
    usageAlerts: 'Usage threshold alerts',
    docUpdates: 'Document processing updates',
    securityNotifs: 'Security notifications',
    securityCompliance: 'Security & Compliance',
    dataResidency: 'Data Residency',
    encryption: 'Encryption',
    gdprStatus: 'GDPR Status',
    dataTraining: 'Data Training',
    neverUsed: 'Never used for model training',
    compliant: 'Compliant',
    language: 'Language',
    languageLabel: 'Interface Language',
    languageHint: 'Choose your preferred language for the interface.',

    // Control Tower
    controlTower: 'Control Tower',
    tenants: 'Tenants',
    usageAnalytics: 'Usage Analytics',
    systemHealth: 'System Health',
    jobQueue: 'Job Queue',
    logs: 'Logs',
    infrastructure: 'Infrastructure',
    security: 'Security',
    production: 'Production',
    searchTenants: 'Search tenants...',
    tenant: 'Tenant',
    plan: 'Plan',
    users: 'Users',
    storage: 'Storage',
    tokens: 'Tokens',
    created: 'Created',
    active: 'Active',
    trial: 'Trial',
    suspended: 'Suspended',
    tenantsCount: 'tenants',
    activeCount: 'active',
  },

  sv: {
    // Nav
    newChat: 'Ny chatt',
    chatHistory: 'Chatthistorik',
    documents: 'Dokument',
    memory: 'Minne',
    usage: 'Användning',
    settings: 'Inställningar',
    admin: 'Admin',
    recent: 'Senaste',
    tokensUsed: 'Tokens använda',

    // TopBar
    secureRAG: 'Säker RAG aktiverad',

    // Chat
    howCanIHelp: 'Hur kan jag hjälpa dig idag?',
    chatSubtitle: 'Fråga mig vad som helst om dina dokument, infrastruktur eller efterlevnadskrav.',
    askAnything: 'Fråga vad som helst...',
    dataNotUsed: 'Data används aldrig för träning · Hostad i Sverige',
    groundedIn: 'Grundad i',
    sources: 'källor',
    memoryContextUsed: 'Minneskontext använd',
    copy: 'Kopiera',
    regenerate: 'Generera om',
    suggestions: [
      'Förklara vår säkerhetsarkitektur för flera klienter',
      'Sammanfatta efterlevnadsrapporten för 2026',
      'Vad säger infrastrukturhandboken om incidenthantering?',
      'Granska vår datapipeline-specifikation',
    ],

    // Chat History
    chatHistoryTitle: 'Chatthistorik',
    conversations: 'konversationer',
    conversation: 'konversation',
    searchConversations: 'Sök konversationer…',
    noResults: 'Inga resultat hittades',
    nothingMatched: 'Inget matchade',
    noConversations: 'Inga konversationer än',
    startNewChat: 'Starta en ny chatt för att komma igång',
    messages: 'meddelanden',
    grounded: 'grundad',
    justNow: 'just nu',
    yesterday: 'Igår',
    today: 'Idag',
    last7Days: 'Senaste 7 dagarna',
    older: 'Äldre',
    deleteChat: 'Ta bort chatt',

    // Documents
    documentsTitle: 'Dokument',
    documentsSubtitle: 'Hantera din kunskapsbas för RAG-drivna svar',
    upload: 'Ladda upp',
    searchDocuments: 'Sök dokument...',
    dragDrop: 'Dra och släpp filer här, eller',
    clickToBrowse: 'klicka för att bläddra',
    fileTypes: 'PDF, DOCX, MD, TXT, YAML upp till 50MB',
    name: 'Namn',
    status: 'Status',
    chunks: 'Delar',
    size: 'Storlek',
    uploaded: 'Uppladdad',
    actions: 'Åtgärder',
    embedded: 'Inbäddad',
    processing: 'Bearbetar',
    error: 'Fel',

    // Memory
    memoryTitle: 'Minne',
    memorySubtitle: 'Kontext som Claude kommer ihåg från dina tidigare konversationer',

    // Usage
    usageTitle: 'Användning',
    usageSubtitle: 'Tokenförbrukning och resursanvändning för din arbetsyta',
    tokensUsedStat: 'Tokens använda',
    docsEmbedded: 'Dokument inbäddade',
    activeChats: 'Aktiva chattar',
    thisMonth: 'Denna månad',
    totalChunks: 'totala delar',
    ofTotal: 'av',
    tokenUsage: 'Tokenanvändning',

    // Settings
    settingsTitle: 'Inställningar',
    apiKeys: 'API-nycklar',
    productionKey: 'Produktionsnyckel',
    stagingKey: 'Testmiljönyckel',
    reveal: 'Visa',
    hide: 'Dölj',
    notifications: 'Aviseringar',
    usageAlerts: 'Varningar för användningsgräns',
    docUpdates: 'Uppdateringar för dokumentbearbetning',
    securityNotifs: 'Säkerhetsaviseringar',
    securityCompliance: 'Säkerhet & efterlevnad',
    dataResidency: 'Datalagring',
    encryption: 'Kryptering',
    gdprStatus: 'GDPR-status',
    dataTraining: 'Dataträning',
    neverUsed: 'Används aldrig för modellträning',
    compliant: 'Efterlevs',
    language: 'Språk',
    languageLabel: 'Gränssnittsspråk',
    languageHint: 'Välj ditt föredragna språk för gränssnittet.',

    // Control Tower
    controlTower: 'Kontrolltorn',
    tenants: 'Klienter',
    usageAnalytics: 'Användningsanalys',
    systemHealth: 'Systemhälsa',
    jobQueue: 'Jobbkö',
    logs: 'Loggar',
    infrastructure: 'Infrastruktur',
    security: 'Säkerhet',
    production: 'Produktion',
    searchTenants: 'Sök klienter...',
    tenant: 'Klient',
    plan: 'Plan',
    users: 'Användare',
    storage: 'Lagring',
    tokens: 'Tokens',
    created: 'Skapad',
    active: 'Aktiv',
    trial: 'Provperiod',
    suspended: 'Avstängd',
    tenantsCount: 'klienter',
    activeCount: 'aktiva',
  },
}

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLang] = useState('en')
  const t = translations[lang]
  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n must be used within I18nProvider')
  return ctx
}
