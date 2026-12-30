/* =====================================================================
   Parroty Offline Curriculum & Endless Lesson Engine
   100% static client-side data — zero API keys required.
   ===================================================================== */
(function (global) {
  'use strict';

  const LEVELS = {
    BEGINNER: { id: 'BEGINNER', label: 'Beginner', cefr: 'A1–A2', subtitle: 'Start from the basics and learn step by step.' },
    INTERMEDIATE: { id: 'INTERMEDIATE', label: 'Intermediate', cefr: 'B1–B2', subtitle: 'Build stronger speaking, grammar, and vocabulary.' },
    ADVANCED: { id: 'ADVANCED', label: 'Advanced', cefr: 'C1', subtitle: 'Use English with confidence for study and work.' }
  };

  const CATEGORIES = {
    VOCABULARY: { id: 'VOCABULARY', label: 'Vocabulary', short: 'Vocab', icon: '🔤', color: 'cat-blue', tile: 'tile-blue', skill: 'vocab' },
    GRAMMAR: { id: 'GRAMMAR', label: 'Grammar', short: 'Grammar', icon: '✅', color: 'cat-purple', tile: 'tile-purple', skill: 'grammar' },
    LISTENING: { id: 'LISTENING', label: 'Listening', short: 'Listening', icon: '🎧', color: 'cat-orange', tile: 'tile-orange', skill: 'listening' },
    SPEAKING: { id: 'SPEAKING', label: 'Speaking', short: 'Speaking', icon: '🎙️', color: 'cat-pink', tile: 'tile-pink', skill: 'speaking' },
    READING: { id: 'READING', label: 'Reading', short: 'Reading', icon: '📖', color: 'cat-teal', tile: 'tile-green', skill: 'reading' },
    WRITING: { id: 'WRITING', label: 'Writing', short: 'Writing', icon: '✍️', color: 'cat-purple', tile: 'tile-purple', skill: 'writing' },
    DETECTIVE: { id: 'DETECTIVE', label: 'Grammar Detective', short: 'Detective', icon: '🕵️', color: 'cat-orange', tile: 'tile-orange', skill: 'grammar' },
    MISSION: { id: 'MISSION', label: 'Real-Life Mission', short: 'Mission', icon: '🎯', color: 'cat-teal', tile: 'tile-cyan', skill: 'speaking' }
  };

  const SUPPORT_LANGUAGES = [
    { id: 'ENGLISH', name: 'English', native: 'English', code: 'EN', hint: 'Clear English explanations', greet: 'Hi {name}!', sub: 'Ready for today\'s English adventure?', first: 'Ready to start your very first lesson?', input: 'Type in English...', coachNote: '' },
    { id: 'HINGLISH', name: 'Hinglish', native: 'Hinglish', code: 'Hi-En', hint: 'Hindi in English letters', greet: 'Namaste {name}!', sub: 'Aaj ki English practice shuru karein?', first: 'Chalo apna pehla English lesson shuru karein!', input: 'English ya Hinglish mein likhein...', coachNote: 'Aap English ya Hinglish dono mein likh sakte hain — main simple Hinglish tips dunga!' },
    { id: 'HINDI', name: 'Hindi', native: 'हिन्दी', code: 'हिं', hint: 'हिन्दी में सरल अर्थ और नियम', greet: 'नमस्ते {name}!', sub: 'आज के अंग्रेज़ी अभ्यास के लिए तैयार हैं?', first: 'आइए अपना पहला अंग्रेज़ी पाठ शुरू करें!', input: 'अंग्रेज़ी या हिन्दी में लिखें...', coachNote: 'आप अंग्रेज़ी या हिन्दी में जवाब दे सकते हैं — यहाँ ऑफ़लाइन नियम व टिप्स हिन्दी में मिलेंगे।' },
    { id: 'PINGLISH', name: 'Pinglish', native: 'Pinglish', code: 'Pa-En', hint: 'Punjabi in English letters', greet: 'Sat Sri Akal {name}!', sub: 'Aaj di English practice layi tayyar ho?', first: 'Chalo apna pehla English lesson shuru kariye!', input: 'English jaan Pinglish vich likho...', coachNote: 'Tusi English jaan Pinglish vich likh sakde ho — main saukhi Pinglish vich samjhawanga!' },
    { id: 'PUNJABI', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', code: 'ਪੰ', hint: 'ਪੰਜਾਬੀ ਵਿੱਚ ਸੌਖੇ ਅਰਥ', greet: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ {name}!', sub: 'ਅੱਜ ਦੇ ਅੰਗਰੇਜ਼ੀ ਅਭਿਆਸ ਲਈ ਤਿਆਰ ਹੋ?', first: 'ਆਓ ਆਪਣਾ ਪਹਿਲਾ ਅੰਗਰੇਜ਼ੀ ਪਾਠ ਸ਼ੁਰੂ ਕਰੀਏ!', input: 'ਅੰਗਰੇਜ਼ੀ ਜਾਂ ਪੰਜਾਬੀ ਵਿੱਚ ਲਿਖੋ...', coachNote: 'ਤੁਸੀਂ ਅੰਗਰੇਜ਼ੀ ਜਾਂ ਪੰਜਾਬੀ ਵਿੱਚ ਲਿਖ ਸਕਦੇ ਹੋ — ਸੌਖੀ ਪੰਜਾਬੀ ਵਿੱਚ ਸੁਝਾਅ ਮਿਲਣਗੇ।' },
    { id: 'URDULISH', name: 'Roman Urdu', native: 'Roman Urdu', code: 'Ur-En', hint: 'Urdu in English letters', greet: 'Salam {name}!', sub: 'Aaj ki English practice ke liye tayyar hain?', first: 'Chalein apna pehla English sabaq shuru karein!', input: 'English ya Roman Urdu mein likhein...', coachNote: 'Aap English ya Roman Urdu mein practice kar saktay hain!' },
    { id: 'URDU', name: 'Urdu', native: 'اردو', code: 'اردو', hint: 'اردو میں آسان معنی', greet: 'السلام علیکم {name}!', sub: 'آج کی انگریزی مشق کے لیے تیار ہیں؟', first: 'آئیے اپنا پہلا انگریزی سبق شروع کریں!', input: 'انگریزی یا اردو میں لکھیں...', coachNote: 'آپ انگریزی یا اردو میں مشق کر سکتے ہیں۔' },
    { id: 'BENGALI', name: 'Bengali', native: 'বাংলা', code: 'বাং', hint: 'বাংলায় সহজ অর্থ ও নিয়ম', greet: 'নমস্কার {name}!', sub: 'আজকের ইংরেজি অনুশীলনের জন্য প্রস্তুত?', first: 'চলুন আপনার প্রথম ইংরেজি পাঠ শুরু করি!', input: 'ইংরেজি বা বাংলায় লিখুন...', coachNote: 'আপনি ইংরেজি বা বাংলায় অনুশীলন করতে পারেন।' },
    { id: 'GUJARATI', name: 'Gujarati', native: 'ગુજરાતી', code: 'ગુ', hint: 'ગુજરાતીમાં સરળ અર્થ', greet: 'નમસ્તે {name}!', sub: 'આજના અંગ્રેજી અભ્યાસ માટે તૈયાર છો?', first: 'ચાલો તમારો પહેલો અંગ્રેજી પાઠ શરૂ કરીએ!', input: 'અંગ્રેજી અથવા ગુજરાતીમાં લખો...', coachNote: 'તમે અંગ્રેજી અથવા ગુજરાતીમાં અભ્યાસ કરી શકો છો.' },
    { id: 'MARATHI', name: 'Marathi', native: 'मराठी', code: 'म', hint: 'मराठीतून सोपे अर्थ', greet: 'नमस्कार {name}!', sub: 'आजच्या इंग्रजी सरावासाठी तयार आहात का?', first: 'चला तुमचा पहिला इंग्रजी धडा सुरू करूया!', input: 'इंग्रजी किंवा मराठीत लिहा...', coachNote: 'तुम्ही इंग्रजी किंवा मराठीत सराव करू शकता.' },
    { id: 'TAMIL', name: 'Tamil', native: 'தமிழ்', code: 'த', hint: 'தமிழில் எளிய பொருள்', greet: 'வணக்கம் {name}!', sub: 'இன்றைய ஆங்கிலப் பயிற்சிக்குத் தயாரா?', first: 'உங்கள் முதல் ஆங்கிலப் பாடத்தைத் தொடங்கலாம்!', input: 'ஆங்கிலம் அல்லது தமிழில் எழுதவும்...', coachNote: 'நீங்கள் ஆங்கிலம் அல்லது தமிழில் பயிற்சி செய்யலாம்.' },
    { id: 'SPANISH', name: 'Spanish', native: 'Español', code: 'ES', hint: 'Explicaciones claras', greet: '¡Hola {name}!', sub: '¿Listo para tu aventura de inglés hoy?', first: '¿Listo para tu primera lección de inglés?', input: 'Escribe en inglés o español...', coachNote: 'Puedes practicar frases en inglés aquí.' },
    { id: 'FRENCH', name: 'French', native: 'Français', code: 'FR', hint: 'Explications simples', greet: 'Bonjour {name}!', sub: 'Prêt pour ton aventure d\'anglais aujourd\'hui ?', first: 'Prêt pour ta première leçon d\'anglais ?', input: 'Écris en anglais ou en français...', coachNote: 'Tu peux pratiquer des phrases en anglais ici.' },
    { id: 'ARABIC', name: 'Arabic', native: 'العربية', code: 'عر', hint: 'شرح مبسّط', greet: 'مرحباً {name}!', sub: 'هل أنت مستعد لمغامرة الإنجليزية اليوم؟', first: 'هل أنت مستعد لبدء أول درس إنجليزي؟', input: 'اكتب بالإنجليزية أو العربية...', coachNote: 'يمكنك التدرب على جمل إنجليزية هنا.' }
  ];

  const OFFLINE_HINTS = {
    welcome: { HINGLISH: 'Swagat / aane par pyaar se bola jaane wala shabd', HINDI: 'स्वागत', PINGLISH: 'Jee aayaan nu / swagat', PUNJABI: 'ਜੀ ਆਇਆਂ ਨੂੰ / ਸਵਾਗਤ' },
    neighbor: { HINGLISH: 'Padosi', HINDI: 'पड़ोसी', PINGLISH: 'Guandhi / padosi', PUNJABI: 'ਗੁਆਂਢੀ' },
    kitchen: { HINGLISH: 'Rasoi ghar', HINDI: 'रसोईघर', PINGLISH: 'Rasoi', PUNJABI: 'ਰਸੋਈ' },
    window: { HINGLISH: 'Khidki', HINDI: 'खिड़की', PINGLISH: 'Baari / khidki', PUNJABI: 'ਖਿੜਕੀ / ਬਾਰੀ' },
    schedule: { HINGLISH: 'Time-table / din ka plan', HINDI: 'समय-सारणी', PINGLISH: 'Samein di yojana / time-table', PUNJABI: 'ਸਮਾਂ-ਸਾਰਣੀ' },
    appointment: { HINGLISH: 'Milne ka fix waqt', HINDI: 'मुलाक़ात का समय', PINGLISH: 'Milan da pakka samaa', PUNJABI: 'ਮਿਲਣ ਦਾ ਤੈਅ ਸਮਾਂ' },
    'figure out': { HINGLISH: 'Samajhna / hal dhoondhna', HINDI: 'हल ढूँढना', PINGLISH: 'Samajhna / hal labhna', PUNJABI: 'ਸਮਝਣਾ / ਹੱਲ ਲੱਭਣਾ' },
    'boarding pass': { HINGLISH: 'Flight mein chadhne ka ticket', HINDI: 'बोर्डिंग पास', PINGLISH: 'Jahaz ch chadhan da ticket', PUNJABI: 'ਜਹਾਜ਼ ਚੜ੍ਹਨ ਦੀ ਟਿਕਟ' },
    'breaking up': { HINGLISH: 'Call par aawaz katna', HINDI: 'आवाज़ कटना', PINGLISH: 'Call te aawaz katna', PUNJABI: 'ਕਾਲ ਉੱਤੇ ਆਵਾਜ਼ ਕੱਟਣੀ' },
    'iron out': { HINGLISH: 'Chhoti dikkat suljhana', HINDI: 'समस्याएँ सुलझाना', PINGLISH: 'Chhotiyan dikkatan suljhauna', PUNJABI: 'ਛੋਟੀਆਂ ਮੁਸ਼ਕਿਲਾਂ ਸੁਲਝਾਉਣਾ' },
    'meet halfway': { HINGLISH: 'Dono taraf se samjhauta karna', HINDI: 'बीच का रास्ता निकालना', PINGLISH: 'Dohan pase ton samjhauta', PUNJABI: 'ਦੋਵਾਂ ਪਾਸਿਓਂ ਸਮਝੌਤਾ' },
    sparked: { HINGLISH: 'Shuruaat ki / josh jagaaya', HINDI: 'उत्साह या विचार जगाया', PINGLISH: 'Jaan paa ditti / nava vichar jagaya', PUNJABI: 'ਨਵਾਂ ਵਿਚਾਰ ਜਗਾਇਆ' },
    curious: { HINGLISH: 'Jigyasu / naya jaanne ka shaukeen', HINDI: 'जिज्ञासु', PINGLISH: 'Jaanan da chahwan', PUNJABI: 'ਜਾਣਨ ਦਾ ਚਾਹਵਾਨ' },
    journey: { HINGLISH: 'Safar / yatra', HINDI: 'सफ़र / यात्रा', PINGLISH: 'Safar / yatra', PUNJABI: 'ਸਫ਼ਰ / ਯਾਤਰਾ' },
    journal: { HINGLISH: 'Diary / rozana likhne ki copy', HINDI: 'डायरी', PINGLISH: 'Diary / roz likhan di copy', PUNJABI: 'ਡਾਇਰੀ' },
    library: { HINGLISH: 'Pustakalaya / kitabon ka ghar', HINDI: 'पुस्तकालय', PINGLISH: 'Library / kitaban da ghar', PUNJABI: 'ਲਾਇਬ੍ਰੇਰੀ' },
    discover: { HINGLISH: 'Khojna / pehli baar jaanna', HINDI: 'खोजना', PINGLISH: 'Khojna / labhna', PUNJABI: 'ਖੋਜਣਾ' },
    practice: { HINGLISH: 'Abhyas / koshish', HINDI: 'अभ्यास', PINGLISH: 'Abhiyas / practice', PUNJABI: 'ਅਭਿਆਸ' },
    confident: { HINGLISH: 'Aatmavishwasi', HINDI: 'आत्मविश्वासी', PINGLISH: 'Atamvishwasi', PUNJABI: 'ਆਤਮ-ਵਿਸ਼ਵਾਸੀ' },
    itinerary: { HINGLISH: 'Yatra ka poora plan', HINDI: 'यात्रा योजना', PINGLISH: 'Safar da poora plan', PUNJABI: 'ਸਫ਼ਰ ਦੀ ਪੂਰੀ ਯੋਜਨਾ' },
    layover: { HINGLISH: 'Do flights ke beech ka rukaav', HINDI: 'दो उड़ानों के बीच का ठहराव', PINGLISH: 'Do flightan vichkar rukaav', PUNJABI: 'ਦੋ ਉਡਾਣਾਂ ਵਿਚਕਾਰ ਠਹਿਰਾਅ' },
    collaborate: { HINGLISH: 'Milkar kaam karna', HINDI: 'मिलकर काम करना', PINGLISH: 'Mil ke kamm karna', PUNJABI: 'ਮਿਲ ਕੇ ਕੰਮ ਕਰਨਾ' },
    clarify: { HINGLISH: 'Saaf-saaf samjhana', HINDI: 'स्पष्ट करना', PINGLISH: 'Saaf karna / samjhana', PUNJABI: 'ਸਪਸ਼ਟ ਕਰਨਾ' },
    consistent: { HINGLISH: 'Lagataar karne wala', HINDI: 'निरंतर', PINGLISH: 'Lagataar karan wala', PUNJABI: 'ਲਗਾਤਾਰ' },
    pragmatic: { HINGLISH: 'Practical / haqeeqat ke hisaab se', HINDI: 'व्यावहारिक', PINGLISH: 'Practical / asliyat wala', PUNJABI: 'ਵਿਹਾਰਕ' },
    articulate: { HINGLISH: 'Saaf aur asardaar bolne wala', HINDI: 'स्पष्ट वक्ता', PINGLISH: 'Saaf te sohne dhang naal bolan wala', PUNJABI: 'ਸਾਫ਼ ਬੋਲਣ ਵਾਲਾ' },
    resilient: { HINGLISH: 'Mazboot / mushkil se ubharne wala', HINDI: 'लचीला व मज़बूत', PINGLISH: 'Mazboot / tik ke khadan wala', PUNJABI: 'ਮਜ਼ਬੂਤ' },
    nuance: { HINGLISH: 'Chhota khaas farq / baariki', HINDI: 'सूक्ष्म अंतर', PINGLISH: 'Chhota farq / bariki', PUNJABI: 'ਬਾਰੀਕ ਫ਼ਰਕ' },
    compelling: { HINGLISH: 'Bahut dilchasp aur asardaar', HINDI: 'प्रभावशाली', PINGLISH: 'Dilchasp te mannan yog', PUNJABI: 'ਪ੍ਰਭਾਵਸ਼ਾਲੀ' },
    departure: { HINGLISH: 'Rawana hona', HINDI: 'प्रस्थान', PINGLISH: 'Rawana hona', PUNJABI: 'ਰਵਾਨਗੀ' },
    misplaced: { HINGLISH: 'Kahin rakh kar bhool jaana', HINDI: 'कहीं रखकर भूल जाना', PINGLISH: 'Kithe rakh ke bhull jaana', PUNJABI: 'ਕਿਤੇ ਰੱਖ ਕੇ ਭੁੱਲ ਜਾਣਾ' },
    grateful: { HINGLISH: 'Aabhari / shukraguzaar', HINDI: 'आभारी', PINGLISH: 'Shukarguzaar', PUNJABI: 'ਸ਼ੁਕਰਗੁਜ਼ਾਰ' },
    relieved: { HINGLISH: 'Rahat mehsoos karna', HINDI: 'राहत मिली', PINGLISH: 'Sukh da saah laina', PUNJABI: 'ਰਾਹਤ' },
    ingredients: { HINGLISH: 'Khane ki samagri', HINDI: 'सामग्री', PINGLISH: 'Samaan / cheezan', PUNJABI: 'ਸਮੱਗਰੀ' },
    community: { HINGLISH: 'Samaj / mohalle ke log', HINDI: 'समुदाय', PINGLISH: 'Bhaichara / samaj', PUNJABI: 'ਭਾਈਚਾਰਾ' },
    sp_b1: { HINGLISH: 'Main roz English seekh raha/rahi hoon.', HINDI: 'मैं रोज़ अंग्रेज़ी सीख रहा/रही हूँ।', PINGLISH: 'Main roz English sikh reha/rahi haan.', PUNJABI: 'ਮੈਂ ਰੋਜ਼ ਅੰਗਰੇਜ਼ੀ ਸਿੱਖ ਰਿਹਾ/ਰਹੀ ਹਾਂ।' },
    sp_b2: { HINGLISH: 'Suprabhat, aaj aap kaisa mehsoos kar rahe hain?', HINDI: 'सुप्रभात, आज आप कैसा महसूस कर रहे हैं?', PINGLISH: 'Sat Sri Akal, aaj tusi kiven mehsoos kar rahe ho?', PUNJABI: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਅੱਜ ਤੁਸੀਂ ਕਿਵੇਂ ਮਹਿਸੂਸ ਕਰ ਰਹੇ ਹੋ?' },
    sp_b3: { HINGLISH: 'Kya mujhe ek glass gunguna paani mil sakta hai?', HINDI: 'क्या मुझे एक गिलास गुनगुना पानी मिल सकता है?', PINGLISH: 'Ki mainu ik glass kosa paani mil sakda hai?', PUNJABI: 'ਕੀ ਮੈਨੂੰ ਇੱਕ ਗਲਾਸ ਕੋਸਾ ਪਾਣੀ ਮਿਲ ਸਕਦਾ ਹੈ?' },
    sp_b4: { HINGLISH: 'Aaj subah park chamakdaar aur shaant lag raha hai.', HINDI: 'आज सुबह पार्क चमकदार और शांत लग रहा है।', PINGLISH: 'Aaj savere park sohna te shaant lag reha hai.', PUNJABI: 'ਅੱਜ ਸਵੇਰੇ ਪਾਰਕ ਸੋਹਣਾ ਤੇ ਸ਼ਾਂਤ ਲੱਗ ਰਿਹਾ ਹੈ।' },
    sp_i1: { HINGLISH: 'Kaun sa platform airport jaata hai?', HINDI: 'कौन सा प्लेटफ़ॉर्म एयरपोर्ट जाता है?', PINGLISH: 'Kehra platform airport janda hai?', PUNJABI: 'ਕਿਹੜਾ ਪਲੇਟਫਾਰਮ ਏਅਰਪੋਰਟ ਜਾਂਦਾ ਹੈ?' },
    sp_i2: { HINGLISH: 'Invite bhejne se pehle schedule dobara check karein.', HINDI: 'निमंत्रण भेजने से पहले समय-सारणी जाँच लें।', PINGLISH: 'Invite bhejan ton pehlan schedule dobara check kar layiye.', PUNJABI: 'ਸੱਦਾ ਭੇਜਣ ਤੋਂ ਪਹਿਲਾਂ ਸਮਾਂ-ਸਾਰਣੀ ਜਾਂਚ ਲਈਏ।' },
    sp_i3: { HINGLISH: 'Main is sweater ko bade size mein badalna chahta/chahti hoon.', HINDI: 'मैं इस स्वेटर को बड़े साइज में बदलना चाहता/चाहती हूँ।', PINGLISH: 'Main is sweater nu vadde size ch badalna chahwanga.', PUNJABI: 'ਮੈਂ ਇਸ ਸਵੈਟਰ ਨੂੰ ਵੱਡੇ ਸਾਈਜ਼ ਵਿੱਚ ਬਦਲਣਾ ਚਾਹਾਂਗਾ।' },
    sp_i4: { HINGLISH: 'Bulane ke liye shukriya; mera dopahar shaandaar raha.', HINDI: 'बुलाने के लिए धन्यवाद; दोपहर शानदार रही।', PINGLISH: 'Saddan layi dhanwaad; meri dopehar bahut vadiya rahi.', PUNJABI: 'ਸੱਦਣ ਲਈ ਧੰਨਵਾਦ; ਮੇਰੀ ਦੁਪਹਿਰ ਬਹੁਤ ਵਧੀਆ ਰਹੀ।' },
    sp_a1: { HINGLISH: 'Practical strategy jaldi jeet aur lambi quality balance karti hai.', HINDI: 'व्यावहारिक रणनीति त्वरित लाभ और गुणवत्ता में संतुलन रखती है।', PINGLISH: 'Practical strategy chheti faayde te lambi quality balance kardi hai.', PUNJABI: 'ਵਿਹਾਰਕ ਰਣਨੀਤੀ ਤੁਰੰਤ ਲਾਭ ਅਤੇ ਗੁਣਵੱਤਾ ਵਿੱਚ ਸੰਤੁਲਨ ਰੱਖਦੀ ਹੈ।' },
    sp_a2: { HINGLISH: 'Samay kam hai, par hum zaroori features pehle kar sakte hain.', HINDI: 'समय सीमित है, हम ज़रूरी सुविधाएँ पहले कर सकते हैं।', PINGLISH: 'Samaa ghat hai, asi zaroori features pehlan kar sakde haan.', PUNJABI: 'ਸਮਾਂ ਘੱਟ ਹੈ, ਅਸੀਂ ਜ਼ਰੂਰੀ ਫੀਚਰ ਪਹਿਲਾਂ ਕਰ ਸਕਦੇ ਹਾਂ।' },
    sp_a3: { HINGLISH: 'Saaf documentation ne team ko samay se pehle launch mein madad ki.', HINDI: 'स्पष्ट दस्तावेज़ीकरण ने समय से पहले लॉन्च में मदद की।', PINGLISH: 'Saaf documentation ne samein ton pehlan launch vich madad kiti.', PUNJABI: 'ਸਾਫ਼ ਦਸਤਾਵੇਜ਼ਾਂ ਨੇ ਸਮੇਂ ਤੋਂ ਪਹਿਲਾਂ ਲਾਂਚ ਵਿੱਚ ਮਦਦ ਕੀਤੀ।' },
    sp_a4: { HINGLISH: 'Chauthi timahi mein customer retention lagataar badha.', HINDI: 'चौथी तिमाही में ग्राहकों का बने रहना बढ़ा।', PINGLISH: 'Chauthi timahi vich grahakan da judav lagataar vadhia.', PUNJABI: 'ਚੌਥੀ ਤਿਮਾਹੀ ਵਿੱਚ ਗਾਹਕਾਂ ਦਾ ਜੁੜਾਅ ਲਗਾਤਾਰ ਵਧਿਆ।' }
  };

  // --- 42 CURATED OFFLINE LESSONS (14 Beginner + 14 Intermediate + 14 Advanced) ---
  const CURATED_LESSONS = [
    // BEGINNER (14)
    {
      id: 'beg_vocab_greetings', unit: 'Unit 1 · Foundations', title: 'Warm Greetings & Basics',
      description: 'Greet people naturally and introduce yourself politely.', category: 'VOCABULARY', level: 'BEGINNER', mins: 4, xp: 30,
      steps: [
        { type: 'word', id: 'bg1', word: 'Welcome', phonetic: '/ˈwelkəm/', pos: 'exclamation', meaning: 'A friendly greeting when someone arrives.', example: 'Welcome to our English club!', tag: 'Greetings' },
        { type: 'word', id: 'bg2', word: 'Neighbor', phonetic: '/ˈneɪbər/', pos: 'noun', meaning: 'A person who lives near your home.', example: 'My neighbor waves hello every morning.', tag: 'People' },
        { type: 'mcq', id: 'bg3', question: 'Which greeting sounds most polite when meeting a teacher at 9:00 AM?', options: ['Good morning!', 'Good night!', 'See you later!', 'What\'s gone?'], answer: 0, explain: 'Use "Good morning!" before noon when greeting someone politely.' },
        { type: 'order', id: 'bg4', instruction: 'Build a polite self-introduction:', tokens: ['meet', 'Nice', 'you.', 'to'], sentence: 'Nice to meet you.', explain: '"Nice to meet you." is the standard warm phrase for first introductions.' },
        { type: 'fill', id: 'bg5', sentence: 'Thank you very much! — You\'re ____.', answer: 'welcome', choices: ['welcome', 'sorry', 'morning', 'name'], explain: 'Respond to "Thank you" with "You\'re welcome."' }
      ]
    },
    {
      id: 'beg_vocab_home', unit: 'Unit 1 · Foundations', title: 'Around the Home',
      description: 'Essential everyday words for rooms and familiar objects.', category: 'VOCABULARY', level: 'BEGINNER', mins: 4, xp: 30,
      steps: [
        { type: 'word', id: 'bh1', word: 'Kitchen', phonetic: '/ˈkɪtʃən/', pos: 'noun', meaning: 'The room where people prepare and cook food.', example: 'We brew fresh tea in the kitchen.', tag: 'Home' },
        { type: 'word', id: 'bh2', word: 'Window', phonetic: '/ˈwɪndoʊ/', pos: 'noun', meaning: 'An opening with glass that lets light and air inside.', example: 'Please open the window for some fresh air.', tag: 'Home' },
        { type: 'mcq', id: 'bh3', question: 'Where do you usually keep books neatly arranged?', options: ['On a bookshelf', 'Inside a sink', 'Under a stove', 'On a pillowcase'], answer: 0, explain: 'A bookshelf is designed for storing books neatly.' },
        { type: 'fill', id: 'bh4', sentence: 'I always lock the front ____ before sleeping.', answer: 'door', choices: ['door', 'spoon', 'cloud', 'garden'], explain: 'You lock a door for safety.' }
      ]
    },
    {
      id: 'beg_grammar_present', unit: 'Unit 1 · Foundations', title: 'Present Simple Habits',
      description: 'Talk about daily routines using subject-verb agreement.', category: 'GRAMMAR', level: 'BEGINNER', mins: 5, xp: 35,
      steps: [
        { type: 'mcq', id: 'bgp1', question: 'She ____ English for fifteen minutes every evening.', options: ['study', 'studies', 'studying', 'studied'], answer: 1, explain: 'With he, she, or it in present simple, change consonant + y to "-ies" (studies).' },
        { type: 'fill', id: 'bgp2', sentence: 'My friends ____ soccer on Saturday afternoons.', answer: 'play', choices: ['play', 'plays', 'playing', 'is play'], explain: 'Plural subjects ("My friends") take the base verb "play".' },
        { type: 'order', id: 'bgp3', instruction: 'Form a correct present simple question:', tokens: ['coffee?', 'you', 'like', 'Do'], sentence: 'Do you like coffee?', explain: 'Use "Do + you + base verb" to ask habit questions.' },
        { type: 'mcq', id: 'bgp4', question: 'Choose the correct negative sentence:', options: ['He doesn\'t wake up late.', 'He don\'t wakes up late.', 'He not wake up late.', 'He doesn\'t wakes up late.'], answer: 0, explain: 'After "doesn\'t", always use the base verb without "-s".' }
      ]
    },
    {
      id: 'beg_detective_1', unit: 'Unit 2 · Daily Talk', title: 'Case 1: Everyday Slips',
      description: 'Act as Grammar Detective and catch verb and plural slips.', category: 'DETECTIVE', level: 'BEGINNER', mins: 4, xp: 40,
      steps: [
        { type: 'detective', id: 'bd1', title: 'The Bus Stop Clue', tokens: ['He', 'go', 'to', 'school', 'by', 'bus.'], errorIndex: 1, correction: 'goes', explain: 'Third-person singular "He" takes "goes" in the present simple.' },
        { type: 'detective', id: 'bd2', title: 'The Fruit Basket Clue', tokens: ['She', 'has', 'three', 'apple', 'in', 'her', 'bag.'], errorIndex: 3, correction: 'apples', explain: 'Use the plural noun "apples" after a number greater than one.' },
        { type: 'detective', id: 'bd3', title: 'The Afternoon Note', tokens: ['We', 'is', 'ready', 'for', 'our', 'lesson.'], errorIndex: 1, correction: 'are', explain: 'Pair plural "We" with "are", not "is".' }
      ]
    },
    {
      id: 'beg_listening_daily', unit: 'Unit 2 · Daily Talk', title: 'Everyday Ear Training',
      description: 'Hear clear spoken English using device voice playback.', category: 'LISTENING', level: 'BEGINNER', mins: 4, xp: 35,
      steps: [
        { type: 'listen', id: 'bl1', spoken: 'The library opens at nine o\'clock every Tuesday morning.', question: 'What time does the library open on Tuesdays?', options: ['8:00 AM', '9:00 AM', '10:00 AM', '2:00 PM'], answer: 1, explain: 'It clearly says "nine o\'clock every Tuesday morning."' },
        { type: 'listen', id: 'bl2', spoken: 'Please bring an umbrella because it might rain this afternoon.', question: 'Why should you carry an umbrella?', options: ['It is snowing', 'It might rain', 'It is very windy', 'A friend needs it'], answer: 1, explain: '"It might rain this afternoon" tells us there is a chance of rain.' },
        { type: 'listen', id: 'bl3', spoken: 'Sam bought two notebooks and a blue pen at the corner shop.', question: 'How many notebooks did Sam buy?', options: ['One', 'Two', 'Three', 'Four'], answer: 1, explain: 'Sam bought "two notebooks and a blue pen."' }
      ]
    },
    {
      id: 'beg_reading_park', unit: 'Unit 2 · Daily Talk', title: 'Morning at Cedar Park',
      description: 'Read a friendly short story and check key details.', category: 'READING', level: 'BEGINNER', mins: 5, xp: 35,
      steps: [
        { type: 'reading', id: 'br1', title: 'Morning at Cedar Park', passage: 'Every Sunday, Elena walks to Cedar Park with her small dog, Milo. She sits on a wooden bench near the pond and reads a paperback novel for thirty minutes. After reading, Elena buys a warm blueberry muffin from the bakery cart across the path.', question: 'How long does Elena read at the park?', options: ['Ten minutes', 'Twenty minutes', 'Thirty minutes', 'One hour'], answer: 2, explain: 'She reads a paperback novel for thirty minutes.' },
        { type: 'reading', id: 'br2', title: 'Morning at Cedar Park', passage: 'Every Sunday, Elena walks to Cedar Park with her small dog, Milo. She sits on a wooden bench near the pond and reads a paperback novel for thirty minutes. After reading, Elena buys a warm blueberry muffin from the bakery cart across the path.', question: 'Where does she buy the muffin?', options: ['At a supermarket', 'From the bakery cart', 'Inside a library', 'At home'], answer: 1, explain: 'She buys it from the bakery cart across the path.' }
      ]
    },
    {
      id: 'beg_writing_intro', unit: 'Unit 2 · Daily Talk', title: 'Write About Your Day',
      description: 'Draft short English sentences with instant offline feedback.', category: 'WRITING', level: 'BEGINNER', mins: 5, xp: 40,
      steps: [
        { type: 'writing', id: 'bw1', scenario: 'Introduce yourself in one or two sentences. Mention your name and that you are learning English.', model: 'Hi, my name is Priya and I am learning English every day.', keywords: ['english'], minWords: 5, explain: 'Include a greeting, your name, and a verb like "am learning".' },
        { type: 'writing', id: 'bw2', scenario: 'Write one sentence about something you enjoy doing in the morning.', model: 'In the morning, I drink tea and listen to calm music.', keywords: ['morning'], minWords: 5, explain: 'Time expressions like "In the morning" make simple sentences natural.' }
      ]
    },
    {
      id: 'beg_mission_cafe', unit: 'Unit 2 · Daily Talk', title: 'Mission: Order at a Café',
      description: 'Practice ordering food and drinks politely at a busy counter.', category: 'MISSION', level: 'BEGINNER', mins: 5, xp: 45,
      steps: [
        { type: 'dialogue', id: 'bmc1', place: 'Sunnybean Café', speaker: 'Barista', line: 'Good afternoon! What can I get started for you today?', options: ['I\'d like a medium iced latte, please.', 'Give me coffee right now.', 'Coffee is brown and hot.', 'Yesterday I drank juice.'], answer: 0, explain: '"I\'d like..., please" is warm and polite in any café.' },
        { type: 'dialogue', id: 'bmc2', place: 'Sunnybean Café', speaker: 'Barista', line: 'Would you like that for here or to go?', options: ['Yes, I go to work.', 'To go, please.', 'Here is my phone number.', 'No, thank you yesterday.'], answer: 1, explain: 'Say "For here" to stay, or "To go, please" for takeaway.' },
        { type: 'dialogue', id: 'bmc3', place: 'Sunnybean Café', speaker: 'Barista', line: 'Your total is $4.50. Card or cash?', options: ['I\'ll pay by card, thank you.', 'Four dollars is a tall tree.', 'Please eat the receipt.', 'I don\'t know my beverage.'], answer: 0, explain: '"I\'ll pay by card" keeps checkout smooth.' }
      ]
    },
    {
      id: 'beg_time_routines', unit: 'Unit 3 · Everyday World', title: 'Time, Days & Routines',
      description: 'Talk naturally about clock times, weekdays, and schedules.', category: 'VOCABULARY', level: 'BEGINNER', mins: 4, xp: 35,
      steps: [
        { type: 'word', id: 'btr1', word: 'Schedule', phonetic: '/ˈskedʒuːl/', pos: 'noun', meaning: 'A plan showing when tasks or events will happen.', example: 'My morning schedule starts with tea at seven.', tag: 'Daily Life' },
        { type: 'listen', id: 'btr2', spoken: 'The bus arrives at half past eight every Monday.', question: 'What time does the bus arrive?', options: ['8:00', '8:15', '8:30', '9:30'], answer: 2, explain: '"Half past eight" means 8:30.' },
        { type: 'fill', id: 'btr3', sentence: 'We always visit our grandparents ____ Sunday.', answer: 'on', choices: ['in', 'on', 'at', 'by'], explain: 'Use "on" before specific days of the week.' },
        { type: 'order', id: 'btr4', instruction: 'Put the daily routine sentence in order:', tokens: ['at', 'I', 'six', 'up', 'wake', 'o\'clock.'], sentence: 'I wake up at six o\'clock.', explain: 'Use "at" for exact clock times.' }
      ]
    },
    {
      id: 'beg_mission_clinic', unit: 'Unit 3 · Everyday World', title: 'Mission: Visiting a Clinic',
      description: 'Explain simple symptoms and book an appointment calmly.', category: 'MISSION', level: 'BEGINNER', mins: 4, xp: 40,
      steps: [
        { type: 'word', id: 'bmc_1', word: 'Appointment', phonetic: '/əˈpɔɪntmənt/', pos: 'noun', meaning: 'A fixed time arranged to meet someone, such as a doctor.', example: 'I have a doctor\'s appointment at three o\'clock.', tag: 'Health' },
        { type: 'dialogue', id: 'bmc_2', place: 'Neighborhood Clinic', speaker: 'Receptionist', line: 'Good afternoon! How can I help you today?', options: ['I would like to see a doctor. I have a sore throat.', 'Give medicine table now.', 'I am eating a chair.'], answer: 0, explain: '"I would like to..." is polite and clear.' },
        { type: 'mcq', id: 'bmc_3', question: 'Which sentence clearly says when a headache started?', options: ['My head hurts since tomorrow.', 'I have had a headache since morning.', 'Headache is very blue today.', 'I am headache yesterday.'], answer: 1, explain: 'Use "have had ... since [starting point]".' },
        { type: 'writing', id: 'bmc_4', scenario: 'Write one polite line asking the receptionist for a morning appointment.', model: 'Could I book a morning appointment with Dr. Mehta, please?', keywords: ['appointment', 'morning'], minWords: 5, explain: 'Pair "Could I book..." with "please".' }
      ]
    },
    {
      id: 'beg_family_home', unit: 'Unit 4 · Everyday World', title: 'Family & Home Life',
      description: 'Describe your family members, rooms, and cozy routines.', category: 'VOCABULARY', level: 'BEGINNER', mins: 4, xp: 40,
      steps: [
        { type: 'word', id: 'bfh1', word: 'Neighbor', phonetic: '/ˈneɪ.bər/', pos: 'noun', meaning: 'A person who lives next door or very close to you.', example: 'Our neighbor shares fresh mangoes every summer.', tag: 'Home' },
        { type: 'mcq', id: 'bfh2', question: 'Which sentence correctly talks about your sister?', options: ['My sister live in Amritsar.', 'My sister lives in Amritsar.', 'My sister living in Amritsar.', 'My sister are live in Amritsar.'], answer: 1, explain: 'Use "-s" with singular subjects: "My sister lives".' },
        { type: 'fill', id: 'bfh3', sentence: 'We eat dinner together ____ the dining table.', answer: 'at', choices: ['at', 'in', 'between', 'under'], explain: 'Use "at" for sitting around a table.' },
        { type: 'order', id: 'bfh4', instruction: 'Build a warm sentence about your home:', tokens: ['I', 'love', 'my', 'bright', 'home'], sentence: 'I love my bright home', explain: 'Adjectives come before nouns.' }
      ]
    },
    {
      id: 'beg_colors_numbers', unit: 'Unit 4 · Everyday World', title: 'Shopping Prices & Quantities',
      description: 'Ask prices clearly and master "how much" vs "how many".', category: 'GRAMMAR', level: 'BEGINNER', mins: 4, xp: 45,
      steps: [
        { type: 'mcq', id: 'bcn1', question: 'Which question asks for the price of a jacket?', options: ['How many is this jacket?', 'How much is this jacket?', 'What count is this jacket?', 'How long is this jacket?'], answer: 1, explain: 'Use "How much" for prices and uncountable nouns.' },
        { type: 'fill', id: 'bcn2', sentence: 'How ____ apples do you want to buy?', answer: 'many', choices: ['many', 'much', 'tall', 'price'], explain: 'Apples are countable, so use "How many".' },
        { type: 'detective', id: 'bcn3', title: 'Case #111: Price Question', tokens: ['How', 'many', 'money', 'do', 'you', 'need?'], errorIndex: 1, correction: 'much', explain: '"Money" is uncountable — say "How much money".' },
        { type: 'listen', id: 'bcn4', spoken: 'Those blue shoes cost nine hundred rupees today.', question: 'What color are the shoes on sale?', options: ['Blue', 'Green', 'Black', 'White'], answer: 0, explain: 'The sentence mentioned "those blue shoes".' }
      ]
    },
    {
      id: 'beg_weather_plans', unit: 'Unit 4 · Everyday World', title: 'Weather & Weekend Plans',
      description: 'Talk about sunny skies, rain, and what you will do next.', category: 'READING', level: 'BEGINNER', mins: 4, xp: 45,
      steps: [
        { type: 'reading', id: 'bwp1', title: 'Sunday Forecast', passage: 'Saturday will be breezy and sunny, perfect for a bicycle ride in the park. On Sunday afternoon, light rain is expected, so bring a small umbrella if you visit the market.', question: 'What should you carry on Sunday afternoon?', options: ['A surfboard', 'A small umbrella', 'Snow boots', 'A tent'], answer: 1, explain: 'Light rain is expected on Sunday afternoon.' },
        { type: 'fill', id: 'bwp2', sentence: 'It is very ____ today, so let\'s fly a kite!', answer: 'windy', choices: ['windy', 'sleepy', 'empty', 'heavy'], explain: 'You need windy weather to fly a kite.' },
        { type: 'order', id: 'bwp3', instruction: 'Arrange this weekend plan:', tokens: ['We', 'are', 'visiting', 'grandma', 'tomorrow'], sentence: 'We are visiting grandma tomorrow', explain: 'Present continuous works well for near-future plans.' }
      ]
    },
    {
      id: 'beg_mission_market', unit: 'Unit 4 · Everyday World', title: 'Mission: Fresh Market',
      description: 'Ask politely for fresh fruit, weight, and a fair total.', category: 'MISSION', level: 'BEGINNER', mins: 4, xp: 50,
      steps: [
        { type: 'dialogue', id: 'bmm1', place: 'Corner Fruit Stall', speaker: 'Vendor', line: 'Hello! What would you like today?', options: ['One kilo of fresh tomatoes, please. Are these ripe?', 'Give tomato fast now.', 'I sleep near tomatoes.'], answer: 0, explain: 'Adding "please" sounds warm and fluent.' },
        { type: 'dialogue', id: 'bmm2', place: 'Corner Fruit Stall', speaker: 'Vendor', line: 'Yes, picked this morning! That will be 80 rupees.', options: ['Here you go, thank you! Keep the change.', 'Bad number, go away.', 'Where is airplane?'], answer: 0, explain: '"Here you go" is natural when paying.' },
        { type: 'writing', id: 'bmm3', scenario: 'Write one polite sentence asking for two bottles of cold water at a shop.', model: 'Could I please have two bottles of cold water?', keywords: ['water'], minWords: 5, explain: '"Could I please have..." works politely in any shop.' }
      ]
    },

    // INTERMEDIATE (14)
    {
      id: 'int_vocab_travel', unit: 'Unit 1 · Travel & Work', title: 'Smart Travel Vocabulary',
      description: 'Navigate itineraries, boarding passes, and layovers.', category: 'VOCABULARY', level: 'INTERMEDIATE', mins: 5, xp: 40,
      steps: [
        { type: 'word', id: 'iv1', word: 'Itinerary', phonetic: '/aɪˈtɪnəreri/', pos: 'noun', meaning: 'A planned route or detailed schedule for a trip.', example: 'I saved our flight and hotel itinerary on my phone.', tag: 'Travel' },
        { type: 'word', id: 'iv2', word: 'Layover', phonetic: '/ˈleɪoʊvər/', pos: 'noun', meaning: 'A short stop between two connecting flights.', example: 'We have a two-hour layover in Singapore.', tag: 'Travel' },
        { type: 'mcq', id: 'iv3', question: 'Which phrase means a hotel or airline sold more seats than available?', options: ['Overbooked', 'Underpacked', 'Delayed gently', 'Round-trip'], answer: 0, explain: '"Overbooked" means accepting more reservations than capacity.' },
        { type: 'fill', id: 'iv4', sentence: 'Keep your boarding ____ ready at the security checkpoint.', answer: 'pass', choices: ['pass', 'pillow', 'wallet', 'receipt'], explain: 'A "boarding pass" lets you enter security and board.' }
      ]
    },
    {
      id: 'int_grammar_perfect', unit: 'Unit 1 · Travel & Work', title: 'Past vs. Present Perfect',
      description: 'Know when to use "did" versus "have done" confidently.', category: 'GRAMMAR', level: 'INTERMEDIATE', mins: 6, xp: 45,
      steps: [
        { type: 'mcq', id: 'ig1', question: 'I ____ to Kyoto last spring with my sister.', options: ['have traveled', 'traveled', 'am traveling', 'has traveled'], answer: 1, explain: 'Specific finished time ("last spring") requires past simple.' },
        { type: 'fill', id: 'ig2', sentence: 'She ____ lived in three different countries so far.', answer: 'has', choices: ['has', 'have', 'did', 'was'], explain: '"So far" links past to present, so use "has lived".' },
        { type: 'order', id: 'ig3', instruction: 'Arrange a natural life-experience question:', tokens: ['you', 'Have', 'tried', 'ever', 'kayaking?'], sentence: 'Have you ever tried kayaking?', explain: 'Place "ever" before the past participle.' }
      ]
    },
    {
      id: 'int_detective_2', unit: 'Unit 1 · Travel & Work', title: 'Case 2: Tricky Tenses',
      description: 'Track down subtle tense and preposition errors.', category: 'DETECTIVE', level: 'INTERMEDIATE', mins: 5, xp: 50,
      steps: [
        { type: 'detective', id: 'id1', title: 'The Conference Report', tokens: ['We', 'have', 'finished', 'the', 'slides', 'yesterday.'], errorIndex: 1, correction: '(remove "have")', explain: 'Drop "have" when a finished past time like "yesterday" is stated.' },
        { type: 'detective', id: 'id2', title: 'The Team Email', tokens: ['I', 'am', 'looking', 'forward', 'to', 'meet', 'everyone.'], errorIndex: 5, correction: 'meeting', explain: '"Look forward to" takes a gerund (-ing form).' },
        { type: 'detective', id: 'id3', title: 'The Advice Column', tokens: ['He', 'gave', 'me', 'a', 'helpful', 'advices.'], errorIndex: 5, correction: 'piece of advice', explain: '"Advice" is uncountable — never add "-s".' }
      ]
    },
    {
      id: 'int_listening_airport', unit: 'Unit 1 · Travel & Work', title: 'Airport Announcements',
      description: 'Catch gate changes, times, and boarding instructions.', category: 'LISTENING', level: 'INTERMEDIATE', mins: 5, xp: 45,
      steps: [
        { type: 'listen', id: 'il1', spoken: 'Attention passengers on flight four twelve to Lisbon. Your departure gate has moved from B six to C fourteen.', question: 'Which gate should passengers walk to now?', options: ['Gate B6', 'Gate C14', 'Gate C4', 'Gate B14'], answer: 1, explain: 'The gate moved from B6 to C14.' },
        { type: 'listen', id: 'il2', spoken: 'Final boarding will close in fifteen minutes. Please have your passport open to the photo page.', question: 'How much time remains before boarding closes?', options: ['Five minutes', 'Ten minutes', 'Fifteen minutes', 'Fifty minutes'], answer: 2, explain: 'Notice the stress in fif-TEEN (15) vs FIF-ty (50).' }
      ]
    },
    {
      id: 'int_reading_library', unit: 'Unit 2 · Fluent Thinking', title: 'The Bicycle Library',
      description: 'Understand main ideas and vocabulary in context.', category: 'READING', level: 'INTERMEDIATE', mins: 5, xp: 45,
      steps: [
        { type: 'reading', id: 'ir1', title: 'The Bicycle Library', passage: 'Instead of waiting for readers to travel downtown, a volunteer collective in Riverside loads waterproof baskets onto electric bicycles and delivers novels to neighborhood parks. Members borrow up to three books free of charge and swap them the following weekend.', question: 'What problem does the bicycle library mainly solve?', options: ['Books are too heavy', 'Residents do not have to travel downtown for books', 'Parks lack benches', 'Volunteers need racing practice'], answer: 1, explain: 'They bring books straight to neighborhood parks.' },
        { type: 'reading', id: 'ir2', title: 'The Bicycle Library', passage: 'Members borrow up to three books free of charge and swap them the following weekend.', question: 'What does "swap" mean in this context?', options: ['Purchase', 'Repair', 'Exchange', 'Donate permanently'], answer: 2, explain: '"Swap" means to exchange one item for another.' }
      ]
    },
    {
      id: 'int_writing_email', unit: 'Unit 2 · Fluent Thinking', title: 'Clear Workplace Emails',
      description: 'Write polite reschedule messages with instant checks.', category: 'WRITING', level: 'INTERMEDIATE', mins: 6, xp: 50,
      steps: [
        { type: 'writing', id: 'iw1', scenario: 'Write a polite message asking a teammate to reschedule tomorrow\'s meeting to Thursday afternoon.', model: 'Hi Alex, would it be possible to reschedule tomorrow\'s meeting to Thursday afternoon? Please let me know what works best.', keywords: ['meeting', 'thursday'], minWords: 8, explain: 'Softeners like "Would it be possible to..." sound courteous.' }
      ]
    },
    {
      id: 'int_mission_shopping', unit: 'Unit 2 · Fluent Thinking', title: 'Mission: Shopping & Returns',
      description: 'Ask about sizes, receipts, and polite store exchanges.', category: 'MISSION', level: 'INTERMEDIATE', mins: 5, xp: 50,
      steps: [
        { type: 'dialogue', id: 'ims1', place: 'Harbor Outfitters', speaker: 'Associate', line: 'Hi there! How can I help you today?', options: ['Hi, I bought this jacket yesterday and I\'d like to exchange it for a medium.', 'This jacket is angry.', 'Tell me how many buttons live here.', 'I am flying a jacket tomorrow.'], answer: 0, explain: 'State when you bought it and what you need clearly.' },
        { type: 'dialogue', id: 'ims2', place: 'Harbor Outfitters', speaker: 'Associate', line: 'Do you happen to have the receipt handy?', options: ['Yes, I have it right here in my bag.', 'No, my shoes are blue.', 'Receipts are glass.', 'Maybe next winter.'], answer: 0, explain: '"Have ... handy" means nearby and easy to reach.' }
      ]
    },
    {
      id: 'int_phrasal_verbs', unit: 'Unit 3 · Natural Fluency', title: 'Everyday Phrasal Verbs',
      description: 'Master figure out, catch up, look after, and give up.', category: 'VOCABULARY', level: 'INTERMEDIATE', mins: 5, xp: 45,
      steps: [
        { type: 'word', id: 'ipv1', word: 'Figure out', phonetic: '/ˈfɪɡjər aʊt/', pos: 'phrasal verb', meaning: 'To understand or find the solution to a problem.', example: 'We will figure out the fastest route together.', tag: 'Phrasal Verbs' },
        { type: 'mcq', id: 'ipv2', question: 'Best meaning of "catch up with a friend":', options: ['Argue about old plans', 'Talk and share recent news after time apart', 'Forget a phone number', 'Lend a raincoat'], answer: 1, explain: '"Catch up" means sharing what is new in life.' },
        { type: 'fill', id: 'ipv3', sentence: 'Could you ____ after my plants while I travel?', answer: 'look', choices: ['look', 'make', 'give', 'run'], explain: '"Look after" means take care of.' },
        { type: 'order', id: 'ipv4', instruction: 'Build the encouraging sentence:', tokens: ['feels', 'when', 'give', 'Never', 'it', 'up', 'hard.'], sentence: 'Never give up when it feels hard.', explain: '"Give up" means stop trying.' }
      ]
    },
    {
      id: 'int_mission_phone', unit: 'Unit 3 · Natural Fluency', title: 'Mission: Phone Calls & Bookings',
      description: 'Handle noisy connections and reschedule smoothly.', category: 'MISSION', level: 'INTERMEDIATE', mins: 5, xp: 50,
      steps: [
        { type: 'dialogue', id: 'imp1', place: 'Delivery Support', speaker: 'Agent', line: 'Your parcel is set for 2 PM—sorry, did you catch that?', options: ['Your voice broke up slightly. Could you repeat the delivery time, please?', 'Shout at the telephone!', 'The soup tastes wonderful.'], answer: 0, explain: '"Your voice broke up slightly" is crisp phone English.' },
        { type: 'listen', id: 'imp2', spoken: 'Would it be possible to reschedule our Friday meeting to Tuesday at ten?', question: 'What is the caller asking to do?', options: ['Cancel permanently', 'Move Friday\'s meeting to Tuesday at 10', 'Invite ten customers', 'Meet Friday night'], answer: 1, explain: '"Reschedule X to Y" proposes moving a meeting.' },
        { type: 'fill', id: 'imp3', sentence: 'Hold ____ for a second while I grab a pen.', answer: 'on', choices: ['on', 'off', 'in', 'over'], explain: '"Hold on" politely asks someone to wait briefly.' }
      ]
    },
    {
      id: 'int_detective_tenses', unit: 'Unit 3 · Natural Fluency', title: 'Detective: Since, For & Past',
      description: 'Spot classic tense slip-ups with yesterday, since, and already.', category: 'DETECTIVE', level: 'INTERMEDIATE', mins: 5, xp: 50,
      steps: [
        { type: 'detective', id: 'idt1', title: 'Case #101: Finished Time', tokens: ['I', 'have', 'visited', 'Amritsar', 'last', 'winter.'], errorIndex: 1, correction: '(remove "have")', explain: 'Use simple past with finished time like "last winter".' },
        { type: 'detective', id: 'idt2', title: 'Case #102: Since vs For', tokens: ['She', 'has', 'worked', 'here', 'since', 'three', 'years.'], errorIndex: 4, correction: 'for', explain: 'Use "for" with a duration (three years).' },
        { type: 'fill', id: 'idt3', sentence: 'Thanks — I have ____ emailed the notes.', answer: 'already', choices: ['already', 'yet', 'ago', 'last'], explain: '"Already" works in positive statements for early completion.' }
      ]
    },
    {
      id: 'int_travel_airport', unit: 'Unit 4 · Real-World Fluency', title: 'Airport Check-In & Gates',
      description: 'Handle boarding passes, baggage limits, and seat choices.', category: 'MISSION', level: 'INTERMEDIATE', mins: 5, xp: 55,
      steps: [
        { type: 'word', id: 'ita1', word: 'Boarding pass', phonetic: '/ˈbɔːr.dɪŋ pæs/', pos: 'noun phrase', meaning: 'The ticket letting you enter your airplane.', example: 'Keep your boarding pass handy at security.', tag: 'Travel' },
        { type: 'dialogue', id: 'ita2', place: 'Check-In Desk', speaker: 'Agent', line: 'Would you prefer a window or an aisle seat?', options: ['A window seat would be wonderful, if available.', 'Window give me.', 'I am driving the bus.'], answer: 0, explain: 'Adding "if available" sounds warm and courteous.' },
        { type: 'fill', id: 'ita3', sentence: 'My suitcase is slightly ____ the weight limit.', answer: 'over', choices: ['over', 'into', 'between', 'along'], explain: 'Use "over the limit" when baggage exceeds allowance.' }
      ]
    },
    {
      id: 'int_tech_online', unit: 'Unit 4 · Real-World Fluency', title: 'Tech Calls & Screen Sharing',
      description: 'Sound crisp and confident on video meetings.', category: 'VOCABULARY', level: 'INTERMEDIATE', mins: 5, xp: 55,
      steps: [
        { type: 'word', id: 'ito1', word: 'Breaking up', phonetic: '/ˈbreɪ.kɪŋ ʌp/', pos: 'phrasal verb', meaning: 'When a voice cuts out repeatedly during a call.', example: 'Sorry, you\'re breaking up — could you repeat that?', tag: 'Calls' },
        { type: 'mcq', id: 'ito2', question: 'Polite way to tell someone their mic is off:', options: ['You are silent forever!', 'I think you\'re still on mute.', 'Press button angrily.'], answer: 1, explain: '"I think you\'re still on mute" is friendly and global.' },
        { type: 'detective', id: 'ito3', title: 'Case #215: Video Phrase', tokens: ['Can', 'you', 'able', 'to', 'see', 'my', 'screen?'], errorIndex: 0, correction: 'Are', explain: 'Use "Are you able to..." OR "Can you..." — never mix both.' }
      ]
    },
    {
      id: 'int_feelings_advice', unit: 'Unit 4 · Real-World Fluency', title: 'Giving Friendly Advice',
      description: 'Use "should" and "why don\'t you" with warmth.', category: 'GRAMMAR', level: 'INTERMEDIATE', mins: 5, xp: 55,
      steps: [
        { type: 'mcq', id: 'ifa1', question: 'Gentle advice to a tired friend:', options: ['Why don\'t you take a short break?', 'You must never sleep.', 'Go away right now.'], answer: 0, explain: '"Why don\'t you..." sounds supportive, not bossy.' },
        { type: 'fill', id: 'ifa2', sentence: 'If I ____ you, I would practice speaking daily.', answer: 'were', choices: ['were', 'am', 'will', 'be'], explain: 'Second conditional advice uses "If I were you".' },
        { type: 'detective', id: 'ifa3', title: 'Case #218: Modal Check', tokens: ['You', 'should', 'to', 'drink', 'more', 'water', 'today.'], errorIndex: 2, correction: '(remove "to")', explain: 'Never put "to" after modal verbs like "should".' }
      ]
    },
    {
      id: 'int_mission_hotel', unit: 'Unit 4 · Real-World Fluency', title: 'Mission: Hotel Check-In',
      description: 'Confirm bookings, ask about Wi-Fi, and late checkout.', category: 'MISSION', level: 'INTERMEDIATE', mins: 5, xp: 60,
      steps: [
        { type: 'dialogue', id: 'imh1', place: 'Hotel Reception', speaker: 'Receptionist', line: 'Welcome! Do you have a reservation with us?', options: ['Yes, it\'s under the name Simran Kaur for two nights.', 'Maybe room yes.', 'I like beds.'], answer: 0, explain: '"It\'s under the name..." is standard hotel English.' },
        { type: 'dialogue', id: 'imh2', place: 'Hotel Reception', speaker: 'Receptionist', line: 'Anything else I can assist you with?', options: ['Could you share the Wi-Fi password and breakfast timings?', 'Tell me secrets.', 'No Wi-Fi talk.'], answer: 0, explain: 'Combining two polite requests saves time effortlessly.' },
        { type: 'reading', id: 'imh3', title: 'Guest Welcome Card', passage: 'Breakfast is served on the rooftop from 7:00 AM to 10:30 AM. Checkout is at noon, though late checkout until 2:00 PM may be requested at the front desk.', question: 'Until what time can you request late checkout?', options: ['10:30 AM', '12:00 PM', '2:00 PM', '5:00 PM'], answer: 2, explain: 'Late checkout is available until 2:00 PM.' }
      ]
    },

    // ADVANCED (14)
    {
      id: 'adv_vocab_nuance', unit: 'Unit 1 · Executive Voice', title: 'Precision & Idioms',
      description: 'Express nuanced viewpoints with crisp high-level vocabulary.', category: 'VOCABULARY', level: 'ADVANCED', mins: 6, xp: 55,
      steps: [
        { type: 'word', id: 'av1', word: 'Pragmatic', phonetic: '/præɡˈmætɪk/', pos: 'adjective', meaning: 'Focused on practical, realistic results rather than pure theory.', example: 'The team chose a pragmatic timeline.', tag: 'Leadership' },
        { type: 'word', id: 'av2', word: 'Articulate', phonetic: '/ɑːrˈtɪkjələt/', pos: 'adjective', meaning: 'Able to express complex thoughts clearly and persuasively.', example: 'She articulated the core risk quickly.', tag: 'Communication' },
        { type: 'mcq', id: 'av3', question: 'What does "let\'s play devil\'s advocate" mean?', options: ['Cancel the meeting', 'Test an idea by arguing the opposite side', 'Agree silently', 'Assign blame'], answer: 1, explain: 'It stress-tests a plan via counterarguments.' }
      ]
    },
    {
      id: 'adv_grammar_inversion', unit: 'Unit 1 · Executive Voice', title: 'Conditionals & Inversion',
      description: 'Add rhetorical emphasis and hypothetical precision.', category: 'GRAMMAR', level: 'ADVANCED', mins: 6, xp: 60,
      steps: [
        { type: 'mcq', id: 'ag1', question: 'Not only ____ the budget cut costs, but it also sped up delivery.', options: ['did', 'was', 'has been', 'it did'], answer: 0, explain: 'Negative openers trigger inversion: "Not only did...".' },
        { type: 'order', id: 'ag2', instruction: 'Construct a formal inverted third conditional:', tokens: ['known,', 'Had', 'I', 'helped.', 'I', 'would', 'have'], sentence: 'Had I known, I would have helped.', explain: '"Had I known" equals "If I had known".' }
      ]
    },
    {
      id: 'adv_detective_3', unit: 'Unit 1 · Executive Voice', title: 'Case 3: Subtle Precision',
      description: 'Spot register, concord, and modifier slips like an editor.', category: 'DETECTIVE', level: 'ADVANCED', mins: 5, xp: 60,
      steps: [
        { type: 'detective', id: 'ad1', title: 'The Research Abstract', tokens: ['The', 'number', 'of', 'remote', 'applicants', 'have', 'doubled.'], errorIndex: 5, correction: 'has', explain: '"The number of..." takes singular "has".' },
        { type: 'detective', id: 'ad2', title: 'The Policy Memo', tokens: ['Fewer', 'information', 'was', 'shared', 'before', 'launch.'], errorIndex: 0, correction: 'Less', explain: 'Use "Less" with uncountable nouns like "information".' }
      ]
    },
    {
      id: 'adv_mission_interview', unit: 'Unit 2 · High-Stakes Talk', title: 'Mission: Job Interview Panel',
      description: 'Handle behavioral questions using Situation → Action → Result.', category: 'MISSION', level: 'ADVANCED', mins: 6, xp: 65,
      steps: [
        { type: 'dialogue', id: 'ami1', place: 'Final Round Interview', speaker: 'Hiring Manager', line: 'Tell me about a time a project didn\'t go as planned.', options: ['When a vendor delayed delivery, I re-sequenced milestones, updated stakeholders early, and still hit launch week.', 'Nothing ever went wrong.', 'My coworkers cause delays.'], answer: 0, explain: 'Strong answers use Situation → Action → Result without blaming.' },
        { type: 'dialogue', id: 'ami2', place: 'Final Round Interview', speaker: 'Hiring Manager', line: 'Do you have any questions for our team?', options: ['What would meaningful success look like in the first ninety days?', 'No, I didn\'t read the role.', 'How soon can I leave early?'], answer: 0, explain: 'Asking about 90-day outcomes shows strategic focus.' }
      ]
    },
    {
      id: 'adv_writing_argument', unit: 'Unit 2 · High-Stakes Talk', title: 'Structured Opinion Writing',
      description: 'Craft balanced viewpoints with contrast transitions.', category: 'WRITING', level: 'ADVANCED', mins: 6, xp: 60,
      steps: [
        { type: 'writing', id: 'aw1', scenario: 'Explain one benefit and one drawback of hybrid work using "although" or "however".', model: 'Although hybrid work gives greater flexibility, teams must communicate intentionally to keep collaboration strong.', keywords: ['work'], minWords: 10, explain: 'Pairing concession ("Although...") with a crisp main clause builds balanced prose.' }
      ]
    },
    {
      id: 'adv_work_idioms', unit: 'Unit 3 · Executive Expression', title: 'Workplace Idioms',
      description: 'Use "on the same page", "ballpark figure", and "iron out".', category: 'VOCABULARY', level: 'ADVANCED', mins: 5, xp: 60,
      steps: [
        { type: 'word', id: 'awi1', word: 'Iron out', phonetic: '/ˈaɪərn aʊt/', pos: 'idiom', meaning: 'To resolve small remaining problems smoothly.', example: 'Let\'s meet briefly to iron out the launch checklist.', tag: 'Business Idioms' },
        { type: 'mcq', id: 'awi2', question: 'What is a "ballpark figure"?', options: ['An exact invoice', 'A rough, reasonable estimate', 'A stadium chart', 'A legal contract'], answer: 1, explain: 'Used for approximate planning numbers.' },
        { type: 'fill', id: 'awi3', sentence: 'Let\'s send a recap so everyone stays on the same ____.', answer: 'page', choices: ['page', 'desk', 'road', 'ladder'], explain: '"On the same page" means shared understanding.' }
      ]
    },
    {
      id: 'adv_conditionals', unit: 'Unit 3 · Executive Expression', title: 'Hypothetical Conditionals',
      description: 'Contrast second and third conditionals for hindsight.', category: 'GRAMMAR', level: 'ADVANCED', mins: 6, xp: 65,
      steps: [
        { type: 'mcq', id: 'ac1', question: 'If we had tested earlier, we ____ the outage.', options: ['will prevent', 'would prevent', 'would have prevented', 'prevented'], answer: 2, explain: 'Third conditional: If + past perfect, would have + past participle.' },
        { type: 'fill', id: 'ac2', sentence: 'If I ____ in your position, I would negotiate a phased timeline.', answer: 'were', choices: ['were', 'am', 'will be', 'had been'], explain: 'Formal English uses subjunctive "were".' },
        { type: 'order', id: 'ac3', instruction: 'Arrange this strategic hypothesis:', tokens: ['grow.', 'invested', 'more,', 'we', 'retention', 'If', 'would'], sentence: 'If we invested more, retention would grow.', explain: 'Second conditional pairs past simple with "would + verb".' }
      ]
    },
    {
      id: 'adv_listening_debate', unit: 'Unit 3 · Executive Expression', title: 'Listening: Weighing Trade-Offs',
      description: 'Catch nuance and contrast markers in spoken English.', category: 'LISTENING', level: 'ADVANCED', mins: 5, xp: 60,
      steps: [
        { type: 'listen', id: 'ald1', spoken: 'While remote work trims commute stress, hybrid schedules often spark quicker collaboration on new projects.', question: 'What is the speaker\'s main view?', options: ['Remote has zero benefits', 'Both remote and hybrid offer distinct strengths', 'Commuting boosts teamwork', 'New projects fail'], answer: 1, explain: '"While..." signals a balanced comparison.' },
        { type: 'mcq', id: 'ald2', question: 'Best transition for an unexpected contrast:', options: ['Nevertheless', 'Similarly', 'For instance', 'Therefore'], answer: 0, explain: '"Nevertheless" signals formal contrast.' }
      ]
    },
    {
      id: 'adv_detective_polish', unit: 'Unit 4 · Mastery Lab', title: 'Detective: Prepositions & Flow',
      description: 'Spot errors even fluent speakers sometimes miss.', category: 'DETECTIVE', level: 'ADVANCED', mins: 5, xp: 65,
      steps: [
        { type: 'detective', id: 'adp1', title: 'Case #301: Extra Preposition', tokens: ['Let\'s', 'discuss', 'about', 'the', 'quarterly', 'budget.'], errorIndex: 2, correction: '(remove "about")', explain: '"Discuss" already means "talk about".' },
        { type: 'detective', id: 'adp2', title: 'Case #302: Uncountable Noun', tokens: ['She', 'shared', 'several', 'helpful', 'advices', 'yesterday.'], errorIndex: 4, correction: 'pieces of advice', explain: '"Advice" is uncountable — never add "-s".' },
        { type: 'detective', id: 'adp3', title: 'Case #303: Parallel Structure', tokens: ['Our', 'goal', 'is', 'clarity,', 'speed,', 'and', 'being', 'accurate.'], errorIndex: 6, correction: 'accuracy', explain: 'Match all three items as nouns.' }
      ]
    },
    {
      id: 'adv_mission_growth', unit: 'Unit 4 · Mastery Lab', title: 'Mission: Career Growth Review',
      description: 'Highlight measurable outcomes and ask for feedback.', category: 'MISSION', level: 'ADVANCED', mins: 6, xp: 70,
      steps: [
        { type: 'dialogue', id: 'amg1', place: 'Performance Check-In', speaker: 'Director', line: 'What achievement are you most proud of this quarter?', options: ['I streamlined our onboarding checklist, cutting setup time by 40%.', 'I showed up most days.', 'Nothing worth mentioning.'], answer: 0, explain: 'Pair an action verb with a measurable outcome.' },
        { type: 'writing', id: 'amg2', scenario: 'Thank a mentor and ask for one skill to improve next quarter.', model: 'Thank you for the feedback — what is one skill I should focus on to improve next quarter?', keywords: ['feedback', 'improve'], minWords: 8, explain: 'Asking for one skill invites specific guidance.' }
      ]
    },
    {
      id: 'adv_negotiation', unit: 'Unit 4 · Mastery Lab', title: 'Diplomatic Negotiation',
      description: 'Disagree gracefully and propose smart compromises.', category: 'MISSION', level: 'ADVANCED', mins: 6, xp: 70,
      steps: [
        { type: 'word', id: 'aneg1', word: 'Meet halfway', phonetic: '/miːt ˌhæfˈweɪ/', pos: 'idiom', meaning: 'To compromise so both sides reach agreement.', example: 'We can meet halfway on pricing if delivery is Friday.', tag: 'Strategy' },
        { type: 'dialogue', id: 'aneg2', place: 'Vendor Call', speaker: 'Partner', line: 'Our full rollout takes twelve weeks, not six.', options: ['I appreciate the constraint. Could we launch a lean pilot in six weeks?', 'That\'s unfair!', 'Cancel everything.'], answer: 0, explain: 'Acknowledge constraints before proposing alternatives.' },
        { type: 'fill', id: 'aneg3', sentence: 'We are open to your proposal, ____ that QA testing stays unhurried.', answer: 'provided', choices: ['provided', 'despite', 'unless', 'whereas'], explain: '"Provided that" introduces a formal condition.' }
      ]
    },
    {
      id: 'adv_storytelling_verbs', unit: 'Unit 4 · Mastery Lab', title: 'Vivid Storytelling Verbs',
      description: 'Swap tired verbs for precise, memorable choices.', category: 'VOCABULARY', level: 'ADVANCED', mins: 5, xp: 65,
      steps: [
        { type: 'word', id: 'asv1', word: 'Sparked', phonetic: '/spɑːrkt/', pos: 'verb', meaning: 'Caused a sudden lively reaction or idea.', example: 'Her question sparked a breakthrough.', tag: 'Writing' },
        { type: 'mcq', id: 'asv2', question: 'Best verb replacing "very clearly explained":', options: ['Articulated', 'Whispered', 'Avoided', 'Guessed'], answer: 0, explain: '"Articulated" conveys clarity in one word.' },
        { type: 'fill', id: 'asv3', sentence: 'The team ____ through the setback and shipped ahead of target.', answer: 'persevered', choices: ['persevered', 'vanished', 'stumbled', 'postponed'], explain: '"Persevered" means continuing steadily.' }
      ]
    },
    {
      id: 'adv_critical_reading', unit: 'Unit 4 · Mastery Lab', title: 'Reading Between the Lines',
      description: 'Detect subtle tone and implied meaning in editorials.', category: 'READING', level: 'ADVANCED', mins: 6, xp: 70,
      steps: [
        { type: 'reading', id: 'acr1', title: 'Urban Mobility Editorial', passage: 'While expanding expressways occasionally eases congestion for a single season, cities that invest simultaneously in rapid transit and shaded walkways consistently report cleaner air and steadier foot traffic for local shops.', question: 'What is the author\'s main takeaway?', options: ['Wider highways solve traffic forever', 'Balanced transit and walkable streets create lasting benefits', 'Shops dislike pedestrians', 'Walking is always slower'], answer: 1, explain: 'Contrast "occasionally eases" with "consistently report".' },
        { type: 'detective', id: 'acr2', title: 'Case #312: Academic Concord', tokens: ['The', 'data', 'suggests', 'that', 'more', 'research', 'are', 'needed.'], errorIndex: 6, correction: 'is', explain: '"Research" is uncountable — use singular "is needed".' }
      ]
    },
    {
      id: 'adv_mission_leadership', unit: 'Unit 4 · Mastery Lab', title: 'Mission: Leading a Team Retro',
      description: 'Celebrate wins, surface blockers safely, and align.', category: 'MISSION', level: 'ADVANCED', mins: 6, xp: 75,
      steps: [
        { type: 'dialogue', id: 'aml1', place: 'Sprint Retrospective', speaker: 'Engineer', line: 'Unclear handoffs slowed us down twice this week.', options: ['Thank you for flagging that early. What one checklist tweak would help next sprint?', 'Work faster!', 'Ignore it.'], answer: 0, explain: 'Reward candor and pivot to one practical fix.' },
        { type: 'writing', id: 'aml2', scenario: 'Write a brief team note thanking everyone for a launch and inviting feedback.', model: 'Huge thanks for pulling together on this launch — please share one thing we should improve next time.', keywords: ['launch', 'feedback'], minWords: 8, explain: 'Combine appreciation with an open feedback prompt.' }
      ]
    }
  ];

  // --- PROCEDURAL ENDLESS BANKS ---
  const ENDLESS_WORDS = [
    ['BEGINNER', 'Cheerful', '/ˈtʃɪr.fəl/', 'adjective', 'Happy, bright, and full of positive energy.', 'She gave a cheerful wave from the bus window.', 'Feelings'],
    ['BEGINNER', 'Borrow', '/ˈbɒr.oʊ/', 'verb', 'To take something briefly and return it later.', 'May I borrow your blue pen for a minute?', 'Daily Life'],
    ['BEGINNER', 'Arrive', '/əˈraɪv/', 'verb', 'To reach a place at the end of a trip.', 'The morning train will arrive at seven sharp.', 'Travel'],
    ['BEGINNER', 'Helpful', '/ˈhelp.fəl/', 'adjective', 'Ready to assist others and solve problems.', 'The shopkeeper was very helpful when I lost my bag.', 'People'],
    ['BEGINNER', 'Patient', '/ˈpeɪ.ʃənt/', 'adjective', 'Able to wait calmly without getting upset.', 'Good teachers stay patient when students ask twice.', 'Mindset'],
    ['BEGINNER', 'Quiet', '/ˈkwaɪ.ət/', 'adjective', 'Making very little noise; peaceful.', 'Let\'s study in the quiet corner near the window.', 'Places'],
    ['BEGINNER', 'Remember', '/rɪˈmem.bər/', 'verb', 'To keep something in mind and not forget.', 'Please remember to lock the front gate tonight.', 'Daily Life'],
    ['BEGINNER', 'Healthy', '/ˈhel.θi/', 'adjective', 'Strong, well, and good for your body.', 'Fresh fruit makes a healthy evening snack.', 'Health'],
    ['BEGINNER', 'Delicious', '/dɪˈlɪʃ.əs/', 'adjective', 'Tasting extremely good.', 'My grandmother cooks delicious butter naan.', 'Food'],
    ['BEGINNER', 'Busy', '/ˈbɪz.i/', 'adjective', 'Having a lot of things to do.', 'Tuesday is always my busiest day at college.', 'Routine'],
    ['INTERMEDIATE', 'Reliable', '/rɪˈlaɪ.ə.bəl/', 'adjective', 'Consistently trustworthy and easy to depend on.', 'He is a reliable friend who keeps his promise.', 'Character'],
    ['INTERMEDIATE', 'Postpone', '/poʊstˈpoʊn/', 'verb', 'To move an event or plan to a later time.', 'We had to postpone the match because of rain.', 'Plans'],
    ['INTERMEDIATE', 'Improve', '/ɪmˈpruːv/', 'verb', 'To become better step by step.', 'Speaking aloud daily helps you improve fluency.', 'Growth'],
    ['INTERMEDIATE', 'Polite', '/pəˈlaɪt/', 'adjective', 'Showing respect and good manners.', 'Adding "please" makes requests polite and warm.', 'Social'],
    ['INTERMEDIATE', 'Encourage', '/ɪnˈkɜːr.ɪdʒ/', 'verb', 'To give someone confidence and hope.', 'Her coach encouraged her to apply.', 'People'],
    ['INTERMEDIATE', 'Flexible', '/ˈflek.sə.bəl/', 'adjective', 'Able to change or adapt easily.', 'Our team stays flexible when needs shift.', 'Career'],
    ['INTERMEDIATE', 'Recommend', '/ˌrek.əˈmend/', 'verb', 'To suggest something because it is good.', 'Can you recommend a peaceful café nearby?', 'Travel'],
    ['INTERMEDIATE', 'Manage', '/ˈmæn.ɪdʒ/', 'verb', 'To handle a task or succeed despite challenges.', 'How do you manage work and evening classes?', 'Career'],
    ['ADVANCED', 'Concise', '/kənˈsaɪs/', 'adjective', 'Giving full meaning clearly in very few words.', 'Executives love concise updates.', 'Writing'],
    ['ADVANCED', 'Insightful', '/ɪnˈsaɪt.fəl/', 'adjective', 'Showing deep, thoughtful understanding.', 'She shared an insightful critique.', 'Leadership'],
    ['ADVANCED', 'Navigate', '/ˈnæv.ɪ.ɡeɪt/', 'verb', 'To handle a complex situation skillfully.', 'Clear talk helps teams navigate ambiguity.', 'Career'],
    ['ADVANCED', 'Perspective', '/pərˈspek.tɪv/', 'noun', 'A thoughtful point of view.', 'Hearing another perspective sharpens thinking.', 'Mindset'],
    ['ADVANCED', 'Prioritize', '/praɪˈɔːr.ə.taɪz/', 'verb', 'To rank tasks by urgency and impact.', 'Great planners prioritize high-impact work.', 'Productivity'],
    ['ADVANCED', 'Consensus', '/kənˈsen.səs/', 'noun', 'General agreement across a group.', 'After debate, the team reached consensus.', 'Leadership'],
    ['ADVANCED', 'Empathy', '/ˈem.pə.θi/', 'noun', 'Understanding another person\'s feelings.', 'Empathy transforms service into trust.', 'Leadership'],
    ['ADVANCED', 'Authentic', '/ɔːˈθen.tɪk/', 'adjective', 'Genuine, honest, and true to yourself.', 'Learners connect fastest with authentic stories.', 'Communication']
  ];

  const ENDLESS_FILLS = [
    ['BEGINNER', 'She ____ her teeth twice every day.', 'brushes', ['brush', 'brusheding', 'brushing'], 'Singular "she" takes "-es": brushes.'],
    ['BEGINNER', 'There ____ three books on my study desk.', 'are', ['is', 'am', 'be'], 'Plural "three books" uses "are".'],
    ['BEGINNER', 'I usually wake up ____ six in the morning.', 'at', ['on', 'in', 'by'], 'Use "at" before exact clock times.'],
    ['BEGINNER', 'Yesterday we ____ a funny movie together.', 'watched', ['watch', 'watches', 'watching'], '"Yesterday" requires past tense: watched.'],
    ['BEGINNER', 'Could you please ____ the window?', 'open', ['opened', 'opens', 'opening'], 'Use base verb after "Could you".'],
    ['INTERMEDIATE', 'I have lived in this city ____ 2021.', 'since', ['for', 'during', 'from'], 'Use "since" with a starting year.'],
    ['INTERMEDIATE', 'By the time we arrived, the bus had already ____.', 'left', ['leave', 'leaving', 'leaves'], 'Past perfect uses had + past participle.'],
    ['INTERMEDIATE', 'She looks forward to ____ her cousins this weekend.', 'meeting', ['meet', 'met', 'meets'], '"Look forward to" takes -ing gerund.'],
    ['INTERMEDIATE', 'He studied hard; ____, he scored top marks.', 'therefore', ['although', 'unless', 'beside'], '"Therefore" links cause and result.'],
    ['INTERMEDIATE', 'Would you mind ____ down the music slightly?', 'turning', ['turn', 'turned', 'to turn'], '"Would you mind" takes the -ing form.'],
    ['ADVANCED', 'Had I known about the delay, I ____ left earlier.', 'would have', ['will have', 'am', 'should be'], 'Inverted third conditional uses "would have".'],
    ['ADVANCED', 'Her argument was persuasive ____ its occasional gaps.', 'despite', ['although', 'even', 'unless'], '"Despite" takes a noun phrase.'],
    ['ADVANCED', 'The committee insisted that the report ____ submitted promptly.', 'be', ['is', 'was', 'been'], 'Formal subjunctive uses base "be".'],
    ['ADVANCED', 'Not only did revenue grow, ____ satisfaction soared.', 'but', ['or', 'unless', 'while'], 'Pair "Not only" with "but (also)".']
  ];

  const ENDLESS_DETECTIVES = [
    ['BEGINNER', 'Verb Match Check', ['He', 'go', 'to', 'school', 'by', 'bus.'], 1, 'goes', 'Use "goes" with he/she/it.'],
    ['BEGINNER', 'Past Tense Clue', ['I', 'buyed', 'fresh', 'milk', 'yesterday.'], 1, 'bought', 'Irregular past tense of "buy" is "bought".'],
    ['BEGINNER', 'Article Spotter', ['She', 'is', 'eating', 'a', 'apple', 'now.'], 3, 'an', 'Use "an" before vowel sounds.'],
    ['INTERMEDIATE', 'Preposition Fix', ['I', 'am', 'good', 'in', 'speaking', 'English.'], 3, 'at', 'Always say "good at" a skill.'],
    ['INTERMEDIATE', 'Since vs For', ['We', 'waited', 'here', 'since', 'two', 'hours.'], 3, 'for', 'Use "for" with a duration.'],
    ['INTERMEDIATE', 'Double Negative', ['He', 'didn\'t', 'say', 'nothing', 'about', 'it.'], 3, 'anything', 'After "didn\'t", use "anything".'],
    ['ADVANCED', 'Redundant Word', ['They', 'returned', 'back', 'to', 'Delhi', 'last', 'night.'], 2, '(remove "back")', '"Return" already means "go back".'],
    ['ADVANCED', 'Countable Trap', ['Thank', 'you', 'for', 'the', 'useful', 'informations.'], 5, 'information', '"Information" is uncountable.'],
    ['ADVANCED', 'Parallel Flow', ['She', 'enjoys', 'reading,', 'hiking,', 'and', 'to', 'cook.'], 5, 'cooking', 'Match all items as -ing forms.']
  ];

  const ENDLESS_ORDERS = [
    ['BEGINNER', ['Please', 'speak', 'a', 'little', 'slower'], 'Please speak a little slower', 'Start polite requests with "Please".'],
    ['BEGINNER', ['My', 'friend', 'plays', 'cricket', 'well'], 'My friend plays cricket well', 'Adverbs like "well" follow the object.'],
    ['INTERMEDIATE', ['Could', 'you', 'explain', 'that', 'again?'], 'Could you explain that again?', 'Polite questions invert Could + subject.'],
    ['INTERMEDIATE', ['I', 'practice', 'English', 'every', 'morning'], 'I practice English every morning', 'Time expressions fit cleanly at the end.'],
    ['ADVANCED', ['Clarity', 'matters', 'more', 'than', 'speed'], 'Clarity matters more than speed', 'Comparisons use "more ... than".'],
    ['ADVANCED', ['Let\'s', 'align', 'on', 'our', 'top', 'goal'], 'Let\'s align on our top goal', '"Align on" is crisp executive phrasing.']
  ];

  const ENDLESS_DIALOGUES = [
    ['BEGINNER', 'Bus Stop', 'Stranger', 'Excuse me, does this bus go to the railway station?', ['Yes, it stops right outside the main gate.', 'Station eat rice.', 'No bus tomorrow sleep.'], 0, 'Friendly, direct answers help travelers.'],
    ['BEGINNER', 'Bookstore', 'Clerk', 'Are you looking for anything special today?', ['Yes, I\'m looking for a beginner English storybook.', 'Book red go.', 'I don\'t know chairs.'], 0, '"I\'m looking for..." works in every store.'],
    ['INTERMEDIATE', 'Team Standup', 'Manager', 'How is the report coming along?', ['Almost done — I\'ll send the final draft by 4 PM.', 'Report sleeping.', 'Very mystery today.'], 0, 'Give status plus an exact time.'],
    ['INTERMEDIATE', 'Coffee Shop', 'Friend', 'Sorry I\'m ten minutes late!', ['No worries at all, I just grabbed us a table.', 'Late crime forever.', 'Go back outside.'], 0, '"No worries at all" sounds warm and forgiving.'],
    ['ADVANCED', 'Client Review', 'Client', 'Why should we prioritize phase one right now?', ['It delivers measurable value fastest while lowering risk.', 'Because I guessed.', 'Let\'s avoid answering.'], 0, 'Tie recommendations to value and risk.'],
    ['ADVANCED', 'Panel Q&A', 'Host', 'How do you weigh speed against accuracy?', ['Move fast on reversible experiments and stay rigorous on final commitments.', 'Speed deletes quality.', 'No trade-off exists.'], 0, 'Distinguishing reversible vs irreversible calls sounds sharp.']
  ];

  const ENDLESS_THEMES = [
    'Daily Fluency Sprint', 'Confidence Booster', 'Real-World Express',
    'Smart Vocabulary Mix', 'Grammar Power-Up', 'Parroty Challenge',
    'Quick Mastery Drill', 'Everyday Talk Studio', 'Fluency Rocket', 'Memory Spark Session'
  ];

  const UNIT_TOPICS = [
    'Everyday Mastery', 'Fluent Conversations', 'Smart Expression Lab',
    'Confidence Sprint', 'Real-World Boost', 'Pro Grammar & Talk'
  ];

  // --- SPEAKING PHRASES ---
  const SPEAKING_PHRASES = [
    { id: 'sp_b1', level: 'BEGINNER', tag: 'Introductions', text: 'I am learning English every day.', phonetic: '/aɪ æm ˈlɜːrnɪŋ ˈɪŋɡlɪʃ ˈevri deɪ/', tip: 'Pronounce the "-ing" ending in "learning" smoothly.' },
    { id: 'sp_b2', level: 'BEGINNER', tag: 'Greetings', text: 'Good morning, how are you feeling today?', phonetic: '/ɡʊd ˈmɔːrnɪŋ haʊ ɑːr juː ˈfiːlɪŋ təˈdeɪ/', tip: 'Let your voice rise gently at the end of the question.' },
    { id: 'sp_b3', level: 'BEGINNER', tag: 'Café', text: 'Could I have a glass of warm water, please?', phonetic: '/kʊd aɪ hæv ə ɡlæs əv wɔːrm ˈwɔːtər pliːz/', tip: 'Pause briefly before "please" for polite rhythm.' },
    { id: 'sp_b4', level: 'BEGINNER', tag: 'Daily Life', text: 'The park looks bright and peaceful this morning.', phonetic: '/ðə pɑːrk lʊks braɪt ænd ˈpiːsfəl ðɪs ˈmɔːrnɪŋ/', tip: 'Touch your tongue lightly behind your teeth for "the" and "this".' },
    { id: 'sp_i1', level: 'INTERMEDIATE', tag: 'Travel', text: 'Could you tell me which platform goes to the airport?', phonetic: '/kʊd juː tel mi wɪtʃ ˈplætfɔːrm ɡoʊz tu ði ˈerpɔːrt/', tip: 'Stress "platform" and "airport" as the key words.' },
    { id: 'sp_i2', level: 'INTERMEDIATE', tag: 'Work', text: 'Let\'s double-check the schedule before sending the invite.', phonetic: '/lets ˈdʌbəl tʃek ðə ˈskedʒuːl bɪˈfɔːr ˈsendɪŋ ði ˈɪnvaɪt/', tip: 'Keep "schedule" crisp and separate both words in "double-check".' },
    { id: 'sp_i3', level: 'INTERMEDIATE', tag: 'Shopping', text: 'I would prefer to exchange this sweater for a larger size.', phonetic: '/aɪ wʊd prɪˈfɜːr tu ɪksˈtʃeɪndʒ ðɪs ˈswetər fɔːr ə ˈlɑːrdʒər saɪz/', tip: 'Hit the second syllable of pre-FER and ex-CHANGE.' },
    { id: 'sp_i4', level: 'INTERMEDIATE', tag: 'Social', text: 'Thanks for inviting me; I had a wonderful afternoon.', phonetic: '/θæŋks fɔːr ɪnˈvaɪtɪŋ mi aɪ hæd ə ˈwʌndərfəl ˌæftərˈnuːn/', tip: 'Use a clear soft "th" at the start of "Thanks".' },
    { id: 'sp_a1', level: 'ADVANCED', tag: 'Leadership', text: 'A pragmatic strategy balances short-term wins with lasting quality.', phonetic: '/ə præɡˈmætɪk ˈstrætədʒi ˈbælənsɪz ʃɔːrt tɜːrm wɪnz wɪð ˈlæstɪŋ ˈkwɑːləti/', tip: 'Stress the second syllable in prag-MA-tic.' },
    { id: 'sp_a2', level: 'ADVANCED', tag: 'Negotiation', text: 'Although timelines are tight, we can prioritize the essential features first.', phonetic: '/ɔːlˈðoʊ ˈtaɪmlaɪnz ɑːr taɪt wi kæn praɪˈɔːrətaɪz ði ɪˈsenʃəl ˈfiːtʃərz fɜːrst/', tip: 'Pause briefly right after "tight".' },
    { id: 'sp_a3', level: 'ADVANCED', tag: 'Interviews', text: 'Clear documentation helped our engineering team launch ahead of schedule.', phonetic: '/klɪr ˌdɑːkjəmenˈteɪʃən helpt ˈaʊər ˌendʒɪˈnɪrɪŋ tiːm lɔːntʃ əˈhed əv ˈskedʒuːl/', tip: 'Enunciate each syllable in doc-u-men-TA-tion.' },
    { id: 'sp_a4', level: 'ADVANCED', tag: 'Presentation', text: 'Interestingly, customer retention rose steadily throughout the fourth quarter.', phonetic: '/ˈɪntrəstɪŋli ˈkʌstəmər rɪˈtenʃən roʊz ˈstedəli θruːˈaʊt ðə fɔːrθ ˈkwɔːrtər/', tip: 'Slow down on "throughout the fourth" for clean "th" transitions.' }
  ];

  // --- STORY ADVENTURES ---
  const STORIES = [
    {
      id: 'story_train_ticket', title: 'The Missing Train Ticket', subtitle: 'Catch the coastal express from Willow Station before 8:15.',
      level: 'BEGINNER', mins: 4, xp: 50, tag: 'Travel',
      chapters: [
        { id: 'ch1', title: 'Platform 3', text: 'Rain taps softly on the glass roof of Willow Station. You reach into your coat pocket for your green ticket to Harbor Town, but your pocket is empty! The clock above the café reads 8:05.', keyWord: 'Departure', keyMeaning: 'The act of leaving, especially on a train or flight.', question: 'What do you do first?',
          choices: [
            { label: 'Ask the ticket clerk politely for help.', next: 'ch2_clerk', feedback: 'Smart choice! Clear, calm questions solve travel surprises quickly.' },
            { label: 'Check the café counter where you bought tea.', next: 'ch2_cafe', feedback: 'Good instinct — retracing your steps often works!' }
          ]
        },
        { id: 'ch2_clerk', title: 'At the Information Desk', text: 'You smile and say, "Excuse me, I misplaced my ticket to Harbor Town. I have my booking confirmation on my phone." The clerk nods kindly and taps the keyboard.', keyWord: 'Misplaced', keyMeaning: 'Temporarily lost by putting something in the wrong spot.', question: 'How does the clerk ask to verify you?',
          choices: [
            { label: '"Could I see your ID and booking number, please?"', next: 'ch3_board', feedback: 'Natural and accurate! You get a printed replacement.' },
            { label: '"Please paint a picture of the ocean."', next: 'ch3_board', feedback: 'Haha, clerks actually ask for your ID and booking number!' }
          ]
        },
        { id: 'ch2_cafe', title: 'Back at Steam & Cup', text: 'The friendly baker spots you waving. "Looking for this?" she asks, holding up a crisp green ticket tucked beside a paper napkin.', keyWord: 'Grateful', keyMeaning: 'Feeling or showing warm thanks.', question: 'Choose the warmest response:',
          choices: [
            { label: '"Yes! Thank you so much — you just saved my trip!"', next: 'ch3_board', feedback: 'Warm, expressive, and completely natural English!' },
            { label: '"That napkin is square."', next: 'ch3_board', feedback: 'Better to say "Thank you so much!" before dashing to Platform 3.' }
          ]
        },
        { id: 'ch3_board', title: 'All Aboard', text: 'At 8:12, you settle into a sunny window seat as the coastal express glides forward. Sparkles of ocean light appear past the green hills — your adventure has begun!', keyWord: 'Relieved', keyMeaning: 'Happy because something stressful ended safely.', question: 'Which word best describes how you feel now?',
          choices: [
            { label: 'Relieved and excited', next: null, feedback: 'Spot on! You finished the story with great travel phrases.' },
            { label: 'Confused about dinner', next: null, feedback: 'Tip: "Relieved" is ideal after solving a stressful problem!' }
          ]
        }
      ]
    },
    {
      id: 'story_neighborhood_cafe', title: 'Opening Day at Maple Bakery', subtitle: 'Help Chef Tariq welcome his first wave of curious guests.',
      level: 'INTERMEDIATE', mins: 5, xp: 60, tag: 'Everyday Life',
      chapters: [
        { id: 'mc1', title: 'The Cinnamon Rush', text: 'At 7:30 AM, the scent of cardamom rolls drifts down Maple Street. Suddenly twelve neighbors line up, and a traveler asks whether the almond tart contains dairy.', keyWord: 'Ingredients', keyMeaning: 'The specific food items combined to make a dish.', question: 'What is the most reliable reply?',
          choices: [
            { label: '"Let me double-check the recipe card with the chef right away."', next: 'mc2', feedback: 'Excellent! For allergies and diets, accuracy matters most.' },
            { label: '"Probably not, it looks very light."', next: 'mc2', feedback: 'Never guess with dietary questions — always double-check.' }
          ]
        },
        { id: 'mc2', title: 'A Surprise Compliment', text: 'The traveler appreciates your care and buys two dairy-free oat scones. By noon, a local writer asks what inspired the bakery\'s cozy reading corner.', keyWord: 'Community', keyMeaning: 'A group of people living together with shared ties.', question: 'How do you describe the vision?',
          choices: [
            { label: '"We wanted neighbors to slow down, swap stories, and feel at home."', next: null, feedback: 'Vivid, inviting phrasing! Maple Bakery earns a glowing review.' },
            { label: '"Chairs were discounted on Thursday."', next: null, feedback: 'Talking about purpose connects much better with readers!' }
          ]
        }
      ]
    },
    {
      id: 'story_pitch_day', title: 'The Five-Minute Pitch', subtitle: 'Present a solar-powered water sensor to curious investors.',
      level: 'ADVANCED', mins: 5, xp: 70, tag: 'Career',
      chapters: [
        { id: 'pc1', title: 'The Opening Hook', text: 'The boardroom projector flickers to life. You have five minutes to show how your low-cost sensor helps small farms save thirty percent of their irrigation water.', keyWord: 'Compelling', keyMeaning: 'Evoking strong interest in a convincing way.', question: 'Choose the strongest executive opening:',
          choices: [
            { label: '"Last drought season, farmers lost a third of their yield — our sensor cuts water waste by 30% in week one."', next: 'pc2', feedback: 'Outstanding hook: concrete problem paired with measurable impact.' },
            { label: '"Before I begin, let me read every resistor spec on slide forty."', next: 'pc2', feedback: 'Lead with impact first; save deep specs for Q&A.' }
          ]
        },
        { id: 'pc2', title: 'Handling Skepticism', text: 'An investor asks: "What happens if rural cell service drops out for two days?" The room goes quiet.', keyWord: 'Resilient', keyMeaning: 'Able to keep working through tough conditions.', question: 'Pick the most composed answer:',
          choices: [
            { label: '"Great question. Each unit buffers thirty days of readings offline and syncs automatically once signal returns."', next: null, feedback: 'Composed, specific, and credible. The panel invites you to a pilot!' },
            { label: '"Hopefully the weather stays clear everywhere."', next: null, feedback: 'Investors look for concrete resilience plans rather than hope.' }
          ]
        }
      ]
    }
  ];

  // --- WORD GARDEN DICTIONARY ---
  const DICTIONARY_WORDS = [
    { word: 'Curious', phonetic: '/ˈkjʊəriəs/', meaning: 'Eager to know or learn something new.', example: 'She is curious about how languages evolve.', tag: 'Daily Life', level: 'BEGINNER' },
    { word: 'Journey', phonetic: '/ˈdʒɜːrni/', meaning: 'An act of traveling from one place to another.', example: 'Every fluent speaker began with a single journey.', tag: 'Travel', level: 'BEGINNER' },
    { word: 'Journal', phonetic: '/ˈdʒɜːrnəl/', meaning: 'A notebook for writing thoughts or daily notes.', example: 'I write three English lines in my journal nightly.', tag: 'Study', level: 'BEGINNER' },
    { word: 'Library', phonetic: '/ˈlaɪbreri/', meaning: 'A quiet place where you can read or borrow books.', example: 'The city library hosts free reading circles.', tag: 'Study', level: 'BEGINNER' },
    { word: 'Discover', phonetic: '/dɪˈskʌvər/', meaning: 'To find or learn something for the first time.', example: 'Reading stories helps you discover vivid idioms.', tag: 'Growth', level: 'BEGINNER' },
    { word: 'Practice', phonetic: '/ˈpræktɪs/', meaning: 'Repeated exercise to improve a skill.', example: 'Short daily practice builds lasting fluency.', tag: 'Growth', level: 'BEGINNER' },
    { word: 'Confident', phonetic: '/ˈkɑːnfɪdənt/', meaning: 'Feeling sure of your own ability.', example: 'He sounded confident during the team update.', tag: 'Mindset', level: 'INTERMEDIATE' },
    { word: 'Itinerary', phonetic: '/aɪˈtɪnəreri/', meaning: 'A detailed plan or route for a trip.', example: 'Our itinerary leaves time for a museum visit.', tag: 'Travel', level: 'INTERMEDIATE' },
    { word: 'Collaborate', phonetic: '/kəˈlæbəreɪt/', meaning: 'To work jointly with others toward a shared goal.', example: 'Designers and engineers collaborate closely.', tag: 'Career', level: 'INTERMEDIATE' },
    { word: 'Clarify', phonetic: '/ˈklærəfaɪ/', meaning: 'To make a statement easier to understand.', example: 'Could you clarify the deadline for this draft?', tag: 'Communication', level: 'INTERMEDIATE' },
    { word: 'Consistent', phonetic: '/kənˈsɪstənt/', meaning: 'Acting steadily over time.', example: 'Consistent effort beats occasional cramming.', tag: 'Mindset', level: 'INTERMEDIATE' },
    { word: 'Pragmatic', phonetic: '/præɡˈmætɪk/', meaning: 'Dealing with situations practically and realistically.', example: 'Let\'s take a pragmatic approach to phase one.', tag: 'Leadership', level: 'ADVANCED' },
    { word: 'Articulate', phonetic: '/ɑːrˈtɪkjələt/', meaning: 'Expressing ideas clearly and fluently.', example: 'She gave an articulate summary of the findings.', tag: 'Communication', level: 'ADVANCED' },
    { word: 'Resilient', phonetic: '/rɪˈzɪliənt/', meaning: 'Able to recover quickly from difficulty.', example: 'A resilient mindset treats errors as clues.', tag: 'Mindset', level: 'ADVANCED' },
    { word: 'Nuance', phonetic: '/ˈnuːɑːns/', meaning: 'A subtle difference in meaning or tone.', example: 'Tone of voice adds nuance to polite requests.', tag: 'Communication', level: 'ADVANCED' },
    { word: 'Compelling', phonetic: '/kəmˈpelɪŋ/', meaning: 'Persuasive and deeply interesting.', example: 'He shared a compelling vision for clean transit.', tag: 'Leadership', level: 'ADVANCED' }
  ];

  // --- OFFLINE GUIDED COACH TOPICS (honestly offline — zero fake AI) ---
  const COACH_TOPICS = [
    { id: 'daily_chat', title: 'Daily Chat', opening: 'Hi! I\'m your Offline Parroty Coach (prepared rules — no API key needed). Tell me how your day is going in a short sentence!', replies: ['It has been a good day.', 'I am practicing English daily.', 'I didn\'t went to work today.'] },
    { id: 'travel', title: 'Travel', opening: 'Let\'s practice airport English! Try typing how you would ask for a window seat or gate number.', replies: ['Could I have a window seat, please?', 'Where is Gate B4?', 'How many luggage I can bring?'] },
    { id: 'shopping', title: 'Shopping', opening: 'Welcome to the shop! Ask politely for a size, price, or exchange.', replies: ['How much is this jacket?', 'I want to exchange this shirt.', 'Do you have this in medium?'] },
    { id: 'interview', title: 'Job Interview', opening: 'Practice intro! Write 1–2 lines about your strength or goal.', replies: ['I enjoy solving practical problems.', 'I am good in teamwork.', 'I completed my project yesterday.'] },
    { id: 'grammar_help', title: 'Grammar Checker', opening: 'Send any English sentence or ask about common rules like "since vs for", "make vs do", "a vs an", or "advices".', replies: ['When do I use since vs for?', 'Check: I didn\'t went there.', 'Explain make vs do.'] }
  ];

  const BADGES = [
    { id: 'first_lesson', title: 'First Flight', desc: 'Complete your very first lesson.', icon: '🪶', req: '1 lesson' },
    { id: 'five_lessons', title: 'Steady Wings', desc: 'Complete 5 lesson sessions.', icon: '🏅', req: '5 lessons' },
    { id: 'streak_3', title: '3-Day Spark', desc: 'Practice 3 days in a row.', icon: '🔥', req: '3-day streak' },
    { id: 'streak_7', title: 'Week Warrior', desc: 'Practice 7 days in a row.', icon: '⭐', req: '7-day streak' },
    { id: 'xp_100', title: 'Century Club', desc: 'Earn 100 total XP.', icon: '⚡', req: '100 XP' },
    { id: 'xp_500', title: 'Sky Scholar', desc: 'Earn 500 total XP.', icon: '🏆', req: '500 XP' },
    { id: 'first_speak', title: 'Clear Voice', desc: 'Complete a speaking practice check.', icon: '🎙️', req: '1 speak check' },
    { id: 'garden_5', title: 'Seed Keeper', desc: 'Plant 5 words in your Memory Garden.', icon: '🌱', req: '5 words' },
    { id: 'first_story', title: 'Story Explorer', desc: 'Finish an interactive Story Adventure.', icon: '📖', req: '1 story' },
    { id: 'confidence_50', title: 'Rising Confidence', desc: 'Reach 50% overall Confidence Score.', icon: '🎯', req: '50% score' }
  ];

  // --- HELPERS ---
  function shuffle(arr, seed) {
    const out = arr.slice();
    let s = seed != null ? seed : (Date.now() % 100000);
    function rand() {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    }
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  function getHint(key, langId) {
    if (!key || !langId || langId === 'ENGLISH') return null;
    const entry = OFFLINE_HINTS[String(key).trim().toLowerCase()];
    if (!entry) return null;
    return entry[langId] || null;
  }

  function getLanguage(langId) {
    return SUPPORT_LANGUAGES.find(l => l.id === langId) || SUPPORT_LANGUAGES[0];
  }

  function generateEndlessLesson(level, focusCategory, sessionNumber) {
    const num = sessionNumber || 1;
    const stamp = Date.now();
    const seed = stamp + num * 97;
    const pick = (list) => {
      const match = list.filter(x => x[0] === level);
      return shuffle(match.length >= 2 ? match : list, seed);
    };

    const words = pick(ENDLESS_WORDS);
    const fills = pick(ENDLESS_FILLS);
    const dets = pick(ENDLESS_DETECTIVES);
    const orders = pick(ENDLESS_ORDERS);
    const dlgs = pick(ENDLESS_DIALOGUES);
    const steps = [];

    if (words[0]) {
      const w = words[0];
      steps.push({ type: 'word', id: 'ew1_' + stamp, word: w[1], phonetic: w[2], pos: w[3], meaning: w[4], example: w[5], tag: w[6] });
    }
    if (words[1]) {
      const t = words[1];
      const wrongs = shuffle(ENDLESS_WORDS.filter(x => x[1] !== t[1]), seed + 3).slice(0, 3).map(x => x[4]);
      const opts = shuffle([t[4]].concat(wrongs), seed + 5);
      steps.push({ type: 'mcq', id: 'emc_' + stamp, question: 'What does "' + t[1] + '" mean?', options: opts, answer: opts.indexOf(t[4]), explain: '"' + t[1] + '" ' + t[2] + ': ' + t[5] });
    }
    if (fills[0]) {
      const f = fills[0];
      steps.push({ type: 'fill', id: 'efb_' + stamp, sentence: f[1], answer: f[2], choices: shuffle([f[2]].concat(f[3]), seed + 7), explain: f[4] });
    }
    if (dets[0]) {
      const d = dets[0];
      steps.push({ type: 'detective', id: 'edet_' + stamp, title: 'Case #' + (100 + (num % 899)) + ': ' + d[1], tokens: d[2], errorIndex: d[3], correction: d[4], explain: d[5] });
    }
    if (num % 2 === 0 && orders[0]) {
      const o = orders[0];
      steps.push({ type: 'order', id: 'ewo_' + stamp, instruction: 'Put the words in the most natural order:', tokens: shuffle(o[1], seed + 11), sentence: o[2], explain: o[3] });
    } else if (words[2]) {
      const lw = words[2];
      const dwords = shuffle(ENDLESS_WORDS.filter(x => x[1] !== lw[1]), seed + 13).slice(0, 3).map(x => x[1]);
      const lopts = shuffle([lw[1]].concat(dwords), seed + 17);
      steps.push({ type: 'listen', id: 'elis_' + stamp, spoken: lw[5], question: 'Which key word did you hear in the sentence?', options: lopts, answer: lopts.indexOf(lw[1]), explain: 'You heard: "' + lw[5] + '"' });
    }
    if (dlgs[0]) {
      const dlg = dlgs[0];
      const correctTxt = dlg[4][dlg[5]];
      const sOpts = shuffle(dlg[4], seed + 19);
      steps.push({ type: 'dialogue', id: 'edlg_' + stamp, place: dlg[1], speaker: dlg[2], line: dlg[3], options: sOpts, answer: sOpts.indexOf(correctTxt), explain: dlg[6] });
    }

    const cats = ['VOCABULARY', 'GRAMMAR', 'DETECTIVE', 'MISSION', 'LISTENING'];
    const chosenCat = focusCategory || cats[num % cats.length];
    const theme = ENDLESS_THEMES[num % ENDLESS_THEMES.length];

    return {
      id: 'endless_' + level.toLowerCase() + '_' + stamp + '_' + num,
      unit: 'Endless Offline Studio · #' + num,
      title: theme + ' #' + num,
      description: 'Fresh ' + LEVELS[level].label + ' session generated offline — zero daily limit.',
      category: chosenCat,
      level: level,
      mins: 4,
      xp: 45,
      isEndless: true,
      steps: steps
    };
  }

  function generateEndlessUnit(level, unitNumber) {
    const unitName = 'Unit ' + unitNumber + ' · ' + UNIT_TOPICS[(unitNumber - 1) % UNIT_TOPICS.length];
    const cats = ['VOCABULARY', 'GRAMMAR', 'DETECTIVE', 'MISSION'];
    const shortLvl = level.toLowerCase().slice(0, 3);
    return cats.map((cat, idx) => {
      const base = generateEndlessLesson(level, cat, unitNumber * 10 + idx + 1);
      return Object.assign({}, base, {
        id: 'eu_' + shortLvl + '_' + unitNumber + '_' + (idx + 1),
        unit: unitName,
        title: CATEGORIES[cat].short + ' Flow ' + unitNumber + '.' + (idx + 1),
        xp: 45 + idx * 5,
        isEndless: true
      });
    });
  }

  function buildSpeedMixLesson(level) {
    const pool = CURATED_LESSONS.filter(l => l.level === level)
      .reduce((acc, l) => acc.concat(l.steps), [])
      .filter(s => s.type !== 'word');
    const picked = shuffle(pool, Date.now()).slice(0, 6);
    return {
      id: 'mix_' + level.toLowerCase() + '_' + Date.now(),
      unit: 'Unlimited Practice Mix',
      title: LEVELS[level].label + ' Speed Mix',
      description: 'Freshly shuffled ' + picked.length + '-question review from your ' + LEVELS[level].label + ' lessons.',
      category: 'VOCABULARY',
      level: level,
      mins: 4,
      xp: 40,
      isEndless: true,
      steps: picked
    };
  }

  function buildMistakeReviewLesson(mistakes, level) {
    if (!mistakes || !mistakes.length) return null;
    const picked = mistakes.slice(-6).reverse();
    return {
      id: 'review_mistakes_' + Date.now(),
      unit: 'Smart Practice Hub · Weak Spots',
      title: 'Mistake Review (' + picked.length + ' items)',
      description: 'Targeted practice from the exact questions you missed recently.',
      category: 'DETECTIVE',
      level: level,
      mins: 3,
      xp: 40,
      isReview: true,
      steps: picked
    };
  }

  // Rule-based offline coach analyzer — transparent & accurate, never pretends to be an LLM
  function analyzeCoachMessage(rawText, topicId, langId) {
    const text = String(rawText || '').trim();
    const low = text.toLowerCase();
    const tips = [];

    if (/\bdidn'?t\s+(went|ate|saw|came|bought|wrote|spoke|took|gave|made|done)\b/i.test(text)) {
      tips.push('After "didn\'t", always use the base verb! Example: "I didn\'t go there" (not "didn\'t went").');
    }
    if (/\bsince\b.*\b(years?|months?|weeks?|days?|hours?|minutes?)\b/i.test(text)) {
      tips.push('Use "for" with a duration (for two years) and "since" with a starting point (since 2022).');
    }
    if (/\badvices\b|\binformations\b|\bfurnitures\b|\bluggages\b/i.test(text)) {
      tips.push('Words like "advice", "information", "furniture", and "luggage" are uncountable — never add "-s". Try "a piece of advice" or "how much luggage".');
    }
    if (/\bdiscuss about\b/i.test(text)) {
      tips.push('Drop "about" after "discuss". Say "Let\'s discuss the plan."');
    }
    if (/\breturn back\b|\brevert back\b/i.test(text)) {
      tips.push('Avoid redundant "back": say "return" or "reply" directly.');
    }
    if (/\bgood in\b/i.test(text)) {
      tips.push('Say "good at" a skill or activity: "I am good at teamwork."');
    }
    if (/\ba\s+[aeiou]\w+/i.test(text) && !/\ba\s+(uni|use|eur|one)/i.test(text)) {
      tips.push('Use "an" before vowel sounds (an apple, an interview, an umbrella).');
    }
    if (/\bsince\s*vs\s*for\b|since\s+and\s+for/i.test(low)) {
      tips.push('Quick Rule: "since" = starting point (since Monday, since 2021). "for" = length of time (for 3 days, for 2 years).');
    }
    if (/\bmake\s*vs\s*do\b|make\s+and\s+do/i.test(low)) {
      tips.push('Quick Rule: "make" = create/produce (make tea, make a plan, make a mistake). "do" = perform an action/task (do homework, do your best).');
    }
    if (/\bhow many\s+(money|water|luggage|time|advice|information)\b/i.test(low)) {
      tips.push('Use "How much" with uncountable nouns like money, water, luggage, time, and advice.');
    }
    if (/\bhe go\b|\bshe go\b|\bhe have\b|\bshe have\b|\bhe don'?t\b|\bshe don'?t\b/i.test(low)) {
      tips.push('With he/she/it in present simple, use goes / has / doesn\'t!');
    }

    const langBridge = {
      HINGLISH: tips.length ? 'Shabaash! Neeche chhota tip dekho:' : 'Bahut badhiya English line! Aise hi roz practice karo:',
      HINDI: tips.length ? 'बहुत अच्छा प्रयास! यह नियम देखें:' : 'बहुत बढ़िया! ऐसे ही अभ्यास जारी रखें:',
      PINGLISH: tips.length ? 'Shabaash! Thalle chhota tip dekho:' : 'Bahut vadiya English line! Roz idan hi practice karo:',
      PUNJABI: tips.length ? 'ਸ਼ਾਬਾਸ਼! ਹੇਠਾਂ ਇਹ ਛੋਟਾ ਨਿਯਮ ਵੇਖੋ:' : 'ਬਹੁਤ ਵਧੀਆ! ਇਸੇ ਤਰ੍ਹਾਂ ਅਭਿਆਸ ਕਰਦੇ ਰਹੋ:'
    }[langId] || (tips.length ? 'Nice try! Here is a quick tip:' : 'Great sentence! Clear and natural.');

    const followUps = {
      daily_chat: 'Try adding one time expression (like "every morning" or "this weekend") in your next sentence!',
      travel: 'Nice! Next, try politely asking if a window seat is available using "Could I..."',
      shopping: 'Try writing one sentence asking to pay by card or asking for a receipt.',
      interview: 'Now try adding a result! Example: "...which helped our team finish early."',
      grammar_help: 'Send another sentence to check, or ask about "much vs many" / "in vs on vs at".'
    };

    if (tips.length) {
      return langBridge + '\n\n• ' + tips.join('\n• ') + '\n\nNext challenge: ' + (followUps[topicId] || followUps.daily_chat);
    }
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    if (wordCount < 3) {
      return langBridge + '\nTry building a full sentence of 5+ words so you practice subject + verb together!\n\n' + (followUps[topicId] || '');
    }
    return langBridge + '\nNo common grammar issues spotted by offline rules! ' + (followUps[topicId] || followUps.daily_chat);
  }

  global.PARROTY_DATA = {
    LEVELS,
    CATEGORIES,
    SUPPORT_LANGUAGES,
    CURATED_LESSONS,
    SPEAKING_PHRASES,
    STORIES,
    DICTIONARY_WORDS,
    COACH_TOPICS,
    BADGES,
    getHint,
    getLanguage,
    generateEndlessLesson,
    generateEndlessUnit,
    buildSpeedMixLesson,
    buildMistakeReviewLesson,
    analyzeCoachMessage,
    shuffle
  };
})(window);
