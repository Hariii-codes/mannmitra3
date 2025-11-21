// Imports the Google Cloud client library
const {Translate} = require('@google-cloud/translate').v2;

// Creates a client
const translate = new Translate();

/**
 * Translates text from a source language to a target language.
 * @param {string} text The text to translate.
 * @param {string} sourceLanguage The source language code (e.g., 'hi' for Hindi).
 * @param {string} targetLanguage The target language code (e.g., 'en' for English).
 * @returns {Promise<string>} The translated text.
 */
async function translateText(text, sourceLanguage, targetLanguage = 'en') {
  try {
    let [translations] = await translate.translate(text, {from: sourceLanguage, to: targetLanguage});
    translations = Array.isArray(translations) ? translations : [translations];
    console.log('Translations:');
    translations.forEach((translation, i) => {
      console.log(`${text[i]} => (${targetLanguage}) ${translation}`);
    });
    return translations.join('\n');
  } catch (error) {
    console.error('ERROR:', error);
    throw new Error('Failed to translate text.');
  }
}

/**
 * Example usage:
 *
 * async function main() {
 *   const text = 'नमस्ते दुनिया'; // "Hello world" in Hindi
 *   const sourceLanguage = 'hi';
 *   const translatedText = await translateText(text, sourceLanguage);
 *   console.log(`Translated text: ${translatedText}`);
 * }
 *
 * main();
 */

module.exports = { translateText };
