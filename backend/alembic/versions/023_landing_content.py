"""Landing page CMS content table with EN/SV seed data.

Revision ID: 023
Revises: 022
Create Date: 2026-04-17
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy import text

revision = "023_landing_content"
down_revision = "022_per_user_otp_preference"
branch_labels = None
depends_on = None

# ---------------------------------------------------------------------------
# Seed data: (section, key, en, sv, field_type)
# ---------------------------------------------------------------------------
SEED = [
    # HERO
    ("hero", "headline", "Your team, powered by AI", "Ditt team, drivet av AI", "text"),
    ("hero", "subheadline", "Lomex AI is the intelligent workspace for AI chat, smart documents, and team memory.", "Lomex AI är den intelligenta arbetsytan för AI-chatt, smarta dokument och teamminne.", "textarea"),
    ("hero", "feature1_title", "AI Conversations", "AI-konversationer", "text"),
    ("hero", "feature1_desc", "Chat with AI trained on your company data and documents.", "Chatta med AI tränad på ditt företags data och dokument.", "text"),
    ("hero", "feature2_title", "Smart Documents", "Smarta dokument", "text"),
    ("hero", "feature2_desc", "Upload, search, and analyse documents instantly.", "Ladda upp, sök och analysera dokument direkt.", "text"),
    ("hero", "feature3_title", "Team Memory", "Teamminne", "text"),
    ("hero", "feature3_desc", "AI that remembers context across your entire team.", "AI som minns kontext för hela ditt team.", "text"),
    ("hero", "feature4_title", "Voice & Audio", "Röst och ljud", "text"),
    ("hero", "feature4_desc", "Transcribe, summarise, and act on voice inputs.", "Transkribera, sammanfatta och agera på röstinmatning.", "text"),
    ("hero", "cta_button", "Get started", "Kom igång", "text"),
    # FEATURE 1 (Stats section)
    ("feature1", "headline", "Built for teams that want to work smarter", "Byggt för team som vill arbeta smartare", "text"),
    ("feature1", "description", "Lomex AI combines intelligent automation with seamless collaboration tools — so your team spends less time on repetitive work and more time creating real value.", "Lomex AI kombinerar intelligent automatisering med sömlösa samarbetsverktyg — så ditt team spenderar mindre tid på repetitivt arbete och mer tid på att skapa verkligt värde.", "textarea"),
    ("feature1", "stat1_value", "3x", "3x", "text"),
    ("feature1", "stat1_label", "Faster task completion", "Snabbare uppgiftsavslutning", "text"),
    ("feature1", "stat2_value", "85%", "85%", "text"),
    ("feature1", "stat2_label", "Time saved on routine work", "Tid sparad på rutinarbete", "text"),
    ("feature1", "stat3_value", "24/7", "24/7", "text"),
    ("feature1", "stat3_label", "AI always available", "AI alltid tillgänglig", "text"),
    ("feature1", "footnote", "*based on average feedback across all active teams", "*baserat på genomsnittlig feedback från alla aktiva team", "text"),
    # FEATURE 3 (Tabs section)
    ("feature3", "headline", "Everything your team needs, in one platform", "Allt ditt team behöver, på en plattform", "text"),
    ("feature3", "description", "Lomex AI brings together AI conversations, smart document handling, and persistent team memory into one powerful workspace — so your team can focus on outcomes, not tools.", "Lomex AI samlar AI-konversationer, smart dokumenthantering och beständigt teamminne i en kraftfull arbetsyta — så ditt team kan fokusera på resultat, inte verktyg.", "textarea"),
    ("feature3", "tab1_title", "AI Conversations", "AI-konversationer", "text"),
    ("feature3", "tab1_desc", "Chat with AI trained on your company data.", "Chatta med AI tränad på ditt företags data.", "text"),
    ("feature3", "tab1_content_title", "An AI assistant that actually knows your business.", "En AI-assistent som faktiskt känner till din verksamhet.", "text"),
    ("feature3", "tab1_content_desc", "Ask questions, get answers, and automate workflows with an AI assistant trained on your company documents and data. No generic responses — only answers relevant to your organisation.", "Ställ frågor, få svar och automatisera arbetsflöden med en AI-assistent tränad på ditt företags dokument och data. Inga generiska svar — bara svar som är relevanta för din organisation.", "textarea"),
    ("feature3", "tab2_title", "Smart Documents", "Smarta dokument", "text"),
    ("feature3", "tab2_desc", "Upload and analyse documents in seconds.", "Ladda upp och analysera dokument på sekunder.", "text"),
    ("feature3", "tab2_content_title", "Turn any document into an interactive knowledge source.", "Gör vilket dokument som helst till en interaktiv kunskapskälla.", "text"),
    ("feature3", "tab2_content_desc", "Drag and drop PDFs, Word files, or spreadsheets — Lomex AI extracts key information, answers questions, and surfaces insights from your content instantly.", "Dra och släpp PDF:er, Word-filer eller kalkylblad — Lomex AI extraherar nyckelinformation, svarar på frågor och lyfter fram insikter från ditt innehåll direkt.", "textarea"),
    ("feature3", "tab3_title", "Team Memory", "Teamminne", "text"),
    ("feature3", "tab3_desc", "AI that never forgets context.", "AI som aldrig glömmer kontext.", "text"),
    ("feature3", "tab3_content_title", "Every interaction builds on the last.", "Varje interaktion bygger på den förra.", "text"),
    ("feature3", "tab3_content_desc", "Lomex AI remembers decisions, preferences, and context across your whole team — so you never have to repeat yourself and every conversation picks up where it left off.", "Lomex AI minns beslut, preferenser och kontext för hela ditt team — så du aldrig behöver upprepa dig och varje konversation fortsätter där den slutade.", "textarea"),
    ("feature3", "tab4_title", "Voice & Audio", "Röst och ljud", "text"),
    ("feature3", "tab4_desc", "From speech to structured notes automatically.", "Från tal till strukturerade anteckningar automatiskt.", "text"),
    ("feature3", "tab4_content_title", "Record, transcribe, and act — hands-free.", "Spela in, transkribera och agera — handsfree.", "text"),
    ("feature3", "tab4_content_desc", "Upload audio files or record directly in the app. Lomex AI transcribes, summarises, and turns speech into structured notes and action items automatically.", "Ladda upp ljudfiler eller spela in direkt i appen. Lomex AI transkriberar, sammanfattar och omvandlar tal till strukturerade anteckningar och åtgärdspunkter automatiskt.", "textarea"),
    # TESTIMONIALS
    ("testimonials", "headline", "Trusted by teams across Sweden", "Betrodd av team i hela Sverige", "text"),
    ("testimonials", "description", "Lomex AI is trusted by teams across Sweden and beyond — helping organisations work smarter, move faster, and get more done with the power of AI.", "Lomex AI betros av team i hela Sverige och utanför — hjälper organisationer att arbeta smartare, röra sig snabbare och åstadkomma mer med kraften hos AI.", "textarea"),
    ("testimonials", "cta_button", "Get in touch with us", "Kontakta oss", "text"),
    ("testimonials", "t1_quote", "Lomex AI has completely changed how our team handles information. We spend half the time finding answers now.", "Lomex AI har helt förändrat hur vårt team hanterar information. Vi spenderar hälften av tiden på att hitta svar nu.", "textarea"),
    ("testimonials", "t1_author", "Anna Lindström, Project Manager", "Anna Lindström, Projektledare", "text"),
    ("testimonials", "t1_company", "Nordic Solutions AB", "Nordic Solutions AB", "text"),
    ("testimonials", "t2_quote", "The document analysis alone is worth it. What used to take our team hours now takes minutes.", "Dokumentanalysen ensam är värd det. Det som brukade ta vårt team timmar tar nu minuter.", "textarea"),
    ("testimonials", "t2_author", "Erik Björk & Sara Hansson, Founders", "Erik Björk & Sara Hansson, Grundare", "text"),
    ("testimonials", "t2_company", "Norr Ventures", "Norr Ventures", "text"),
    ("testimonials", "t3_quote", "Having an AI that actually remembers our previous conversations and decisions is a genuine game-changer.", "Att ha en AI som faktiskt minns våra tidigare konversationer och beslut är verkligen banbrytande.", "textarea"),
    ("testimonials", "t3_author", "Sara Hansson, Lead Engineer", "Sara Hansson, Ledande ingenjör", "text"),
    ("testimonials", "t3_company", "Norr Ventures", "Norr Ventures", "text"),
    ("testimonials", "t4_quote", "We onboarded our whole team in an afternoon. The interface is clean, fast, and just works.", "Vi onboardade hela vårt team på en eftermiddag. Gränssnittet är rent, snabbt och fungerar bara.", "textarea"),
    ("testimonials", "t4_author", "Magnus Eriksson, Operations", "Magnus Eriksson, Drift", "text"),
    ("testimonials", "t4_company", "Norrland Tech", "Norrland Tech", "text"),
    ("testimonials", "t5_quote", "Lomex AI gives our consultants instant access to the right information, right when they need it.", "Lomex AI ger våra konsulter omedelbar tillgång till rätt information, precis när de behöver det.", "textarea"),
    ("testimonials", "t5_author", "Lena Bergström, Managing Director", "Lena Bergström, Verkställande direktör", "text"),
    ("testimonials", "t5_company", "Arctic Consulting Group", "Arctic Consulting Group", "text"),
    # FAQ WIDGET (landing page accordion)
    ("faq_widget", "headline", "Frequently Asked Questions", "Vanliga frågor", "text"),
    ("faq_widget", "q1", "What is Lomex AI?", "Vad är Lomex AI?", "text"),
    ("faq_widget", "a1", "Lomex AI is an intelligent enterprise platform that brings together AI chat, document analysis, voice transcription, and team memory in one workspace. It helps teams work faster by automating routine tasks and surfacing the right information at the right time.", "Lomex AI är en intelligent företagsplattform som samlar AI-chatt, dokumentanalys, rösttranskription och teamminne i en arbetsyta.", "textarea"),
    ("faq_widget", "q2", "Who is Lomex AI built for?", "Vem är Lomex AI byggt för?", "text"),
    ("faq_widget", "a2", "Lomex AI is designed for teams and organisations that handle large volumes of information — consulting firms, legal teams, healthcare providers, and any business that wants to harness AI without complexity.", "Lomex AI är utformat för team och organisationer som hanterar stora mängder information.", "textarea"),
    ("faq_widget", "q3", "How does the AI learn about my business?", "Hur lär sig AI:n om min verksamhet?", "text"),
    ("faq_widget", "a3", "You can upload your company documents, manuals, and data directly into Lomex AI. The platform indexes your content so the AI can answer questions and assist your team based on your specific knowledge base.", "Du kan ladda upp ditt företags dokument, manualer och data direkt till Lomex AI.", "textarea"),
    ("faq_widget", "q4", "Is there a free trial available?", "Finns det en gratis provperiod?", "text"),
    ("faq_widget", "a4", "Yes. We offer a trial period so you can explore the platform and see the value before committing. Click Get started to create your account and begin your trial immediately.", "Ja. Vi erbjuder en provperiod så att du kan utforska plattformen och se värdet innan du förbinder dig.", "textarea"),
    ("faq_widget", "q5", "How do I get started?", "Hur kommer jag igång?", "text"),
    ("faq_widget", "a5", "Simply click Get started and create your account. Our onboarding guide walks you through connecting your documents, setting up your team, and running your first AI query in minutes.", "Klicka bara på Kom igång och skapa ditt konto.", "textarea"),
    ("faq_widget", "q6", "What languages does Lomex AI support?", "Vilka språk stöder Lomex AI?", "text"),
    ("faq_widget", "a6", "Lomex AI supports both Swedish and English, with more languages planned. The platform is designed with Nordic businesses in mind and is fully localised for Swedish users.", "Lomex AI stöder både svenska och engelska, med fler språk planerade.", "textarea"),
    ("faq_widget", "q7", "Can multiple team members use the platform?", "Kan flera teammedlemmar använda plattformen?", "text"),
    ("faq_widget", "a7", "Yes. Lomex AI is built for teams. You can invite colleagues, manage roles and permissions, and collaborate on shared documents and AI conversations within your workspace.", "Ja. Lomex AI är byggt för team. Du kan bjuda in kollegor och hantera roller och behörigheter.", "textarea"),
    ("faq_widget", "q8", "How secure is my data?", "Hur säker är min data?", "text"),
    ("faq_widget", "a8", "Security is a top priority. All data is encrypted in transit and at rest. We operate on secure, EU-based infrastructure and apply strict access controls to protect your information.", "Säkerhet är högsta prioritet. All data är krypterad under överföring och i vila.", "textarea"),
    ("faq_widget", "q9", "Does Lomex AI use my data to train shared AI models?", "Använder Lomex AI min data för att träna delade AI-modeller?", "text"),
    ("faq_widget", "a9", "No. Your data is private to your organisation and is never used to train shared AI models. We maintain strict data isolation between all customers.", "Nej. Din data är privat för din organisation och används aldrig för att träna delade AI-modeller.", "textarea"),
    # FOOTER
    ("footer", "cta_headline", "Lomex AI starts now.", "Lomex AI börjar nu.", "text"),
    ("footer", "cta_subtext", "Your future won't wait.", "Din framtid väntar inte.", "text"),
    ("footer", "cta_button", "Get started", "Kom igång", "text"),
    ("footer", "copyright", "Lomex AI. All rights reserved.", "Lomex AI. Alla rättigheter förbehållna.", "text"),
    # ABOUT
    ("about", "label", "About Us", "Om oss", "text"),
    ("about", "title", "We're Lomex AI. We're building the intelligent platform that helps teams across the Nordics work smarter.", "Vi är Lomex AI. Vi bygger den intelligenta plattformen som hjälper team i hela Norden att arbeta smartare.", "textarea"),
    ("about", "paragraph1", "The way teams handle information has changed — and will keep changing. We believe AI should be practical, accessible, and built for real work. Not just demos. That conviction is the foundation Lomex AI is built on.", "Sättet team hanterar information har förändrats — och kommer att fortsätta förändras. Vi tror att AI bör vara praktisk, tillgänglig och byggd för riktigt arbete.", "textarea"),
    ("about", "section_headline", "We were always told that AI tools can't be simple and powerful at the same time.", "Vi fick alltid höra att AI-verktyg inte kan vara enkla och kraftfulla samtidigt.", "textarea"),
    ("about", "paragraph2", "Most AI tools are either too generic to be useful or too complex to be adopted. We have spent years working with businesses across the Nordics, watching teams struggle with information overload and fragmented tooling. We knew there had to be a better way — so we built it.", "De flesta AI-verktyg är antingen för generiska för att vara användbara eller för komplexa för att adopteras.", "textarea"),
    ("about", "paragraph3", "Lomex AI was founded in northern Sweden with a clear mission: make AI genuinely useful for the teams that need it most. Every feature we ship is driven by real user feedback — no unnecessary complexity, no bloat, just tools that work.", "Lomex AI grundades i norra Sverige med ett tydligt uppdrag: att göra AI genuint användbar för de team som behöver det mest.", "textarea"),
    ("about", "team_headline", "We are a small, focused team — and that is exactly how we like it.", "Vi är ett litet, fokuserat team — och det är precis hur vi gillar det.", "textarea"),
    ("about", "paragraph4", "We are founder-owned, sustainable, and obsessively focused on delivering value to our users. We keep our team lean so every decision is intentional and every feature ships with care. If you'd like to work with us or join the team, reach out:", "Vi är grundarägt, hållbart och besatt av att leverera värde till våra användare.", "textarea"),
    ("about", "open_roles_button", "View Open Roles", "Se lediga tjänster", "text"),
    # TERMS
    ("terms", "title", "Terms and Conditions", "Villkor och bestämmelser", "text"),
    ("terms", "updated", "Last updated: January 01, 2025", "Senast uppdaterad: 1 januari 2025", "text"),
    ("terms", "content", "Please read these terms and conditions carefully before using our service.\n\nBy accessing or using our Service you agree to be bound by these Terms and Conditions.\n\nThese Terms and Conditions govern the use of Lomex AI and the agreement that operates between You and the Company. Contact us at our Contact page if you have any questions.", "Läs dessa villkor noggrant innan du använder vår tjänst.\n\nGenom att använda vår tjänst godkänner du dessa villkor och bestämmelser.\n\nDessa villkor styr användningen av Lomex AI. Kontakta oss via vår kontaktsida om du har frågor.", "richtext"),
    # PRIVACY
    ("privacy", "title", "Privacy Policy", "Integritetspolicy", "text"),
    ("privacy", "updated", "Last updated: January 01, 2025", "Senast uppdaterad: 1 januari 2025", "text"),
    ("privacy", "content", "This Privacy Policy describes Our policies and procedures on the collection, use and disclosure of Your information when You use the Service.\n\nWe use Your Personal data to provide and improve the Service. All data is encrypted in transit and at rest. Your data is stored on EU-based servers in compliance with GDPR.\n\nWe do not use your company data to train shared AI models. Your data remains private to your organisation.\n\nFor questions about this Privacy Policy, please visit our Contact page.", "Denna integritetspolicy beskriver våra policyer och förfaranden för insamling, användning och utlämnande av din information när du använder tjänsten.\n\nVi använder dina personuppgifter för att tillhandahålla och förbättra tjänsten. All data är krypterad under överföring och i vila. Din data lagras på EU-baserade servrar i enlighet med GDPR.\n\nVi använder inte ditt företags data för att träna delade AI-modeller. Din data förblir privat för din organisation.\n\nFör frågor om denna integritetspolicy, besök vår kontaktsida.", "richtext"),
    # LOGOS (hidden but stored for future use)
    ("logos", "headline", "Powering the world's best product teams", "Driver världens bästa produktteam", "text"),
    # PRICING (hidden but stored for future re-enable)
    ("pricing", "headline", "Pricing", "Prissättning", "text"),
    ("pricing", "description", "Use Lomex AI for free with your whole team. Upgrade to enable unlimited features.", "Använd Lomex AI gratis med hela ditt team. Uppgradera för att aktivera obegränsade funktioner.", "textarea"),
]


def upgrade() -> None:
    conn = op.get_bind()

    # Idempotent table creation — safe to re-run if table already exists
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS landing_content (
            id SERIAL NOT NULL,
            section VARCHAR(64) NOT NULL,
            key VARCHAR(128) NOT NULL,
            en TEXT NOT NULL DEFAULT '',
            sv TEXT NOT NULL DEFAULT '',
            field_type VARCHAR(16) NOT NULL DEFAULT 'text',
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (id),
            CONSTRAINT uq_landing_section_key UNIQUE (section, key)
        )
    """))
    conn.execute(text(
        "CREATE INDEX IF NOT EXISTS ix_landing_content_section ON landing_content (section)"
    ))

    # Seed default content
    conn = op.get_bind()
    for section, key, en, sv, field_type in SEED:
        conn.execute(
            text(
                "INSERT INTO landing_content (section, key, en, sv, field_type) "
                "VALUES (:section, :key, :en, :sv, :field_type) "
                "ON CONFLICT (section, key) DO NOTHING"
            ),
            {"section": section, "key": key, "en": en, "sv": sv, "field_type": field_type},
        )


def downgrade() -> None:
    conn = op.get_bind()
    conn.execute(text("DROP INDEX IF EXISTS ix_landing_content_section"))
    conn.execute(text("DROP TABLE IF EXISTS landing_content"))
