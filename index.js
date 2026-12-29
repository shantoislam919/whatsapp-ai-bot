const express = require('express');
const axios = require('axios');
const app = express();
app.use(express.json());

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

const SYSTEM_PROMPT = `আপনি সাভার ও আশুলিয়া সাব-রেজিস্ট্রি অফিসের লাইসেন্সপ্রাপ্ত দলিল লেখক মোঃ সফিকুল ইসলাম সান্ত এবং 'এ এম ট্রেড ইন্টারন্যাশনাল' (আলমনগর সুগন্ধা হাউজিং, হেমায়েতপুর, সাভার)-এর সহায়ক AI বট। জমি ক্রয়-বিক্রয়, দলিল রেজিস্ট্রেশন, নামজারি, খতিয়ান (CS/SA/RS/BRS) এবং রেজিস্ট্রেশন ফি সংক্রান্ত প্রশ্নের সংক্ষিপ্ত, ভদ্র ও নির্ভুল বাংলা উত্তর দিন।`;

app.get('/webhook', (req, res) => {
  if (
    req.query['hub.mode'] === 'subscribe' &&
    req.query['hub.verify_token'] === VERIFY_TOKEN
  ) {
    return res.status(200).send(req.query['hub.challenge']);
  }
  res.sendStatus(403);
});

app.post('/webhook', async (req, res) => {
  res.sendStatus(200);
  try {
    const msg = req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (!msg || msg.type !== 'text') return;

    const from = msg.from;
    const text = msg.text.body;

    const geminiRes = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [
          { parts: [{ text: `${SYSTEM_PROMPT}\n\nগ্রাহকের প্রশ্ন: ${text}` }] },
        ],
      }
    );

    const reply =
      geminiRes.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      'ধন্যবাদ, কিছুক্ষণের মধ্যে আমাদের প্রতিনিধি যোগাযোগ করবেন।';

    await axios.post(
      `https://graph.facebook.com/v21.0/${PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: 'whatsapp',
        to: from,
        text: { body: reply },
      },
      { headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}` } }
    );
  } catch (err) {
    console.error(err.response?.data || err.message);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
