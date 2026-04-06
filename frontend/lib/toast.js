/**
 * Toast notification utility
 * Provides centralized toast notifications with i18n support
 */
import toast from 'react-hot-toast';
import { getToastMessage } from './toastMessages';
import i18n from './i18n';

class ToastService {
  /**
   * Get current language from i18n
   */
  getCurrentLanguage() {
    return i18n.language || 'sv';
  }

  /**
   * Show success toast
   * @param {string} messageKey - Key from TOAST_MESSAGES
   * @param {string} customMessage - Optional custom message (overrides key)
   * @param {object} options - Additional toast options
   */
  success(messageKey, customMessage = null, options = {}) {
    const message = customMessage || getToastMessage(messageKey, this.getCurrentLanguage());
    return toast.success(message, {
      duration: 3000,
      ...options,
    });
  }

  /**
   * Show error toast
   * @param {string} messageKey - Key from TOAST_MESSAGES
   * @param {string} customMessage - Optional custom message (overrides key)
   * @param {object} options - Additional toast options
   */
  error(messageKey, customMessage = null, options = {}) {
    const message = customMessage || getToastMessage(messageKey, this.getCurrentLanguage());
    return toast.error(message, {
      duration: 4000,
      ...options,
    });
  }

  /**
   * Show loading toast
   * @param {string} messageKey - Key from TOAST_MESSAGES
   * @param {string} customMessage - Optional custom message (overrides key)
   * @param {object} options - Additional toast options
   */
  loading(messageKey, customMessage = null, options = {}) {
    const message = customMessage || getToastMessage(messageKey, this.getCurrentLanguage());
    return toast.loading(message, {
      ...options,
    });
  }

  /**
   * Show info toast
   * @param {string} messageKey - Key from TOAST_MESSAGES
   * @param {string} customMessage - Optional custom message (overrides key)
   * @param {object} options - Additional toast options
   */
  info(messageKey, customMessage = null, options = {}) {
    const message = customMessage || getToastMessage(messageKey, this.getCurrentLanguage());
    return toast(message, {
      duration: 4000,
      icon: 'ℹ️',
      ...options,
    });
  }

  /**
   * Dismiss toast
   * @param {string} toastId - Toast ID to dismiss
   */
  dismiss(toastId) {
    toast.dismiss(toastId);
  }

  /**
   * Dismiss all toasts
   */
  dismissAll() {
    toast.dismiss();
  }

  /**
   * Show error from API response
   * @param {object} error - Error object from API
   * @param {string} fallbackKey - Fallback message key
   */
  errorFromAPI(error, fallbackKey = 'SOMETHING_WENT_WRONG') {
    const status = error?.status ?? error?.originalStatus;
    const detail = error?.data?.detail;
    // Backend session slot revocation; redirect shows a single info toast on /auth — skip duplicate red error
    if (
      status === 401 &&
      typeof detail === 'string' &&
      detail.includes('Session ended')
    ) {
      return;
    }

    const errorMessage =
      error?.data?.message ||
      detail ||
      error?.message ||
      getToastMessage(fallbackKey, this.getCurrentLanguage());

    return this.error(fallbackKey, errorMessage);
  }
}

// Export singleton instance
export const toastService = new ToastService();

// Export convenience functions
export const showSuccess = (messageKey, customMessage, options) => 
  toastService.success(messageKey, customMessage, options);

export const showError = (messageKey, customMessage, options) => 
  toastService.error(messageKey, customMessage, options);

export const showLoading = (messageKey, customMessage, options) => 
  toastService.loading(messageKey, customMessage, options);

export const showInfo = (messageKey, customMessage, options) => 
  toastService.info(messageKey, customMessage, options);

export const dismissToast = (toastId) => toastService.dismiss(toastId);
export const dismissAllToasts = () => toastService.dismissAll();
export const errorFromAPI = (error, fallbackKey) => toastService.errorFromAPI(error, fallbackKey);

// Default export
export default toastService;

