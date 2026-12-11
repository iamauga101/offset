# ระบบประเมินราคาสิ่งพิมพ์ OFFSET (Sheet & Book Estimator)

ระบบ Web Application ประเมินราคาสิ่งพิมพ์ออฟเซ็ทครบวงจร พัฒนาด้วยสถาปัตยกรรม **MVC (Model – View – Controller)** แบบ **Pure Client-Side JavaScript (ES6 Modules)** ไม่ต้องใช้ Backend Server สามารถโฮสต์บน **GitHub Pages** ได้ทันที

## ฟีเจอร์หลัก

1. **งานพิมพ์แบบแผ่น (`offset_sheet`):**
   - ประเมินราคาใบปลิว แผ่นพับ โบรชัวร์ โปสเตอร์ นามบัตร
   - คำนวณตัดกระดาษโรงงาน -> แผ่นพิมพ์ (หักระยะฟันหนีบ/กริปเปอร์ + เผื่อตัดตก Bleed)
   - รองรับพิมพ์ 1 หน้า และ 2 หน้า (`กลับในตัว Work & Turn` บังคับคอลัมน์คู่และล็อกสีอัตโนมัติ / `กลับนอก Sheetwise`)
   - **Auto Machine Optimizer:** เปรียบเทียบต้นทุนรวม (`กระดาษ + เพลท + ค่าพิมพ์`) ทุกเครื่องพิมพ์และเลือกเครื่องที่คุ้มที่สุดให้อัตโนมัติ หรือคลิกเลือกเครื่องเองได้
   - จำลองการวางชิ้นงานลงบนแผ่นพิมพ์ด้วย HTML5 `<canvas>` (เทียบมุมวาง `0°` และ `90°`)

2. **งานพิมพ์แบบเล่ม (`offset_book`):**
   - ประเมินราคาหนังสือ วารสาร แคตตาล็อก รองรับการเข้าเล่ม **เย็บมุงหลังคา / ไสกาว / เย็บกี่ไสกาว**
   - คำนวณ **ความหนาสันหนังสือ (Spine mm)** และ **ขนาดปกกางออก** อัตโนมัติจากความหนากระดาษของแต่ละส่วนเนื้อใน
   - รองรับ **ส่วนเนื้อในหลาย Section (`Inner Sections[]`)** เพิ่ม/ลบได้อิสระ โดยแต่ละส่วนเลือกกระดาษ จำนวนสี และหาเครื่องพิมพ์ที่คุ้มสุดแยกกันอัตโนมัติ
   - คำนวณการจัดยกพิมพ์ (**ยกเต็ม Sheetwise + เศษยก Work & Turn**), กระดาษเผื่อเสียพับ/เข้าเล่ม, ค่าพับยก และค่าเข้าเล่ม
   - สลับดูภาพจำลองการลงแผ่นพิมพ์บน `<canvas>` ได้ทั้ง **ปกกางออก** และ **เนื้อในแต่ละ Section**

3. **ระบบตั้งค่า Configuration JSON (`config/default-config.json`):**
   - เก็บพารามิเตอร์ทั้งหมดไว้ในไฟล์ `config/default-config.json` (เครื่องพิมพ์, เพลท, เรทหมึก, แคตตาล็อกกระดาษ+ความหนาสัน, เรทพับ/เข้าเล่ม, VAT)
   - แก้ไขผ่านหน้าเว็บแท็บ **ตั้งค่าระบบ (Config JSON)** ได้ทันที (บันทึกลง `localStorage`) พร้อมปุ่ม **Import / Export `default-config.json`**
   - รองรับการคิดราคาขายเทียบ **Margin vs Markup**, **เงินสวัสดิการลูกค้า (%)** ที่ไม่กินเนื้อกำไร และ **VAT 3 รูปแบบ** (`No VAT`, `+ VAT 7%`, `ภาษีในตัว`) พร้อมคัดลอกใบเสนอราคาส่ง LINE

---

## โครงสร้างโปรเจกต์ (MVC Architecture)

```text
offset/
├── .github/workflows/deploy.yml   # CI/CD: ทดสอบสูตรคำนวณ & Deploy ขึ้น GitHub Pages อัตโนมัติ
├── index.html                     # หน้าหลักของ Web App
├── config/
│   └── default-config.json        # ไฟล์ตั้งค่าระบบหลัก (Master Setup Configuration JSON)
├── assets/css/styles.css          # Custom CSS
├── src/
│   ├── app.js                     # จุดเริ่มต้นเชื่อม ConfigModel -> Views -> Controllers
│   ├── models/                    # [M] สูตรคำนวณและจัดการ State ล้วน (ไม่ผูกกับ DOM)
│   │   ├── ConfigModel.js
│   │   ├── ImpositionModel.js
│   │   ├── PressCostModel.js
│   │   ├── PricingModel.js
│   │   ├── SheetEstimatorModel.js
│   │   └── BookEstimatorModel.js
│   ├── views/                     # [V] แสดงผล HTML UI และวาดแผ่นพิมพ์บน <canvas>
│   │   ├── NavbarView.js
│   │   ├── SheetView.js
│   │   ├── BookView.js
│   │   ├── CanvasLayoutView.js
│   │   ├── QuoteModalView.js
│   │   └── SettingsView.js
│   ├── controllers/               # [C] ตัวกลางรับ Event จาก View ไปประมวลผลกับ Model
│   │   ├── AppController.js
│   │   ├── SheetController.js
│   │   ├── BookController.js
│   │   └── SettingsController.js
│   └── utils/formatters.js        # ฟังก์ชันแปลงหน่วยและจัดรูปแบบตัวเลข/เงินบาท
└── tests/models.test.mjs          # Unit Tests ทดสอบความถูกต้องของโมเดลและไฟล์ JSON
```

---

## วิธีรันทดสอบในเครื่อง (Local Development)

เนื่องจากระบบใช้ ES6 Modules (`type="module"`) ให้เปิดผ่าน Local Static HTTP Server ใดก็ได้ เช่น Python:

```bash
cd offset
python3 -m http.server 8080
```
จากนั้นเปิดเบราว์เซอร์ไปที่ `http://localhost:8080`

หากต้องการรันชุดทดสอบสูตรคำนวณ (Unit Tests):
```bash
node --test tests/models.test.mjs
```

---

## วิธีนำขึ้น GitHub และเปิดใช้งาน CI/CD (GitHub Pages)

1. สร้าง Repository ใหม่บน GitHub (เช่น `offset-estimator`)
2. ผูก Remote และ Push โค้ดจากโฟลเดอร์ `offset/` นี้ขึ้น GitHub:
   ```bash
   cd offset
   git remote add origin https://github.com/<ชื่อผู้ใช้ของคุณ>/<ชื่อ-repo>.git
   git push -u origin main
   ```
3. ไปที่หน้าเว็บ GitHub Repository ของคุณ -> เมนู **Settings** -> **Pages** (แถบซ้าย)
4. ตรงหัวข้อ **Build and deployment** -> **Source** ให้เลือกเป็น **`GitHub Actions`**
5. ระบบ CI/CD (`.github/workflows/deploy.yml`) จะทำงานอัตโนมัติทุกครั้งที่ `git push` ขึ้น branch `main` และเผยแพร่เว็บที่ `https://<ชื่อผู้ใช้ของคุณ>.github.io/<ชื่อ-repo>/`
