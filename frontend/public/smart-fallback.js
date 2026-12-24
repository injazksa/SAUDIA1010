/**
 * 🧠 Smart Fallback Search System (Task 12 + Universal Semantic Classifier)
 * Saudia Visa Jordan — 2026
 *
 * v3.0 — Universal Rule-Based Taxonomy Classifier:
 *  - 3-Tier Semantic Mapping (Academic/Mgmt → Supervisory/Technical → Vocational/Labor)
 *  - Longest-prefix matching (multi-word phrases beat single words)
 *  - Universal Safe Fallback (general visa template, NEVER broken state)
 *  - Specialized compliance routes preserved (Medical/Driver/Domestic)
 *  - Pre-search gender selector + Live gender switch
 *  - Custom user title echoed at sheet header
 */
(function () {
  'use strict';

  // ═══════════════════════════════════════════════════════════════
  // 📋 BASE DOCUMENT TEMPLATES — النصوص الصافية النهائية المعتمدة
  // ═══════════════════════════════════════════════════════════════
  const SECURITY = 'حسن سيرة وسلوك من المخابرات العامة (التقديم إلكتروني عبر موقع المخابرات العامة أو من خلال تطبيق سند).';
  // ✅ الوثائق العسكرية فقط — دون تكرار الجواز/الصور (مُدمجة في بند الفحص الموحّد)
  const MILITARY = 'الوثائق العسكرية (مشروحات من القيادة العامة، كتاب من التعبئة / قسم شؤون الأفراد العنوان: طبربور دوار الدبابة يكون معك دفتر خدمة العلم / بطاقة إنهاء الخدمة أو الإعفاء)؛ ويُحضر عند مراجعة الجهة المختصة أصل جواز السفر وصورتان شخصيتان.';
  const MILITARY_FULL = MILITARY;
  const FEMALE_PERMISSION = 'عدم ممانعة من الزوج (للمتزوجة) أو ولي الأمر (للعزباء)، مختومة حسب مصدرها: من مركز أمني تُختم من وزارة الداخلية ثم وزارة الخارجية الأردنية، ومن المحكمة تُختم من المحكمة المصدرة ثم دائرة قاضي القضاة ثم وزارة الخارجية الأردنية؛ ومعها للمتزوجة عقد الزواج أو شهادة الزواج مختومًا من وزارة الخارجية الأردنية وصورة جواز سفر الزوج، وللعزباء قيد فردي مختوم من وزارة الخارجية الأردنية وصورة جواز سفر ولي الأمر (رجل من الأقارب، ولا تُقبل الأم وحدها).';
  // 🔒 البند الموحّد: الفحص + البصمة + الجواز + الصور في سطر واحد لمنع التكرار نهائياً
  const MEDICAL_BIO = 'عمل الفحص الطبي والبصمة لدى المراكز المعتمدة للسفارة السعودية (إحضار أصل جواز السفر وصورتين شخصيتين حديثتين بخلفية بيضاء للفحص الطبي والبصمة).';
  // نسخة العمالة والسياقة — بجواز السفر الجديد
  const MEDICAL_BIO_NEW = 'عمل الفحص الطبي والبصمة لدى المراكز المعتمدة للسفارة السعودية (إحضار أصل جواز السفر الجديد وصورتين شخصيتين حديثتين بخلفية بيضاء للفحص الطبي والبصمة).';
  const PASSPORT = 'صورتان شخصيتان حديثتان بخلفية بيضاء خاصتان بالمكتب (لملف المعاملة).'; // owner 2026-10-29: the photos are listed per item, the office's own as one separate item
  const PASSPORT_NEW = 'جواز السفر الجديد + صور شخصية عدد 2 بخلفية بيضاء.';
  // 🛑 البند الختامي الإجباري — يجب أن يكون دائماً آخر بند في أي قائمة
  const VACCINE  = 'الحصول على شهادة مطعوم السحايا.';
  const AGE_LIMIT = 'يشترط ألا يقل عمر المتعاقد عن 21 عاماً وألا يزيد على 60 عاماً.';
  const AUTH     = 'عمل تفويض إلكتروني للمكتب.';
  const CONTRACT = 'عقد العمل من الشركة السعودية: تُقبل صورة عنه، ويكون مختوماً من الغرفة التجارية السعودية ووزارة الخارجية السعودية.';
  const AUTHORIZATION_LETTER = 'خطاب الاطلاع من الشركة السعودية: تُقبل صورة عنه، ويكون مختوماً من الغرفة التجارية السعودية ووزارة الخارجية السعودية.';
  const CONTRACT_ATTESTED = 'عقد عمل مصدق من الغرفة التجارية والخارجية السعودية.';
  // owner 2026-12-21: household workers (سائق خاص، عاملة/عامل منزلي، مربية) — contract from the Saudi recruitment office,
  // authorization through that office or by hand at the Saudi embassy in Amman (not the chamber of commerce)
  const CONTRACT_DOMESTIC = 'عقد العمل صادر من مكتب الاستقدام في السعودية ومختوم من وزارة الخارجية السعودية.';
  const AUTH_DOMESTIC = 'تفويض إلكتروني للمكتب من خلال مكتب الاستقدام في السعودية، أو تفويض يدوي يعمله الكفيل في السفارة السعودية في عمّان ويُختم من القنصلية السعودية.';
  const QVP      = 'الحصول على شهادة الاعتماد المهني.';
  const ATTEST   = 'ملاحظة هامة جداً (التصديقات الخارجية): يجب تصديق جميع الأوراق الرسمية والشهادات المطلوبة أعلاه (مثل: حسن السيرة والسلوك، وشهادات الميلاد أو الزواج) من وزارة الخارجية الأردنية قبل تقديمها.';
  const DEGREE   = 'إحضار الشهادة الجامعية (الأصل) وكشف العلامات الأصل.';
  const SCHOOL   = 'إحضار الشهادة المدرسية (الأصل).';
  const DRIVER_LICENSE = 'صورة عن رخصة السياقة مختومة من إدارة الترخيص؛ وإذا كانت الرخصة إلكترونية من تطبيق سند (بدون بطاقة الرخصة الأصلية) فتُطبع صورة عنها وتُختم من إدارة الترخيص ووزارة الداخلية ووزارة الخارجية الأردنية.';
  // === ENGINEERING-SPECIFIC SHARED CONSTANTS (Strict Production Payload) ===
  const ENG_DEGREE       = DEGREE;
  const ENG_EXP_2Y       = 'خبرة لمدة سنتين بنفس مسمى التأشيرة.';
  const ENG_EXP_1Y       = 'خبرة لمدة سنة واحدة بنفس مسمى التأشيرة.';
  const ENG_EXP_NONE     = 'بدون اشتراط خبرة سابقة.';
  const ENG_ACCRED       = QVP;
  const ENG_MUSADAQA     = 'الحصول على شهادة من موقع مصادقة السعودي.';
  const ENG_JEA          = 'عضوية + مزاولة مهنة من نقابة المهندسين الأردنية.';
  const ENG_SCE          = 'التسجيل في هيئة المهندسين السعودية.';
  const AUTH_OFFICE      = AUTH;
  const SECONDARY_SCHOOL = 'إحضار شهادة الثانوية العامة بنتيجة «ناجح» (الأصل).';
  // owner 2026-10-28: the 10th-grade professions say clearly that a pass is required (the same wording as professions.json)
  const GRADE10_SCHOOL   = 'إحضار الشهادة المدرسية: الصف العاشر ناجح على الأقل.';

  const TEMPLATES = {
    family_recruitment: {
      label: 'مسار الاستقدام العائلي',
      icon: 'fa-users',
      reqs: [
        SECURITY,
        'شهادات الميلاد الأصلية للأولاد مصدقة من الأحوال والخارجية.',
        'عقد الزواج أو شهادة الزواج أصلي مصدق (في حال كان عقد زواج يكون مختوم من قاضي القضاة والمحكمة الشرعية وخارجية أردنية).',
        'عمل فحص طبي للزوجة من المختبر المعتمد لدى السفارة السعودية (صورة شخصية بخلفية بيضاء + جواز السفر). (إذا كان المولود فوق سن الـ 16 يجب إحضار فحص طبي له أيضاً).',
        PASSPORT_NEW,
        'إذا كان المولود أنثى فوق سن 16 إحضار شهادة خلو موانع من المحكمة الشرعية مصدقة من المحكمة وقاضي القضاة ووزارة الخارجية الأردنية.',
        'صورة عن تأشيرة الاستقدام.',
        'حجز موعد لدى مكتب تأشير.'
      ]
    },
    executive: {
      label: 'مسار الرئيس التنفيذي / مدير عام / مستثمر (سيادي)',
      icon: 'fa-crown',
      reqs: [
        SECURITY,
        'سجل تجاري ورخصة الاستثمار السعودية (السجل التجاري السعودي مختوم من وزارة الخارجية السعودية).',
        MEDICAL_BIO,
        'عمل تفويض إلكتروني للمكتب من هيئة الاستثمار.',
        VACCINE
      ]
    },
    // 5. تصنيف المهن الطبية — ممارس بلس + DataFlow
    medical: {
      label: 'مسار الأطباء والكوادر الصحية',
      icon: 'fa-stethoscope',
      reqs: [
        SECURITY,
        MILITARY,
        DEGREE,
        MEDICAL_BIO,
        'خبرة بنفس مسمى التأشيرة.',
        CONTRACT,
        'شهادة التصنيف والتسجيل المهني من الهيئة السعودية للتخصصات الصحية (ممارس بلس).',
        'تقرير التحقق من الشهادات والخبرات المهنية (DataFlow Report).',
        AUTH,
        VACCINE
      ]
    },
    // 6. أستاذ تعليم عالي — ماجستير + تصديق الشهادات الجامعية
    professor: {
      label: 'مسار أستاذ التعليم العالي',
      icon: 'fa-chalkboard-teacher',
      reqs: [
        SECURITY,
        MILITARY,
        'إحضار الشهادة الجامعية (الماجستير) وكشف العلامات الأصل.',
        'خبرة لمدة سنتين بنفس مسمى التأشيرة.',
        MEDICAL_BIO,
        'عقد عمل من الجامعة.',
        QVP,
        'تصديق الشهادات الجامعية.',
        AUTH,
        VACCINE
      ]
    },
    // 1. تصنيف المدراء والأخصائيين والمندوبين
    specialist: {
      label: 'مسار المدراء والأخصائيين',
      icon: 'fa-user-graduate',
      reqs: [
        SECURITY,
        MILITARY,
        DEGREE,
        MEDICAL_BIO,
        ENG_EXP_2Y,
        CONTRACT,
        QVP,
        AUTH,
        VACCINE
      ]
    },
    // 2. تصنيف المهندسين — الحزمة الكاملة (نقابة + هيئة + مصادقة)
    engineer: {
      label: 'مسار المهندسين',
      icon: 'fa-helmet-safety',
      reqs: [
        SECURITY,
        MILITARY,
        DEGREE,
        MEDICAL_BIO,
        ENG_EXP_2Y,
        CONTRACT,
        ENG_ACCRED,
        ENG_MUSADAQA,
        ENG_JEA,
        ENG_SCE,
        AUTH,
        VACCINE
      ]
    },
    // مندوب مبيعات / مشرف مكتب — نفس المدراء لكن الخبرة سنة واحدة
    sales_rep: {
      label: 'مسار مندوبي المبيعات',
      icon: 'fa-handshake',
      reqs: [
        SECURITY,
        MILITARY,
        DEGREE,
        MEDICAL_BIO,
        ENG_EXP_1Y,
        CONTRACT,
        QVP,
        AUTH,
        VACCINE
      ]
    },
    // مساعد إداري / مراقب جودة — ثانوية + سنة + اعتماد مهني مفعّل
    intermediate_admin: {
      label: 'مسار الكوادر المساعدة (الإداريين / المراقبة)',
      icon: 'fa-clipboard-check',
      reqs: [
        SECURITY,
        MILITARY,
        SECONDARY_SCHOOL,
        MEDICAL_BIO,
        ENG_EXP_1Y,
        CONTRACT,
        QVP,
        AUTH,
        VACCINE
      ]
    },
    // منسق زهور — نفس ترتيب مساعد إداري، من دون اعتماد مهني خاص بالمهنة
    flower_coordinator: {
      label: 'مسار منسق الزهور',
      icon: 'fa-leaf',
      reqs: [
        SECURITY,
        MILITARY,
        GRADE10_SCHOOL,
        MEDICAL_BIO,
        ENG_EXP_1Y,
        CONTRACT,
        AUTH,
        VACCINE
      ]
    },
    // بائع مباشر / منسق زهور
    direct_sales: {
      label: 'مسار البيع المباشر',
      icon: 'fa-store',
      reqs: [
        SECURITY,
        MILITARY,
        GRADE10_SCHOOL,
        MEDICAL_BIO,
        'خبرة لمدة سنة واحدة بنفس مسمى التأشيرة.',
        CONTRACT_ATTESTED,
        AUTH,
        VACCINE
      ],
      note: 'الاعتماد المهني غير مفعّل حالياً، وقد يتم تفعيله في أي وقت دون إشعار مسبق.'
    },
    // البائع / منسق الزهور — صف عاشر + اعتماد مهني
    seller: {
      label: 'مسار البائع / منسق الزهور',
      icon: 'fa-cash-register',
      reqs: [
        SECURITY,
        MILITARY,
        GRADE10_SCHOOL,
        MEDICAL_BIO,
        'خبرة لمدة سنة واحدة بنفس مسمى التأشيرة.',
        CONTRACT_ATTESTED,
        QVP,
        AUTH,
        VACCINE
      ]
    },
    supervisor: {
      label: 'مسار الإشراف / رئيس قسم',
      icon: 'fa-user-tie',
      reqs: [
        SECURITY,
        MILITARY,
        DEGREE,
        MEDICAL_BIO,
        ENG_EXP_2Y,
        CONTRACT,
        QVP,
        AUTH,
        VACCINE
      ]
    },
    // 3. تصنيف المهن العمالية والفنية العامة
    technical: {
      label: 'مسار الفنيين / الحرفيين',
      icon: 'fa-tools',
      reqs: [
        SECURITY,
        MILITARY,
        SCHOOL,
        MEDICAL_BIO_NEW,
        CONTRACT_ATTESTED,
        'التقديم على الاعتماد المهني السعودي.',
        AUTH,
        VACCINE
      ]
    },
    // 3-ب. تصنيف المهن الحرفية (حلاق، طاهي، مصفف شعر، ميكانيكي...) — إلزامية مزاولة المهنة
    crafts: {
      label: 'مسار المهن الحرفية',
      icon: 'fa-scissors',
      reqs: [
        SECURITY,
        MILITARY,
        'إحضار أصل الشهادة المدرسية: الصف العاشر ناجح على الأقل.',
        'خبرة سنة واحدة بنفس مسمى التأشيرة.',
        MEDICAL_BIO_NEW,
        CONTRACT_ATTESTED,
        'إحضار شهادة مزاولة مهنة.',
        QVP,
        AUTH,
        VACCINE
      ]
    },
    // 3. تصنيف المهن العمالية والفنية العامة — ملاحظة الفحص المهني تظهر خارج البنود (شرط غير محدد بعد)
    loading_unloading: {
      label: 'مسار عامل التحميل والتنزيل',
      icon: 'fa-boxes-stacked',
      reqs: [
        SECURITY,
        MILITARY,
        SCHOOL,
        MEDICAL_BIO_NEW,
        CONTRACT_ATTESTED,
        'التقديم على الاعتماد المهني السعودي.',
        AUTH,
        VACCINE
      ]
    },
    food_counter: {
      label: 'مسار عامل كاونتر مأكولات ومشروبات',
      icon: 'fa-utensils',
      reqs: [
        SECURITY,
        MILITARY,
        SCHOOL,
        MEDICAL_BIO_NEW,
        CONTRACT_ATTESTED,
        'التقديم على الاعتماد المهني السعودي أو الفحص المهني.',
        AUTH,
        VACCINE
      ]
    },
    labor: {
      label: 'مسار العمالة التشغيلية',
      icon: 'fa-people-carry-box',
      reqs: [
        SECURITY,
        MILITARY,
        SCHOOL,
        MEDICAL_BIO_NEW,
        CONTRACT_ATTESTED,
        AUTH,
        VACCINE
      ],
      note: 'يرجى التواصل مع خدمة العملاء مباشرة للتحقق من مدى حاجتكم لاعتماد الفحص المهني لهذه المهنة وتأكيد الإجراءات المحدثة.'
    },
    // عمالة لا تتطلب اعتماداً مهنياً (وضع ملصقات، تنظيف خزانات...)
    labor_no_qvp: {
      label: 'مسار العمالة التشغيلية',
      icon: 'fa-people-carry-box',
      reqs: [
        SECURITY,
        MILITARY,
        SCHOOL,
        MEDICAL_BIO_NEW,
        CONTRACT_ATTESTED,
        AUTH,
        VACCINE
      ],
      note: 'هذه المهنة لا تتطلب اعتماداً مهنياً في الوقت الحالي، وقد يُطلب الاعتماد المهني لها لاحقاً حسب تحديثات الأنظمة السعودية.'
    },
    // 4. تصنيف مهن السياقة
    driver: {
      label: 'مسار السائقين الخاصين',
      icon: 'fa-car',
      genderLocked: false,
      reqs: [
        SECURITY,
        MILITARY,
        SCHOOL,
        MEDICAL_BIO_NEW,
        CONTRACT_ATTESTED,
        DRIVER_LICENSE,
        AUTH,
        VACCINE
      ]
    },
    // 7. مربية منزلية / عاملة منزلية — بدون اعتماد مهني
    domestic_female: {
      label: 'مسار العاملة المنزلية / المربية',
      icon: 'fa-house-user',
      forcedGender: 'female',
      reqs: [
        SECURITY,
        FEMALE_PERMISSION,
        SCHOOL,
        MEDICAL_BIO_NEW,
        CONTRACT_DOMESTIC,
        AUTH_DOMESTIC,
        VACCINE
      ]
    },
    // عامل منزلي — بدون اعتماد مهني
    domestic_male: {
      label: 'مسار العامل المنزلي',
      icon: 'fa-house-user',
      forcedGender: 'male',
      reqs: [
        SECURITY,
        MILITARY,
        SCHOOL,
        MEDICAL_BIO_NEW,
        CONTRACT_DOMESTIC,
        AUTH_DOMESTIC,
        VACCINE
      ]
    },
    // المسار الإداري المكتبي (محاسب / موظف / سكرتير) — ضمن المدراء والأخصائيين
    admin: {
      label: 'المسار الإداري',
      icon: 'fa-briefcase',
      reqs: [
        SECURITY,
        MILITARY,
        DEGREE,
        MEDICAL_BIO,
        ENG_EXP_2Y,
        CONTRACT,
        QVP,
        AUTH,
        VACCINE
      ]
    },
    // === UNIVERSAL SAFE FALLBACK ===
    // الفئة الافتراضية: تتبع تصنيف المدراء والأخصائيين
    general: {
      label: 'المسار العام للتأشيرة (مدراء وأخصائيون)',
      icon: 'fa-passport',
      reqs: [
        SECURITY,
        MILITARY,
        DEGREE,
        MEDICAL_BIO,
        ENG_EXP_2Y,
        CONTRACT,
        QVP,
        AUTH,
        VACCINE
      ]
    }
  };

  // ═══════════════════════════════════════════════════════════════
  // 🧠 UNIVERSAL SEMANTIC CLASSIFIER (v3.0)
  // ───────────────────────────────────────────────────────────────
  // Tier metadata:
  //   • compliance: routes with regulator-specific docs (Medical, Driver, Domestic)
  //   • management : Tier 1 — Academic & Upper Management (مسار الأخصائيين والمدراء)
  //   • supervisory: Tier 2 — Supervisory & Technical Operations (مسار المشرفين والفنيين)
  //   • vocational : Tier 3 — Vocational / Trade / Labor (مسار العمالة الحرفية)
  //
  // Order is critical: longer/more-specific keywords are listed first within each
  // rule, and rules are evaluated top-to-bottom. The matcher uses longest-token
  // matching to ensure "رئيس قسم" hits Supervisor (Tier 2) BEFORE "رئيس" hits
  // Management (Tier 1).
  // ═══════════════════════════════════════════════════════════════
  const RULES = [
    // ─── COMPLIANCE TIER (highest specificity — block generic fallback) ───
    {
      id: 'domestic_female', template: 'domestic_female', tier: 'compliance',
      keywords: ['مربية أطفال', 'مربيه اطفال', 'عاملة منزلية', 'عامله منزليه', 'خادمة منزل', 'مدبرة منزل', 'مربية', 'مربيه', 'خادمة', 'خادمه']
    },
    {
      id: 'domestic_male', template: 'domestic_male', tier: 'compliance',
      keywords: ['عامل خدمة منزلية', 'عامل منزلي', 'خادم منزلي']
    },
    {
      id: 'driver', template: 'driver', tier: 'compliance',
      keywords: ['سائق خاص', 'سائق عائلة', 'سائق سيارة', 'سائق شاحنة', 'سائق', 'ساءق']
    },
    {
      id: 'medical', template: 'medical', tier: 'compliance',
      keywords: [
        'استشاري طبي', 'طبيب أسنان', 'طبيب اسنان', 'علاج طبيعي', 'فيزيائي علاجي',
        'طبيب', 'طبيبه', 'طبيبة', 'دكتور صيدلي', 'دكتور صيدلانية',
        'صيدلي', 'صيدلاني', 'صيدلانيه', 'صيدلانية',
        'جراح', 'ممرض', 'ممرضه', 'ممرضة', 'مسعف', 'مختبري',
        'فني مختبر طبي', 'فني أشعة', 'فني اشعة'
      ]
    },
    // 🏗️ ENGINEERING SECTOR — PROMOTED to compliance tier so it beats Technical's "صيانة"
    // and Specialist's "مدير". Any input containing "مهندس" routes here with strict 11-doc payload.
    {
      id: 'engineer', template: 'engineer', tier: 'compliance',
      keywords: [
        'مهندس', 'مهندسه', 'مهندسة', 'مهندسين', 'مهندسات',
        'م.', 'engineer'
      ]
    },

    // ─── TIER 2: SUPERVISORY & TECHNICAL OPERATIONS ───
    // (Must come BEFORE Tier 1 so "رئيس قسم" beats "رئيس")
    {
      id: 'supervisor', template: 'supervisor', tier: 'supervisory',
      keywords: ['رئيس قسم', 'رئيس شيفت', 'مسؤول قسم', 'مشرف', 'مشرفة', 'مشرفه', 'مشرف عام', 'مشرف إنتاج', 'مشرف انتاج', 'مشرف مكتب', 'مشرف صيانة', 'مشرفة صيانة', 'مشرف موقع', 'مراقب', 'كبير']
    },
    {
      id: 'technical', template: 'technical', tier: 'supervisory',
      keywords: [
        'مشرف صيانة', 'مشرفة صيانة', 'مشرف تقني', 'مشرف فني',
        'فني صيانة', 'فني تكييف', 'فني تبريد', 'فني', 'مبرد', 'مكيف',
        'تركيب', 'صيانة', 'مصلح'
      ]
    },

    // ─── TIER 1: ACADEMIC & UPPER MANAGEMENT ───
    // (Executive subgroup uses commercial track / no military)
    {
      id: 'executive', template: 'executive', tier: 'management',
      keywords: ['رئيس تنفيذي', 'ceo', 'مدير عام', 'مستثمر']
    },
    // 🏗️ ENGINEERING SECTOR — STRICT RULE (BEFORE specialist so "مهندس" routes here)
    // Already defined at compliance tier above — this duplicate is intentionally removed.
    // 💼 Sales Rep — أي مشرف (غير صيانة/فني) = مندوب مبيعات + مشرف مكتب
    {
      id: 'sales_rep', template: 'sales_rep', tier: 'management',
      keywords: ['مندوب مبيعات', 'مندوبه مبيعات', 'مندوبة مبيعات', 'مندوب بيع', 'sales rep',
                 'مشرف مكتبي']
    },
    // 🎓 Intermediate Admin / Quality Monitor — Secondary school + 1 year + QVP
    {
      id: 'intermediate_admin', template: 'intermediate_admin', tier: 'management',
      keywords: ['مساعد إداري', 'مساعد اداري', 'مساعدة إدارية', 'مساعده اداريه',
                 'مراقب الجودة', 'مراقب جودة', 'مراقبة الجودة', 'مراقبه جوده']
    },
    // 🛒 Direct Sales — Secondary school + NO QVP + ملاحظة
    {
      id: 'flower_coordinator', template: 'flower_coordinator', tier: 'management',
      keywords: ['منسق زهور', 'منسقة زهور', 'منسق ورد']
    },
    {
      id: 'family_recruitment', template: 'family_recruitment', tier: 'management',
      keywords: ['استقدام عائلي', 'استقدام عائلي', 'اقامة', 'أقامة', 'إقامة', 'زيارة عائلية']
    },
    {
      id: 'direct_sales', template: 'direct_sales', tier: 'vocational',
      keywords: ['بائع مباشر', 'البائع المباشر', 'بائعة مباشرة', 'بائعه مباشره', 'مندوب توزيع مباشر',
                 'بائع هاتفي', 'بائعة هاتفية', 'بائعه هاتفيه', 'مندوب توزيع مباشر',
                 'بائع زهور', 'بائعة زهور', 'بائع ورد', 'بائعة ورد']
    },
    {
      id: 'seller', template: 'seller', tier: 'vocational',
      keywords: ['بائع', 'بائعه', 'بائعة', 'بائع متجول', 'بائع تجزئة', 'كاشير']
    },
    {
      id: 'professor', template: 'professor', tier: 'compliance',
      keywords: [
        'أستاذ تعليم عالي', 'استاذ تعليم عالي', 'أستاذ جامعي', 'استاذ جامعي',
        'أستاذ مساعد', 'استاذ مساعد', 'أستاذ مشارك', 'استاذ مشارك',
        'بروفيسور', 'بروفسور', 'أستاذ دكتور', 'استاذ دكتور', 'عضو هيئة تدريس'
      ]
    },
    {
      id: 'specialist', template: 'specialist', tier: 'management',
      keywords: [
        'أخصائي', 'اخصائي', 'أخصائيه', 'أخصائية', 'اخصائية',
        'مندوب مشتريات', 'مندوبة مشتريات', 'مندوبه مشتريات',
        'دكتور', 'دكتوره', 'دكتورة',
        'مستشار', 'مستشاره', 'مستشارة',
        'خبير', 'خبيره', 'خبيرة',
        'محلل', 'محلله', 'محللة',
        'باحث', 'باحثه', 'باحثة',
        'محامي', 'محامية',
        'مدقق حسابات', 'مدقق',
        'مصمم', 'مصممة', 'مبرمج', 'مبرمجة', 'مطور', 'مطورة', 'معماري',
        'نائب', 'مدير', 'مديره', 'مديرة',
        'رئيس'  // ← Tier 1 default for "رئيس" alone (after "رئيس قسم" matched in Tier 2)
      ]
    },

    // ─── TIER 3: VOCATIONAL / TRADE / LABOR ───
    {
      id: 'loading_unloading', template: 'loading_unloading', tier: 'vocational',
      keywords: ['عامل تحميل وتنزيل', 'عامل شحن وتفريغ', 'تحميل وتنزيل', 'شحن وتفريغ']
    },
    {
      id: 'food_counter', template: 'food_counter', tier: 'vocational',
      keywords: [
        'عامل كاونتر مأكولات ومشروبات', 'عامل Counter مأكولات ومشروبات', 'عامل counter مأكولات ومشروبات',
        'عامل كونتر مأكولات ومشروبات',
        'عامل مأكولات ومشروبات', 'Counter مأكولات ومشروبات', 'كاونتر مأكولات ومشروبات'
      ]
    },
    {
      id: 'labor_no_qvp', template: 'labor_no_qvp', tier: 'vocational',
      keywords: [
        'عامل وضع ملصقات', 'ملصقات',
        'عامل تنظيف خزانات مياه', 'تنظيف خزانات'
      ]
    },
    {
      id: 'crafts', template: 'crafts', tier: 'supervisory',
      keywords: [
        'حلاق', 'حلاقة', 'حلاق رجالي', 'مزين',
        'طاهي', 'طاهية', 'طبّاخ', 'طباخ', 'طباخه', 'طباخة', 'كوك', 'شيف', 'معلم طبخ',
        'مصفف شعر', 'مصففة شعر', 'كوافير', 'كوافيره', 'خبير تجميل', 'خبيرة تجميل',
        'ميكانيكي', 'ميكانيك', 'ميكانيكية', 'كهربائي سيارات', 'سمكري', 'بوياجي', 'دهان سيارات',
        'نجار', 'نجار موبيليا', 'حداد', 'كهربائي', 'كهربائية', 'سباك', 'صحي', 'دهان', 'نقاش',
        'بلاط', 'مبلط', 'بليط', 'لحام', 'صياغ', 'خياط', 'خياطة', 'ترزي',
        'تكييف', 'تبريد', 'تمديدات', 'منجد', 'تنجيد', 'ديكور جبس', 'جبسون',
        'خبّاز', 'خباز', 'حلواني', 'معجنات', 'جزار', 'صائغ', 'ساعاتي', 'مدلك', 'مدلكة'
      ]
    },
    {
      id: 'labor', template: 'labor', tier: 'vocational',
      keywords: [
        'عامل', 'عامله', 'عاملة', 'معاون', 'مساعد', 'مساعده', 'مساعدة',
        'حمّال', 'حمال', 'منظف', 'منظفه', 'منظفة', 'حارس', 'حارسة',
        'بستاني', 'بستانية', 'مزارع', 'مزارعة',
        'سائس', 'راعي',
        'كناس', 'ساعي', 'مراسل'
      ]
    },

    // ─── OFFICE / ADMIN (Tier 1.5 — degreed but not specialist) ───
    {
      id: 'admin', template: 'admin', tier: 'management',
      keywords: ['موظف استقبال', 'موظف خدمة عملاء', 'موظف', 'إداري', 'اداري',
                 'سكرتير', 'سكرتيره', 'سكرتيرة', 'سكرتاريا',
                 'محاسب', 'محاسبه', 'محاسبة', 'مدخل بيانات', 'كاتب', 'كاتبه']
    }
  ];

  // Tier display labels (for badge in modal)
  const TIER_LABELS = {
    compliance:  { label: 'مسار متخصص', color: 'gold' },
    management:  { label: 'مسار الأخصائيين والمدراء', color: 'blue' },
    supervisory: { label: 'مسار المشرفين والفنيين', color: 'green' },
    vocational:  { label: 'مسار العمالة الحرفية', color: 'amber' },
    fallback:    { label: 'المسار العام', color: 'gray' }
  };

  function normalize(t) {
    if (!t) return '';
    return String(t)
      .trim()
      .replace(/[\u064B-\u0652\u0670]/g, '') // إزالة التشكيل (فتحة/ضمة/كسرة/شدة/سكون...)
      .replace(/[أإآ]/g, 'ا')
      .replace(/[ةه]/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[ـ]/g, '')        // strip tatweel
      .replace(/\s+/g, ' ')       // collapse whitespace
      .toLowerCase();
  }

  // ═══════════════════════════════════════════════════════════════
  // 🧠 المحرك الصرفي البنيوي العام (Structural Morphological Classifier)
  // ───────────────────────────────────────────────────────────────
  // لا يعتمد على قوائم مغلقة، بل يحلّل بنية المسمى المهني العربي نفسه:
  //   • البادئة الصرفية (مدير/أخصائي/فني/معلم/عامل...) تحدد القطاع
  //   • الوزن الصرفي للحرف (فعّال: نجّار/حدّاد، فاعل: صائغ/حائك)
  //   • السياق الدلالي للجذور كطبقة مساندة
  // الهدف: فهم أي مسمى مهني صحيح كائناً ما كان دون السقوط على general.
  // ═══════════════════════════════════════════════════════════════

  // (أ) خريطة البادئات الصرفية → القطاع. هذه أوزان عربية وليست أسماء مهن،
  // فأي مهنة تبدأ بها تُفهم تلقائياً مهما كان تخصصها بعد البادئة.
  const PREFIX_SECTOR = [
    // الإدارة العليا
    { prefixes: ['__EXEC_DISABLED__'], template: 'executive' },
    // الإدارة والإشراف
    { prefixes: ['مدير','مديره','رئيس قسم','رئيس وحده','رئيس شعبه','رئيس فريق','رئيس','نائب مدير','مساعد مدير','مشرف','مشرفه','وكيل','قائد'], template: 'supervisor' },
    // الاختصاصيون (جامعي + خبرة)
    { prefixes: ['اخصائي','اخصائيه','استشاري','استشاريه','خبير','خبيره','محلل','محلله','باحث','باحثه','مستشار','مصمم','مصممه','مطور','مطوره','مهندس','معلم','معلمه','مدرس','استاذ','محاضر','مدرب','مدربه','مترجم','مترجمه','محرر','صحفي','اعلامي','ناقد','مخرج','مقيم','مقيّم','وسيط','محاسب','مدقق','مراجع','محامي','قاضي','اكتواري','احصائي','اقتصادي','امين'] , template: 'specialist' },
    // الكتبة والإداريون المتوسطون
    { prefixes: ['سكرتير','سكرتيره','كاتب','كاتبه','منسق','منسقه','مساعد اداري','موظف','موظفه','مدخل بيانات','مراقب','مفتش','مفتشه','محصل','جابي','كاشير','امين صندوق','امين مستودع'], template: 'intermediate_admin' },
    // الطبية
    { prefixes: ['طبيب','طبيبه','دكتور','جراح','صيدلي','صيدلانيه','ممرض','ممرضه','قابله','مسعف'], template: 'medical' },
    // السياقة
    { prefixes: ['سائق','سائقه','شوفير','سواق','قائد مركبه','قائد شاحنه','قائد حافله','ربان','مضيف طيران','طيار'], template: 'driver' },
    // الفنيون والحرفيون
    { prefixes: ['فني','فنيه','مصلح','مشغل','مشغّل','معلم بناء','نافخ','حفّار','حفار'], template: 'technical' },
    { prefixes: ['صانع','صانعه','حرفي','معلم طبخ','معلم حلويات'], template: 'crafts' },
    // العمالة
    { prefixes: ['عامل','عامله','عمال','مساعد عام'], template: 'labor' },
    // العاملات المنزليات
    { prefixes: ['مربيه','جليسه','خادمه','مدبره منزل'], template: 'domestic_female' }
  ];

  // (ب) جذور دلالية موجزة للحالات التي تأتي فيها المهنة بكلمة واحدة دون بادئة
  // صرفية واضحة (نجار، طبيب، صياد...). تُستخدم فقط إذا فشلت البادئة.
  const ROOT_SECTOR = [
    { template: 'medical', roots: ['طب','تمريض','اسنان','صيدل','بيطر','اشعه','تخدير','مختبر','جراح','علاج','تغذيه','بصريات','نفسي'] },
    { template: 'engineer', roots: ['هندس','مهندس','معماري','انشائي','ميكاترونكس'] },
    { template: 'specialist', roots: ['محاسب','محام','قاض','مترجم','صحفي','مصمم','مبرمج','تسويق','اعلام','قانون','بحث','تعليم','تدريب','اقتصاد','احصاء','رسام','نحات','خطاط','مصور','فنان','تحنيط','فلك','تامين','عقار'] },
    { template: 'crafts', roots: ['نجار','حداد','كهرب','سباك','ميكانيك','دهان','نقاش','بلاط','لحام','خياط','تكييف','تبريد','صيان','حلاق','كوافير','مزين','صباغ','نساج','حائك','دباغ','خزاف','فخار','صائغ','ساعات','جوهر','زجاج','سمكر','خراط','صفيح','خباز','معجن','حلوان','طباخ','طاهي','شيف','جزار','عطور','تجميل','تدليك','مدلك','منجد','تنجيد','ترزي'] },
    { template: 'technical', roots: ['فني','صياد','بحار','غواص','اطفائي','منقذ','عازف','موسيق','حفر','تعقيم','تحنيط حيوان','تركيب','صيانه'] },
    { template: 'labor', roots: ['عامل','مزارع','زراع','فلاح','راع','رعي','بستان','عتال','تحميل','تنزيل','شحن','تفريغ','تعبئه','تغليف','فرز','مخزن','نظاف','تنظيف','فراش','مناول','نادل','غسيل','كي','قطف','قاطف','جني','جامع','حلاب','نحل','مناجم','جمع','لقط','حصاد','رعاه'] }
  ];

  // فحص تطابق البادئة (الكلمة الأولى أو بداية النص)
  function matchPrefix(norm) {
    const firstTok = norm.split(' ')[0];
    let best = null;
    for (const grp of PREFIX_SECTOR) {
      for (const p of grp.prefixes) {
        const np = normalize(p);
        if (!np) continue;
        // تطابق إذا بدأ النص بالبادئة، أو كانت الكلمة الأولى هي البادئة
        const hit = norm.startsWith(np + ' ') || norm === np || firstTok === np ||
                    (np.includes(' ') && norm.startsWith(np));
        if (hit && (!best || np.length > best._len)) {
          best = { template: grp.template, matched_keyword: p, _len: np.length };
        }
      }
    }
    if (best) { delete best._len; return best; }
    return null;
  }

  // فحص الجذر الدلالي (لأي كلمة في النص)
  function matchRoot(norm) {
    let best = null;
    for (const grp of ROOT_SECTOR) {
      for (const r of grp.roots) {
        const nr = normalize(r);
        if (!nr) continue;
        if (norm.includes(nr) && (!best || nr.length > best._len)) {
          best = { template: grp.template, matched_keyword: r, _len: nr.length };
        }
      }
    }
    if (best) { delete best._len; return best; }
    return null;
  }

  // الوزن الصرفي للحرف: "فعّال" (شدّة على العين) دلالة قوية على مهنة حرفية
  // أمثلة: نجّار، حدّاد، خبّاز، حلّاق، نقّاش، بنّاء، سبّاك، لحّام، دبّاغ، خزّاف
  function looksLikeCraft(original) {
    // نفحص النص الأصلي قبل إزالة التشكيل للبحث عن الشدّة على الحرف الثاني
    const w = String(original).trim().split(/\s+/)[0] || '';
    // وزن فعّال: حرف + حرف + شدّة(ّ) + ا + حرف
    if (/^.{1}.\u0651ا.$/.test(w) || /^.{2}\u0651ا./.test(w)) return true;
    // أو ينتهي بـ "اف/ار/اك/ام/اغ/اش/اء" بعد جذر ثلاثي (تقريب للوزن دون تشكيل)
    const n = normalize(w);
    if (n.length >= 4 && n.length <= 6 && /(ار|اف|اك|ام|اغ|اش|اط|ان|از)$/.test(n)) return true;
    return false;
  }

  // المُصنّف الصرفي البنيوي: يجرّب البادئة ← الجذر ← الوزن الصرفي
  function smartClassifyByMorphology(norm, original) {
    // 1) البادئة الصرفية (الأقوى — تحدد القطاع لأي مهنة)
    const byPrefix = matchPrefix(norm);
    if (byPrefix) return byPrefix;
    // 2) الجذر الدلالي
    const byRoot = matchRoot(norm);
    if (byRoot) return byRoot;
    // 3) الوزن الصرفي للحرف (فعّال → حرفي)
    if (looksLikeCraft(original || norm)) {
      return { template: 'crafts', matched_keyword: 'وزن حرفي' };
    }
    // 4) إن كان النص مكوّناً من كلمتين فأكثر ويبدأ بكلمة تشبه اسم فاعل (مـ...)
    // نعتبره مهنة اختصاصية/إدارية عامة بدل السقوط
    const firstTok = norm.split(' ')[0];
    if (norm.split(' ').length >= 2 && /^م.{2,}/.test(firstTok)) {
      return { template: 'specialist', matched_keyword: 'اسم فاعل مركّب' };
    }
    return null;
  }

  /**
   * Universal Semantic Classifier — Longest-Prefix Match.
   *
   * Strategy: collect ALL keyword hits across all rules, then pick the rule
   * whose matched keyword is LONGEST. This guarantees that:
   *   - "رئيس قسم"     → Supervisor (Tier 2), NOT Specialist (Tier 1)
   *   - "مدير عام"     → Executive (compliance), NOT Specialist
   *   - "نائب رئيس"    → Specialist, NOT Executive (unless 'نائب رئيس تنفيذي')
   *   - "عامل منزلي"   → Domestic Male, NOT Labor
   *   - "طبيب أسنان"   → Medical, NOT Specialist
   * If no explicit keyword matches, the morphological engine classifies the
   * title semantically; only truly unrecognizable input falls to `general`.
   */
  function matchTemplate(userTitle) {
    const norm = normalize(userTitle);
    if (!norm) return { id: 'general', template: 'general', tier: 'fallback', matched_keyword: null };

    // 🎯 الاستثناء الحصري: فقط (رئيس تنفيذي / مدير عام / مستثمر) كاسم قائم بذاته
    // (لا نطابق "مستثمر" داخل "علاقات مستثمرين" ولا "مدير عام" داخل "مدير عام مساعد")
    const exactExec = ['رئيس تنفيذي', 'مدير عام', 'مستثمر', 'ceo'];
    if (exactExec.includes(norm)) {
      return { id: 'executive', template: 'executive', tier: 'compliance', matched_keyword: norm };
    }

    // مسميات عمالية محددة لها متطلب اعتماد/فحص مهني ثابت، وتسبق قالب «عامل» العام.
    if (norm.includes('عامل تحميل وتنزيل') || norm.includes('عامل شحن وتفريغ') || norm === 'تحميل وتنزيل' || norm === 'شحن وتفريغ') {
      return { id: 'loading_unloading', template: 'loading_unloading', tier: 'vocational', matched_keyword: 'عامل تحميل وتنزيل' };
    }
    if ((norm.includes('counter') || norm.includes('كاونتر') || norm.includes('كونتر')) && (norm.includes('مأكولات') || norm.includes('مشروبات') || norm.includes('اطعمه') || norm.includes('اغذيه'))) {
      return { id: 'food_counter', template: 'food_counter', tier: 'vocational', matched_keyword: 'عامل كاونتر مأكولات ومشروبات' };
    }
    // 🧭 أي مسمى يتضمن «مشرف» يستخدم نموذج أخصائي تسويق تماماً.
    if (norm.includes('مشرف')) {
      return { id: 'specialist', template: 'specialist', tier: 'management', matched_keyword: 'مشرف' };
    }
    // 🌸 منسق الزهور يستخدم ترتيب مساعد إداري من دون اعتماد مهني.
    if (norm.includes('منسق زهور') || norm.includes('منسقه زهور')) {
      return { id: 'flower_coordinator', template: 'flower_coordinator', tier: 'management', matched_keyword: 'منسق زهور' };
    }

    // 🏢 أي مهنة تبدأ بـ (مدير / رئيس / نائب رئيس) — عدا المستثنين الثلاثة —
    // تأخذ أوراق مندوب المشتريات (specialist). أولوية عليا قبل بقية القواعد.
    const firstTok = norm.split(' ')[0];
    if (['مدير', 'مديره', 'مديرة', 'رئيس', 'رئيسه', 'رئيسة'].includes(firstTok)) {
      return { id: 'specialist', template: 'specialist', tier: 'management', matched_keyword: firstTok };
    }

    // 🔧 أي مهنة تبدأ بـ "فني" (فني كهرباء / فني صيانة...) تأخذ نفس أوراق المهندسين.
    if (['فني', 'فنيه', 'فنية'].includes(firstTok)) {
      return { id: 'engineer', template: 'engineer', tier: 'compliance', matched_keyword: firstTok };
    }

    // 🏗️ توحيد فئة المهندسين: أي مسمى يبدأ بكلمة "مهندس" (مهندس/مهندسة/مهندسين + أي تخصص:
    // معماري، مدني، كهرباء، صناعي، ميكاترونكس...) يأخذ نفس مصفوفة أوراق "مهندسين" الموحدة،
    // بأولوية عليا قبل مطابقة الكلمات المفتاحية الأطول (معماري/ميكانيكي/كهربائي...).
    if (/^مهندس/.test(firstTok)) {
      return { id: 'engineer', template: 'engineer', tier: 'compliance', matched_keyword: firstTok };
    }

    let best = null;
    for (const rule of RULES) {
      // قاعدة executive محصورة بالمطابقة الدقيقة أعلاه فقط — نتخطّاها هنا
      if (rule.id === 'executive') continue;
      for (const kw of rule.keywords) {
        const nkw = normalize(kw);
        if (!nkw) continue;
        if (norm.includes(nkw)) {
          if (!best || nkw.length > best._kwLen) {
            best = { ...rule, matched_keyword: kw, _kwLen: nkw.length };
          }
        }
      }
    }
    if (best) {
      delete best._kwLen;
      return best;
    }

    // 🧠 الطبقة الذكية: التصنيف الصرفي العام لأي مسمى مهني صحيح غير مدرج
    const morph = smartClassifyByMorphology(norm, userTitle);
    if (morph) {
      return { id: morph.template, template: morph.template, tier: 'morphological', matched_keyword: morph.matched_keyword };
    }

    // ✅ Universal Safe Fallback — يصنّف بدل الرفض: أي مدخل صالح يحصل على أوراق
    return { id: 'general', template: 'general', tier: 'fallback', matched_keyword: null };
  }

  // ═══════════════════════════════════════════════════════════════
  // 🔎 PARTIAL MATCH RESOLVER — الكلمات الجزئية من المهن المركبة
  // "زهور" → منسق زهور | "هاتفي" → بائع هاتفي | يستدعي المهنة الكاملة وأوراقها الصحيحة
  // ═══════════════════════════════════════════════════════════════
  const PARTIAL_ALIASES = {
    'زهور': 'منسق زهور',
    'ورد': 'منسق ورد',
    'هاتفي': 'بائع هاتفي',
    'مياه': 'فني مياه'
  };

  function resolvePartialRule(query) {
    const nq = normalize(query);
    if (!nq || nq.length < 3 || nq.split(' ').length > 1) return null;

    // (أ) الأسماء المستعارة المعتمدة للكلمات الجزئية الشائعة
    if (PARTIAL_ALIASES[nq]) {
      const full = PARTIAL_ALIASES[nq];
      const rule = matchTemplate(full);
      if (rule && rule.template !== 'general') return { title: full, rule };
    }

    // (ب) بحث عكسي عام: الكلمة الجزئية كجزء من مسمى مركب في قواعد الكلمات المفتاحية
    let best = null;
    for (const rule of RULES) {
      for (const kw of rule.keywords) {
        const nkw = normalize(kw);
        const tokens = nkw.split(' ');
        if (tokens.length < 2) continue; // المسميات المركبة فقط
        if (tokens.includes(nq) || (nq.length >= 4 && tokens.some(t => t.includes(nq)))) {
          if (!best || nkw.length < best._len) best = { title: kw, rule, _len: nkw.length };
        }
      }
    }
    if (best) { delete best._len; return best; }
    return null;
  }

  function resolvePartial(query) {
    const hit = resolvePartialRule(query);
    if (!hit) return null;
    const t = TEMPLATES[hit.rule.template];
    if (!t) return null;
    return { title: hit.title, label: t.label, reqs: t.reqs.slice(), note: t.note || '' };
  }

  // ═══════════════════════════════════════════════════════════════
  // 🛡️ SMART INPUT VALIDATION — Profession Vocabulary Filter
  // ───────────────────────────────────────────────────────────────
  // Prevents garbage inputs ("أنا", "بيت", "حمار", "عمر", "ببسي") from
  // generating fake document sheets. An input is accepted as a valid
  // profession only if it meets one of these heuristics:
  //
  //   1. STRONG: input matches a keyword in RULES (e.g. "مهندس", "سائق")
  //   2. MEDIUM: any token (word) in input is a known profession word
  //              from the live `professions.json` vocabulary
  //   3. WEAK : input contains a generic profession-class prefix word
  //              (e.g. "مدرب", "موظف", "مشغل", "مسؤول") followed by
  //              a qualifier — multi-token compound profession.
  //
  // The vocab is built lazily on first call by fetching /professions.json
  // and adding every word from every name. Falls back gracefully if fetch
  // fails (network/CORS), in which case validation defers to keyword-only.
  // ═══════════════════════════════════════════════════════════════

  // Profession-class prefix words: when input STARTS with these and has
  // 2+ tokens total, we treat it as a legitimate compound profession even
  // if no rule keyword matches (e.g. "مدرب يوغا", "موظف تجارة دولية").
  const PROFESSION_PREFIXES = new Set([
    'مدرب', 'مدرّب', 'مدربة', 'مدرّبة', 'مدربه',
    'موظف', 'موظفة', 'موظفه',
    'مشغل', 'مشغّل', 'مشغلة', 'مشغّلة',
    'مسؤول', 'مسؤولة', 'مسئول', 'مسئولة',
    'منسق', 'منسقة',
    'مفتش', 'مفتشة',
    'فاحص', 'فاحصة',
    'متخصص', 'متخصصة',
    'مختص', 'مختصة',
    'محترف', 'محترفة'
  ]);

  // 📚 قاموس المفردات المهنية المشروعة (مستخرج من قاعدة 980 مهنة حقيقية)
  // يُستخدم للتحقق الدلالي: أي كلمة في مسمى مهني يجب أن تكون تخصصاً/صفة مشروعة
  const LEGIT_VOCAB = new Set(['رجالي','نسايي','نسائي','الكتروني','الكترونيه','اونلاين','رقمي','رقميه','متجر','متاجر','محتوي','منصات','تواصل','شحن','توظيف','مشتريات','عملاء','جوال','تطبيقات','بيتزا','قهوه','حلويات','ائتمان','ابتدائي','ابحاث','اتصالات','اثاث','اثار','اجتماعي','اجتماعيات','اجتماعيه','اجراءات','اجنبيه','اجنه','اجهزه','احداث','احصاء','احصائي','احوال','احياء','اختبار','اخراج','اخصائي','اداء','اداره','اداري','اداريه','ادب','ادبي','ادعاء','ادويه','اذاعه','اذاعي','ارتباط','ارسال','ارشاد','ارصاد','ارض','ارضيه','ازمات','ازياء','اساليب','استاذ','استثمار','استجابه','استراتيجي','استراتيجيات','استشارات','استعراضات','استعراضي','استقدام','استمراريه','اسره','اسريه','اسطول','اسعاف','اسكان','اسلاميه','اسماك','اسواق','اشاره','اشراف','اصطناعي','اضاءه','اضرار','اطراف','اطعمه','اطفاء','اطفال','اعاده','اعانات','اعصاب','اعلام','اعلامي','اعلاميه','اعلان','اعمال','افات','افلام','اقامه','اقتصاد','اقتصاديه','اقليمي','اكاديمي','اكتشاف','اكتواري','اكتواريه','الات','الاثاث','الاختراقات','الاطباء','الاطفاء','الاطفال','الاعاقه','الاعمال','الافراد','الامن','الايتام','البحري','البري','البيانات','التاجير','التامين','التبرعات','التجاريه','التحليل','التخطيط','التزام','التشفير','التصوير','التظلمات','التعلم','التغيير','التفويض','التمديدات','التمريض','التمويلي','التهديدات','الثغرات','الجنائي','الجنسيه','الجوده','الجوي','الحرام','الخاصه','الرقمي','الزجاجيه','الزراعيين','السفن','السيارات','السيبراني','السيبرانيه','الشوارع','الصينيه','الضاره','الطبي','الطبيه','العاب','العكسيه','العمال','العمراني','العملاء','الكتروني','الكترونيه','المحيطات','المخزون','المسبق','المستهلك','المستودعات','المسجد','المطابخ','المعادن','المعلومات','المكاتب','المنتجات','المنزلي','النبوي','النظم','النفايات','النفس','النفط','النقل','اله','الهندسه','الواجهات','الي','امراض','امن','امنه','امني','امنيه','امين','انابيب','انباء','انتاج','انتاجيه','انساب','انسان','انسانيه','انشاء','انشاءات','انشائي','انشائيه','انشطه','انظمه','انقاذ','اوبئه','اوتوترونيكس','اوراق','اوقاف','اوليه','ايرادات','بائع','بابر','باحث','بالابر','بالتامين','بالفنون','بالقطارات','بالكره','بتروكيميائيه','بث','بحث','بحري','بحريه','بدنيه','برامج','برايل','برمجيات','بري','بريد','بريديه','بشريه','بصريات','بكتيريا','بلديه','بنك','بنكيه','بنيه','بيئه','بيئي','بيئيه','بيانات','بيت','بيطري','بيطريه','تاجر','تاجير','تاريخ','تامين','تاهيل','تجاره','تجاري','تجاريه','تجزئه','تحاليل','تحتيه','تحري','تحرير','تحصيل','تحقيق','تحقيقات','تحكم','تحليل','تحليه','تحميل','تحول','تخطيط','تداول','تدريب','تدريبيه','تدعيم','تراخيص','تربه','تربوي','تربويه','تربيه','ترجمه','ترفيهي','تركيب','ترميم','تزوير','تسجيل','تسوق','تسويق','تشغيل','تشكيلي','تشكيليه','تصميم','تصنيع','تصنيف','تصوير','تطبيقات','تطبيقيه','تطوير','تعاقب','تعاون','تعبئه','تعبير','تعبيري','تعدين','تعريفه','تعليم','تعليمي','تعليميه','تعويضات','تغذيه','تغليف','تفجير','تقنيه','تقييم','تكاليف','تكرير','تكنولوجيا','تلفزيون','تلفزيوني','تلوث','تليفزيوني','تمثيل','تمديدات','تمريض','تمهيدي','تمويل','تموين','تنبؤات','تنظيف','تنظيم','تنفسي','تنفيذي','تنقيب','تنقيه','تنميه','تواصل','توجيه','توريد','توظيف','توعيه','توليد','ثابت','ثانوي','ثروه','ثقافي','ثقافيه','جامعه','جرائم','جرافيك','جزيئيه','جغرافيا','جليديه','جمرك','جمركي','جمركيه','جمع','جمله','جمهور','جنائي','جنائيه','جناح','جوازات','جوده','جوي','جويه','جيولوجي','جيولوجيه','حاسب','حج','حجاج','حجامه','حداد','حديديه','حرائق','حرف','حركه','حساب','حسابات','حشرات','حشود','حضانه','حضري','حفر','حفريات','حكم','حكوميه','حلاق','حلول','حمايه','حميه','حناء','حوسبه','حوكمه','حيوانات','حيوانيه','حيويه','خارجي','خاص','خاصه','خدمات','خدمه','خزانات','خزانه','خزينه','خطوط','دائره','داخلي','داخليه','دبلجه','دبلوماسي','دراسات','درفله','دعايه','دعم','دعوه','دفاع','دقيقه','دواجن','دوريه','دولي','دوليه','ديكور','ديموجرافي','دينيه','ذكاء','ذوي','رئيس','راقص','ربان','ربط','رسام','رسم','رسوم','رصد','رعايه','رفوف','رقابه','رقصات','رقمي','رقميه','روضه','ري','رياض','رياضه','رياضي','رياضيات','رياضيه','رياضيين','ريفي','زراعه','زراعي','زراعيه','زلازل','سائق','سباقات','سباك','سبك','سجون','سحابيه','سر','سريري','سفر','سفن','سفينه','سكرتير','سكك','سكن','سلامه','سلسله','سلع','سلوكيه','سمع','سمكيه','سياحه','سياحي','سياحيه','سيارات','سياسات','سياسيه','سيبراني','سيبرانيه','سيرك','سيناريو','سينما','سينمائي','شؤون','شاعر','شباب','شبكات','شحن','شخصيه','شرطه','شرطي','شرعي','شركات','شركه','شريك','شعبي','صامت','صحافه','صحفي','صحه','صحي','صحيه','صرف','صعوبات','صفوف','صلاحيه','صناعات','صناعي','صناعيه','صندوق','صوتي','صوتيات','صيانه','صيدلانيه','صيدله','صيدليه','صينيه','ضبط','ضخمه','ضرائب','ضمان','ضوابط','ضيافه','طارئه','طاقه','طالب','طالبي','طالبيه','طاهي','طب','طباعه','طبي','طبيب','طبيعي','طبيعيه','طبيه','طرق','طلبات','طهاه','طوابع','طيار','طيران','عازف','عالي','عام','عامل','عامله','عامه','عباره','عدل','عرائس','عربيه','عضو','عقار','عقاري','عقود','علاج','علاقات','علامات','علم','علوم','عمال','عمالي','عماليه','عمل','عملاء','عملات','عمليات','عميد','عميل','عن','غابات','غاز','غذائيه','غنائيه','فرز','فرع','فرقه','فروسيه','فعاليات','فقرات','فلسفه','فلك','فلكي','فلكيه','فنادق','فنان','فنانين','فندق','فندقه','فندقيه','فنون','فني','فنيه','فوتوغرافي','فوري','في','فيديو','فيزياء','فيزيائي','فيزيائيه','قائد','قاطره','قاعده','قانون','قانوني','قانونيه','قباله','قبول','قدم','قروض','قشريات','قضائيه','قطارات','قلب','قواعد','قوي','قياس','قياسي','كاتب','كاريكاتير','كتابه','كره','كشف','كفاءه','كليه','كهربائي','كهربائيه','كهروميكانيك','كيمياء','كيميائي','كيميائيه','لاعب','لانظمه','لجان','لجنه','لحوادث','لخدمات','لغه','لغوي','للامن','للبرمجيات','للتغطيه','للحوادث','للعلامات','للمطبوعات','لوجستيه','لوجيستيه','لوحات','لوحه','لياقه','مؤتمرات','مؤثرات','مؤرخ','مؤسسه','مؤسسي','مؤسسيه','مؤلف','مائيه','ماشيه','ماكياج','مالي','ماليه','مباشر','مباني','مبرمج','مبيعات','متابعه','متاحف','متجر','متحركه','متحف','مترجم','متعدده','متوسطه','مجاري','مجالس','مجلس','مجوهرات','محاسب','محاسبه','محاصيل','محاضر','محترف','محجر','محرر','محرك','محضر','محطه','محفوظات','محقق','محلل','محميات','محميه','مخاطر','مختبر','مخرج','مخزن','مخزون','مخطط','مخلص','مخيم','مدخلي','مدرب','مدرس','مدرسه','مدقق','مدنيه','مدير','مدينه','مذيع','مراجع','مراجعه','مراسل','مراسم','مراعي','مرافق','مراقب','مراقبه','مراقبو','مراكب','مربيه','مرحله','مرشد','مركبات','مركز','مرور','مزادات','مزارع','مزرعه','مسؤول','مساح','مسار','مساعد','مساعدي','مستثمر','مستثمرين','مستشفي','مستقبليه','مستلزمات','مستهلكين','مستودع','مستودعات','مسرح','مسرحي','مسرحيه','مسلخ','مسنين','مشاريع','مشتركه','مشتريات','مشتقات','مشتل','مشرف','مشرفو','مشغل','مصادر','مصحح','مصرفيه','مصمم','مصنف','مصور','مصوغات','مضرب','مطالبات','مطبوع','مطعم','مطور','معادن','معارض','معالج','معالجه','معتمد','معرض','معلق','معلم','معلمين','معلومات','معلوماتيه','معماريه','معهد','معيد','مغني','مفاعل','مفتش','مفهرس','مقالع','مقاول','مقاييس','مقدم','مقهي','مقيم','مكافحه','مكتب','مكتبات','مكتبه','ملابس','ملاح','ملحق','ملحن','ملصقات','ممثل','مناجم','مناخ','مناطق','منافذ','مناقصات','مناهج','منتج','منتجات','منحل','مندوب','منزلي','منزليه','منسق','منشاه','منصه','منظم','مهرج','مهن','مهني','مهنيه','مواد','موارد','موازنه','مواصفات','مواقع','موانئ','مواهب','موسيقي','موسيقيه','موقع','مونتاج','موهوبين','مياه','ميزانيه','ميكاترونيكس','ميكانيكي','ميكانيكيه','نادي','ناشر','ناظر','نافعه','ناقد','ناقله','نبات','نباتات','نجار','نحات','نسيج','نطق','نظافه','نظم','نفسيه','نفط','نفطيه','نفيسه','نقل','هليكوبتر','هندسه','هندسيه','هواء','هويه','هيئه','هياكل','هيدرولوجي','هيدرولوجيه','واتصالات','واحصاء','واداء','واداره','وادعاء','واذاعي','وارسال','وارشاد','واسلاميات','واعانات','واعلام','واعلان','واعمال','والاتصالات','والتدبير','والغاز','والمباني','والمستثمر','والمسجد','والمغاسل','واماره','وامناء','وانتخابات','وانقاذ','وبائيات','وبدنيه','وبرامج','وبرمجه','وبناء','وتسجيل','وتصاريح','وتطبيقات','وتطوير','وتعبئه','وتفريغ','وتقنيات','وتقويم','وتلفزيوني','وتنزيل','وتوجيه','وثائق','وجسور','وجوده','وحدات','وحده','وخز','ودمغه','وراثه','ورصد','ورياضيات','وسائط','وسائل','وساطه','وسلوكيه','وسمع','وسياحه','وسيط','وصرف','وصلاحيات','وضع','وطفوله','وظيفي','وعلامات','وعمال','وعمره','وغابات','وغسيل','وفعاليات','وقرويه','وقشريات','وكاله','وكيل','ولغه','ولغويات','ولوحات','ومؤتمرات','ومحاجر','ومخطوطات','ومرئيات','ومشروبات','ومصنع','ومعادن','ومعدات','ومعلومات','ومقاييس','ومناجم','ومهني','ومواصفات','ونشر','ونقل','ووثائق','يدوي']);

  // صفات ومُعدِّلات مهنية عامة مقبولة دائماً (أول، مساعد، عام، أقدم...)
  const PROF_MODIFIERS = new Set([
    'اول','اولى','ثاني','ثالث','مساعد','مساعده','معاون','نائب','اقدم','رئيسي','رئيسيه',
    'عام','عامه','اقليمي','اقليميه','تنفيذي','تنفيذيه','اداري','اداريه','فني','فنيه',
    'متخصص','متخصصه','محترف','خبير','مبتدئ','منزلي','منزليه','خاص','خاصه','حكومي','خاصه',
    'كبير','صغير','معتمد','مرخص','مؤهل','تجاري','تجاريه','صناعي','صناعيه','زراعي','مدني',
    'دولي','دوليه','محلي','وطني','مركزي','ميداني','مكتبي','مكتبيه',
    // تخصصات وقطاعات شائعة (تكمّل القاموس المستخرج من القاعدة)
    'كهرباء','كهربائيه','تكييف','تبريد','شاحنه','شاحنات','حافله','باص','رافعه','معدات',
    'اسنان','عيون','جلديه','باطنيه','اطفال','نساء','عظام','قلب','اعصاب','تجميل','اشعه','مختبر',
    'سيارات','الكترونيات','حاسوب','حاسب','شبكات','برمجه','بيانات','معلومات','اتصالات',
    'تسويق','مبيعات','مشتريات','محاسبه','ماليه','مصرفي','بنوك','تامين','عقارات','استثمار',
    'موارد','بشريه','تدريب','تطوير','جوده','انتاج','تشغيل','صيانه','لوجستي','نقل','شحن',
    'مدني','معماري','صناعي','كيميائي','ميكانيكي','ميكانيك','ميكاترونكس','بترول','تعدين','طيران',
    'مدرسي','جامعي','ثانوي','ابتدائي','رياضيات','فيزياء','كيمياء','احياء','لغه','عربي','انجليزي',
    'مطاعم','فنادق','ضيافه','سياحه','طبخ','حلويات','مخبوزات','اغذيه','تغذيه',
    'مزارع','زراعه','ثروه','حيوانيه','اسماك','دواجن','نخيل','زيتون','نظافه','حراسه','امن','سلامه',
    'خزانات','مياه','صرف','ملصقات','تعبئه','تغليف','تحميل','تنزيل','مخازن','مستودعات','رفوف',
    // أماكن عمل ومركبات مشروعة (تُميّز "عامل مطبخ"/"سائق سيارة" عن "عامل بيتزا")
    'مطبخ','مطعم','مقهى','كافيه','فندق','مستشفى','مصنع','معمل','ورشه','مزرعه','محل','متجر','سوق',
    'مخبز','مخبره','مزرعه','حقل','بستان','حديقه','مبنى','منشأه','شركه','مؤسسه','بنك','مكتب',
    'زهور','ورد','ورده','زهره','محل زهور','ورديه',
    'سياره','سيارات','مركبه','مركبات','شاحنه','شاحنات','حافله','باص','تكسي','اجره','نقل','توصيل',
    'منزل','منزلي','بيت','عام','عامه','يدوي','بسيط','مهره','ماهر','مبتدئ',
    // وحدات تنظيمية إدارية مشروعة (رئيس قسم/وحدة/فرع/دائرة...)
    'قسم','اقسام','وحده','وحدات','فرع','فروع','اداره','ادارة','دائره','شعبه','مجموعه','فريق',
    'مديريه','هيئه','لجنه','مجلس','منطقه','حسابات','مشتريات','مخازن','عمليات','تطوير','تخطيط',
    // تخصصات فنية وعمالية مشروعة (عامل عزل حراري/صوتي، تشطيبات، هدم...)
    'عزل','عوازل','حراري','حراريه','صوتي','صوتيه','مائي','مائيه','رطوبه','اسفلت','اسفلتيه',
    'خرسانه','باطون','طوبار','قصاره','تشطيب','تشطيبات','دهانات','بلاستيك','معدن','خشب','زجاج',
    'المنيوم','مصاعد','انابيب','انترلوك','جبس','جبسيه','رخام','سيراميك','معجون','تكسير','هدم',
    'حفر','لحام','تمديد'
  ]);


  let _vocabCache = null;     // built lazily
  let _vocabPromise = null;   // in-flight fetch

  function buildVocabFromRules() {
    // Always-available baseline: every keyword from every rule
    const v = new Set();
    for (const rule of RULES) {
      for (const kw of rule.keywords) {
        const n = normalize(kw);
        if (!n) continue;
        for (const tok of n.split(/\s+/)) if (tok.length >= 2) v.add(tok);
      }
    }
    for (const p of PROFESSION_PREFIXES) v.add(normalize(p));
    return v;
  }

  async function loadProfessionVocab() {
    if (_vocabCache) return _vocabCache;
    if (_vocabPromise) return _vocabPromise;
    const baseline = buildVocabFromRules();
    // One shared download of professions.json per page (professions.js reuses this promise; before, the file was fetched twice).
    if (!window.SD_professionsPromise) {
      window.SD_professionsPromise = fetch('/professions.json', { cache: 'force-cache' })
        .then(r => { if (!r.ok) throw new Error('professions.json HTTP ' + r.status); return r.json(); });
    }
    _vocabPromise = window.SD_professionsPromise
      .then(list => {
        for (const p of list || []) {
          const name = normalize(p.name_ar || p.profession_name_ar || '');
          for (const tok of name.split(/\s+/)) if (tok.length >= 2) baseline.add(tok);
        }
        _vocabCache = baseline;
        return baseline;
      })
      .catch(() => {
        _vocabCache = baseline;
        return baseline;
      });
    return _vocabPromise;
  }

  // Kick off vocab load early
  if (typeof fetch === 'function') loadProfessionVocab();

  /**
   * Returns { valid: boolean, reason: string }.
   * `valid=false` means the input does not look like a real profession.
   */
  // 🧠 فحص دلالي شامل: يكتشف الجُمل المُستغلّة (مهنة + كلمة عشوائية/اسم شخص)
  // المنطق: إذا بدأ المدخل ببادئة مهنية، يجب أن تكون بقية الكلمات تخصصات/صفات
  // مشروعة. أي كلمة غريبة (اسم علم، طعام، شيء عشوائي) تجعل الجملة "reject".
  // يعمل لكل القطاعات (مهندس/عامل/أخصائي/محاسب/مدير/طبيب...) لا أمثلة محددة.
  const KNOWN_PROFESSION_HEADS = new Set([
    'مهندس','مهندسه','عامل','عامله','اخصائي','اخصائيه','محاسب','محاسبه','مدير','مديره','مديرة',
    'رئيس','رئيسه','فني','فنيه','طبيب','طبيبه','مشرف','مشرفه','مندوب','مندوبه','مدرس','مدرسه',
    'معلم','معلمه','مصمم','مصممه','محلل','محلله','باحث','باحثه','مستشار','مستشاره','مبرمج','مبرمجه',
    'كاتب','كاتبه','سائق','سائقه','بائع','بائعه','مساعد','مساعده','مراقب','مراقبه','منسق','منسقه',
    'حلاق','نجار','حداد','كهربائي','سباك','خياط','طاهي','مدرب','مدربه','استاذ','محرر','مترجم',
    'موظف','موظفه','مسؤول','مسؤوله','مفتش','مفتشه','وكيل','مخرج','مذيع','مصور','رسام','نحات'
  ]);

  function isSemanticallySensible(norm) {
    const tokens = norm.split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return 'reject';
    // كلمة واحدة: نتركها للفحوص الأخرى (قد تكون مهنة مفردة صحيحة)
    if (tokens.length === 1) return 'ok';

    const head = tokens[0];
    // إن لم تبدأ ببادئة مهنية معروفة، نتركها للفحوص الأخرى (لا نرفض)
    if (!KNOWN_PROFESSION_HEADS.has(head)) return 'ok';

    // فحص كل كلمة بعد البادئة: يجب أن تكون مشروعة (تخصص/صفة/جزء مسمى حقيقي)
    let sensibleCount = 0;
    let suspiciousCount = 0;
    // أسماء أعلام شائعة (تُرفض دائماً بعد مهنة: "مهندس علي"، "عامل أحمد")
    const COMMON_NAMES = new Set(['علي','احمد','محمد','محمود','خالد','عمر','يوسف','ابراهيم','حسن','حسين',
      'سامي','رامي','زياد','وليد','طارق','ماجد','فهد','سعد','نواف','بدر','عبدالله','عبد','سلطان',
      'فاطمه','عائشه','مريم','نور','ساره','هدى','ليلى','رنا','دانا','لمى','جنى','ساره','هبه',
      'مصري','سوري','اردني','لبناني','عراقي','يمني','سعودي','مغربي','تونسي','جزائري','فلسطيني']);
    for (let i = 1; i < tokens.length; i++) {
      const w = tokens[i];
      if (w.length < 2) continue;
      if (COMMON_NAMES.has(w)) { suspiciousCount++; continue; }
      const ok = LEGIT_VOCAB.has(w) || PROF_MODIFIERS.has(w) ||
                 KNOWN_PROFESSION_HEADS.has(w) ||
                 PROFESSION_PREFIXES.has(w);
      if (ok) sensibleCount++;
      else suspiciousCount++;
    }
    // إذا كانت هناك كلمة مشبوهة واحدة على الأقل ولا توجد كلمة تخصص مشروعة → رفض
    // (مثل "مهندس مصري" → "مصري" مشبوهة ولا تخصص؛ "مهندس مدني" → "مدني" مشروعة)
    if (suspiciousCount > 0 && sensibleCount === 0) return 'reject';
    return 'ok';
  }

  function validateProfessionInput(userTitle) {
    const norm = normalize(userTitle);
    if (!norm) return { valid: false, reason: 'empty' };
    if (norm.length < 3) return { valid: false, reason: 'too_short' };
    
    // Block generic titles that need more specificity
    const genericTitles = ['مهندس', 'مهندسه', 'مدير', 'مديره', 'اخصائي', 'اخصائيه', 'فني', 'فنيه', 'مشرف', 'مشرفه', 'مندوب', 'مندوبه'];
    if (genericTitles.includes(norm)) {
        return { valid: false, reason: 'generic_title' };
    }

    // المسمى المحدد لعامل Counter يُقبل بالعربية أو بصيغة الاسم المتداولة المختلطة.
    // لا نفتح قبول الإنجليزية عمومًا؛ الاستثناء لهذا المسمى فقط.
    const hasFoodWords = (norm.includes('مأكولات') || norm.includes('ماكولات')) && norm.includes('مشروبات');
    const isFoodCounter = hasFoodWords &&
      (norm.includes('counter') || norm.includes('كاونتر') || norm.includes('كونتر') || norm === 'عامل مأكولات ومشروبات' || norm === 'عامل ماكولات ومشروبات');
    if (isFoodCounter) {
      return { valid: true, reason: 'matched_food_counter' };
    }

    // 🔤 رفض الإدخال بالإنجليزية/اللاتينية كلياً وطلب الكتابة بالعربية
    // (المهن في النظام كلها عربية؛ أي حروف لاتينية = طلب إعادة بالعربية)
    if (/[a-z]/.test(norm)) {
      return { valid: false, reason: 'not_arabic' };
    }

    // Reject pure numeric / punctuation
    if (!/[\u0600-\u06FF]/.test(norm)) return { valid: false, reason: 'no_letters' };

    // 🛡️ مكافحة الإساءة: مطابقة الكلمة الكاملة فقط (لمنع رفض مهن صحيحة مثل "محامي")
    const ABUSE_WORDS = new Set([
      'كلب','حمار','حيوان','خنزير','ملعون','لعنه','طيز','منيك','شرموط','شرموطه',
      'عرص','قحبه','كس','زبي','زب','متناك','خرا','خره','غبي','احمق','حقير','تفه',
      'ميسي','رونالدو','بطيخ',
      'انا','انت','احنا','هما','هم','هي','هو','نحن','انتوا','مين','شو','وين','ليش','كيفك',
      'مرحبا','اهلا','امي','ابي','اخي','اختي','ابن','بنت','كلام','حاجه','شي','اشي','بلا'
    ]);
    const inputWords = norm.split(/\s+/);
    for (const w of inputWords) {
      if (ABUSE_WORDS.has(w)) return { valid: false, reason: 'abuse' };
    }

    // Reject same-letter spam or keyboard mashing (e.g. "ششششش", "ااااا", "اسسسسس")
    const compact = norm.replace(/\s/g, '');
    if (/^(.)\1{3,}$/.test(compact)) {
      return { valid: false, reason: 'no_match' };
    }
    // Reject any token that contains 4+ of the same letter in a row (e.g. "اسسسسس")
    if (/(.)\1{3,}/.test(compact)) {
      return { valid: false, reason: 'no_match' };
    }

    // (1) STRONG: matches any RULES keyword
    // ⚠️ لكن نطبّق أولاً فحصاً دلالياً: إن كان المدخل (بادئة مهنية + كلمة غريبة)
    // مثل "مهندس مصري" أو "عامل تفاح" نرفضه حتى لو احتوى كلمة مهنية صحيحة.
    const semanticCheck = isSemanticallySensible(norm);
    if (semanticCheck === 'reject') {
      return { valid: false, reason: 'nonsense_compound' };
    }

    for (const rule of RULES) {
      for (const kw of rule.keywords) {
        if (norm.includes(normalize(kw))) return { valid: true, reason: 'rule_match' };
      }
    }

    // owner 2026-12-19: common one-word job titles that are not written that way in the list
    if (/^(?:باريستا|كاشير|كاشيره|نادل|نادله|جرسون|ممرض|ممرضه)$/.test(norm)) return { valid: true, reason: 'common_title' };

    // (2) MEDIUM: any token is in the live profession vocab
    const tokens = norm.split(/\s+/).filter(t => t.length >= 2);
    const vocab = _vocabCache || buildVocabFromRules();
    for (const tok of tokens) {
      if (vocab.has(tok)) return { valid: true, reason: 'vocab_match' };
    }

    // (3) WEAK: starts with a profession-prefix and has 2+ tokens
    if (tokens.length >= 2 && PROFESSION_PREFIXES.has(tokens[0])) {
      return { valid: true, reason: 'prefix_compound' };
    }

    // (4) SMART: المحرك الصرفي يتعرّف على المسمى كمهنة صحيحة (مئات المهن غير المدرجة)
    if (smartClassifyByMorphology(norm, userTitle)) {
      return { valid: true, reason: 'morphological_match' };
    }

    // (5) PARTIAL: كلمة جزئية من مهنة مركبة معروفة (زهور → منسق زهور)
    if (resolvePartialRule(userTitle)) {
      return { valid: true, reason: 'partial_match' };
    }

    return { valid: false, reason: 'no_match' };
  }

  // ═══════════════════════════════════════════════════════════════
  // 🎨 UI: Quick-bar (already injected in HTML) + Modal Panel
  // ═══════════════════════════════════════════════════════════════
  let preSelectedGender = 'male'; // default

  function injectFallbackPanel() {
    if (document.getElementById('smart-fallback-panel')) return;
    const trigger = document.getElementById('smart-fallback-trigger');
    if (!trigger) return;

    const panel = document.createElement('div');
    panel.id = 'smart-fallback-panel';
    panel.className = 'hidden mt-3 bg-white border-2 border-gold/40 rounded-2xl p-4 sm:p-6 shadow-xl text-right';
    panel.setAttribute('data-testid', 'smart-fallback-panel');
    panel.innerHTML = `
      <label for="smart-fallback-input" class="block text-navy font-bold mb-2 text-sm sm:text-base">
        <i class="fas fa-keyboard text-gold ml-1"></i>
        اكتب مسمى المهنة كما هو في تأشيرتك:
      </label>
      <input id="smart-fallback-input" type="text" data-sd-dict
        placeholder="مثال: سائق خاص / مربية منزلية / فني صيانة..."
        class="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-sm sm:text-base focus:outline-none focus:border-gold transition-colors text-right"
        data-testid="smart-fallback-input"
        dir="rtl" />

      <!-- Pre-search Gender Selector -->
      <div class="mt-3 flex items-center gap-3 flex-wrap" data-testid="pre-gender-selector">
        <span class="text-xs sm:text-sm text-gray-600 font-semibold">
          <i class="fas fa-venus-mars text-gold ml-1"></i>
          الجنس:
        </span>
        <div class="inline-flex rounded-lg overflow-hidden border-2 border-gold/30">
          <button type="button" data-pre-gender="male"
            class="pre-gender-btn px-3 py-1.5 text-xs sm:text-sm font-bold transition-all bg-gold text-white"
            data-testid="pre-gender-male">
            <i class="fas fa-mars ml-1"></i>ذكر
          </button>
          <button type="button" data-pre-gender="female"
            class="pre-gender-btn px-3 py-1.5 text-xs sm:text-sm font-bold transition-all bg-white text-gray-700 hover:bg-gold/10"
            data-testid="pre-gender-female">
            <i class="fas fa-venus ml-1"></i>أنثى
          </button>
        </div>
      </div>

      <button id="smart-fallback-generate" type="button"
        class="mt-4 w-full sm:w-auto px-6 py-3 bg-gold hover:bg-gold/90 text-white text-sm sm:text-base font-bold rounded-xl transition-all shadow-md inline-flex items-center justify-center gap-2"
        data-testid="smart-fallback-generate">
        <i class="fas fa-bolt"></i>
        <span>توليد أوراق المهنة</span>
      </button>

      <!-- 📄 Inline Results Container -->
      <div id="smart-fallback-results" class="hidden mt-6 border-t-2 border-gold/20 pt-6 animate-sf-fade-in"></div>

      <!-- 🛡️ Validation error (hidden by default) -->
	      <div id="smart-fallback-error" class="hidden mt-3 bg-white border border-navy/30 text-navy rounded-xl p-3 sm:p-4 text-sm sm:text-base"
	           data-testid="smart-fallback-error" role="alert">
	        <div class="flex items-start gap-2 sm:gap-3">
	          <i class="fas fa-exclamation-triangle text-gold text-lg mt-0.5 flex-shrink-0"></i>
	          <div class="flex-1">
	            <p id="error-title" class="font-bold mb-1">هذا لا يبدو كاسم مهنة معتمدة</p>
	            <p id="error-desc" class="text-xs sm:text-sm leading-relaxed">يرجى كتابة اسم مهنة حقيقي كما يظهر في تأشيرة العمل (مثال: <strong>سائق خاص</strong>، <strong>مهندس مدني</strong>، <strong>طاهي</strong>). إذا كنت متأكد من المسمى، تواصل معنا مباشرة عبر واتساب للتحقق.</p>
	            <a href="https://wa.me/962789881009?text=${encodeURIComponent('مرحباً Saudia-visa، أبحث عن متطلبات مهنة معينة وأحتاج لمساعدتكم.')}" target="_blank" rel="noopener" data-keep-msg
	               class="mt-2 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-green-700 hover:text-green-800 transition">
	              <i class="fab fa-whatsapp"></i> تواصل عبر واتساب
	            </a>
	          </div>
	        </div>
	      </div>
    `;

    // Insert AFTER the quick-bar (which is right under search)
    const quickbar = document.getElementById('smart-fallback-quickbar');
    quickbar.parentNode.insertBefore(panel, quickbar.nextSibling);

    // Wire events
    trigger.addEventListener('click', togglePanel);
    document.getElementById('smart-fallback-generate').addEventListener('click', generateFromInput);
    document.getElementById('smart-fallback-input').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') generateFromInput();
    });
    document.querySelectorAll('.pre-gender-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        preSelectedGender = this.dataset.preGender;
        document.querySelectorAll('.pre-gender-btn').forEach(b => {
          if (b.dataset.preGender === preSelectedGender) {
            b.classList.remove('bg-white', 'text-gray-700');
            b.classList.add('bg-gold', 'text-white');
          } else {
            b.classList.remove('bg-gold', 'text-white');
            b.classList.add('bg-white', 'text-gray-700');
          }
        });
      });
    });
  }

  function togglePanel() {
    const panel = document.getElementById('smart-fallback-panel');
    if (!panel) return;
    panel.classList.toggle('hidden');
    if (!panel.classList.contains('hidden')) {
      const search = document.getElementById('searchInput');
      const input = document.getElementById('smart-fallback-input');
      // Sync gender from main filter
      const mainGender = document.getElementById('genderFilter');
      if (mainGender && (mainGender.value === 'male' || mainGender.value === 'female')) {
        preSelectedGender = mainGender.value;
        updateGenderButtons();
      }
      if (search && search.value && input && !input.value) {
        input.value = search.value;
      }
      input.focus();
      // Smooth scroll to panel
      setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
    }
  }

  function updateGenderButtons() {
    document.querySelectorAll('.pre-gender-btn').forEach(b => {
      if (b.dataset.preGender === preSelectedGender) {
        b.classList.remove('bg-white', 'text-gray-700');
        b.classList.add('bg-gold', 'text-white');
      } else {
        b.classList.remove('bg-gold', 'text-white');
        b.classList.add('bg-white', 'text-gray-700');
      }
    });
  }

  let sdDictWaited = false;
  // several official titles fit → tap one, its documents open at once (nothing to retype)
  function showChoices(known) {
    closeGeneratedSheet();
    const box = document.getElementById('smart-fallback-error'); if (!box) return;
    document.getElementById('error-title').innerText = 'اختر المسمى المكتوب في تأشيرتك';
    const desc = document.getElementById('error-desc');
    desc.textContent = known.question || '';
    const row = document.createElement('span'); row.setAttribute('data-testid', 'smart-choices');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;margin-top:10px';
    known.options.filter((o) => o.record).slice(0, 40).forEach((o) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = o.label || o.record.name_ar;
      b.style.cssText = 'min-height:44px;padding:8px 14px;border:1px solid #1B2A41;border-radius:12px;background:#fff;color:#1B2A41;font:inherit;font-weight:700;cursor:pointer';
      b.addEventListener('click', () => { document.getElementById('smart-fallback-input').value = o.record.name_ar; generateFromInput(); });
      row.appendChild(b);
    });
    desc.appendChild(row);
    box.classList.remove('hidden');
    setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  }

  function generateFromInput() {
    // owner 2026-12-19: an official title the office has not registered («منسق منتجات») is recognised through the official
    // dictionary, which used to load only when the main search box was touched — so the generator answered «لم نتمكن».
    // Wait for it once (it is cached after), then classify.
    if (!sdDictWaited && typeof window.SD_loadDictionary === 'function') {
      sdDictWaited = true;
      window.SD_loadDictionary().then(generateFromInput, generateFromInput);
      return;
    }
    const input = document.getElementById('smart-fallback-input');
    const errorBox = document.getElementById('smart-fallback-error');
    const userTitle = (input.value || '').trim();
    // Hide any previous error
    if (errorBox) errorBox.classList.add('hidden');

    if (!userTitle) {
      input.focus();
      input.classList.add('border-red-500');
      setTimeout(() => input.classList.remove('border-red-500'), 1500);
      return;
    }

    // 🛡️ Smart Profession Validation
    // owner 2026-12-24: a title the platform KNOWS (its list, the official dictionary, an everyday name) is never refused by
    // the wording check («مهندس جسور», «موظف استقبال», «كهربجي»); the check is only for titles nobody recognises.
    const known = typeof window.SD_resolveTitle === 'function' && typeof window.SD_getProfessions === 'function' && window.SD_getProfessions().length
      ? window.SD_resolveTitle(window.SD_getProfessions(), userTitle) : null;
    const isKnown = known && (known.kind === 'exact' || known.kind === 'synonym' || known.official || (known.kind === 'choose' && !known.related && known.options && known.options.length));
    if (isKnown && known.kind === 'choose' && known.options.some((o) => o.record)) { showChoices(known); return; }
    const check = isKnown ? { valid: true, reason: 'known_title' } : validateProfessionInput(userTitle);
    if (!check.valid) {
      closeGeneratedSheet();
      input.classList.add('border-red-500');
      if (errorBox) {
        const errorTitle = document.getElementById('error-title');
        const errorDesc = document.getElementById('error-desc');
        if (check.reason === 'generic_title') {
            errorTitle.innerText = 'يرجى تحديد التخصص بدقة';
            errorDesc.innerHTML = 'لقد كتبت مسمى عاماً جداً (مثل مهندس أو مدير). يرجى كتابة المسمى الكامل كما هو في التأشيرة (مثلاً: <strong>مهندس كهرباء</strong> أو <strong>مدير مبيعات</strong>).';
        } else if (check.reason === 'not_arabic') {
            errorTitle.innerText = 'يرجى الكتابة باللغة العربية';
            errorDesc.innerHTML = 'نظام الأوراق يعمل باللغة العربية فقط. يرجى كتابة اسم المهنة بالعربية كما يظهر في التأشيرة (مثلاً: <strong>مهندس مدني</strong>، <strong>محاسب</strong>، <strong>سائق خاص</strong>).';
        } else if (check.reason === 'nonsense_compound') {
            errorTitle.innerText = 'يرجى كتابة مسمى مهني صحيح';
            errorDesc.innerHTML = 'يبدو أن المُدخل يحتوي على كلمة غير متعلّقة بالمهنة. يرجى كتابة اسم المهنة وتخصصها فقط كما في التأشيرة (مثلاً: <strong>مهندس مدني</strong>، <strong>أخصائي تسويق</strong>، <strong>عامل نظافة</strong>) — دون أسماء أشخاص أو كلمات إضافية.';
        } else if (check.reason === 'abuse') {
            errorTitle.innerText = 'إدخال غير صالح';
            errorDesc.innerHTML = 'النص المُدخل لا يُمثّل مسمى مهنة معتمد. يرجى كتابة اسم مهنة حقيقي كما يظهر في تأشيرة العمل (مثال: <strong>سائق خاص</strong>، <strong>مهندس مدني</strong>، <strong>طاهي</strong>).';
        } else {
            errorTitle.innerText = 'هذا لا يبدو كاسم مهنة معتمدة';
            errorDesc.innerHTML = 'يرجى كتابة اسم مهنة حقيقي كما يظهر في تأشيرة العمل (مثال: <strong>سائق خاص</strong>، <strong>مهندس مدني</strong>، <strong>طاهي</strong>).';
        }
        errorBox.classList.remove('hidden');
        setTimeout(() => errorBox.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
      }
      setTimeout(() => input.classList.remove('border-red-500'), 2500);
      // Analytics: track rejected input (helps grow vocab over time)
      if (typeof window.fbq === 'function') {
        try { window.fbq('trackCustom', 'SmartFallbackRejected', { query: userTitle, reason: check.reason }); } catch (e) {}
      }
      return;
    }

    // Owner 2026-10-26: one rule set for the whole platform. A title that is in the list uses its record; any other
    // title gets the estimate of the shared classifier (professions.js), whose documents come from a REAL record of
    // the same category and go through the same computeRequirements() as the profession page, «مسار أوراقي» and print.
    // Only family recruitment (not a profession) keeps its own template below.
    const familyMatch = matchTemplate(userTitle);
    const list = typeof window.SD_getProfessions === 'function' ? window.SD_getProfessions() : [];
    if (familyMatch.template !== 'family_recruitment' && list && list.length && typeof window.computeRequirements === 'function') {
      let rec = null, label = '';
      const resolved = window.SD_resolveTitle(list, userTitle);
      if (resolved && (resolved.kind === 'exact' || resolved.kind === 'synonym')) { rec = resolved.record; label = 'مهنة من قائمة المهن المعتمدة'; }
      else {
        const est = resolved && resolved.kind !== 'partial' ? (resolved.kind === 'estimate' ? { record: resolved.record } : resolved) : window.SD_estimateProfession(list, userTitle);
        if (est && est.record) { rec = est.record; label = 'راجع أوراقها مع المكتب'; }
        else {
          closeGeneratedSheet(); // no stale result from a previous title under the message
          if (errorBox) {
            document.getElementById('error-title').innerText = est && est.senior ? 'فئة الإدارة العليا وأصحاب الشركات' : (resolved && resolved.kind === 'choose' ? 'اختر المسمى المكتوب في تأشيرتك' : 'لم نتمكن من تحديد فئة هذا المسمى');
            document.getElementById('error-desc').textContent = est && est.message ? est.message : 'لم نجد هذا المسمى في قائمة المهن، ولم نستطع ربطه بفئة مهنية معروفة. تواصل مع المكتب لتحديد الأوراق الصحيحة.';
            errorBox.classList.remove('hidden');
          }
          return;
        }
      }
      // the panel's own gender choice drives the computed list (the same #genderFilter the page uses)
      const genderEl = document.getElementById('genderFilter');
      const prevGender = genderEl ? genderEl.value : null;
      const gender = rec.gender === 'أنثى' ? 'female' : preSelectedGender;
      if (genderEl) genderEl.value = gender;
      const computed = window.computeRequirements(rec);
      if (genderEl && prevGender !== null) genderEl.value = prevGender;
      const template = { label, icon: rec.isEstimate ? 'fa-wand-magic-sparkles' : 'fa-briefcase', reqs: computed.requirements, note: computed.note, computed: true, code: rec.isEstimate ? (typeof window.SD_printCode === 'function' && rec.officialCode ? window.SD_printCode(rec, 'AUTO') : 'AUTO') : rec.code };
      showGeneratedSheet(rec.isEstimate ? userTitle : (rec.profession_name_ar || rec.name_ar), template, { template: 'computed' }, gender);
      return;
    }

    let effectiveTitle = userTitle;
    let match = familyMatch;

    // 🔎 كلمة جزئية من مهنة مركبة: استدعاء المهنة الكاملة وأوراقها الصحيحة
    if (match.template === 'general') {
      const partial = resolvePartialRule(userTitle);
      if (partial) {
        effectiveTitle = partial.title;
        match = partial.rule;
      }
    }

    const template = TEMPLATES[match.template];

    // HOTFIX: Force gender if template specifies
    let gender = preSelectedGender;
    if (template.forcedGender) gender = template.forcedGender;

    showGeneratedSheet(effectiveTitle, template, match, gender);
  }

  // ═══════════════════════════════════════════════════════════════
  // 📄 GENERATED SHEET MODAL (Mobile-Optimized)
  // ═══════════════════════════════════════════════════════════════
  let currentGenerated = null;

  
  function showGeneratedSheet(userTitle, template, match, gender) {
    currentGenerated = { userTitle, template, match, gender };
    
    const resultsContainer = document.getElementById('smart-fallback-results');
    if (!resultsContainer) return;

    resultsContainer.classList.remove('hidden');
    // ✅ نتائج التوليد الذكي تظهر أسفل الزر مباشرة (Inline) دون إزاحة الصفحة
    resultsContainer.innerHTML = `
      <div class="bg-white rounded-2xl overflow-hidden border-2 border-gold/10 shadow-lg" dir="rtl">
        <!-- Header -->
        <div class="bg-navy text-white p-4 sm:p-6 flex justify-between items-center">
          <div>
            <div class="inline-flex items-center gap-2 bg-gold/20 text-gold px-2 py-0.5 rounded-full text-[10px] font-bold mb-1">
              <i class="fas ${template.icon}"></i>
              <span>${escapeHtml(template.label)}</span>
            </div>
            <h2 class="text-lg sm:text-xl font-bold">${escapeHtml(userTitle)}</h2>
          </div>
          <button onclick="window.closeGeneratedSheet()" class="w-14 h-14 flex items-center justify-center rounded-full bg-white/15 hover:bg-white/30 text-white transition flex-shrink-0" aria-label="إغلاق">
            <i class="fas fa-times text-2xl"></i>
          </button>
        </div>

        <!-- Body -->
        <div class="p-4 sm:p-6">
          <h3 class="text-sm sm:text-base font-bold text-navy mb-3 flex items-center gap-2">
            <i class="fas fa-clipboard-list text-gold"></i>
            الأوراق والمستندات المطلوبة:
          </h3>
          <ol id="generated-sheet-list-inline" class="space-y-2 text-gray-800 text-sm sm:text-base">
            <!-- Requirements injected here -->
          </ol>
        </div>

        <!-- Footer Actions -->
        <div class="bg-white p-4 flex flex-col sm:flex-row gap-2 border-t border-gray-100">
          <a href="https://wa.me/962789881009?text=${encodeURIComponent('مرحباً Saudia-visa، أود الاستفسار عن إجراءات تأشيرة مهنة: ' + userTitle + '.')}"
             target="_blank" rel="noopener nofollow" data-keep-msg
             class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-green-500 hover:bg-green-600 text-white text-sm font-bold rounded-xl transition">
            <i class="fab fa-whatsapp"></i>
            <span>تأكيد واتساب</span>
          </a>
          <button onclick="window.printGeneratedSheet()"
            class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-navy hover:bg-navy/90 text-white text-sm font-bold rounded-xl transition">
            <i class="fas fa-print"></i>
            <span>طباعة الأوراق</span>
          </button>
        </div>
      </div>
    `;

    renderRequirementsInline();

    // تمرير لطيف لإظهار النتيجة أسفل الزر مباشرة دون قفز الصفحة للأعلى
    setTimeout(() => {
      resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);

    // Pixel tracking
    try {
      if (window.fbq) {
        window.fbq('trackCustom', 'SmartFallbackGenerate', {
          user_title: userTitle,
          gender: gender
        });
      }
    } catch (e) {}
  }

  // 🛑 المُنفِّذ المركزي: تبديل الجنس + إزالة التكرار + ضمان أن مطعوم السحايا
  // هو البند الختامي الإجباري الأخير في أي قائمة (مخزّنة أو مولّدة ذكياً).
  function finalizeReqs(template, gender, userTitle = '') {
    if (template.computed) return template.reqs; // already final (computeRequirements: the platform's single rule set)
    const noSwap = template.genderLocked || template.forcedGender;
    const context = typeof selectedNationalityContext === 'function' ? selectedNationalityContext() : { isJordanian: true, isSyrian: false, residency: 'unknown', nationality: 'الأردن' };
    const nonResident = context.residency === 'no' || context.residency === 'not-resident';
    const title = userTitle || template.label || '';
    const specialist = /مهندس|هندسه|هندسي|طبيب|دكتور|طبيبه|صيدلي|صيدله|ممرض|ممرضه|تمريض|مختبر طبي/.test(normalizeArabic(title));
    let reqs = template.reqs.map((req) =>
      (!noSwap && gender === 'female' && (req.includes('الوثائق العسكرية') || req.includes('مشروحات من القيادة')))
        ? FEMALE_PERMISSION : req
    );

    if (!context.isJordanian) {
      const military = reqs.findIndex((req) => /الوثائق العسكرية|مشروحات الجيش|مشروحات من القيادة/.test(req));
      if (military !== -1) reqs.splice(military, 1);
      const conduct = reqs.findIndex((req) => /حسن سيرة وسلوك|حسن السيرة والسلوك|السيرة الذاتية/.test(req));
      if (conduct !== -1) {
        reqs[conduct] = context.isSyrian && nonResident
          ? 'لا حكم عليه من سوريا، مختوم من الخارجية السورية ثم السفارة الأردنية في سوريا ثم وزارة الخارجية الأردنية في عمّان.'
          : context.residency === 'resident'
            ? 'حسن سيرة وسلوك من المخابرات العامة الأردنية، بالحضور الشخصي أمام الجهة المختصة، وليس من خلال تطبيق سند.'
            : 'حسن السيرة والسلوك من بلد الإصدار، مصدق حسب الأصول من الجهة المصدرة وخارجية بلد الإصدار عند اللزوم.';
      }
    }

    // عقد العمل وخطاب الاطلاع بندان منفصلان، وتُقبل صورة كل منهما حسب توجيه المكتب.
    const contractIdx = reqs.findIndex((req) => /عقد\s*العمل|عقد عمل/.test(req));
    if (contractIdx !== -1) {
      reqs[contractIdx] = CONTRACT;
      const letterIdx = reqs.findIndex((req) => /خطاب\s*الاطلاع/.test(req));
      if (letterIdx === -1) reqs.splice(contractIdx + 1, 0, AUTHORIZATION_LETTER);
      else reqs[letterIdx] = AUTHORIZATION_LETTER;
    }
    // owner 2026-12-19: every Syrian work visa (any profession) has «خطاب الاطلاع»; never for family recruitment.
    if (context.isSyrian && !context.isJordanian && template !== TEMPLATES.family_recruitment && !reqs.some((r) => /خطاب\s*(ال)?[اإ]طلاع/.test(r))) {
      let at = reqs.findIndex((r) => /سجل تجاري/.test(r));
      if (at === -1) at = reqs.findIndex((r) => /تفويض إلكتروني/.test(r));
      if (at === -1) reqs.push(AUTHORIZATION_LETTER); else reqs.splice(at + 1, 0, AUTHORIZATION_LETTER);
    }

    // التصديقات تُبقى للأردني كما هي، وتُصاغ لغير الأردني حسب بلد الإصدار.
    reqs = reqs.map((req) => {
      if (/الشهادة الجامعية|شهادة جامعية|المؤهل الجامعي|المؤهل العلمي/.test(req)) {
        if (!specialist) return req.replace(/\(\s*الأصل\s*\)/g, '(صورة)').replace(/\bالأصل\b/g, 'صورة').replace(/^إحضار\s+الشهادة الجامعية/, 'إحضار صورة عن الشهادة الجامعية');
        return req.includes('أصل') ? req : `${req} (أصل الشهادة الجامعية مع صور عنها)`;
      }
      if (/خبرة|خبره/.test(req)) {
        if (context.isJordanian) return req;
        const duration = req.split('(')[0].replace(/[،.\s]+$/, '').trim();
        return `${duration}، الخبرة حسب بلد الإصدار: إذا كانت صادرة من السعودية تُقبل صورة عنها بعد أختامها المطلوبة؛ وإذا كانت صادرة من الأردن تُختم حسب الأصول من الجهات الأردنية؛ وإذا كانت صادرة من بلد آخر تُصدق من جهة الإصدار وخارجيتها والجهات المطلوبة في الأردن.`;
      }
      if (!context.isJordanian && /الشهادة المدرسية|شهادة مدرسية|شهادة الثانوية|شهادة الصف العاشر/.test(req)) return req.replace(/\s*\(مختومة من وزارة الخارجية الأردنية\)\.?/g, '') + ' وتُصدق حسب الأصول من بلد الإصدار والجهات المطلوبة عند تقديمها في عمّان.';
      if (context.isJordanian && !req.includes('وزارة الخارجية الأردنية') && /مشروحات الجيش|مشروحات من القيادة|الوثائق العسكرية|حسن سيرة وسلوك/.test(req)) return `${req.replace(/\.?$/, '')} (مختوم حسب الأصول من وزارة الخارجية الأردنية).`;
      return req;
    });

    reqs = distinct(reqs).filter((r) => r !== PASSPORT);
    // owner 2026-12-17: meningitis stays the last item for family recruitment too
    reqs = reqs.filter((r) => r !== VACCINE); reqs.push(VACCINE);

    reqs = reqs.filter((r) => !r.includes('عمر المتعاقد'));
    // owner 2026-12-17: family recruitment (residence / family visit) is not a work visa: no age condition
    if (!(template.label && template.label.includes('الاستقدام العائلي'))) reqs = reqs.length === 0 ? [AGE_LIMIT] : [...reqs.slice(0, -1), AGE_LIMIT, reqs[reqs.length - 1]];

    if (!context.isJordanian && typeof nationalityAdditions === 'function') {
      const additions = nationalityAdditions({ ...template, gender: template.gender || (gender === 'female' ? 'أنثى' : '') }, title, context);
      reqs.push(...additions);
    }
    return reqs;
  }

  function renderRequirementsInline() {
    if (!currentGenerated) return;
    const list = document.getElementById('generated-sheet-list-inline');
    if (!list) return;
    const { template, gender } = currentGenerated;

    const finalReqs = finalizeReqs(template, gender, currentGenerated.userTitle);

    let html = finalReqs.map((r, i) => {
      const cls = 'bg-white p-3 rounded-lg border border-gray-100';
      return `<li class="${cls} flex gap-3">
        <span class="flex-shrink-0 w-6 h-6 bg-gold/10 text-gold rounded-full flex items-center justify-center text-xs font-bold">${i+1}</span>
        <div class="flex-1 text-xs sm:text-sm">${escapeHtml(r)}</div>
      </li>`;
    }).join('');

    // 📌 ملاحظات خارج البنود المرقومة — لا تُعامل حالة الإقامة كمستند.
    const context = typeof selectedNationalityContext === 'function' ? selectedNationalityContext() : { isJordanian: true, isSyrian: false, residency: 'unknown', nationality: 'الأردن' };
    const routeNote = !context.isJordanian && context.residency === 'not-resident'
      ? (context.isSyrian
        ? 'معاملة السوري غير المقيم مشروطة حاليًا؛ يجب تأكيدها مع المكتب والجهة المختصة قبل التقديم.'
        : `لا يمكن استكمال التقديم من الأردن دون إقامة أردنية سارية للجنسية ${context.nationality}. يجب مراجعة جهة التقديم قبل تجهيز الأوراق.`)
      : '';
    const notes = [template.note, routeNote].filter(Boolean);
    if (notes.length) {
      html += notes.map((note) => `<li class="bg-blue-50 border-r-4 border-blue-400 p-3 rounded-lg list-none mt-2">
        <div class="flex gap-2 text-xs sm:text-sm text-blue-900">
          <i class="fas fa-info-circle text-blue-500 mt-0.5"></i>
          <span>${escapeHtml(note)}</span>
        </div>
      </li>`).join('');
    }

    list.innerHTML = html;
  }

  // إغلاق النافذة بمفتاح Escape
  function escClose(e) {
    if (e.key === 'Escape' || e.keyCode === 27) closeGeneratedSheet();
  }

  function closeGeneratedSheet() {
    const resultsContainer = document.getElementById('smart-fallback-results');
    if (resultsContainer) {
      resultsContainer.classList.add('hidden');
      resultsContainer.innerHTML = '';
    }
    // فك تجميد خلفية الصفحة
    document.body.style.overflow = '';
    document.removeEventListener('keydown', escClose);
    currentGenerated = null;
  }

  function printGeneratedSheet() {
    if (!currentGenerated) return;
    const { userTitle, template, gender } = currentGenerated;
    const finalReqs = finalizeReqs(template, gender, currentGenerated.userTitle);
    if (typeof window.printProfessionDocument === 'function') {
      window.SD_printFamily = !!(template.label && template.label.includes('الاستقدام العائلي'));
      try { window.printProfessionDocument(template.code || 'AUTO', userTitle, finalReqs, '', template.note || ''); } finally { window.SD_printFamily = false; }
    }
  }

  function escapeHtml(s) {
    if (s == null) return '';
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // Remove duplicate requirement bullets while preserving order
  function distinct(arr) {
    const seen = new Set();
    const out = [];
    for (const item of arr) {
      if (!seen.has(item)) { seen.add(item); out.push(item); }
    }
    return out;
  }

  // ═══════════════════════════════════════════════════════════════
  // INIT
  // ═══════════════════════════════════════════════════════════════
  function init() {
    injectFallbackPanel();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose handlers used by inline onclick attributes + debugging
  window.printGeneratedSheet = printGeneratedSheet;
  window.closeGeneratedSheet = closeGeneratedSheet;
  window.smartFallback = { matchTemplate, TEMPLATES, RULES, resolvePartial, resolvePartialRule };
})();
