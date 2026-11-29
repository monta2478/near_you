import { env } from '../config/env.js';

/**
 * Sends SMS via OneCodeSoft or prints to console in dev mode
 * @param {string} phone - Normalized 11-digit phone number
 * @param {string} message - Message text
 * @returns {Promise<boolean>}
 */
export const sendSms = async (phone, message) => {
  if (env.SMS_MODE === 'console') {
    console.log(`\n================== [DEV SMS CONSOLE] ==================`);
    console.log(`📱 To: ${phone}`);
    console.log(`💬 Message: ${message}`);
    console.log(`=======================================================\n`);
    return true;
  }

  // Live SMS mode (OneCodeSoft bulk SMS)
  if (!env.ONECODESOFT_API_URL || !env.ONECODESOFT_API_KEY) {
    console.error('[SMS ERROR] ONECODESOFT credentials missing while in live SMS mode.');
    return false;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000); // 8-second timeout

    const response = await fetch(env.ONECODESOFT_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.ONECODESOFT_API_KEY}`,
      },
      body: JSON.stringify({
        sender_id: env.ONECODESOFT_SENDER_ID,
        recipient: phone,
        message,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error(`[SMS ERROR] OneCodeSoft API returned status ${response.status}`);
      return false;
    }

    return true;
  } catch (error) {
    console.error('[SMS ERROR] Failed to send SMS via OneCodeSoft:', error.message);
    return false;
  }
};

export default {
  sendSms,
};
