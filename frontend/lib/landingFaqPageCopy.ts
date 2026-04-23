export type FaqCategory =
  | 'Support'
  | 'Account'
  | 'Features'
  | 'Security'
  | 'Other';

export type LandingLang = 'en' | 'sv';

export const FAQ_CATEGORIES: FaqCategory[] = [
  'Support',
  'Account',
  'Features',
  'Security',
  'Other',
];

export type FaqPageItem = {
  category: FaqCategory;
  question: string;
  answer: string;
};

type FaqPageBundle = {
  title: string;
  subtitle: string;
  categoryLabels: Record<FaqCategory, string>;
  items: FaqPageItem[];
};

const EN: FaqPageBundle = {
  title: "We've got answers",
  subtitle:
    "Everything you need to know about Lomex AI. Can't find what you're looking for? Contact our support team.",
  categoryLabels: {
    Support: 'Support',
    Account: 'Account',
    Features: 'Features',
    Security: 'Security',
    Other: 'Other',
  },
  items: [
    {
      category: 'Support',
      question: 'Is there a free version?',
      answer:
        'Yes! Lomex AI offers a free trial so you can explore the platform before committing. The trial gives you access to core features — AI chat, document uploads, and team memory — for a set period.',
    },
    {
      category: 'Support',
      question: 'How does billing work?',
      answer:
        'After your trial, you can choose a plan that fits your team size and needs. We prefer to discuss pricing directly with you to find the right fit. Contact us and we will get back to you promptly.',
    },
    {
      category: 'Support',
      question: 'How do I get help if I have a problem?',
      answer:
        'Our support team is available by email and through the in-app chat. We aim to respond to all queries within one business day.',
    },
    {
      category: 'Account',
      question: 'How do I invite team members?',
      answer:
        'Go to Settings, then Team, and enter your colleagues email addresses. They will receive an invitation link to join your workspace immediately.',
    },
    {
      category: 'Account',
      question: 'Can I change my email or password?',
      answer:
        'Yes. Navigate to Settings then Account to update your email address, password, or other profile details at any time.',
    },
    {
      category: 'Account',
      question: 'What happens if I forget my password?',
      answer:
        'Click Forgot password on the login page and we will send a reset link to your registered email address within a few minutes.',
    },
    {
      category: 'Features',
      question: 'What AI models does Lomex AI use?',
      answer:
        'Lomex AI uses leading large language models to power its assistant features. The models are updated regularly as better versions become available, ensuring you always have access to the best AI.',
    },
    {
      category: 'Features',
      question: 'Can I upload my own documents?',
      answer:
        'Yes. You can upload PDFs, Word documents, spreadsheets, and other common file types. The AI will index them so you can ask questions and get answers directly from your own content.',
    },
    {
      category: 'Features',
      question: 'Does Lomex AI support voice and audio?',
      answer:
        'Yes. You can upload audio files or record directly in the app. Lomex AI transcribes the audio, produces a summary, and can extract action items automatically.',
    },
    {
      category: 'Security',
      question: 'How is my data protected?',
      answer:
        'All data is encrypted in transit using TLS and at rest using AES-256 encryption. Access is controlled by role-based permissions and we conduct regular security audits.',
    },
    {
      category: 'Security',
      question: 'Does Lomex AI use my data to train AI models?',
      answer:
        'No. Your data is private to your organisation and is never used to train shared AI models. We maintain strict data isolation between all customers.',
    },
    {
      category: 'Security',
      question: 'Where is my data stored?',
      answer:
        'Data is stored on secure, EU-based servers in compliance with GDPR requirements. We do not transfer your data outside the European Economic Area without your explicit consent.',
    },
    {
      category: 'Other',
      question: 'Is Lomex AI available in Swedish?',
      answer:
        'Yes. The platform is fully available in both Swedish and English. Language can be switched in your account settings at any time.',
    },
    {
      category: 'Other',
      question: 'Can I request new features?',
      answer:
        'Absolutely. We actively gather feedback from our users to shape the product roadmap. Use the feedback button in the app or contact us directly to share your ideas.',
    },
    {
      category: 'Other',
      question: 'What does the roadmap look like?',
      answer:
        'We are continuously developing Lomex AI. Upcoming features include deeper integrations with common business tools, advanced analytics, and expanded multilingual support. Stay tuned for updates.',
    },
  ],
};

