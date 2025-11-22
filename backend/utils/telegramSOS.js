require("dotenv").config();
const axios = require("axios");

async function sendTelegramSOS(userMessage) {
  if (!process.env.TELEGRAM_BOT_TOKEN) {
    console.error("❌ TELEGRAM_BOT_TOKEN missing from .env file");
    return { success: false, error: "Bot token missing" };
  }

  if (!process.env.TELEGRAM_CHAT_ID) {
    console.error("❌ TELEGRAM_CHAT_ID missing from .env file");
    return { success: false, error: "Chat ID missing" };
  }

  console.log('🚨 MannMitra SOS System Activated');
  console.log('📱 Attempting to send SOS alert...');
  console.log('🔍 Chat ID:', process.env.TELEGRAM_CHAT_ID);
  console.log('🔍 User message:', userMessage);

  const message = `
🚨 *MannMitra SOS Alert* 🚨
A user said: "${userMessage}"
They might be in danger and need urgent support. 💙
Timestamp: ${new Date().toISOString()}
Bot Name: Mann_MitraSOS_bot
Priority: CRITICAL - Immediate Response Required
  `;

  const url = `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`;

  try {
    console.log('📡 Sending API request to Telegram...');
    const response = await axios.post(url, {
      chat_id: process.env.TELEGRAM_CHAT_ID,
      text: message,
      parse_mode: 'Markdown',
      disable_web_page_preview: true
    });

    if (response.data.ok) {
      console.log('✅ SUCCESS - SOS alert sent to Telegram Chat ID:', process.env.TELEGRAM_CHAT_ID);
      console.log('📨 Message ID:', response.data.result.message_id);
      return {
        success: true,
        messageId: response.data.result.message_id,
        chatId: process.env.TELEGRAM_CHAT_ID,
        timestamp: new Date().toISOString()
      };
    } else {
      console.error('❌ Telegram API error:', response.data);
      return { success: false, error: response.data.description };
    }
  } catch (error) {
    console.error('❌ TELEGRAM SOS DELIVERY FAILED');
    console.error('🔍 Error details:', error.message);

    if (error.response) {
      console.error('❌ Telegram API Error Details:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      });

      // Special handling for chat not found
      if (error.response.data && error.response.data.description === 'Bad Request: chat not found') {
        console.log('\n📋 ACTION REQUIRED FOR TELEGRAM SOS:');
        console.log('1. The bot needs the user to message it first (for direct messages)');
        console.log('2. Or the bot needs to be added to the chat as admin (for groups)');
        console.log('3. Bot name: @Mann_MitraSOS_bot');
        console.log('4. Current configured Chat ID:', process.env.TELEGRAM_CHAT_ID);
        console.log('5. Have the user send /start to @Mann_MitraSOS_bot\n');
      }

      return {
        success: false,
        error: `${error.response.status}: ${error.response.data.description || error.response.statusText}`,
        requiresAction: error.response.data && error.response.data.description === 'Bad Request: chat not found'
      };
    }
    return { success: false, error: error.message };
  }
}

module.exports = { sendTelegramSOS };