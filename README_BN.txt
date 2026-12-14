HASAN JARVIS AI — Mobile PWA Starter

এটি প্রথম ধাপের PWA prototype। এতে রয়েছে:
- বাংলা, English, Urdu, Arabic language selector
- Browser speech recognition (Chrome/Android support-এর ওপর নির্ভরশীল)
- Text-to-speech
- Chat interface
- Optional secure AI backend URL
- PWA manifest ও offline app shell

মোবাইল দিয়ে ব্যবহার:
1. ZIP Extract করুন।
2. index.html ফাইলটি সরাসরি খুললে voice/PWA সব browser-এ কাজ নাও করতে পারে।
3. PWA install করতে HTTPS hosting দরকার। GitHub Pages ব্যবহার করতে পারেন।
4. GitHub-এ নতুন repository তৈরি করে ZIP-এর ভেতরের ফাইলগুলো upload করুন।
5. Repository Settings > Pages > Deploy from a branch > main / root নির্বাচন করুন।
6. কয়েক মিনিট পরে GitHub Pages URL Chrome-এ খুলুন।
7. Chrome menu (⋮) > Add to Home screen / Install app চাপুন।

AI চালু:
- আপাতত AI backend URL ফাঁকা রাখলে অ্যাপ শুধু voice input/output test করবে।
- AI যোগ করতে HTTPS Worker/API তৈরি করে app.js-এর প্রত্যাশিত JSON format দিন:
  POST JSON: {"message":"...","language":"বাংলা"}
  Response JSON: {"reply":"..."}
- Gemini বা অন্য API key কখনো index.html/app.js-এ রাখবেন না। Server-side secret হিসেবে রাখবেন।

গুরুত্বপূর্ণ:
- Browser voice recognition অনেক সময় Google speech service/internet ব্যবহার করে।
- চার ভাষার recognition এবং voice availability device/browser অনুযায়ী বদলাতে পারে।
- এই সংস্করণে always-on “Hey Jarvis” নেই। Browser tab বন্ধ থাকলে wake word শোনা যাবে না।
- এই ZIP একটি PWA source project, APK নয়।
