# 🐧 Bounce Lord · ارباب پرش

**▶️ Play / بازی کن: https://maboox.github.io/bounce-lord/**

<p align="center">
  <img src="docs/bounce-lord-1.jpg" width="520"><br>
  <img src="docs/bounce-lord-2.jpg" width="250"> <img src="docs/bounce-lord-3.jpg" width="250">
</p>

**English:** A polar bear with a bat whacks a penguin as far as it can fly. Watch the dotted arc and the angle gauge: the arc shows exactly where a tap sends the penguin, and the needle turns green/gold in the best angle (PERFECT). The road is hard on purpose: snow piles, slush, ice walls, storm clouds and hungry orcas eat your speed or end the run, and they get thicker the further you go. Flap in the air, bounce off mushrooms, springs, moose and seals, unlock bats, upgrades and penguins, beat the daily map, and race friends live with serverless P2P multiplayer. English by default, Persian with the language button.

---

بازی تحت وب با الهام از سبک گرافیکی و گیم‌پلی Bouncemasters (کد و گرافیک کاملاً اختصاصی): خرس قطبی با چوب، پنگوئن را تا جای ممکن دور پرتاب می‌کند!
همه گرافیک‌ها با کد (Canvas) کشیده شده‌اند؛ هیچ فایل تصویر یا صدای خارجی لازم نیست.

## ✨ امکانات
- گیم‌پلی اصلی: پنگوئن روی تکه‌یخ بالا و پایین می‌پرد؛ ارتفاعش زاویه‌ی پرتاب را تعیین می‌کند و خط‌چین دقیقاً همان مسیری را نشان می‌دهد که با زدن طی می‌شود (در بهترین زاویه طلایی می‌شود). ضربه همیشه می‌خورد؛ دقت فقط قدرت را عوض می‌کند (Perfect / Great / Good / Weak). بعد پرواز، جهش روی برف و سُر خوردن
- بال‌زدن در هوا (تعداد محدود و قابل ارتقا)
- موانع سخت (هرچه جلوتر بروی بیشتر می‌شوند): کپه‌ی برف، گل‌وشُل، دیوار یخی، ابر طوفانی که پنگوئن را پایین می‌کوبد، و نهنگ قاتل که اگر پایین رد شوی می‌خوردت و دور تمام می‌شود
- کمک‌ها (کم و ملایم): قارچ، فنر، گوزن لگدزن، فوک، توپ، بادکنک، موشک، سرسره‌ی یخی، سکه‌ی ماهی
- نشانگر زاویه کنار تکه‌یخ: نوار قرمز/زرد/سبز/سفید و عقربه‌ای که زاویه‌ی لحظه‌ای را نشان می‌دهد
- ۵ منطقه با پالت رنگی جدا: قطب یخی ← جنگل پاییزی ← دشت قارچ‌ها ← سرزمین آب‌نبات ← شب شفق قطبی
- فروشگاه: ۸ چوب (قدرت متفاوت)، ۵ ارتقا، ۸ پنگوئن (بابانوئل، نینجا، دزد دریایی، فضانورد، طلایی …)
- روح بهترین رکورد (Ghost) هنگام بازی + پرچم رکورد روی زمین
- چالش روزانه (نقشه یکسان برای همه در هر روز)
- **چندنفره زنده بدون سرور** (WebRTC همتا‌به‌همتا): ساخت اتاق، لینک دعوت، شمارش معکوس همزمان، دیدن پنگوئن بقیه به‌صورت زنده، جدول امتیاز، ایموجی، حالت منصفانه (تجهیزات یکسان)
- دو زبانه فارسی / انگلیسی، صدای سنتز شده، ذخیره پیشرفت در مرورگر، حالت گرافیک سبک، قابل نصب (PWA)
- کنترل: کلیک / لمس / Space

## 👥 چندنفره چطور بدون سرور کار می‌کند؟
GitHub Pages فقط فایل ثابت سرو می‌کند. اتصال بین بازیکن‌ها مستقیم مرورگر‌به‌مرورگر (WebRTC) است.
برای «پیدا کردن هم» از رله‌های عمومی و رایگان شبکه Nostr استفاده می‌شود (کتابخانه Trystero که داخل پروژه قرار دارد: `js/vendor/trystero.js`؛ فونت‌ها هم داخل `fonts/` هستند و هیچ CDN لازم نیست).
- روی دکمه «چندنفره آنلاین» ← اسم ← «ساخت اتاق» ← «کپی لینک دعوت» و لینک را بفرستید.
- میزبان (ستاره‌دار) دکمه «شروع مسابقه» را می‌زند؛ همه روی همان نقشه همزمان پرتاب می‌کنند.

نکته: در بعضی شبکه‌ها (NAT سخت‌گیرانه، برخی اپراتورهای موبایل یا فیلترینگ) اتصال مستقیم ممکن است برقرار نشود. در این حالت Wi-Fi دیگر یا VPN را امتحان کنید.

## 📁 ساختار
```
index.html          صفحه و منوها
style.css           ظاهر رابط کاربری
js/game.js          موتور بازی، فیزیک، دوربین، منطق مسابقه
js/art.js           تمام گرافیک برداری (خرس، پنگوئن، موانع، مناظر)
js/audio.js         افکت‌های صوتی سنتز‌شده
js/net.js           لایه چندنفره P2P
js/i18n.js          متن‌های فارسی و انگلیسی
js/vendor/trystero.js  کتابخانه WebRTC (MIT)
```
اجرای محلی: چون از ES Module استفاده شده، فایل را مستقیم باز نکنید؛ یک سرور ساده بزنید:
`python -m http.server` و بعد `http://localhost:8000`.

---
Fan-made web game inspired by the art style of Bouncemasters. Not affiliated with Playgendary / Azur Games. All art is original procedural vector code.