const SV: FaqPageBundle = {
  title: 'Vi har svaren',
  subtitle:
    'Allt du behöver veta om Lomex AI. Hittar du inte det du söker? Kontakta vårt supportteam.',
  categoryLabels: {
    Support: 'Support',
    Account: 'Konto',
    Features: 'Funktioner',
    Security: 'Säkerhet',
    Other: 'Övrigt',
  },
  items: [
    {
      category: 'Support',
      question: 'Finns det en gratisversion?',
      answer:
        'Ja! Lomex AI erbjuder en kostnadsfri provperiod så att du kan utforska plattformen innan du bestämmer dig. Provperioden ger tillgång till kärnfunktioner — AI-chatt, dokumentuppladdning och teamminne — under en begränsad tid.',
    },
    {
      category: 'Support',
      question: 'Hur fungerar fakturering?',
      answer:
        'Efter provperioden kan du välja en plan som passar teamets storlek och behov. Vi föredrar att diskutera prissättning direkt med dig för att hitta rätt lösning. Kontakta oss så återkommer vi skyndsamt.',
    },
    {
      category: 'Support',
      question: 'Hur får jag hjälp om något går fel?',
      answer:
        'Vårt supportteam nås via e-post och i appens chatt. Vi strävar efter att svara på alla ärenden inom en arbetsdag.',
    },
    {
      category: 'Account',
      question: 'Hur bjuder jag in teammedlemmar?',
      answer:
        'Gå till Inställningar, sedan Team, och ange kollegornas e-postadresser. De får en inbjudanlänk för att gå med i arbetsytan direkt.',
    },
    {
      category: 'Account',
      question: 'Kan jag byta e-post eller lösenord?',
      answer:
        'Ja. Gå till Inställningar och sedan Konto för att uppdatera e-postadress, lösenord eller andra profiluppgifter när som helst.',
    },
    {
      category: 'Account',
      question: 'Vad händer om jag glömmer lösenordet?',
      answer:
        'Klicka på Glömt lösenord på inloggningssidan så skickar vi en återställningslänk till din registrerade adress inom några minuter.',
    },
    {
      category: 'Features',
      question: 'Vilka AI-modeller använder Lomex AI?',
      answer:
        'Lomex AI använder ledande språkmodeller för assistentfunktionerna. Modellerna uppdateras regelbundet när bättre versioner finns tillgängliga.',
    },
    {
      category: 'Features',
      question: 'Kan jag ladda upp egna dokument?',
      answer:
        'Ja. Du kan ladda upp PDF-filer, Word-dokument, kalkylark och andra vanliga format. AI:n indexar dem så att du kan ställa frågor och få svar direkt från ditt material.',
    },
    {
      category: 'Features',
      question: 'Stöder Lomex AI röst och ljud?',
      answer:
        'Ja. Du kan ladda upp ljudfiler eller spela in direkt i appen. Lomex AI transkriberar, sammanfattar och kan plocka ut åtgärdspunkter automatiskt.',
    },
    {
      category: 'Security',
      question: 'Hur skyddas mina data?',
      answer:
        'All data krypteras under överföring med TLS och i vila med AES-256. Åtkomst styrs med rollbaserade behörigheter och vi genomför regelbundna säkerhetsgranskningar.',
    },
    {
      category: 'Security',
      question: 'Används mina data för att träna AI-modeller?',
      answer:
        'Nej. Dina data tillhör er organisation och används aldrig för att träna delade AI-modeller. Vi har strikt isolering mellan alla kunder.',
    },
    {
      category: 'Security',
      question: 'Var lagras mina data?',
      answer:
        'Data lagras på säkra servrar inom EU i enlighet med GDPR. Vi överför inte dina data utanför EES utan ditt uttryckliga samtycke.',
    },
    {
      category: 'Other',
      question: 'Finns Lomex AI på svenska?',
      answer:
        'Ja. Plattformen finns fullt ut på både svenska och engelska. Språk byter du när som helst under kontoinställningar.',
    },
    {
      category: 'Other',
      question: 'Kan jag önska nya funktioner?',
      answer:
        'Absolut. Vi samlar aktivt in synpunkter för produktplanen. Använd feedbackknappen i appen eller kontakta oss direkt med dina idéer.',
    },
    {
      category: 'Other',
      question: 'Hur ser färdplanen ut?',
      answer:
        'Vi utvecklar Lomex AI kontinuerligt. Kommande förbättringar inkluderar djupare integrationer med vanliga affärsverktyg, avancerad analys och utökat flerspråksstöd.',
    },
  ],
};

export function getFaqPageCopy(lang: LandingLang): FaqPageBundle {
  return lang === 'sv' ? SV : EN;
}
