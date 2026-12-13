-- Hello World Media — asli seed data, teeno language me (Hinglish / Hindi / English)
-- Koi nakli price/client/link nahi. schema.sql ke baad chalao:
--   npx wrangler d1 execute helloworldmediadb --remote --file=./seed.sql

INSERT INTO services (id, name, description, icon, name_hi, description_hi, name_en, description_en, sort_order) VALUES
  ('website-admin', 'Website + Admin Panel', 'Dukaan, Academy, Cyber Cafe ke liye website, Admin Panel ke saath.', '🌐',
   'वेबसाइट + एडमिन पैनल', 'दुकान, अकादमी, साइबर कैफे के लिए वेबसाइट, एडमिन पैनल के साथ।',
   'Website + Admin Panel', 'Website for shops, academies and cyber cafes, with an Admin Panel.', 1),
  ('instagram-content', 'Instagram Content', 'Roz ke Instagram post aur design.', '📸',
   'इंस्टाग्राम कंटेंट', 'रोज़ के इंस्टाग्राम पोस्ट और डिज़ाइन।',
   'Instagram Content', 'Daily Instagram posts and designs.', 2),
  ('hindi-blogging', 'Hindi Blogging / SEO', 'Hindi blog post, Google par dikhne ke liye.', '✍️',
   'हिंदी ब्लॉगिंग / SEO', 'हिंदी ब्लॉग पोस्ट, Google पर दिखने के लिए।',
   'Hindi Blogging / SEO', 'Hindi blog posts, to be found on Google.', 3),
  ('dukaan-promotion', 'Dukaan Promotion', 'Dukaan ki online promotion aur WhatsApp order setup.', '📣',
   'दुकान प्रमोशन', 'दुकान का ऑनलाइन प्रमोशन और WhatsApp ऑर्डर सेटअप।',
   'Shop Promotion', 'Online shop promotion and WhatsApp order setup.', 4)
ON CONFLICT(id) DO UPDATE SET
  name=excluded.name, description=excluded.description, icon=excluded.icon,
  name_hi=excluded.name_hi, description_hi=excluded.description_hi,
  name_en=excluded.name_en, description_en=excluded.description_en,
  sort_order=excluded.sort_order;

INSERT INTO work_items (id, category, name, description, link, logo_url, tag, name_hi, description_hi, tag_hi, name_en, description_en, tag_en, sort_order) VALUES
  ('dadra-athletics', 'work', 'Dadra Athletics Association', 'Association ki website, Admin Panel ke saath.', 'https://dadraathletics.pages.dev', 'images/logos/dadra-athletics.jpg', 'LIVE HAI',
   'दादरा एथलेटिक्स एसोसिएशन', 'एसोसिएशन की वेबसाइट, एडमिन पैनल के साथ।', 'लाइव है',
   'Dadra Athletics Association', 'Association website with Admin Panel.', 'LIVE', 1),
  ('apex-e-solution', 'work', 'Apex E-Solution', 'Cyber cafe aur store ki website.', 'https://apexesolution.pages.dev/', 'images/logos/apex-e-solution.png', 'LIVE HAI',
   'Apex E-Solution', 'साइबर कैफे और स्टोर की वेबसाइट।', 'लाइव है',
   'Apex E-Solution', 'Cyber cafe and store website.', 'LIVE', 2),
  ('aapna-dukan', 'work', 'Aapna Dukan', 'Kirana dukaan, WhatsApp order ke saath.', 'https://aapna-dukan.pages.dev', 'images/logos/aapna-dukan.svg', 'LIVE HAI',
   'आपना दुकान', 'किराना दुकान, WhatsApp ऑर्डर के साथ।', 'लाइव है',
   'Aapna Dukan', 'Kirana shop with WhatsApp ordering.', 'LIVE', 3),
  ('pankaj-jyoti', 'work', 'Pankaj Jyoti Sports Academy', 'Academy ki website, Admin Panel ke saath.', '', 'images/logos/pankaj-jyoti.png', 'WEBSITE BANAYI GAYI HAI',
   'पंकज ज्योति स्पोर्ट्स अकादमी', 'अकादमी की वेबसाइट, एडमिन पैनल के साथ।', 'वेबसाइट बनाई गई है',
   'Pankaj Jyoti Sports Academy', 'Academy website with Admin Panel.', 'WEBSITE BUILT', 4)
ON CONFLICT(id) DO UPDATE SET
  category=excluded.category,
  name=excluded.name, description=excluded.description, link=excluded.link, logo_url=excluded.logo_url, tag=excluded.tag,
  name_hi=excluded.name_hi, description_hi=excluded.description_hi, tag_hi=excluded.tag_hi,
  name_en=excluded.name_en, description_en=excluded.description_en, tag_en=excluded.tag_en,
  sort_order=excluded.sort_order;

-- Hamare Blog: 3 blog box (category='blog'), teeno language me.
INSERT INTO work_items (id, category, name, description, link, logo_url, tag, name_hi, description_hi, tag_hi, name_en, description_en, tag_en, sort_order) VALUES
  ('hello-world-aadil-blog', 'blog', 'HELLO WORLD AADIL', 'Hindi blog, trending baatein.', 'https://helloworldaadil.blogspot.com/', 'images/logos/hello-world-aadil-blog.png', '',
   'HELLO WORLD AADIL', 'हिंदी ब्लॉग, ट्रेंडिंग बातें।', '',
   'HELLO WORLD AADIL', 'Hindi blog, trending topics.', '', 1),
  ('pencak-silat-blog', 'blog', 'Pencak Silat Blog', 'Pencak Silat ki jaankari.', 'https://silataadil.blogspot.com/', 'images/logos/pencak-silat-blog.png', '',
   'पेंचक सिलात ब्लॉग', 'पेंचक सिलात की जानकारी।', '',
   'Pencak Silat Blog', 'All about Pencak Silat.', '', 2),
  ('ai-sikho-blog', 'blog', 'AI Sikho by Aadil', 'AI sikho, phone se, Hindi me, free.', 'https://aisikhobyaadil.blogspot.com/', 'images/logos/ai-sikho-blog.svg', '',
   'AI Sikho by Aadil', 'AI सीखो, फोन से, हिंदी में, बिल्कुल फ्री।', '',
   'AI Sikho by Aadil', 'Learn AI on your phone, in Hindi, free.', '', 3)
ON CONFLICT(id) DO UPDATE SET
  category=excluded.category,
  name=excluded.name, description=excluded.description, link=excluded.link, logo_url=excluded.logo_url, tag=excluded.tag,
  name_hi=excluded.name_hi, description_hi=excluded.description_hi, tag_hi=excluded.tag_hi,
  name_en=excluded.name_en, description_en=excluded.description_en, tag_en=excluded.tag_en,
  sort_order=excluded.sort_order;
