# MannMitra - Emotional Support Platform for India

A secure, anonymous mental health support platform providing AI-driven emotional wellness, peer support circles, and professional therapy connections.

## 🎯 Mission

To make mental health accessible, affordable, and stigma-free for all Indians through technology.

## 🏗️ Architecture

### Tech Stack
- **Frontend**: React.js / React Native with TailwindCSS
- **Backend**: Node.js (Express) / Python (FastAPI)
- **AI**: Hugging Face + TensorFlow/PyTorch
- **NLP**: Transformers / IndicTrans / Google Translate API
- **Database**: MongoDB / PostgreSQL (AES encrypted)
- **Real-time Chat**: WebRTC / Socket.io
- **Authentication**: JWT + Full Anonymization
- **Deployment**: Docker / GCP
- **Notifications**: Firebase / Twilio

### Key Features
- 🤖 AI-powered emotional wellness chatbot
- 👥 MannMitra Circles (peer support groups)
- 🧠 Crisis detection and escalation
- 🔒 End-to-end encryption
- 🌐 Multi-language support (Hindi, Bengali, Tamil, etc.)
- 📱 Mobile-first responsive design

## 📁 Project Structure

```
mannmitra/
├── backend/           # Node.js API server
├── frontend/          # React.js web application
├── shared/           # Shared utilities and types
├── docs/             # Documentation
└── scripts/          # Build and deployment scripts
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- MongoDB/PostgreSQL
- Redis (for sessions)

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd mannmitra
```

2. Install dependencies
```bash
npm run install:all
```

3. Set up environment variables
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
# Fill in your environment variables
```

4. Start development servers
```bash
npm run dev
```

The frontend will be available at http://localhost:3000
The backend API will be available at http://localhost:5000

## 🔐 Security & Privacy

- End-to-end encrypted chats
- No personal data collection
- Anonymous login with AI-generated names
- AES encryption for all conversations
- HIPAA/NDHM compliance

## 📋 MVP Roadmap (6 Weeks)

**Week 1-2**: Anonymous onboarding + mood input
**Week 3-4**: MannMitra Circles + AI Matching
**Week 5**: Basic NLP sentiment detection
**Week 6**: Crisis escalation API + NGO integration

## 🤝 Contributing

We welcome contributions! Please read our contributing guidelines before submitting pull requests.

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Contact

For more information, visit our website or contact us at info@mannmitra.org

---

*MannMitra - First scalable emotional safety net for India*