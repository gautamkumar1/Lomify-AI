// Toast messages constants for all languages
export const TOAST_MESSAGES = {
  LOGIN_SUCCESS: {
    en: 'Login successful!',
    sv: 'Inloggning lyckades!',
  },
  LOGIN_FAILED: {
    en: 'Login failed',
    sv: 'Inloggning misslyckades',
  },
  REGISTER_SUCCESS: {
    en: 'Account created successfully!',
    sv: 'Konto skapat framgångsrikt!',
  },
  REGISTER_FAILED: {
    en: 'Registration failed',
    sv: 'Registrering misslyckades',
  },
  
  // Validation
  EMAIL_REQUIRED: {
    en: 'Email is required',
    sv: 'E-postadress krävs',
  },
  PASSWORD_REQUIRED: {
    en: 'Password is required',
    sv: 'Lösenord krävs',
  },
  FULL_NAME_REQUIRED: {
    en: 'Full name is required',
    sv: 'Fullständigt namn krävs',
  },
  FULL_NAME_MIN_LENGTH: {
    en: 'Full name must be at least 3 characters',
    sv: 'Fullständigt namn måste vara minst 3 tecken',
  },
  VALID_EMAIL_REQUIRED: {
    en: 'Enter a valid email address',
    sv: 'Ange en giltig e-postadress',
  },
  PASSWORD_MIN_LENGTH: {
    en: 'Password must be at least 8 characters',
    sv: 'Lösenord måste vara minst 8 tecken',
  },
  PASSWORD_UPPERCASE_REQUIRED: {
    en: 'Password must contain at least one uppercase letter',
    sv: 'Lösenord måste innehålla minst en stor bokstav',
  },
  PASSWORD_NUMBER_REQUIRED: {
    en: 'Password must contain at least one number',
    sv: 'Lösenord måste innehålla minst ett nummer',
  },
  PASSWORDS_NO_MATCH: {
    en: 'Passwords do not match',
    sv: 'Lösenorden matchar inte',
  },
  ACCEPT_TERMS_REQUIRED: {
    en: 'You must accept the Terms of Service',
    sv: 'Du måste acceptera användarvillkoren',
  },
  
  // Chat
  CHAT_REQUEST_FAILED: {
    en: 'Chat request failed',
    sv: 'Chattförfrågan misslyckades',
  },
  FAILED_TO_LOAD_CONVERSATION: {
    en: 'Failed to load conversation',
    sv: 'Kunde inte ladda konversation',
  },
  STREAM_FAILED: {
    en: 'Stream failed. Please try again.',
    sv: 'Strömning misslyckades. Försök igen.',
  },
  REGENERATION_FAILED: {
    en: 'Regeneration failed',
    sv: 'Återgenerering misslyckades',
  },
  SOMETHING_WENT_WRONG: {
    en: 'Something went wrong',
    sv: 'Något gick fel',
  },
  
  // Documents
  UPLOAD_SUCCESS: {
    en: 'uploaded successfully',
    sv: 'uppladdad framgångsrikt',
  },
  UPLOAD_FAILED: {
    en: 'Upload failed',
    sv: 'Uppladdning misslyckades',
  },
  FAILED_TO_LOAD_DOCUMENTS: {
    en: 'Failed to load documents',
    sv: 'Kunde inte ladda dokument',
  },
  
  // Chat History
  FAILED_TO_LOAD_HISTORY: {
    en: 'Failed to load chat history',
    sv: 'Kunde inte ladda chatthistorik',
  },
};

// Helper function to get toast message based on current language (default: Swedish)
export const getToastMessage = (key, language = 'sv') => {
  const message = TOAST_MESSAGES[key];
  if (!message) {
    console.warn(`Toast message key "${key}" not found`);
    return key;
  }
  return message[language] || message.sv || message.en || key;
};

