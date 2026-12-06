var e=`# SMARTMIZ — Ta'lim Markazi Boshqaruv va Davomat Tizimi

**SmartMiz Education Center (Farg'ona, O'zbekiston)** uchun mo'ljallangan to'liq ta'lim markazini boshqarish, o'qituvchilar, guruhlar, o'quvchilar, dars jadvali va mobil davomat platformasi.

## O'rnatish va ishga tushirish

\`\`\`bash
npm install -D esbuild@^0.28.2
npm run dev
\`\`\`

Brauzerda oching: \`http://localhost:3000\`

### Ishlab chiqarish (Production) yig'ish:

\`\`\`bash
npm run build
\`\`\`

## Demo kirish ma'lumotlari

- **Administrator**
  - Login: \`usmonaliyev\`
  - Parol: \`javlonbek\`
- **O'qituvchi (Usmonaliyev Javlonbek)**
  - Login: \`ustoz\`
  - Parol: \`smartmiz123\`

## Supabase sozlash (ixtiyoriy)

Tizim standart holatda **LocalStorage Demo Rejimi**da to'liq ishlaydi va barcha o'zgarishlarni saqlaydi. Supabase bulut ma'lumotlar bazasini ulash uchun \`.env\` fayliga quyidagi o'zgaruvchilarni kiriting:

\`\`\`env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
\`\`\`

Ma'lumotlar bazasi jadvallari \`supabase/schema.sql\` faylida keltirilgan.

## Asosiy imkoniyatlar

- **Rolga asoslangan kirish nazorati**: Administrator va O'qituvchi kabinetlari alohida himoyalangan.
- **O'qituvchilar boshqaruvi**: Yaratish, tahrirlash, faolsizlantirish, parolni yangilash va guruhlarni qayta biriktirgan holda o'chirish.
- **Guruhlar va Dars jadvali**: O'qituvchiga biriktirish, dars kunlari va vaqtini belgilash, jadval to'qnashuvini aniqlash.
- **O'quvchilar boshqaruvi**: Qo'shish, tahrirlash, guruhlar o'rtasida ko'chirish (tarixiy davomat saqlanadi).
- **Mobil-birinchi davomat**: Bir qo'l bilan tezkor \`Keldi\` / \`Sababli\` / \`Sababsiz\` belgilash, sabab tanlash va tarixni tahrirlash.
- **Hisobotlar va eksport**: Recharts grafiklari, Excel uchun mos CSV eksport va chop etish (PDF).
`;export{e as default};