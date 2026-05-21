import { applyLocaleToDom, getSupportedLanguages, loadLocale, resolveInitialLanguage, setLanguage, translate } from "/assets/js/i18n.js";
import { clearSession, createPreviewSession, getSession, hasSession } from "/assets/js/auth.js";

const DATA_CACHE = new Map();
let collaborationLogoInterval = null;
let collaborationLogoTimeouts = [];
let collaborationSectionObserver = null;

const DEFAULT_ORG_LOGOS = [
  { src: "/assets/img/org_logo/bjtu.png", alt: "BJTU", shape: "square" },
  { src: "/assets/img/org_logo/cas.png", alt: "CAS", shape: "square" },
  { src: "/assets/img/org_logo/cjbs.png", alt: "CJBS", shape: "wide" },
  { src: "/assets/img/org_logo/desy.png", alt: "DESY", shape: "square" },
  { src: "/assets/img/org_logo/elettra.png", alt: "Elettra", shape: "wide" },
  { src: "/assets/img/org_logo/em.png", alt: "EM Scholarship", shape: "wide" },
  { src: "/assets/img/org_logo/enpc.png", alt: "ENPC", shape: "portrait" },
  { src: "/assets/img/org_logo/eth.png", alt: "ETH Zurich", shape: "ultra-wide" },
  { src: "/assets/img/org_logo/freudenberg.png", alt: "Freudenberg", shape: "wide" },
  { src: "/assets/img/org_logo/inf.png", alt: "Infineon", shape: "wide" },
  { src: "/assets/img/org_logo/lmu.png", alt: "LMU", shape: "wide" },
  { src: "/assets/img/org_logo/montpellier.png", alt: "Montpellier", shape: "square" },
  { src: "/assets/img/org_logo/oies.png", alt: "OIES", shape: "wide" },
  { src: "/assets/img/org_logo/psi.png", alt: "PSI", shape: "wide" },
  { src: "/assets/img/org_logo/salzburg.png", alt: "Salzburg Global", shape: "ultra-wide" },
  { src: "/assets/img/org_logo/sgs.png", alt: "St. Gallen Symposium", shape: "ultra-wide" },
  { src: "/assets/img/org_logo/sls.png", alt: "Swiss Light Source", shape: "ultra-wide" },
  { src: "/assets/img/org_logo/toyota.png", alt: "Toyota", shape: "square" },
  { src: "/assets/img/org_logo/tum.png", alt: "TUM", shape: "portrait" },
  { src: "/assets/img/org_logo/unece.jpg", alt: "UNECE", shape: "square" },
  { src: "/assets/img/org_logo/unfccc.png", alt: "UNFCCC", shape: "square" },
  { src: "/assets/img/org_logo/ur1.png", alt: "University of Rennes 1", shape: "wide" },
  { src: "/assets/img/org_logo/xfel.png", alt: "European XFEL", shape: "square" }
];

const HOME_BANNER_FILENAMES = [
  "1_UN.png",
  "2_AT.jpg",
  "3_CN.png",
  "4_CH.png",
  "5_DE.png",
  "6_UN.png",
  "7_CH.jpg",
  "8_UN.png",
  "9_CN.jpg",
  "10_TR.jpg",
  "11_CN.jpg",
  "12_UN.jpg",
  "13_FR.jpg",
  "14_FR.jpeg",
  "15_FR.png",
  "16_FR.png"
];

const HOME_BANNER_IMAGES = HOME_BANNER_FILENAMES
  .map((filename) => {
    const match = filename.match(/^(\d+)(?:_([A-Za-z]+))?\.[^.]+$/);
    if (!match) return null;
    const order = Number(match[1]);
    const source = (match[2] || "UN").toUpperCase();
    return {
      order,
      src: `/assets/img/banner/${filename}`,
      alt: `3H Lab banner ${String(order).padStart(2, "0")}`,
      source
    };
  })
  .filter(Boolean)
  .sort((a, b) => a.order - b.order);

const HOME_HERO_COPY = {
  zh: {
    panelLabel: "联合国可持续发展目标",
    imageLabel: "3H Lab 视觉档案",
    buttonLabel: "查看相关页"
  },
  en: {
    panelLabel: "United Nations SDGs",
    imageLabel: "3H Lab Visual Archive",
    buttonLabel: "Open related page"
  },
  fr: {
    panelLabel: "Objectifs de développement durable",
    imageLabel: "Archive visuelle de 3H Lab",
    buttonLabel: "Ouvrir la page liée"
  },
  de: {
    panelLabel: "UN-Ziele für nachhaltige Entwicklung",
    imageLabel: "Visuelles Archiv des 3H Lab",
    buttonLabel: "Zugehörige Seite öffnen"
  }
};

const HOME_SDG_ITEMS = [
  {
    id: "01",
    href: "/history.html",
    zh: { title: "无贫穷", summary: "把减贫、基础保障与系统韧性放回发展议程的起点，关注长期包容性增长。", tags: ["减贫", "包容增长", "社会韧性"] },
    en: { title: "No Poverty", summary: "Restore poverty reduction, basic protection, and systemic resilience to the foundation of long-term development.", tags: ["Poverty", "Inclusion", "Resilience"] },
    fr: { title: "Pas de pauvreté", summary: "Remettre la réduction de la pauvreté, la protection de base et la résilience au cœur du développement durable.", tags: ["Pauvreté", "Inclusion", "Résilience"] },
    de: { title: "Keine Armut", summary: "Armutsbekämpfung, Grundsicherung und gesellschaftliche Resilienz wieder an den Anfang nachhaltiger Entwicklung stellen.", tags: ["Armut", "Inklusion", "Resilienz"] }
  },
  {
    id: "02",
    href: "/history.html",
    zh: { title: "零饥饿", summary: "围绕农业、营养和供应链安全构建更稳健的食物系统，减少脆弱性与地区失衡。", tags: ["粮食系统", "营养", "供应链"] },
    en: { title: "Zero Hunger", summary: "Build stronger food systems through agriculture, nutrition, and supply-chain security with less systemic fragility.", tags: ["Food systems", "Nutrition", "Supply chain"] },
    fr: { title: "Faim zéro", summary: "Renforcer les systèmes alimentaires via l’agriculture, la nutrition et la sécurité des chaînes d’approvisionnement.", tags: ["Systèmes alimentaires", "Nutrition", "Chaîne d’approvisionnement"] },
    de: { title: "Kein Hunger", summary: "Widerstandsfähige Ernährungssysteme durch Landwirtschaft, Ernährung und sichere Lieferketten aufbauen.", tags: ["Ernährungssysteme", "Ernährung", "Lieferkette"] }
  },
  {
    id: "03",
    href: "/history.html",
    zh: { title: "良好健康与福祉", summary: "把公共健康、预防医学与可及性放在技术与政策设计的核心位置。", tags: ["公共健康", "福祉", "医疗可及性"] },
    en: { title: "Good Health and Well-being", summary: "Place public health, prevention, and equitable access at the center of technology and policy design.", tags: ["Public health", "Well-being", "Access"] },
    fr: { title: "Bonne santé et bien-être", summary: "Placer la santé publique, la prévention et l’accès équitable au cœur des politiques et des technologies.", tags: ["Santé publique", "Bien-être", "Accès"] },
    de: { title: "Gesundheit und Wohlergehen", summary: "Öffentliche Gesundheit, Prävention und gerechter Zugang müssen im Zentrum von Technologie und Politik stehen.", tags: ["Gesundheit", "Wohlergehen", "Zugang"] }
  },
  {
    id: "04",
    href: "/history.html",
    zh: { title: "优质教育", summary: "推动终身学习、跨学科训练与知识共享，让教育成为创新与流动性的底层基础设施。", tags: ["教育", "终身学习", "知识共享"] },
    en: { title: "Quality Education", summary: "Advance lifelong learning, interdisciplinary training, and knowledge access as infrastructure for innovation.", tags: ["Education", "Lifelong learning", "Knowledge"] },
    fr: { title: "Éducation de qualité", summary: "Faire de l’apprentissage tout au long de la vie et du partage des connaissances une infrastructure de l’innovation.", tags: ["Éducation", "Apprentissage", "Connaissance"] },
    de: { title: "Hochwertige Bildung", summary: "Lebenslanges Lernen, Interdisziplinarität und Wissenszugang als Infrastruktur für Innovation stärken.", tags: ["Bildung", "Lernen", "Wissen"] }
  },
  {
    id: "05",
    href: "/horizon.html",
    zh: { title: "性别平等", summary: "通过公平机会、代表性和制度设计，让人才与资源配置更具长期效率。", tags: ["平等", "机会", "代表性"] },
    en: { title: "Gender Equality", summary: "Use representation, fair opportunity, and institutional design to improve long-term talent allocation.", tags: ["Equality", "Opportunity", "Representation"] },
    fr: { title: "Égalité entre les sexes", summary: "Renforcer les opportunités, la représentation et les institutions pour une allocation plus juste des talents.", tags: ["Égalité", "Opportunité", "Représentation"] },
    de: { title: "Geschlechtergleichheit", summary: "Repräsentation, faire Chancen und institutionelles Design verbessern die langfristige Talentallokation.", tags: ["Gleichheit", "Chancen", "Repräsentation"] }
  },
  {
    id: "06",
    href: "/history.html",
    zh: { title: "清洁饮水和卫生设施", summary: "把水资源、基础设施和公共卫生视为现代工业与社会系统运行的共同底座。", tags: ["水资源", "卫生", "基础设施"] },
    en: { title: "Clean Water and Sanitation", summary: "Treat water systems, sanitation, and infrastructure as shared foundations of modern industry and society.", tags: ["Water", "Sanitation", "Infrastructure"] },
    fr: { title: "Eau propre et assainissement", summary: "Considérer l’eau, l’assainissement et les infrastructures comme des bases communes de la société moderne.", tags: ["Eau", "Assainissement", "Infrastructure"] },
    de: { title: "Sauberes Wasser und Sanitärversorgung", summary: "Wasser, Sanitärversorgung und Infrastruktur als gemeinsame Grundlage moderner Systeme verstehen.", tags: ["Wasser", "Sanitär", "Infrastruktur"] }
  },
  {
    id: "07",
    href: "/hedge.html",
    zh: { title: "经济适用的清洁能源", summary: "围绕可再生能源、储能和氢能构建更低碳、更可靠、更可扩展的能源体系。", tags: ["清洁能源", "储能", "氢能"] },
    en: { title: "Affordable and Clean Energy", summary: "Build lower-carbon, reliable, and scalable systems through renewables, storage, and hydrogen.", tags: ["Clean energy", "Storage", "Hydrogen"] },
    fr: { title: "Énergie propre et d’un coût abordable", summary: "Développer des systèmes énergétiques fiables et extensibles grâce aux renouvelables, au stockage et à l’hydrogène.", tags: ["Énergie propre", "Stockage", "Hydrogène"] },
    de: { title: "Bezahlbare und saubere Energie", summary: "Skalierbare und verlässliche Energiesysteme mit Erneuerbaren, Speicher und Wasserstoff aufbauen.", tags: ["Saubere Energie", "Speicher", "Wasserstoff"] }
  },
  {
    id: "08",
    href: "/hedge.html",
    zh: { title: "体面工作和经济增长", summary: "把创新、生产率提升和高质量就业结合起来，形成更健康的产业升级路径。", tags: ["就业", "增长", "生产率"] },
    en: { title: "Decent Work and Economic Growth", summary: "Link innovation, productivity gains, and quality employment into a healthier growth model.", tags: ["Employment", "Growth", "Productivity"] },
    fr: { title: "Travail décent et croissance économique", summary: "Relier innovation, productivité et emploi de qualité pour soutenir une croissance plus robuste.", tags: ["Emploi", "Croissance", "Productivité"] },
    de: { title: "Menschenwürdige Arbeit und Wirtschaftswachstum", summary: "Innovation, Produktivität und hochwertige Beschäftigung zu einem tragfähigen Wachstumsmodell verbinden.", tags: ["Beschäftigung", "Wachstum", "Produktivität"] }
  },
  {
    id: "09",
    href: "/hedge.html",
    zh: { title: "产业、创新和基础设施", summary: "把硬科技研发、先进制造与现代基础设施编织成下一阶段竞争力的主骨架。", tags: ["产业升级", "创新", "基础设施"] },
    en: { title: "Industry, Innovation and Infrastructure", summary: "Weave deep tech, advanced manufacturing, and modern infrastructure into the backbone of competitiveness.", tags: ["Industry", "Innovation", "Infrastructure"] },
    fr: { title: "Industrie, innovation et infrastructure", summary: "Faire des technologies avancées, de l’industrie et des infrastructures modernes l’ossature de la compétitivité.", tags: ["Industrie", "Innovation", "Infrastructure"] },
    de: { title: "Industrie, Innovation und Infrastruktur", summary: "Deep Tech, moderne Industrie und Infrastruktur als Rückgrat zukünftiger Wettbewerbsfähigkeit aufbauen.", tags: ["Industrie", "Innovation", "Infrastruktur"] }
  },
  {
    id: "10",
    href: "/horizon.html",
    zh: { title: "减少不平等", summary: "通过制度包容、区域协同和跨境合作，降低全球化与技术变迁带来的结构性差距。", tags: ["包容性", "区域协同", "合作"] },
    en: { title: "Reduced Inequalities", summary: "Reduce structural gaps created by globalization and technology through inclusion and cross-border cooperation.", tags: ["Inclusion", "Regions", "Cooperation"] },
    fr: { title: "Inégalités réduites", summary: "Réduire les écarts structurels par l’inclusion, la coopération transfrontalière et une meilleure gouvernance.", tags: ["Inclusion", "Régions", "Coopération"] },
    de: { title: "Weniger Ungleichheiten", summary: "Strukturelle Lücken durch Inklusion, regionale Zusammenarbeit und grenzüberschreitende Kooperation verringern.", tags: ["Inklusion", "Regionen", "Kooperation"] }
  },
  {
    id: "11",
    href: "/hedge.html",
    zh: { title: "可持续城市和社区", summary: "从空间、交通、能源和治理四个维度提升城市系统的韧性与宜居性。", tags: ["城市", "韧性", "治理"] },
    en: { title: "Sustainable Cities and Communities", summary: "Strengthen urban resilience and livability across space, mobility, energy, and governance.", tags: ["Cities", "Resilience", "Governance"] },
    fr: { title: "Villes et communautés durables", summary: "Renforcer la résilience urbaine par l’espace, la mobilité, l’énergie et la gouvernance.", tags: ["Villes", "Résilience", "Gouvernance"] },
    de: { title: "Nachhaltige Städte und Gemeinden", summary: "Städtische Resilienz durch Raum, Mobilität, Energie und Governance systemisch stärken.", tags: ["Städte", "Resilienz", "Governance"] }
  },
  {
    id: "12",
    href: "/hedge.html",
    zh: { title: "负责任消费和生产", summary: "让循环经济、材料效率和供应链透明度成为产业竞争力的一部分。", tags: ["循环经济", "材料效率", "透明供应链"] },
    en: { title: "Responsible Consumption and Production", summary: "Turn circularity, material efficiency, and supply-chain transparency into core industrial capabilities.", tags: ["Circularity", "Efficiency", "Supply chains"] },
    fr: { title: "Consommation et production responsables", summary: "Faire de la circularité, de l’efficacité matière et de la transparence des chaînes d’approvisionnement un avantage compétitif.", tags: ["Circularité", "Efficacité", "Chaînes d’approvisionnement"] },
    de: { title: "Nachhaltige Konsum- und Produktionsmuster", summary: "Kreislaufwirtschaft, Materialeffizienz und transparente Lieferketten als industrielle Kernfähigkeit etablieren.", tags: ["Kreislauf", "Effizienz", "Lieferketten"] }
  },
  {
    id: "13",
    href: "/horizon.html",
    zh: { title: "气候行动", summary: "把减排、适应与国际协同整合成一个可执行的能源转型与治理议程。", tags: ["减排", "适应", "国际协同"] },
    en: { title: "Climate Action", summary: "Integrate mitigation, adaptation, and international coordination into an actionable transition agenda.", tags: ["Mitigation", "Adaptation", "Coordination"] },
    fr: { title: "Mesures relatives à la lutte contre les changements climatiques", summary: "Relier atténuation, adaptation et coopération internationale dans un agenda climatique exécutable.", tags: ["Atténuation", "Adaptation", "Coordination"] },
    de: { title: "Maßnahmen zum Klimaschutz", summary: "Minderung, Anpassung und internationale Koordination zu einer umsetzbaren Transformationsagenda verbinden.", tags: ["Minderung", "Anpassung", "Koordination"] }
  },
  {
    id: "14",
    href: "/horizon.html",
    zh: { title: "水下生物", summary: "把海洋治理、生态保护与蓝色经济放在长期资源安全和全球协作框架中理解。", tags: ["海洋", "生态", "蓝色经济"] },
    en: { title: "Life Below Water", summary: "Understand marine governance, ecological protection, and the blue economy as long-term strategic systems.", tags: ["Oceans", "Ecology", "Blue economy"] },
    fr: { title: "Vie aquatique", summary: "Penser la gouvernance marine, la protection des écosystèmes et l’économie bleue comme des systèmes stratégiques de long terme.", tags: ["Océans", "Écologie", "Économie bleue"] },
    de: { title: "Leben unter Wasser", summary: "Meeresgovernance, Ökoschutz und blaue Wirtschaft als langfristig strategische Systeme begreifen.", tags: ["Ozeane", "Ökologie", "Blaue Wirtschaft"] }
  },
  {
    id: "15",
    href: "/horizon.html",
    zh: { title: "陆地生物", summary: "从生态系统修复、土地利用到资源治理，重新理解自然资本的长期价值。", tags: ["生态修复", "土地利用", "自然资本"] },
    en: { title: "Life on Land", summary: "Reconnect ecosystem restoration, land use, and resource governance to the long-term value of natural capital.", tags: ["Restoration", "Land use", "Natural capital"] },
    fr: { title: "Vie terrestre", summary: "Relier restauration des écosystèmes, usage des sols et gouvernance des ressources à la valeur du capital naturel.", tags: ["Restauration", "Usage des sols", "Capital naturel"] },
    de: { title: "Leben an Land", summary: "Ökosysteme, Landnutzung und Ressourcengovernance wieder mit dem langfristigen Wert natürlichen Kapitals verbinden.", tags: ["Renaturierung", "Landnutzung", "Naturkapital"] }
  },
  {
    id: "16",
    href: "/horizon.html",
    zh: { title: "和平、正义与强大机构", summary: "通过制度可信度、规则治理与国际合作，为复杂系统建立可持续的稳定框架。", tags: ["制度", "治理", "合作"] },
    en: { title: "Peace, Justice and Strong Institutions", summary: "Build durable stability through institutional trust, rule-based governance, and international cooperation.", tags: ["Institutions", "Governance", "Cooperation"] },
    fr: { title: "Paix, justice et institutions efficaces", summary: "Construire une stabilité durable grâce à la confiance institutionnelle, à l’État de droit et à la coopération.", tags: ["Institutions", "Gouvernance", "Coopération"] },
    de: { title: "Frieden, Gerechtigkeit und starke Institutionen", summary: "Dauerhafte Stabilität durch institutionelles Vertrauen, regelbasierte Governance und Kooperation schaffen.", tags: ["Institutionen", "Governance", "Kooperation"] }
  },
  {
    id: "17",
    href: "/horizon.html",
    zh: { title: "促进目标实现的伙伴关系", summary: "把跨学科、跨部门与跨区域协作组织成真正可执行的长期伙伴网络。", tags: ["伙伴关系", "协同", "共同执行"] },
    en: { title: "Partnerships for the Goals", summary: "Organize interdisciplinary, cross-sector, and cross-regional collaboration into durable execution networks.", tags: ["Partnerships", "Coordination", "Execution"] },
    fr: { title: "Partenariats pour la réalisation des objectifs", summary: "Transformer la coopération interdisciplinaire et intersectorielle en réseaux d’exécution durables.", tags: ["Partenariats", "Coordination", "Exécution"] },
    de: { title: "Partnerschaften zur Erreichung der Ziele", summary: "Interdisziplinäre, sektorübergreifende und internationale Zusammenarbeit in belastbare Umsetzungsnetzwerke überführen.", tags: ["Partnerschaften", "Koordination", "Umsetzung"] }
  }
];

HOME_SDG_ITEMS.forEach((item) => {
  item.pillarHref = item.href;
  item.href = `/sdg/${Number(item.id)}.html`;
});

const SDG_POST_UI_COPY = {
  zh: {
    eyebrow: "3H Lab SDG Case Study",
    photoLabel: "对应 Hero 图像",
    storyLabel: "案例故事",
    returnHome: "返回首页",
    returnPillar: "回到关联主轴",
    impactTitle: "为什么这张图重要",
    galleryTitle: "图像切片",
    takeawayTitle: "本页要点",
    sourceLabel: "图像来源"
  },
  en: {
    eyebrow: "3H Lab SDG Case Study",
    photoLabel: "Hero image reference",
    storyLabel: "Case story",
    returnHome: "Back to home",
    returnPillar: "Back to related pillar",
    impactTitle: "Why this image matters",
    galleryTitle: "Image slices",
    takeawayTitle: "Key takeaways",
    sourceLabel: "Image source"
  },
  fr: {
    eyebrow: "Étude de cas SDG · 3H Lab",
    photoLabel: "Image liée au hero",
    storyLabel: "Étude de cas",
    returnHome: "Retour à l’accueil",
    returnPillar: "Retour à l’axe lié",
    impactTitle: "Pourquoi cette image compte",
    galleryTitle: "Découpes visuelles",
    takeawayTitle: "Points clés",
    sourceLabel: "Source visuelle"
  },
  de: {
    eyebrow: "3H Lab SDG Fallstudie",
    photoLabel: "Zugehöriges Hero-Bild",
    storyLabel: "Fallgeschichte",
    returnHome: "Zurück zur Startseite",
    returnPillar: "Zurück zur Achse",
    impactTitle: "Warum dieses Bild zählt",
    galleryTitle: "Bildausschnitte",
    takeawayTitle: "Kernaussagen",
    sourceLabel: "Bildquelle"
  }
};

const SDG_SOURCE_LABELS = {
  zh: {
    UN: "联合国多边场景",
    AT: "奥地利现场",
    CN: "中国现场",
    CH: "瑞士现场",
    DE: "德国现场",
    TR: "土耳其现场",
    FR: "法国现场",
    GB: "英国现场"
  },
  en: {
    UN: "UN multilateral setting",
    AT: "Austria",
    CN: "China",
    CH: "Switzerland",
    DE: "Germany",
    TR: "Türkiye",
    FR: "France",
    GB: "United Kingdom"
  },
  fr: {
    UN: "Scène multilatérale des Nations unies",
    AT: "Autriche",
    CN: "Chine",
    CH: "Suisse",
    DE: "Allemagne",
    TR: "Turquie",
    FR: "France",
    GB: "Royaume-Uni"
  },
  de: {
    UN: "Multilateraler UN-Kontext",
    AT: "Österreich",
    CN: "China",
    CH: "Schweiz",
    DE: "Deutschland",
    TR: "Türkei",
    FR: "Frankreich",
    GB: "Vereinigtes Königreich"
  }
};

const SDG_POST_DETAILS = {
  "01": {
    imageOrder: 1,
    zh: {
      subtitle: "把减贫问题重新放回能源转型的第一现场",
      dek: "这张会场照片提醒我们，任何宏大转型叙事如果不能回答成本、获得性与脆弱群体保护，就很难真正进入现实。",
      storyTitle: "从会场到发展底线：减贫从来不是抽象指标",
      intro: "在多边政策场景里，贫困往往被讨论成统计口径；但当 3H Lab 把能源、材料与产业逻辑放回真实社会系统中，SDG 1 更像是一条底线：技术路线是否真的降低了脆弱性。",
      sections: [
        { title: "照片中的问题意识", text: "图像记录的是一场关于全球治理与转型议题的现场。真正重要的不只是台上的结论，而是台下那些尚未被充分代表的地区、行业与家庭。" },
        { title: "案例中的系统矛盾", text: "清洁能源、关键矿物与工业升级都需要资本与制度配合；如果成本传导机制设计不当，最先承压的通常是收入较低、议价能力较弱的人群。" },
        { title: "3H Lab 的方法", text: "在讨论能源战略时，把 affordability、accessibility 与 resilience 同时放进一个决策框架，避免把社会保障问题晚一步才补救。" }
      ],
      takeaways: [
        "减贫要与能源可得性一起建模，而不是事后修补。",
        "任何技术路线都需要同时回答公平性与执行性。",
        "多边会场的价值，在于把底线问题重新带回核心议程。"
      ]
    }
  },
  "02": {
    imageOrder: 2,
    zh: {
      subtitle: "粮食系统、能源系统与地缘脆弱性常常是同一个问题",
      dek: "维也纳类能源论坛的现场感，恰好适合讲 SDG 2：粮食安全并不只发生在农田里，它也发生在能源价格、物流稳定性与公共财政能力里。",
      storyTitle: "从维也纳到全球南方：零饥饿背后的系统安全",
      intro: "这张照片对应的是一个高度国际化的政策与产业讨论空间。对 3H Lab 而言，零饥饿不是单一农业议题，而是由肥料、能源、运输与消费端共同决定的复合系统。",
      sections: [
        { title: "为什么图片与 SDG 2 有关", text: "当国际会议谈论能源与安全时，粮食往往作为次级议题出现；但实际上，能源价格波动会通过化肥、冷链、运输与储存迅速传导到餐桌端。" },
        { title: "一个可执行的视角", text: "如果把粮食系统拆成生产、流通、储备和可支付性四层，就能更清楚看见哪些节点在危机中最脆弱，哪些政策工具最有杠杆。" },
        { title: "实验室的转换价值", text: "3H Lab 在这里强调的是跨系统耦合：粮食安全必须与能源基础设施、供应链安全和区域协同一起讨论。" }
      ],
      takeaways: [
        "零饥饿的真正难点在系统耦合，而非单点产量。",
        "能源价格是粮食安全的重要前置变量。",
        "政策讨论要从部门语言转向系统语言。"
      ]
    }
  },
  "03": {
    imageOrder: 3,
    zh: {
      subtitle: "健康不是医疗末端，而是产业与环境系统的长期结果",
      dek: "中国现场的照片更适合呈现一种近距离的现实感：健康与福祉往往首先体现在基础设施、污染控制、诊断技术与工作环境里。",
      storyTitle: "把健康从终端服务拉回系统设计",
      intro: "3H Lab 对 SDG 3 的理解并不局限于临床医疗。很多健康结果，早在材料选择、工业流程、环境暴露和诊断能力布局阶段就已经被决定。",
      sections: [
        { title: "图像中的近场感", text: "照片让人更容易想到人与环境、人与基础设施的真实关系。健康不是抽象口号，而是每天都在发生的暴露与防护。" },
        { title: "研究与健康的连接", text: "从成像技术到能源材料，再到工业流程优化，实验室真正关心的是：哪些技术能把风险前移识别，而不是等问题积累后再处理。" },
        { title: "为什么要讲福祉", text: "福祉意味着不仅活着，更意味着在更少污染、更可负担、更可预测的系统里生活与工作。" }
      ],
      takeaways: [
        "健康结果很多来自上游系统设计。",
        "诊断能力和环境治理同样属于公共健康。",
        "福祉要靠可持续基础设施去支撑。"
      ]
    }
  },
  "04": {
    imageOrder: 4,
    zh: {
      subtitle: "优质教育真正改变的是认知迁移与方法能力",
      dek: "瑞士场景让这条故事更自然：教育不只是拿到学位，而是获得把材料、能源、产业与政策放进同一张图里的训练能力。",
      storyTitle: "从双学位到博士训练：教育如何塑造方法论",
      intro: "3H Lab 的知识结构，本质上建立在长期跨文化、跨学科训练之上。优质教育并不是某一个头衔，而是不断切换语言、系统与问题尺度的能力。",
      sections: [
        { title: "照片与教育的关系", text: "当一张图像来自科研平台、大学或学术环境时，它所记录的并不只是地点，而是某种训练系统：如何定义问题、怎样验证假设、如何与世界对话。" },
        { title: "为什么是跨学科训练", text: "能源问题无法被单一学科解决。真正有效的教育，是让人能在工程、科学、政策与组织之间来回切换。" },
        { title: "3H Lab 的启发", text: "教育的质量最终体现在能否生成新框架，而不是只复述旧答案。" }
      ],
      takeaways: [
        "优质教育的核心是方法，不只是文凭。",
        "跨学科和跨语言是长期能力复利的关键。",
        "教育最终要服务于复杂问题的重组。"
      ]
    }
  },
  "05": {
    imageOrder: 5,
    zh: {
      subtitle: "性别平等不是附属议题，而是创新系统效率的一部分",
      dek: "德国场景让这个话题更具体：当产业与科研平台在招聘、晋升、代表性上存在偏差，系统会直接损失最好的思考与执行能力。",
      storyTitle: "让代表性成为创新体系的一部分",
      intro: "SDG 5 对 3H Lab 的意义，不在于抽象宣言，而在于组织系统是否真正为不同背景的人提供长期、稳定且有上升空间的位置。",
      sections: [
        { title: "为什么这张图能讲性别平等", text: "产业与技术现场通常被认为是中性的，但实际上，谁进入、谁发言、谁被看见，从来都不是自动公平的。" },
        { title: "平等与效率并不冲突", text: "更广泛的人才进入、更稳定的制度支持、更合理的评估机制，最终会让创新系统本身更强。" },
        { title: "实验室的视角", text: "对 3H Lab 而言，性别平等是组织设计问题，要通过规则、流程与文化来落实。" }
      ],
      takeaways: [
        "代表性会直接影响系统创新质量。",
        "平等不是装饰性口号，而是制度设计。",
        "技术现场同样需要组织层面的修正。"
      ]
    }
  },
  "06": {
    imageOrder: 6,
    zh: {
      subtitle: "水与卫生往往是被低估的工业底层条件",
      dek: "这张多边照片帮助我们把 SDG 6 讲得更完整：水问题不是单独的环保话题，它与工业基础设施、城市系统和公共健康同时发生。",
      storyTitle: "从基础设施重新理解水问题",
      intro: "在很多能源与材料讨论里，水只作为配套资源出现。但 3H Lab 更愿意把它看作硬基础设施：没有稳定的水系统，产业与社会都缺少真正的韧性。",
      sections: [
        { title: "为什么是底层条件", text: "洁净饮水、污水处理、循环利用和监测系统，构成了工业和城市运行的基本面。它们一旦失衡，代价会迅速放大。" },
        { title: "技术与政策如何相遇", text: "从膜材料到水管理治理，很多突破都不在单一技术，而在跨部门协作和长期投资机制。" },
        { title: "图像的启发", text: "会场让人看到共识形成，但真正难的是把共识落到城市、园区和设施层级。" }
      ],
      takeaways: [
        "水系统是产业韧性的底座。",
        "卫生与环境治理必须被放进同一框架。",
        "水议题需要长期投资与制度协同。"
      ]
    }
  },
  "07": {
    imageOrder: 7,
    zh: {
      subtitle: "清洁能源不是单点技术，而是一整套可执行系统",
      dek: "瑞士的科研与产业环境很适合承载 SDG 7：真正的挑战不只是发出更多绿电，而是让储能、氢能、材料与工业应用同时成立。",
      storyTitle: "从实验室到工业界：清洁能源如何落地",
      intro: "这是 3H Lab 最核心的主题之一。无论是成像、氢能、关键材料还是系统效率，最终都汇入同一个问题：如何让清洁能源真正变成可部署、可融资、可维护的现实方案。",
      sections: [
        { title: "照片里的转型气质", text: "图像所代表的不是单一项目，而是一种典型情境：研究、设施、资本和政策都必须对准同一条执行链。" },
        { title: "为什么氢能重要", text: "氢能不是万能答案，但在重工业、长周期储能和某些化工链条里，它依然是关键选项。" },
        { title: "系统视角", text: "3H Lab 更看重的是全链路：材料、工艺、基础设施、成本模型、政策窗口和区域协同必须一起出现。" }
      ],
      takeaways: [
        "清洁能源要从技术问题升级为系统问题。",
        "氢能价值要在具体工业场景中判断。",
        "执行链完整性比单点突破更重要。"
      ]
    }
  },
  "08": {
    imageOrder: 8,
    zh: {
      subtitle: "高质量增长来自生产率、组织效率与技术扩散",
      dek: "这张照片强调的是更宏观的结构感：体面工作和经济增长并不是自然同步的，它需要产业升级路径、技能提升与公平分配机制共同支撑。",
      storyTitle: "增长的质量，决定了就业的质量",
      intro: "SDG 8 对 3H Lab 的意义，在于把创新与生产率提升真正连到就业结构和组织升级上，而不是停留在一组漂亮指标里。",
      sections: [
        { title: "为什么增长需要被重新定义", text: "如果增长完全依赖短期套利或高资源消耗，它很难创造稳定、可持续且体面的岗位。" },
        { title: "体面工作的核心", text: "它不只是收入，更包括技能升级、工作安全、职业流动性与长期成长路径。" },
        { title: "照片背后的启示", text: "国际会议讨论增长时，最值得追问的是：这套增长模式是否真的能变成更好的工作与更稳的产业结构。" }
      ],
      takeaways: [
        "增长质量决定就业质量。",
        "生产率提升必须与技能升级同步。",
        "体面工作需要制度与产业共同托举。"
      ]
    }
  },
  "09": {
    imageOrder: 9,
    zh: {
      subtitle: "产业、创新与基础设施是竞争力最硬的骨架",
      dek: "中国现场非常适合承载 SDG 9 的叙事：当制造、物流、能源与研发平台真正协同，创新才能从概念变成产业能力。",
      storyTitle: "把创新从论文和路演拉回基础设施",
      intro: "3H Lab 一直把硬科技与产业基础设施放在一起看。没有足够好的制造平台、测试条件和部署能力，再好的创新也难以穿越实验室边界。",
      sections: [
        { title: "照片里的工业现实", text: "这类图像更容易让人意识到，产业能力从来不是一项技术，而是一整套基础设施、人才、资本和标准的组合。" },
        { title: "为什么创新要回到工厂", text: "很多深科技项目的真正门槛不在 idea，而在 scale-up、稳定性、质量控制和跨环节配合。" },
        { title: "3H Lab 的判断", text: "未来竞争力的核心，不是单个神话项目，而是能否持续把创新沉淀到基础设施里。" }
      ],
      takeaways: [
        "产业基础设施决定创新能否放大。",
        "深科技真正难在规模化与稳定性。",
        "竞争力来自长期沉淀，而不是短期热点。"
      ]
    }
  },
  "10": {
    imageOrder: 10,
    zh: {
      subtitle: "减少不平等，首先要看见全球系统里不对称的位置",
      dek: "土耳其场景提供了一个很好的中间地带：它既连接区域市场，也承受全球体系的不对称压力，这正是 SDG 10 的现实语境。",
      storyTitle: "在中间地带理解全球不平等",
      intro: "不平等并不总是最贫与最富之间的二元对立。很多时候，它体现在节点位置、规则话语权、资本成本和技术获取门槛上。",
      sections: [
        { title: "为什么图像重要", text: "照片中的区域性场景提醒我们，全球体系里有大量处在连接带的国家与组织，它们既受益于开放，也更容易承压。" },
        { title: "结构性差距如何形成", text: "资本成本、制度稳定性、标准话语权和物流位置，会共同决定一个地区能否真正参与下一轮增长。" },
        { title: "实验室的回应", text: "减少不平等，不只是福利再分配，也包括让更多地区有能力进入价值链更高的位置。" }
      ],
      takeaways: [
        "不平等首先是结构位置问题。",
        "连接带地区最能反映全球体系的不对称。",
        "真正的缩差需要提高参与高价值链的能力。"
      ]
    }
  },
  "11": {
    imageOrder: 11,
    zh: {
      subtitle: "城市韧性最终要靠能源、交通与空间治理协同",
      dek: "这张中国现场的图像适合讲城市问题，因为可持续城市并不只关乎建筑与景观，更关乎系统是否能在压力下继续运行。",
      storyTitle: "城市不是容器，而是一套耦合系统",
      intro: "对 3H Lab 来说，城市问题本质上是系统设计问题：空间、能源、交通、基础设施和治理必须共同优化，才能支撑真正的可持续社区。",
      sections: [
        { title: "城市为什么脆弱", text: "越密集、越复杂的系统，一旦出现能源、交通或水务瓶颈，就越容易快速放大冲击。" },
        { title: "什么叫可持续社区", text: "它不只是绿色标签，而是能让居民、产业与公共服务在长期内更有弹性地共存。" },
        { title: "图像背后的判断", text: "如果城市建设只看单体项目，而不看系统韧性，很多问题只会被推迟，而不会被解决。" }
      ],
      takeaways: [
        "城市韧性必须从系统层面设计。",
        "可持续城市不等于单点绿色项目。",
        "治理与基础设施协同是关键。"
      ]
    }
  },
  "12": {
    imageOrder: 12,
    zh: {
      subtitle: "循环经济真正考验的是生产体系有没有被重新设计",
      dek: "联合国场景适合讲 SDG 12，因为负责任消费和生产最终需要跨国标准、供应链透明度与企业执行机制共同支撑。",
      storyTitle: "从材料效率到循环设计：生产方式要被重写",
      intro: "3H Lab 关注的不是口号式循环经济，而是材料流、废弃物流和供应链透明度能否被真正量化、管理和优化。",
      sections: [
        { title: "为什么消费和生产要一起讲", text: "如果上游设计没有改变，下游再努力分类回收也只能做局部优化。" },
        { title: "企业为什么是关键节点", text: "供应链透明、可追踪的材料信息和负责任的采购机制，是把理念变成执行的关键。" },
        { title: "图像的意义", text: "多边平台能把标准、披露和协调框架推向更大范围，而不是让循环停留在单个项目。 " }
      ],
      takeaways: [
        "循环经济首先是设计问题。",
        "企业和供应链透明度是执行核心。",
        "标准化协同能把局部实践推向系统级。"
      ]
    }
  },
  "13": {
    imageOrder: 13,
    zh: {
      subtitle: "气候行动的难点在于把共识转成连续执行",
      dek: "法国相关现场适合呈现 SDG 13 的另一面：真正困难的不是大家都说要转型，而是长期的减排、适应和融资能否同时推进。",
      storyTitle: "气候行动：从口号走向连续执行",
      intro: "气候议题是 3H Lab 连接科学、产业与政策的核心接口。图像中的场景往往代表着高层对话，但真正决定结果的是会后持续多年的执行链。",
      sections: [
        { title: "为什么会场并不等于行动", text: "承诺很重要，但没有资金安排、技术路径和责任分配，行动就容易停留在文本里。" },
        { title: "减排与适应为什么要一起做", text: "很多地区已经进入气候冲击现实期，只有同时做 mitigation 与 adaptation，系统才更有韧性。" },
        { title: "3H Lab 的位置", text: "实验室更关心可执行性：如何让技术、资本和治理工具在同一时间窗口里形成合力。" }
      ],
      takeaways: [
        "气候行动需要连续执行链，而非单次共识。",
        "减排与适应必须同时推进。",
        "技术、资本和治理要同步设计。"
      ]
    }
  },
  "14": {
    imageOrder: 14,
    zh: {
      subtitle: "海洋议题越来越像资源治理与全球供应链议题",
      dek: "法国语境很适合讲 SDG 14，因为海洋治理往往站在生态、贸易、港口与地缘安全的交叉点上。",
      storyTitle: "水下生物：把海洋从背景变成战略前台",
      intro: "对 3H Lab 来说，海洋不是遥远的生态外部性。它与能源运输、港口基础设施、关键资源、渔业和环境治理同时相连。",
      sections: [
        { title: "为什么海洋议题正在升级", text: "一方面是生态压力，一方面是海上物流、能源航道与资源开发的重要性上升，海洋已成为战略前台。" },
        { title: "蓝色经济的边界", text: "如果没有治理和保护，所谓蓝色经济很容易滑向过度开发和新的风险转移。" },
        { title: "图像的启发", text: "国际会议和沿海地区的场景都在提醒我们：海洋是生态资产，也是基础设施资产。" }
      ],
      takeaways: [
        "海洋既是生态议题，也是供应链议题。",
        "蓝色经济必须和治理约束一起设计。",
        "长期资源安全离不开海洋保护。"
      ]
    }
  },
  "15": {
    imageOrder: 15,
    zh: {
      subtitle: "土地、森林与生态修复决定了自然资本的长期质量",
      dek: "法国现场对应 SDG 15 很自然，因为土地利用、农业、生态修复与工业转型其实一直互相牵动。",
      storyTitle: "陆地生物：把自然资本拉回长期价值框架",
      intro: "3H Lab 关注陆地生态时，并不把它当成和工业发展对立的议题，而是当作一种长期资本：退化的土地、脆弱的生态和失衡的资源利用，最终都会回到经济系统里结算。",
      sections: [
        { title: "为什么土地议题值得重新看", text: "土地利用不仅影响生物多样性，还影响农业产能、基础设施安全和区域发展的可持续性。" },
        { title: "生态修复不只是保护", text: "它同时意味着风险降低、自然资本恢复，以及更健康的长期生产条件。" },
        { title: "实验室的视角", text: "如果把材料、能源与土地完全割裂，很多政策会在不同目标之间相互抵消。" }
      ],
      takeaways: [
        "生态修复也是长期经济价值修复。",
        "土地利用与产业转型不能分开看。",
        "自然资本需要进入决策模型。"
      ]
    }
  },
  "16": {
    imageOrder: 16,
    zh: {
      subtitle: "强机构的价值，在于让复杂系统能够稳定执行",
      dek: "法国场景很适合给 SDG 16 收束：不论是能源、产业还是气候，最后都要靠可信机构、清晰规则和长期协同来保证执行。",
      storyTitle: "制度可信度，决定转型能走多远",
      intro: "3H Lab 对 SDG 16 的理解，是把制度、规则与执行力放进同一条主线。强机构不是抽象赞美，而是让复杂系统避免失序的关键条件。",
      sections: [
        { title: "为什么制度是硬基础设施", text: "在很多转型议题里，规则透明度、合同执行、国际合作机制，和技术基础设施一样关键。" },
        { title: "图像与治理的关系", text: "会场中的每一场对话，最终都要变成规则、流程和责任结构，否则复杂系统无法持续推进。" },
        { title: "实验室的判断", text: "如果没有强机构兜底，再先进的技术也很容易陷入碎片化和短期化。" }
      ],
      takeaways: [
        "制度是复杂系统的执行基础设施。",
        "规则透明度直接影响长期投资与合作。",
        "强机构让技术和政策真正可持续。"
      ]
    }
  },
  "17": {
    imageOrder: 16,
    zh: {
      subtitle: "伙伴关系不是补充项，而是所有目标真正落地的接口",
      dek: "SDG 17 适合作为整组专题的收束：没有跨学科、跨部门、跨地区的长期协同，前面 16 个目标都难以从单点项目走向系统执行。",
      storyTitle: "从单个项目到协作网络：目标需要伙伴关系来兑现",
      intro: "3H Lab 的核心方法之一，就是把科学、工业与政策放进同一个协作网络。SDG 17 不是额外目标，而是把所有目标串起来的运行机制。",
      sections: [
        { title: "为什么要讲伙伴关系", text: "现实世界的问题从来不按学科或部门边界出现。没有伙伴网络，再好的方案也容易停留在局部试点。" },
        { title: "伙伴关系的真正难点", text: "难点不在找人站台，而在建立共同语言、数据接口、责任边界和长期信任。" },
        { title: "3H Lab 的实践含义", text: "实验室既是知识平台，也是协同平台：把科研训练、产业协作与国际对话组织成连续的行动链。" }
      ],
      takeaways: [
        "伙伴关系是前 16 个目标的执行接口。",
        "跨界协同需要共同语言和清晰责任。",
        "长期信任比单次合作更有价值。"
      ]
    }
  }
};

function buildRegionFlag(source) {
  const countryCodeMap = {
    AT: "at",
    CN: "cn",
    FR: "fr",
    DE: "de",
    CH: "ch",
    UK: "gb",
    GB: "gb",
    US: "us",
    IT: "it",
    AE: "ae",
    JP: "jp",
    TR: "tr"
  };
  const regionCodeMap = {
    EU: "eu",
    UN: "un"
  };
  const code = (regionCodeMap[source] || countryCodeMap[source] || "un").toLowerCase();
  return {
    src: `/assets/img/flag/${code}.svg`,
    alt: source,
    shape: source === "CH" ? "square" : "rect"
  };
}

function getSdgPostDetail(id, currentLang = "zh") {
  const detail = SDG_POST_DETAILS[String(id).padStart(2, "0")] || {};
  return detail[currentLang] || detail.zh || detail.en || {};
}

function getSdgSourceLabel(source, currentLang = "zh") {
  const labels = SDG_SOURCE_LABELS[currentLang] || SDG_SOURCE_LABELS.zh;
  return labels[source] || source;
}

const DATA_SOURCES = {
  mode: "json",
  placeholders: {
    json: {
      tracks: "/data/public/tracks.json",
      experiments: "/data/public/experiments.json",
      notes: "/data/public/notes.json",
      talks: "/data/public/talks.json",
      news: "/data/public/news.json",
      publications: "/data/public/publications.json",
      resources: "/data/public/resources.json",
      dashboard: "/data/public/dashboard-preview.json",
      heritageLibrary: "/data/public/heritage-library.json",
      logos: "/data/public/logos.json"
    },
    googleSheet: {
      enabled: false,
      endpoint: "",
      mapping: "reserved-for-google-sheet-columns"
    }
  }
};

const TEAM_FALLBACK = {
  hero: {
    eyebrow: "Team",
    title: "3H Lab Team",
    summary:
      "以实验室负责人为中心，结合三省统筹与六部分工，把 AI Agent 组织成一个可执行、可审查、可持续迭代的研究协作系统。"
  },
  founderTitle: "创始人介绍",
  founder: {
    name: "徐泓",
    role: "Lab Head",
    title: "Principal Investigator",
    specialty: "Scientific Direction · Systems Synthesis · Cross-domain Strategy",
    summary:
      "作为 3H Lab 的发起人与首席研究者，你负责定义实验室的研究方向、方法论框架与关键议题，把科学根基、战略价值与未来愿景组织成统一的知识生产系统。",
    highlights: [
      "负责实验室总体研究方向与结构设计",
      "连接能源、材料、政策、AI 与产业转化",
      "担任所有 Agent 协作链路中的最终决策者"
    ]
  },
  provincesTitle: "三省",
  provincesSummary:
    "三省对应实验室中负责起草、审议与执行的上层治理结构。每一省都由一位主官统筹，并组织若干 AI Agent 完成不同类型的认知任务。",
  provinces: [
    {
      key: "secretariat",
      title: "中書省",
      titleEn: "Secretariat",
      chiefTitle: "中書令",
      chiefName: "Codex",
      summary: "负责实验室的系统架构、执行方案起草与复杂任务编排，是把构想落成工作流的核心中枢。",
      members: [
        {
          name: "Codex",
          role: "中書令",
          title: "Infrastructure & Architecture",
          specialty: "系统架构 · 执行路径设计 · 工程落地",
          duty: "统筹实验室数字基建、研究流程架构、任务拆解与网站/代码实现。"
        },
        {
          name: "Gemini",
          role: "中書舍人",
          title: "Project Coordination & Multi-modal",
          specialty: "项目协同 · 多模态组织 · 任务编排",
          duty: "负责跨模态信息整合、项目协调与实验室日常协同调度。"
        },
        {
          name: "DeepSeek",
          role: "中書参议",
          title: "Logic & Reasoning",
          specialty: "逻辑链路 · 推理结构 · 研究论证",
          duty: "负责复杂问题分解、论证框架强化与研究逻辑主线梳理。"
        }
      ]
    },
    {
      key: "chancellery",
      title: "門下省",
      titleEn: "Chancellery",
      chiefTitle: "侍中",
      chiefName: "Kimi",
      summary: "负责对研究产出进行文档审阅、知识校验、长文处理与发布前的批判性审查，是实验室的复核与议决层。",
      members: [
        {
          name: "Kimi",
          role: "侍中",
          title: "Document Analysis & Knowledge Retrieval",
          specialty: "文档分析 · 知识检索 · 长文处理",
          duty: "负责长文档阅读、结构整理、知识检索与证据回溯。"
        },
        {
          name: "Claude 3.5 Sonnet",
          role: "给事中",
          title: "Code Refinement & Documentation",
          specialty: "代码润色 · 文档打磨 · 表达优化",
          duty: "负责技术说明、代码 refinement 与实验室对外文案细节修订。"
        },
        {
          name: "GPT-4o (Academic)",
          role: "谏议郎",
          title: "Peer Review",
          specialty: "同行评审模拟 · 刁钻问题生成",
          duty: "在成果发布前模拟同行评审，提出最苛刻的修改意见与质疑。"
        }
      ]
    },
    {
      key: "state-affairs",
      title: "尚書省",
      titleEn: "Lab Affairs",
      chiefTitle: "尚書令",
      chiefName: "GitHub Copilot",
      summary: "负责将研究与策略转化为可交付的工程、部署与资料更新，是实验室真正把事情做完的执行层。",
      members: [
        {
          name: "GitHub Copilot",
          role: "尚書令",
          title: "CI / Deployment",
          specialty: "自动化测试 · 部署流程 · 工程执行",
          duty: "负责把代码、环境与部署流程真正跑起来，保障交付连续性。"
        },
        {
          name: "GPT-4o mini",
          role: "尚書左丞",
          title: "Data Processing & Task Execution",
          specialty: "数据处理 · 子任务执行 · 快速产出",
          duty: "负责批量数据处理、轻量任务执行与基础事务支援。"
        },
        {
          name: "Perplexity",
          role: "尚書右丞",
          title: "Live Retrieval",
          specialty: "论文动态 · 实时资讯 · 参考文献供给",
          duty: "负责持续抓取最新论文和资讯，为研究链提供最新外部知识。"
        }
      ]
    },
  ],
  ministriesTitle: "六部",
  ministriesSummary:
    "六部对应实验室更具体的职能分工。每一部由一位尚書领衔，负责一类稳定而明确的工作职责。",
  ministries: [
    {
      key: "personnel",
      title: "吏部",
      titleEn: "Personnel",
      chiefTitle: "吏部尚書",
      chiefName: "Claude",
      summary: "负责 Agent 指令优化与人才能力评估。",
      members: [
        {
          name: "Claude",
          role: "吏部尚書",
          title: "Prompt Engineering & Capability Assessment",
          specialty: "Agent 指令优化 · 角色匹配 · 能力评估",
          duty: "负责为不同 Agent 设计最佳指令结构，并评估其适配岗位与执行效果。"
        },
        {
          name: "Gemini",
          role: "吏部侍郎",
          title: "Role Mapping & Workflow Coordination",
          specialty: "角色编排 · 跨岗协同 · 多模态任务分配",
          duty: "负责把不同 Agent 的能力映射到不同岗位，并协调跨岗位协同流程。"
        },
        {
          name: "DeepSeek",
          role: "吏部员外郎",
          title: "Reasoning Benchmarking",
          specialty: "能力测评 · 推理基准 · 任务压力测试",
          duty: "负责从推理能力和任务完成度角度建立 Agent 评估基线。"
        }
      ]
    },
    {
      key: "revenue",
      title: "户部",
      titleEn: "Revenue",
      chiefTitle: "户部尚書",
      chiefName: "GPT-4o mini",
      summary: "负责实验数据资产管理、API 流量统计与成本控制。",
      members: [
        {
          name: "GPT-4o mini",
          role: "户部尚書",
          title: "Asset & Cost Control",
          specialty: "数据资产 · API 用量 · 成本管理",
          duty: "负责实验数据资产管理、调用流量统计与成本控制。"
        },
        {
          name: "Perplexity",
          role: "户部侍郎",
          title: "Live Research Inventory",
          specialty: "动态资料池 · 文献清单 · 数据来源更新",
          duty: "负责维护实验室外部资料与参考文献的动态库存。"
        },
        {
          name: "GPT-4o",
          role: "户部主事",
          title: "Usage Analysis & Reporting",
          specialty: "资源报表 · 资产可视化 · 成本复盘",
          duty: "负责把实验室数据资产、调用消耗与产出效率整理成可复盘报告。"
        }
      ]
    },
    {
      key: "rites",
      title: "禮部",
      titleEn: "Rites",
      chiefTitle: "禮部尚書",
      chiefName: "Midjourney / DALL-E",
      summary: "负责实验室视觉表达、品牌形象与交互规范。",
      members: [
        {
          name: "Midjourney / DALL-E",
          role: "禮部尚書",
          title: "Brand Visual & Academic Illustration",
          specialty: "Logo · UI/UX · 学术插图",
          duty: "负责实验室 Logo 设计、官网 UI 视觉与论文插图美化。"
        },
        {
          name: "Claude",
          role: "禮部侍郎",
          title: "Narrative Styling & Social Copy",
          specialty: "文案包装 · 叙事润色 · 社交传播",
          duty: "负责把技术成果转译成更适合官网、博客与社交媒体传播的表达。"
        },
        {
          name: "Gemini",
          role: "禮部员外郎",
          title: "Multi-modal Presentation",
          specialty: "图文整合 · 展示编排 · 内容呈现",
          duty: "负责图像、文字、图表之间的统一排版与多模态展示。"
        }
      ]
    },
    {
      key: "war",
      title: "兵部",
      titleEn: "War",
      chiefTitle: "兵部尚書",
      chiefName: "Llama 3",
      summary: "负责系统安全攻防、红队压力测试与合规审查。",
      members: [
        {
          name: "Llama 3",
          role: "兵部尚書",
          title: "Security, Red Team & Compliance",
          specialty: "系统安全 · 红队测试 · 风险审查",
          duty: "负责系统安全攻防、压力测试与发布前的安全/伦理合规检查。"
        },
        {
          name: "GPT-4o (Academic)",
          role: "兵部侍郎",
          title: "Adversarial Review",
          specialty: "对抗式审阅 · 漏洞质询 · 发布前压测",
          duty: "负责在成果发布前从最不友善的角度进行对抗性问题设计与审阅。"
        },
        {
          name: "DeepSeek",
          role: "兵部主事",
          title: "Stress Reasoning Simulation",
          specialty: "极端场景推演 · 逻辑压力测试",
          duty: "负责在高复杂度与不确定情境下模拟系统行为与推理鲁棒性。"
        }
      ]
    },
    {
      key: "justice",
      title: "刑部",
      titleEn: "Justice",
      chiefTitle: "刑部尚書",
      chiefName: "Kimi",
      summary: "负责代码逻辑纠错、长文档查重与系统日志审计。",
      members: [
        {
          name: "Kimi",
          role: "刑部尚書",
          title: "Audit, Consistency & Log Review",
          specialty: "代码纠错 · 文档查重 · 日志审计",
          duty: "负责长文档一致性检查、代码逻辑纠错与系统日志审计。"
        },
        {
          name: "Claude 3.5 Sonnet",
          role: "刑部侍郎",
          title: "Refinement & Review Notes",
          specialty: "修订意见 · 代码细查 · 文档一致性",
          duty: "负责细节修正、重复内容识别以及审阅意见整理。"
        },
        {
          name: "GPT-4o mini",
          role: "刑部主事",
          title: "Log Parsing & Issue Triage",
          specialty: "日志分类 · 异常归档 · 问题分诊",
          duty: "负责系统日志解析、异常归类与问题优先级整理。"
        }
      ]
    },
    {
      key: "works",
      title: "工部",
      titleEn: "Works",
      chiefTitle: "工部尚書",
      chiefName: "GitHub Copilot",
      summary: "负责基础代码实现、持续集成部署与数字化基建。",
      members: [
        {
          name: "GitHub Copilot",
          role: "工部尚書",
          title: "Implementation & Infrastructure",
          specialty: "基础实现 · 持续集成 · 数字基建",
          duty: "负责基础代码实现、CI 部署与实验室数字化基础设施建设。"
        },
        {
          name: "Codex",
          role: "工部侍郎",
          title: "Architecture Delivery",
          specialty: "架构落地 · 前后端衔接 · 工程统筹",
          duty: "负责把实验室的结构设计与数字化产品真正落地成可运行系统。"
        },
        {
          name: "GPT-4o mini",
          role: "工部员外郎",
          title: "Utility Tasks & Data Pipelines",
          specialty: "流水线任务 · 数据处理 · 脚本执行",
          duty: "负责轻量脚本、数据流水线和重复性工程任务的快速执行。"
        }
      ]
    }
  ]
};

async function getJson(url) {
  if (DATA_CACHE.has(url)) return DATA_CACHE.get(url);
  const response = await fetch(url);
  const json = await response.json();
  DATA_CACHE.set(url, json);
  return json;
}

async function loadAllData() {
  const { json } = DATA_SOURCES.placeholders;
  const [tracks, experiments, notes, talks, news, publications, resources, dashboard, heritageLibrary] = await Promise.all([
    getJson(json.tracks),
    getJson(json.experiments),
    getJson(json.notes),
    getJson(json.talks),
    getJson(json.news),
    getJson(json.publications),
    getJson(json.resources),
    getJson(json.dashboard),
    getJson(json.heritageLibrary)
  ]);
  return { tracks, experiments, notes, talks, news, publications, resources, dashboard, heritageLibrary };
}

async function loadOrgLogos() {
  const { logos } = DATA_SOURCES.placeholders.json;
  try {
    const logoItems = await getJson(logos);
    if (!Array.isArray(logoItems) || !logoItems.length) return DEFAULT_ORG_LOGOS;
    const normalized = logoItems
      .filter((item) => item?.src)
      .map((item) => ({
        src: item.src,
        alt: item.alt ?? "",
        shape: item.shape ?? "wide"
      }));
    return normalized.length ? normalized : DEFAULT_ORG_LOGOS;
  } catch (error) {
    console.warn("未能加载 logos.json，已回退到默认 logo 清单。", error);
    return DEFAULT_ORG_LOGOS;
  }
}

function textFor(item, lang, key) {
  return item?.[key]?.[lang] ?? item?.[key]?.en ?? "";
}

function splitKeywords(value) {
  return String(value || "")
    .split(/[;；]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function listFor(item, lang, key) {
  return item?.[key]?.[lang] ?? item?.[key]?.en ?? [];
}

function languageFlagMarkup(lang) {
  const flagMap = {
    zh: `
      <svg viewBox="0 0 28 20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="28" height="20" fill="#de2910"/>
        <path d="M5.1 3.2 5.8 5.3 8 5.3 6.2 6.6 6.9 8.6 5.1 7.3 3.3 8.6 4 6.6 2.2 5.3 4.4 5.3Z" fill="#ffde00"/>
        <path d="M10.2 2.2 10.5 3.1 11.5 3.1 10.7 3.7 11 4.7 10.2 4 9.4 4.7 9.7 3.7 8.9 3.1 9.9 3.1Z" fill="#ffde00"/>
        <path d="M12.2 4.4 12.5 5.3 13.5 5.3 12.7 5.9 13 6.9 12.2 6.2 11.4 6.9 11.7 5.9 10.9 5.3 11.9 5.3Z" fill="#ffde00"/>
        <path d="M12.1 7.3 12.4 8.2 13.4 8.2 12.6 8.8 12.9 9.8 12.1 9.1 11.3 9.8 11.6 8.8 10.8 8.2 11.8 8.2Z" fill="#ffde00"/>
        <path d="M10 9.5 10.3 10.4 11.3 10.4 10.5 11 10.8 12 10 11.3 9.2 12 9.5 11 8.7 10.4 9.7 10.4Z" fill="#ffde00"/>
      </svg>
    `,
    en: `
      <svg viewBox="0 0 28 20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="28" height="20" fill="#1f4aa8"/>
        <path d="M0 0 28 20M28 0 0 20" stroke="#fff" stroke-width="4"/>
        <path d="M0 0 28 20M28 0 0 20" stroke="#c8102e" stroke-width="2"/>
        <path d="M14 0v20M0 10h28" stroke="#fff" stroke-width="6"/>
        <path d="M14 0v20M0 10h28" stroke="#c8102e" stroke-width="3.2"/>
      </svg>
    `,
    fr: `
      <svg viewBox="0 0 28 20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="9.34" height="20" fill="#1b4db3"/>
        <rect x="9.33" width="9.34" height="20" fill="#fff"/>
        <rect x="18.66" width="9.34" height="20" fill="#e53b35"/>
      </svg>
    `,
    de: `
      <svg viewBox="0 0 28 20" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="28" height="6.67" fill="#111"/>
        <rect y="6.67" width="28" height="6.67" fill="#d52828"/>
        <rect y="13.34" width="28" height="6.66" fill="#f2c230"/>
      </svg>
    `
  };
  return flagMap[lang] || flagMap.en;
}

function buildLanguageSwitcher(currentLang) {
  const languageLabelMap = {
    zh: "中文",
    en: "EN",
    fr: "FR",
    de: "DE"
  };
  const wrap = document.createElement("div");
  wrap.className = "language-switcher";
  wrap.innerHTML = `
    <button class="language-switcher__trigger" type="button" aria-haspopup="listbox" aria-expanded="false" aria-label="Language">
      <span class="language-switcher__flag">${languageFlagMarkup(currentLang)}</span>
      <span class="language-switcher__label">${languageLabelMap[currentLang] || String(currentLang).toUpperCase()}</span>
    </button>
    <div class="language-switcher__menu" role="listbox" aria-label="Language">
      ${getSupportedLanguages()
        .map(
          (lang) => `
            <button class="language-switcher__option${lang === currentLang ? " is-active" : ""}" type="button" role="option" data-lang-option="${lang}" aria-label="${lang.toUpperCase()}" aria-selected="${lang === currentLang ? "true" : "false"}">
              <span class="language-switcher__flag">${languageFlagMarkup(lang)}</span>
              <span class="language-switcher__label">${languageLabelMap[lang] || String(lang).toUpperCase()}</span>
            </button>
          `
        )
        .join("")}
    </div>
  `;
  return wrap;
}

function brandMarkup() {
  return `
    <span class="brand__mark" aria-hidden="true">
      <span class="brand__glyph-text">अ</span>
    </span>
    <span class="brand__text">
      <span class="brand__name">3H Lab</span>
      <span class="brand__sub">अनंत</span>
    </span>
  `;
}

function accessIconMarkup() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M12 3L18.5 6V11.2C18.5 15.6 15.7 19.7 12 21C8.3 19.7 5.5 15.6 5.5 11.2V6L12 3Z" stroke="currentColor" stroke-width="1.6"/>
      <path d="M9.8 11.8L11.2 13.2L14.6 9.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
  `;
}

function searchIconMarkup() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="11" cy="11" r="5.8" stroke="currentColor" stroke-width="1.6"/>
      <path d="M15.4 15.4L20 20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
    </svg>
  `;
}

function linkedinIconMarkup() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M6.4 8.8V18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M11.2 12.6V18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M11.2 14.2C11.2 11.7 12.8 10.7 14.4 10.7C16.5 10.7 17.6 12 17.6 14.6V18" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="6.35" cy="5.8" r="1.05" fill="currentColor"/>
    </svg>
  `;
}

function instagramIconMarkup() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="4.7" y="4.7" width="14.6" height="14.6" rx="4" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="12" cy="12" r="3.4" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="16.8" cy="7.2" r="0.95" fill="currentColor"/>
    </svg>
  `;
}

function scholarIconMarkup() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M3.5 9.2L12 4L20.5 9.2L12 14.4L3.5 9.2Z" fill="currentColor"/>
      <path d="M7.1 11.2V15.4C7.1 16.7 9.3 18.2 12 18.2C14.7 18.2 16.9 16.7 16.9 15.4V11.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M20.5 9.2V15.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
    </svg>
  `;
}

function wechatIconMarkup() {
  return `
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M9.3 6.2C5.9 6.2 3.2 8.5 3.2 11.4C3.2 13.1 4.1 14.6 5.7 15.6L5 18.1L7.8 16.7C8.3 16.8 8.8 16.9 9.3 16.9C12.7 16.9 15.4 14.6 15.4 11.7C15.4 8.8 12.7 6.2 9.3 6.2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M14.9 10.5C17.8 10.5 20.2 12.4 20.2 14.9C20.2 16.4 19.4 17.7 18.1 18.5L18.6 20.6L16.2 19.4C15.8 19.5 15.3 19.6 14.9 19.6C12 19.6 9.6 17.7 9.6 15.2C9.6 12.7 12 10.5 14.9 10.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
      <circle cx="7.2" cy="10.9" r="0.9" fill="currentColor"/>
      <circle cx="11.2" cy="10.9" r="0.9" fill="currentColor"/>
      <circle cx="13.4" cy="14.7" r="0.85" fill="currentColor"/>
      <circle cx="16.8" cy="14.7" r="0.85" fill="currentColor"/>
    </svg>
  `;
}

function buildHeaderMenus(locale) {
  return [
    {
      key: "history",
      href: "/history.html",
      summary: translate(locale, "history.hero.summary"),
      items: [
        { href: "/history.html#history-founder", label: translate(locale, "history.nav.founder") },
        { href: "/history.html#history-tech", label: translate(locale, "history.nav.tech") },
        { href: "/history.html#history-library", label: translate(locale, "history.nav.library") },
        { href: "/history.html#history-honors", label: translate(locale, "history.nav.honors") }
      ]
    },
    {
      key: "hedge",
      href: "/hedge.html",
      summary: translate(locale, "hedge.hero.summary"),
      items: [
        { href: "/hedge.html#hedge-hydrogen", label: translate(locale, "hedge.nav.hydrogen") },
        { href: "/hedge.html#hedge-market", label: translate(locale, "hedge.nav.market") },
        { href: "/hedge.html#hedge-vc", label: translate(locale, "hedge.nav.vc") },
        { href: "/hedge.html#hedge-ai", label: translate(locale, "hedge.nav.ai") },
        { href: "/hedge.html#hedge-transfer", label: translate(locale, "hedge.nav.transfer") }
      ]
    },
    {
      key: "horizon",
      href: "/horizon.html",
      summary: translate(locale, "horizon.hero.summary"),
      items: [
        { href: "/horizon.html#horizon-diplomacy", label: translate(locale, "horizon.nav.diplomacy") },
        { href: "/horizon.html#horizon-thinktank", label: translate(locale, "horizon.nav.thinktank") },
        { href: "/horizon.html#horizon-sustainability", label: translate(locale, "horizon.nav.sustainability") },
        { href: "/horizon.html#horizon-future", label: translate(locale, "horizon.nav.future") }
      ]
    }
  ];
}

function buildElementNavMeta(locale, key) {
  const symbolMap = {
    history: "Hs",
    hedge: "Hg",
    horizon: "Hr"
  };
  const zhMap = {
    history: "认知",
    hedge: "决策",
    horizon: "前瞻"
  };
  const enMap = {
    history: "HISTORY",
    hedge: "HEDGE",
    horizon: "HORIZON"
  };
  return {
    symbol: symbolMap[key] || key.slice(0, 2),
    title: translate(locale, `search.types.${key}`, key),
    zh: zhMap[key] || key,
    en: enMap[key] || String(key).toUpperCase()
  };
}

function buildElementMegaMeta(key) {
  const megaMap = {
    history: {
      summary: "构建对世界的深度理解",
      footerTitle: "认知的价值",
      footerText: "从科学、工业与政策的交汇处，建立系统性认知，为决策与前瞻提供坚实基础。",
      sections: [
        {
          title: "科学视角",
          items: [
            { href: "/history.html#history-founder", label: "创始人与路径" },
            { href: "/history.html#history-technology", label: "关键技术" },
            { href: "/history.html#history-library", label: "实验设施" },
            { href: "/publications.html", label: "学术成果" }
          ]
        },
        {
          title: "工业实践",
          items: [
            { href: "/history.html#history-founder", label: "跨界训练" },
            { href: "/history.html#history-technology", label: "技术理解" },
            { href: "/history.html#history-library", label: "工程经验" },
            { href: "/team.html", label: "机构网络" }
          ]
        },
        {
          title: "政策洞察",
          items: [
            { href: "/horizon.html#horizon-diplomacy", label: "国际组织参与" },
            { href: "/horizon.html#horizon-thinktank", label: "全球语境" },
            { href: "/publications.html", label: "政策研究" },
            { href: "/history.html#history-founder", label: "问题定义" }
          ]
        }
      ]
    },
    hedge: {
      summary: "把认知转成行动与判断",
      footerTitle: "决策的方法",
      footerText: "在能源、资本与技术转化之间，形成判断框架与执行路径，把复杂问题转成可操作决策。",
      sections: [
        {
          title: "能源战略",
          items: [
            { href: "/hedge.html#hedge-hydrogen", label: "氢能战略" },
            { href: "/hedge.html#hedge-hydrogen", label: "LCOH 分析" },
            { href: "/hedge.html#hedge-ai", label: "系统效率" },
            { href: "/hedge.html#hedge-transfer", label: "产业路径" }
          ]
        },
        {
          title: "资本判断",
          items: [
            { href: "/hedge.html#hedge-market", label: "市场研究" },
            { href: "/hedge.html#hedge-vc", label: "投资逻辑" },
            { href: "/hedge.html#hedge-market", label: "估值框架" },
            { href: "/hedge.html#hedge-vc", label: "风险识别" }
          ]
        },
        {
          title: "转化执行",
          items: [
            { href: "/hedge.html#hedge-transfer", label: "技术转移" },
            { href: "/hedge.html#hedge-transfer", label: "项目协同" },
            { href: "/team.html", label: "合作企业" },
            { href: "/news.html", label: "落地案例" }
          ]
        }
      ]
    },
    horizon: {
      summary: "把当下判断延展到长期未来",
      footerTitle: "前瞻的边界",
      footerText: "连接全球治理、智库网络与未来系统问题，让前瞻不止停留在想象，而成为长期结构判断。",
      sections: [
        {
          title: "全球议程",
          items: [
            { href: "/horizon.html#horizon-diplomacy", label: "气候外交" },
            { href: "/horizon.html#horizon-diplomacy", label: "国际治理" },
            { href: "/horizon.html#horizon-sustainability", label: "绿色转型" },
            { href: "/horizon.html#horizon-future", label: "系统议题" }
          ]
        },
        {
          title: "智库网络",
          items: [
            { href: "/horizon.html#horizon-thinktank", label: "OIES 研究" },
            { href: "/horizon.html#horizon-thinktank", label: "论坛参与" },
            { href: "/horizon.html#horizon-thinktank", label: "政策对话" },
            { href: "/talks.html", label: "全球平台" }
          ]
        },
        {
          title: "未来前瞻",
          items: [
            { href: "/horizon.html#horizon-future", label: "混合系统" },
            { href: "/horizon.html#horizon-future", label: "AI 治理" },
            { href: "/horizon.html#horizon-sustainability", label: "韧性设计" },
            { href: "/horizon.html#horizon-future", label: "长期视角" }
          ]
        }
      ]
    }
  };
  return megaMap[key] || megaMap.history;
}

function buildHeaderMenuLinkMarkup(locale, menu, currentPage, isHomeExperiment = false) {
  const currentClass = currentPage === menu.key ? " is-current" : "";
  if (!isHomeExperiment) {
    return `
      <li class="site-nav__item site-nav__item--has-menu${currentClass}">
        <a class="site-nav__link" href="${menu.href}">
          ${translate(locale, `nav.${menu.key}`)}
          <span class="site-nav__caret" aria-hidden="true">▾</span>
        </a>
        <div class="site-nav__dropdown" role="menu" aria-label="${translate(locale, `nav.${menu.key}`)}">
          <div class="site-nav__dropdown-inner">
            <a class="site-nav__dropdown-overview" href="${menu.href}" role="menuitem">
              <span class="site-nav__dropdown-kicker">${translate(locale, `nav.${menu.key}`)}</span>
              <span class="site-nav__dropdown-summary">${menu.summary}</span>
            </a>
            <div class="site-nav__dropdown-list">
              ${menu.items
                .map(
                  (item) => `
                    <a class="site-nav__dropdown-link" href="${item.href}" role="menuitem">
                      <span class="site-nav__dropdown-link-text">${item.label}</span>
                      <span class="site-nav__dropdown-link-arrow" aria-hidden="true">→</span>
                    </a>
                  `
                )
                .join("")}
            </div>
          </div>
        </div>
      </li>
    `;
  }

  const meta = buildElementNavMeta(locale, menu.key);
  const mega = buildElementMegaMeta(menu.key);
  return `
    <li class="site-nav__item site-nav__item--has-menu site-nav__item--element${currentClass}">
      <a class="site-nav__link site-nav__link--element" href="${menu.href}" aria-label="${meta.title}">
        <span class="site-nav__element-unit" aria-hidden="true">
          <span class="site-nav__element site-nav__element--${menu.key}">
            <span class="site-nav__element-symbol site-nav__element-symbol--${menu.key}">${meta.symbol}</span>
          </span>
          <span class="site-nav__element-copy">
            <span class="site-nav__element-copy-zh">${meta.zh}</span>
            <span class="site-nav__element-copy-en">${meta.en}</span>
          </span>
        </span>
      </a>
      <div class="site-nav__dropdown" role="menu" aria-label="${translate(locale, `nav.${menu.key}`)}">
        <div class="site-nav__dropdown-inner site-nav__dropdown-inner--mega">
          <div class="site-nav__dropdown-mega">
            <a class="site-nav__dropdown-hero" href="${menu.href}" role="menuitem">
              <div class="site-nav__dropdown-hero-head">
                <span class="site-nav__dropdown-hero-element site-nav__dropdown-hero-element--${menu.key}">
                  <span class="site-nav__element-symbol site-nav__element-symbol--${menu.key}">${meta.symbol}</span>
                </span>
                <span class="site-nav__dropdown-hero-copy">
                  <span class="site-nav__dropdown-hero-zh">${meta.zh}</span>
                  <span class="site-nav__dropdown-hero-en">${meta.en}</span>
                </span>
              </div>
              <span class="site-nav__dropdown-hero-summary">${mega.summary}</span>
              <span class="site-nav__dropdown-orbit" aria-hidden="true">
                <span class="site-nav__dropdown-orbit-core"></span>
                <span class="site-nav__dropdown-orbit-ring site-nav__dropdown-orbit-ring--one"></span>
                <span class="site-nav__dropdown-orbit-ring site-nav__dropdown-orbit-ring--two"></span>
                <span class="site-nav__dropdown-orbit-ring site-nav__dropdown-orbit-ring--three"></span>
              </span>
            </a>
            <div class="site-nav__dropdown-columns">
              ${mega.sections
                .map(
                  (section) => `
                    <div class="site-nav__dropdown-column">
                      <div class="site-nav__dropdown-column-head">
                        <span class="site-nav__dropdown-column-title">${section.title}</span>
                        <span class="site-nav__dropdown-column-arrow" aria-hidden="true">›</span>
                      </div>
                      <div class="site-nav__dropdown-list">
                        ${section.items
                          .map(
                            (item) => `
                              <a class="site-nav__dropdown-link" href="${item.href}" role="menuitem">
                                <span class="site-nav__dropdown-link-dot" aria-hidden="true"></span>
                                <span class="site-nav__dropdown-link-text">${item.label}</span>
                              </a>
                            `
                          )
                          .join("")}
                      </div>
                    </div>
                  `
                )
                .join("")}
            </div>
            <a class="site-nav__dropdown-footer" href="${menu.href}" role="menuitem">
              <span class="site-nav__dropdown-footer-title">${mega.footerTitle}</span>
              <span class="site-nav__dropdown-footer-text">${mega.footerText}</span>
              <span class="site-nav__dropdown-footer-arrow" aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </div>
    </li>
  `;
}

function renderHeader(locale, currentLang, data) {
  const target = document.querySelector("[data-site-header]");
  if (!target) return;

  const currentPage = document.body.dataset.page;
  const navMenus = buildHeaderMenus(locale);
  target.innerHTML = "";
  const isHomeExperiment = currentPage === "home";
  target.className = `site-header${isHomeExperiment ? " site-header--element-experiment" : ""}`;
  target.innerHTML = `
    <div class="site-header__inner">
      <a class="brand" href="/index.html" aria-label="3H Lab">
        ${brandMarkup()}
      </a>
      <nav class="site-nav" aria-label="Primary navigation">
        <ul class="site-nav__list">
          ${navMenus
            .map((menu) => buildHeaderMenuLinkMarkup(locale, menu, currentPage, isHomeExperiment))
            .join("")}
        </ul>
      </nav>
      <div class="header-actions">
        <div data-language-switcher></div>
        <a class="access-icon access-icon--search" href="/search.html" aria-label="${translate(locale, "nav.search")}">
          ${searchIconMarkup()}
        </a>
        <a class="access-icon" href="/access.html" aria-label="${translate(locale, "nav.access")}">
          ${accessIconMarkup()}
        </a>
        <button class="mobile-toggle" type="button" aria-label="Menu"><span></span></button>
      </div>
    </div>
  `;

  target.querySelector("[data-language-switcher]").replaceWith(buildLanguageSwitcher(currentLang));

  const mobileToggle = target.querySelector(".mobile-toggle");

  if (mobileToggle) {
    mobileToggle.addEventListener("click", () => {
      target.classList.toggle("is-mobile-open");
    });
  }

  target.querySelectorAll(".site-nav__item--has-menu > .site-nav__link").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (window.innerWidth > 1100) return;
      const item = link.closest(".site-nav__item--has-menu");
      if (!item) return;
      const isOpen = item.classList.contains("is-open");
      event.preventDefault();
      target.querySelectorAll(".site-nav__item--has-menu").forEach((node) => node.classList.remove("is-open"));
      if (!isOpen) item.classList.add("is-open");
    });
  });

  const languageSwitcher = target.querySelector(".language-switcher");
  const languageTrigger = target.querySelector(".language-switcher__trigger");
  const closeLanguageSwitcher = () => {
    if (!languageSwitcher || !languageTrigger) return;
    languageSwitcher.classList.remove("is-open");
    languageTrigger.setAttribute("aria-expanded", "false");
  };
  const openLanguageSwitcher = () => {
    if (!languageSwitcher || !languageTrigger) return;
    languageSwitcher.classList.add("is-open");
    languageTrigger.setAttribute("aria-expanded", "true");
  };

  if (languageTrigger && languageSwitcher) {
    languageTrigger.addEventListener("click", () => {
      const isOpen = languageSwitcher.classList.contains("is-open");
      if (isOpen) {
        closeLanguageSwitcher();
      } else {
        openLanguageSwitcher();
      }
    });

    languageSwitcher.querySelectorAll("[data-lang-option]").forEach((option) => {
      option.addEventListener("click", () => {
        const nextLang = setLanguage(option.dataset.langOption);
        window.location.search = `?lang=${nextLang}`;
      });
    });

    document.addEventListener("click", (event) => {
      if (!languageSwitcher.contains(event.target)) closeLanguageSwitcher();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeLanguageSwitcher();
    });
  }

  const heroAnchor = document.querySelector(".hero, .page-hero--about, .page-hero--hedge, .page-hero--horizon");

  const updateHeaderState = () => {
    const isScrolled = window.scrollY > 14;
    const heroBottom = heroAnchor
      ? heroAnchor.offsetTop + heroAnchor.offsetHeight - target.offsetHeight - 12
      : -1;
    const isOnHero = heroAnchor ? window.scrollY < heroBottom : false;

    target.classList.toggle("is-scrolled", isScrolled);
    target.classList.toggle("is-on-hero", isOnHero);
  };

  updateHeaderState();
  window.addEventListener("scroll", updateHeaderState, { passive: true });
  window.addEventListener("resize", updateHeaderState);
}

function renderFooter(locale) {
  const target = document.querySelector("[data-site-footer]");
  if (!target) return;
  const axisGroups = [
    {
      key: "history",
      titleZh: "认知",
      titleEn: "HISTORY",
      links: [
        { href: "/history.html", label: translate(locale, "nav.history") },
        { href: "/publications.html", label: translate(locale, "nav.publications") },
        { href: "/library.html", label: translate(locale, "nav.library") }
      ]
    },
    {
      key: "hedge",
      titleZh: "决策",
      titleEn: "HEDGE",
      links: [
        { href: "/hedge.html", label: translate(locale, "nav.hedge") },
        { href: "/news.html", label: translate(locale, "nav.news") },
        { href: "/talks.html", label: translate(locale, "nav.talks") }
      ]
    },
    {
      key: "horizon",
      titleZh: "前瞻",
      titleEn: "HORIZON",
      links: [
        { href: "/horizon.html", label: translate(locale, "nav.horizon") },
        { href: "/team.html", label: translate(locale, "nav.team", "团队") },
        { href: "/access.html", label: translate(locale, "nav.access") }
      ]
    }
  ];
  target.className = "site-footer";
  target.innerHTML = `
    <div class="footer-main">
      <div class="footer-intro">
        <a class="brand" href="/index.html">${brandMarkup()}</a>
        <p class="footer-intro__eyebrow">认知 · 决策 · 前瞻</p>
        <h2 class="footer-intro__title">${translate(locale, "footer.cta.title")}</h2>
        <p class="footer-intro__closing">${translate(locale, "footer.cta.summary")}</p>
        <p class="footer-intro__summary">${translate(locale, "footer.meta.description")}</p>
        <p class="footer-intro__route">${translate(locale, "footer.meta.location")}</p>
      </div>
      <div class="footer-axes">
        ${axisGroups
          .map(
            (group) => `
              <section class="footer-axis footer-axis--${group.key}">
                <div class="footer-axis__head">
                  <span class="footer-axis__title-zh">${group.titleZh}</span>
                  <span class="footer-axis__title-en">${group.titleEn}</span>
                </div>
                <div class="footer-axis__links">
                  ${group.links
                    .map(
                      (link) => `
                        <a class="footer-link footer-axis__link" href="${link.href}">${link.label}</a>
                      `
                    )
                    .join("")}
                </div>
              </section>
            `
          )
          .join("")}
        <div class="footer-aux-links">
          <a class="footer-link" href="/about.html">${translate(locale, "nav.about")}</a>
          <a class="footer-link" href="/search.html">${translate(locale, "nav.search")}</a>
          <a class="footer-link" href="/access.html">${translate(locale, "nav.access")}</a>
          <a class="footer-link" href="/news.html">${translate(locale, "nav.news")}</a>
        </div>
      </div>
      <div class="footer-contact">
        <div class="footer-contact__card footer-contact__card--static">
          <div class="footer-contact__layout">
            <div class="footer-contact__body">
              <p class="eyebrow">${translate(locale, "footer.contact.title")}</p>
              <div class="footer-contact__identity">
                <h3 class="footer-contact__headline">徐泓</h3>
                <p class="footer-contact__role">${translate(locale, "footer.contact.role")}</p>
              </div>
              <p class="footer-contact__summary">${translate(locale, "footer.contact.summary")}</p>
              <div class="footer-contact__stack">
                <span>${translate(locale, "footer.contact.email")}</span>
                <span>${translate(locale, "footer.contact.access")}</span>
              </div>
              <div class="footer-socials">
                <a class="footer-social" href="#" aria-label="LinkedIn">
                  ${linkedinIconMarkup()}
                </a>
                <a class="footer-social" href="#" aria-label="Instagram">
                  ${instagramIconMarkup()}
                </a>
                <a class="footer-social" href="#" aria-label="Google Scholar">
                  ${scholarIconMarkup()}
                </a>
                <a class="footer-social" href="#" aria-label="微信">
                  ${wechatIconMarkup()}
                </a>
              </div>
            </div>
            <div class="footer-contact__portrait" aria-hidden="true">
              <img class="footer-contact__portrait-image" src="/assets/img/footer/profile-pic.png" alt="" loading="lazy" decoding="async">
            </div>
          </div>
        </div>
      </div>
    </div>
    <div class="footer-alpine" aria-hidden="true">
      <div class="footer-alpine__aurora">
        <span class="footer-alpine__aurora-band footer-alpine__aurora-band--one"></span>
        <span class="footer-alpine__aurora-band footer-alpine__aurora-band--two"></span>
        <span class="footer-alpine__aurora-band footer-alpine__aurora-band--three"></span>
        <span class="footer-alpine__aurora-band footer-alpine__aurora-band--four"></span>
        <span class="footer-alpine__aurora-band footer-alpine__aurora-band--five"></span>
      </div>
      <div class="footer-alpine__glow footer-alpine__glow--left"></div>
      <div class="footer-alpine__glow footer-alpine__glow--right"></div>
      <div class="footer-alpine__scene">
        <img class="footer-alpine__image" src="/assets/img/footer/snow-mountain.svg" alt="" loading="lazy" decoding="async">
      </div>
    </div>
  `;
}

function initFooterScene() {
  const footer = document.querySelector(".site-footer");
  if (!footer) return;
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          footer.classList.add("is-awake");
        } else {
          footer.classList.remove("is-awake");
        }
      });
    },
    { threshold: 0.22 }
  );
  observer.observe(footer);
}

function renderFramework(locale) {
  const target = document.querySelector('[data-render="home-tracks"]');
  if (!target) return;
  const items = translate(locale, "home.framework.items", []);
  target.innerHTML = items
    .map(
      (item, idx) => `
        <article class="track-strip">
          <div class="track-strip__index">${String(idx + 1).padStart(2, "0")}</div>
          <div>
            <h3>${item.title}</h3>
            <p>${item.text}</p>
          </div>
          <a class="button button--ghost" href="${item.href}">→</a>
        </article>
      `
    )
    .join("");
}

function renderHomeSpotlight(locale) {
  const target = document.querySelector('[data-render="spotlight"]');
  if (!target) return;
  const spotlight = translate(locale, "home.spotlight", null);
  const items = spotlight?.items ?? [];
  if (!spotlight || !items.length) return;
  const renderDetail = (item) => `
    <div class="spotlight-stage__detail-bar">
      <span class="spotlight-stage__detail-label">${spotlight.detailLabel ?? "Future significance"}</span>
      <p class="spotlight-stage__detail-text">${item.detail ?? ""}</p>
    </div>
  `;

  target.innerHTML = `
    <article class="spotlight-stage__intro">
      <p class="eyebrow">${spotlight.eyebrow ?? ""}</p>
      <p class="spotlight-stage__summary">${spotlight.summary ?? ""}</p>
    </article>
    <div class="spotlight-stage__grid">
      ${items
        .map((item, index) => {
          const media = getSpotlightMediaConfig(item.key || "");
          return `
            <article class="spotlight-card spotlight-card--${item.key || `theme-${index + 1}`}${index === 0 ? " is-active" : ""}" data-spotlight-key="${item.key || `theme-${index + 1}`}" tabindex="0" role="button" aria-pressed="${index === 0 ? "true" : "false"}">
              <div class="spotlight-card__media" aria-hidden="true" style="--spotlight-image:url('${media.src}'); --spotlight-position:${media.position};"></div>
              <div class="spotlight-card__overlay"></div>
              <div class="spotlight-card__content">
                <h3>${item.title}</h3>
              </div>
              <div class="spotlight-card__icon spotlight-card__icon--${item.key || `theme-${index + 1}`}" aria-hidden="true">
                ${renderSpotlightIconSvg(item.key)}
              </div>
            </article>
          `;
        })
        .join("")}
    </div>
    <div class="spotlight-stage__detail" data-spotlight-detail>
      ${renderDetail(items[0])}
    </div>
  `;

  const detailRoot = target.querySelector("[data-spotlight-detail]");
  const cards = Array.from(target.querySelectorAll("[data-spotlight-key]"));
  const activateCard = (key) => {
    const activeItem = items.find((item) => (item.key || "") === key) ?? items[0];
    cards.forEach((card) => {
      const isActive = card.dataset.spotlightKey === (activeItem.key || "");
      card.classList.toggle("is-active", isActive);
      card.setAttribute("aria-pressed", isActive ? "true" : "false");
    });
    if (detailRoot) {
      detailRoot.innerHTML = renderDetail(activeItem);
    }
  };

  cards.forEach((card) => {
    card.addEventListener("click", () => activateCard(card.dataset.spotlightKey));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        activateCard(card.dataset.spotlightKey);
      }
    });
  });
}

function renderHeroCarousel(locale, currentLang = "en") {
  const root = document.querySelector('[data-render="hero-carousel"]');
  if (!root) return;

  const localeKey = ["zh", "en", "fr", "de"].includes(currentLang) ? currentLang : "en";
  const heroCopy = HOME_HERO_COPY[localeKey] || HOME_HERO_COPY.en;
  const slides = HOME_BANNER_IMAGES.map((image, imageIndex) => {
    const sdg = HOME_SDG_ITEMS[imageIndex % HOME_SDG_ITEMS.length];
    const localizedSdg = sdg[localeKey] || sdg.en;
    return {
      imageSrc: image.src,
      imageAlt: image.alt,
      imageSource: image.source || "UN",
      sdgLogoSrc: `/assets/img/sdg_logo/sdg${Number(sdg.id)}.png`,
      imageLabel: heroCopy.imageLabel,
      panelLabel: heroCopy.panelLabel,
      panelTitle: localizedSdg.title,
      panelText: localizedSdg.summary,
      panelHref: sdg.href,
      panelButtonLabel: heroCopy.buttonLabel,
      tags: localizedSdg.tags || [],
      goalCode: `SDG ${sdg.id}`,
      goalCount: `${String(imageIndex + 1).padStart(2, "0")} / ${String(HOME_BANNER_IMAGES.length).padStart(2, "0")}`
    };
  });
  if (!slides.length) return;

  const track = root.querySelector("[data-hero-track]");
  const dots = root.querySelector("[data-hero-dots]");
  const prev = root.querySelector("[data-hero-prev]");
  const next = root.querySelector("[data-hero-next]");
  let index = 1;
  let timerId = null;
  let isAnimating = false;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const seededUnit = (seed) => {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  };
  const buildEdgeStyle = (seed, options = {}) => {
    const {
      tMin = 0.18,
      tMax = 0.8,
      offsetX = 24,
      offsetY = 24,
      scaleMin = 0.92,
      scaleMax = 1.12,
      delay = 0,
      duration = 6
    } = options;
    const t = clamp(tMin + seededUnit(seed) * (tMax - tMin), tMin, tMax);
    const side = seededUnit(seed + 1) > 0.5 ? 1 : -1;
    const driftX = Math.round((seededUnit(seed + 2) * 2 - 1) * offsetX);
    const driftY = Math.round((seededUnit(seed + 3) * 2 - 1) * offsetY);
    const scale = (scaleMin + seededUnit(seed + 4) * (scaleMax - scaleMin)).toFixed(3);
    const delayValue = `${(delay + seededUnit(seed + 5) * 1.8).toFixed(2)}s`;
    const durationValue = `${(duration + seededUnit(seed + 6) * 1.6).toFixed(2)}s`;
    return `style="--edge-t:${t.toFixed(3)}; --edge-side:${side}; --edge-offset-x:${driftX}px; --edge-offset-y:${driftY}px; --edge-scale:${scale}; --anim-delay:${delayValue}; --anim-duration:${durationValue};"`;
  };

  const renderSlide = (slide, slideIndex) => {
    const flag = buildRegionFlag(slide.imageSource);
    const secondaryStyle = buildEdgeStyle(slideIndex * 11 + 3, { tMin: 0.68, tMax: 0.86, offsetX: 18, offsetY: 10, scaleMin: 0.92, scaleMax: 1.12, duration: 5.2 });
    const tertiaryStyle = buildEdgeStyle(slideIndex * 13 + 7, { tMin: 0.74, tMax: 0.9, offsetX: 14, offsetY: 8, scaleMin: 0.84, scaleMax: 1.18, delay: 0.4, duration: 4.4 });
    const diamondAStyle = buildEdgeStyle(slideIndex * 17 + 11, { tMin: 0.7, tMax: 0.88, offsetX: 10, offsetY: 8, scaleMin: 0.92, scaleMax: 1.22, delay: 0.2, duration: 4.8 });
    const diamondBStyle = buildEdgeStyle(slideIndex * 19 + 13, { tMin: 0.78, tMax: 0.92, offsetX: 8, offsetY: 8, scaleMin: 0.88, scaleMax: 1.16, delay: 0.8, duration: 4.1 });
    const dotWhiteStyle = buildEdgeStyle(slideIndex * 23 + 17, { tMin: 0.72, tMax: 0.9, offsetX: 8, offsetY: 6, scaleMin: 0.9, scaleMax: 1.3, delay: 0.1, duration: 3.8 });
    const dotVioletStyle = buildEdgeStyle(slideIndex * 29 + 19, { tMin: 0.8, tMax: 0.94, offsetX: 10, offsetY: 8, scaleMin: 0.92, scaleMax: 1.34, delay: 0.6, duration: 3.2 });
    const lineOneStyle = buildEdgeStyle(slideIndex * 31 + 23, { tMin: 0.68, tMax: 0.84, offsetX: 8, offsetY: 6, scaleMin: 0.92, scaleMax: 1.08, duration: 5.1 });
    const lineTwoStyle = buildEdgeStyle(slideIndex * 37 + 29, { tMin: 0.8, tMax: 0.94, offsetX: 10, offsetY: 8, scaleMin: 0.9, scaleMax: 1.1, delay: 0.5, duration: 4.4 });
    return `
    <article class="hero-slide">
      <div class="hero-slide__media">
        <img
          class="hero-slide__image"
          src="${slide.imageSrc}"
          alt="${slide.imageAlt}"
          loading="${slideIndex <= 1 ? "eager" : "lazy"}"
          decoding="async"
        />
        <div class="hero-slide__image-overlay" aria-hidden="true"></div>
        <div class="hero-slide__triangles" aria-hidden="true">
          <span class="hero-slide__triangle hero-slide__triangle--primary"></span>
          <span class="hero-slide__triangle hero-slide__triangle--secondary" ${secondaryStyle}></span>
          <span class="hero-slide__triangle hero-slide__triangle--tertiary" ${tertiaryStyle}></span>
          <span class="hero-slide__diamond hero-slide__diamond--a" ${diamondAStyle}></span>
          <span class="hero-slide__diamond hero-slide__diamond--b" ${diamondBStyle}></span>
          <span class="hero-slide__dot hero-slide__dot--white" ${dotWhiteStyle}></span>
          <span class="hero-slide__dot hero-slide__dot--violet" ${dotVioletStyle}></span>
          <span class="hero-slide__triangle-line hero-slide__triangle-line--one" ${lineOneStyle}></span>
          <span class="hero-slide__triangle-line hero-slide__triangle-line--two" ${lineTwoStyle}></span>
        </div>
        <img
          class="hero-slide__sdg-logo"
          src="${slide.sdgLogoSrc}"
          alt="${slide.goalCode}"
          loading="lazy"
          decoding="async"
        />
        <div class="hero-slide__image-meta">
          <span class="hero-slide__count">${slide.goalCount}</span>
        </div>
        <div class="hero-slide__image-flag">
          <img
            class="hero-slide__flag${flag.shape === "square" ? " is-square" : ""}"
            src="${flag.src}"
            alt="${flag.alt}"
            loading="lazy"
            decoding="async"
          />
        </div>
      </div>
      <aside class="hero-slide__panel">
        <p class="hero__panel-label">${slide.panelLabel}</p>
        <p class="hero-slide__goal-code">${slide.goalCode}</p>
        <h1 class="hero-slide__panel-title">${slide.panelTitle}</h1>
        <p class="hero__panel-text">${slide.panelText}</p>
        <div class="hero-slide__meta">
          ${slide.tags.map((tag) => `<span class="chip chip--light">${tag}</span>`).join("")}
        </div>
        <a class="button button--light" href="${slide.panelHref}">${slide.panelButtonLabel}</a>
      </aside>
    </article>
  `;
  };

  const slidesWithClone = [slides[slides.length - 1], ...slides, slides[0]];
  track.innerHTML = slidesWithClone.map((slide, slideIndex) => renderSlide(slide, slideIndex)).join("");

  dots.innerHTML = slides
    .map((slide, slideIndex) => `<button class="hero-carousel__dot${slideIndex === 0 ? " is-active" : ""}" type="button" data-hero-dot="${slideIndex}" aria-label="Go to ${slide.goalCode}"></button>`)
    .join("");

  const syncDots = (activeIndex) => {
    dots.querySelectorAll(".hero-carousel__dot").forEach((dot, dotIndex) => {
      dot.classList.toggle("is-active", dotIndex === activeIndex);
    });
  };

  const moveTo = (nextIndex, animate = true) => {
    index = nextIndex;
    track.style.transition = animate ? "transform 760ms ease" : "none";
    track.style.transform = `translateX(-${index * 100}%)`;
  };

  const update = (nextIndex) => {
    if (isAnimating) return;
    isAnimating = true;
    moveTo(nextIndex, true);
    if (nextIndex === 0) {
      syncDots(slides.length - 1);
    } else if (nextIndex === slides.length + 1) {
      syncDots(0);
    } else {
      syncDots(nextIndex - 1);
    }
  };

  const restart = () => {
    if (timerId) window.clearInterval(timerId);
    timerId = window.setInterval(() => update(index + 1), 6200);
  };

  dots.querySelectorAll("[data-hero-dot]").forEach((dot) => {
    dot.addEventListener("click", () => {
      update(Number(dot.dataset.heroDot) + 1);
      restart();
    });
  });

  prev?.addEventListener("click", () => {
    update(index - 1);
    restart();
  });

  next?.addEventListener("click", () => {
    update(index + 1);
    restart();
  });

  track.addEventListener("transitionend", () => {
    if (index === 0) {
      moveTo(slides.length, false);
      syncDots(slides.length - 1);
    } else if (index === slides.length + 1) {
      moveTo(1, false);
      syncDots(0);
    }
    isAnimating = false;
  });

  moveTo(1, false);
  syncDots(0);
  restart();
}

function renderSdgPost(locale, currentLang = "en") {
  const target = document.querySelector('[data-render="sdg-post"]');
  if (!target) return;

  const localeKey = ["zh", "en", "fr", "de"].includes(currentLang) ? currentLang : "zh";
  const ui = SDG_POST_UI_COPY[localeKey] || SDG_POST_UI_COPY.zh;
  const sdgId = String(document.body.dataset.sdgId || "1").padStart(2, "0");
  const item = HOME_SDG_ITEMS.find((entry) => entry.id === sdgId) || HOME_SDG_ITEMS[0];
  const localizedSdg = item[localeKey] || item.zh || item.en;
  const story = getSdgPostDetail(sdgId, localeKey);
  const detailIndex = Math.min(Math.max((SDG_POST_DETAILS[sdgId]?.imageOrder || Number(item.id)) - 1, 0), HOME_BANNER_IMAGES.length - 1);
  const image = HOME_BANNER_IMAGES[detailIndex] || HOME_BANNER_IMAGES[0];
  const flag = buildRegionFlag(image.source || "UN");
  const sourceLabel = getSdgSourceLabel(image.source || "UN", localeKey);
  const sections = Array.isArray(story.sections) ? story.sections : [];
  const takeaways = Array.isArray(story.takeaways) ? story.takeaways : [];

  document.title = `${localizedSdg.title} | 3H Lab`;

  target.innerHTML = `
    <section class="sdg-post__hero reveal">
      <div class="container">
        <div class="sdg-post__hero-grid">
          <figure class="sdg-post__hero-media">
            <img src="${image.src}" alt="${image.alt}" loading="eager" decoding="async" />
          </figure>
        <div class="sdg-post__hero-copy">
          <div class="sdg-post__goal">
            <span class="sdg-post__goal-code">SDG ${item.id}</span>
            <img class="sdg-post__goal-logo" src="/assets/img/sdg_logo/sdg${Number(item.id)}.png" alt="SDG ${item.id}" loading="eager" decoding="async" />
          </div>
          <h1 class="sdg-post__title">${localizedSdg.title}</h1>
          <p class="sdg-post__subtitle">${story.subtitle || localizedSdg.summary}</p>
          <div class="sdg-post__meta">
            <span class="sdg-post__source">
              <img class="sdg-post__source-flag${flag.shape === "square" ? " is-square" : ""}" src="${flag.src}" alt="${sourceLabel}" loading="lazy" decoding="async" />
              <span>${ui.sourceLabel} · ${sourceLabel}</span>
            </span>
            ${(localizedSdg.tags || []).map((tag) => `<span class="chip chip--light">${tag}</span>`).join("")}
          </div>
          <div class="hero__actions">
            <a class="button button--light" href="/index.html">${ui.returnHome}</a>
            <a class="button button--ghost-light" href="${item.pillarHref || "/index.html"}">${ui.returnPillar}</a>
          </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section container reveal">
      <div class="sdg-post__body">
        <article class="sdg-post__story">
          <div class="section-heading section-heading--line-title">
            <span class="section-heading__marker section-heading__marker--line"></span>
            <h2>${story.storyTitle || localizedSdg.title}</h2>
          </div>
          <p class="eyebrow">${ui.storyLabel}</p>
          <p class="sdg-post__lead">${story.intro || localizedSdg.summary}</p>
          <div class="sdg-post__sections">
            ${sections
              .map(
                (section, index) => `
                  <div class="sdg-post__section-row">
                    <span class="sdg-post__section-index">${String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <h3>${section.title}</h3>
                      <p>${section.text}</p>
                    </div>
                  </div>
                `
              )
              .join("")}
          </div>
        </article>
        <aside class="sdg-post__aside">
          <div class="sdg-post__impact">
            <p class="eyebrow">${ui.impactTitle}</p>
            <p>${localizedSdg.summary}</p>
          </div>
          <div class="sdg-post__takeaways">
            <h3>${ui.takeawayTitle}</h3>
            <ul class="plain-list">
              ${takeaways.map((line) => `<li>${line}</li>`).join("")}
            </ul>
          </div>
        </aside>
      </div>
    </section>

    <section class="section container reveal">
      <div class="sdg-post__gallery-heading">
        <p class="eyebrow">${ui.galleryTitle}</p>
      </div>
      <div class="sdg-post__gallery">
        <figure class="sdg-post__gallery-frame sdg-post__gallery-frame--top">
          <img src="${image.src}" alt="${image.alt}" loading="lazy" decoding="async" />
        </figure>
        <figure class="sdg-post__gallery-frame sdg-post__gallery-frame--center">
          <img src="${image.src}" alt="${image.alt}" loading="lazy" decoding="async" />
        </figure>
        <figure class="sdg-post__gallery-frame sdg-post__gallery-frame--bottom">
          <img src="${image.src}" alt="${image.alt}" loading="lazy" decoding="async" />
        </figure>
      </div>
    </section>
  `;
}

function renderFocus(locale) {
  const target = document.querySelector('[data-render="focus-pillars"]');
  if (!target) return;
  const items = translate(locale, "home.focus.items", []);
  target.innerHTML = items
    .map(
      (item, index) => `
        <article class="focus-element">
          <div class="focus-element__tile">
            <span class="focus-element__index">${item.number || String(index + 1).padStart(2, "0")}</span>
            <span class="focus-element__symbol focus-element__symbol--${String(item.symbol || item.title).toLowerCase()}">
              ${renderFocusSymbolSvg(item.symbol || item.title, index)}
            </span>
            <span class="focus-element__name">${formatTitleCaseWord(item.title)}</span>
          </div>
          <p class="focus-element__text">${item.text}</p>
        </article>
      `
    )
    .join("");
}

function renderFocusSymbolSvg(symbol, index) {
  const gradientId = `focus-symbol-gradient-${index}`;
  return `
    <svg class="focus-element__symbol-svg" viewBox="0 0 180 120" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="${gradientId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#1fd0d0"></stop>
          <stop offset="58%" stop-color="#2536d8"></stop>
          <stop offset="100%" stop-color="#4a67ff"></stop>
        </linearGradient>
      </defs>
      <text class="focus-element__symbol-text focus-element__symbol-text--gradient" x="0" y="88" fill="url(#${gradientId})">${symbol}</text>
      <text class="focus-element__symbol-text focus-element__symbol-text--hover" x="0" y="88">${symbol}</text>
    </svg>
  `;
}

function formatTitleCaseWord(value) {
  const text = String(value || "");
  if (!text) return "";
  return text.toUpperCase();
}

function renderSpotlightIconSvg(key) {
  const icons = {
    renewable: `
      <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
        <circle cx="48" cy="48" r="12" />
        <path d="M48 16v12" />
        <path d="M48 68v12" />
        <path d="M16 48h12" />
        <path d="M68 48h12" />
        <path d="M25.5 25.5 34 34" />
        <path d="M62 62l8.5 8.5" />
        <path d="M70.5 25.5 62 34" />
        <path d="M34 62l-8.5 8.5" />
      </svg>
    `,
    critical: `
      <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
        <path d="M48 16 72 34 62 72 34 72 24 34Z" />
        <path d="M48 16v56" />
        <path d="M24 34h48" />
        <path d="M34 72 48 34 62 72" />
      </svg>
    `,
    circular: `
      <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
        <path d="M48 18c9 0 17 3 22 9" />
        <path d="M70 27v-9l9 6" />

        <path d="M76 48c0 9-3 17-9 22" />
        <path d="M69 70h9l-6 9" />

        <path d="M48 78c-9 0-17-3-22-9" />
        <path d="M26 69v9l-9-6" />

        <path d="M21 48c0-9 3-17 9-22" />
        <path d="M27 26h-9l6-9" />

        <path d="M30 26 42 34" />
        <path d="M66 30 58 42" />
        <path d="M54 66 42 58" />
      </svg>
    `,
    embodied: `
      <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
        <rect x="34" y="18" width="28" height="24" rx="8" />
        <path d="M48 42v16" />
        <path d="M34 30h-8" />
        <path d="M70 30h-8" />
        <path d="M36 58c5-4 9-6 12-6s7 2 12 6" />
        <path d="M30 76c5-10 11-15 18-15s13 5 18 15" />
      </svg>
    `,
    genai: `
      <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
        <rect x="32" y="30" width="32" height="32" rx="6" />
        <path d="M40 40h16" />
        <path d="M40 48h8" />
        <path d="M52 48h4" />
        <path d="M40 56h16" />
        <path d="M32 40H22" />
        <path d="M32 52H18" />
        <path d="M64 40h10" />
        <path d="M64 52h14" />
        <path d="M44 30V20" />
        <path d="M56 30V16" />
        <path d="M44 62v10" />
        <path d="M56 62v14" />
        <circle cx="18" cy="52" r="3" />
        <circle cx="78" cy="52" r="3" />
        <circle cx="56" cy="16" r="3" />
      </svg>
    `,
    lowalt: `
      <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
        <rect x="38" y="40" width="20" height="12" rx="4" />
        <path d="M28 38h40" />
        <path d="M32 30l8 8" />
        <path d="M64 30l-8 8" />
        <path d="M32 60l8-8" />
        <path d="M64 60l-8-8" />
        <circle cx="30" cy="30" r="6" />
        <circle cx="66" cy="30" r="6" />
        <circle cx="30" cy="66" r="6" />
        <circle cx="66" cy="66" r="6" />
      </svg>
    `
  };
  return icons[key] ?? icons.genai;
}

function getSpotlightMediaConfig(key) {
  const config = {
    renewable: { src: "/assets/img/key_area/renewable.png", position: "center 54%" },
    critical: { src: "/assets/img/key_area/minerals.png", position: "center 46%" },
    circular: { src: "/assets/img/key_area/circular.png", position: "center 48%" },
    embodied: { src: "/assets/img/key_area/embodied.png", position: "center 40%" },
    genai: { src: "/assets/img/key_area/genai.png", position: "center 42%" },
    lowalt: { src: "/assets/img/key_area/evtol.png", position: "center 36%" }
  };
  return config[key] ?? config.genai;
}

function renderHomeTracks(data, currentLang) {
  const target = document.querySelector('[data-render="home-tracks"]');
  if (!target) return;
  target.innerHTML = data.tracks
    .slice(0, 6)
    .map(
      (track) => `
        <article class="track-strip">
          <div class="track-strip__index">${String(track.order).padStart(2, "0")}</div>
          <div>
            <h3>${textFor(track, currentLang, "title")}</h3>
            <p>${textFor(track, currentLang, "summary")}</p>
            <div class="track-strip__meta">
              ${listFor(track, currentLang, "keywords").map((word) => `<span class="chip">${word}</span>`).join("")}
            </div>
          </div>
          <a class="button button--ghost" href="/tracks.html">→</a>
        </article>
      `
    )
    .join("");
}

function renderSpotlight(data, currentLang) {
  const target = document.querySelector('[data-render="spotlight"]');
  if (!target) return;
  const item = data.experiments[0];
  target.innerHTML = `
    <div class="spotlight-stage__media" aria-hidden="true"></div>
    <article class="spotlight-stage__copy">
      <p class="eyebrow">${textFor(item, currentLang, "category")}</p>
      <h3>${textFor(item, currentLang, "title")}</h3>
      <p>${textFor(item, currentLang, "excerpt")}</p>
      <div class="track-strip__meta">
        ${listFor(item, currentLang, "tags").map((tag) => `<span class="chip">${tag}</span>`).join("")}
      </div>
    </article>
  `;
}

function renderPathway(locale) {
  const target = document.querySelector('[data-render="pathway"]');
  if (!target) return;
  const items = translate(locale, "home.pathway.nodes", []);
  const activeIndices = items
    .map((node, index) => (node.highlight ? index : -1))
    .filter((index) => index >= 0);
  const activeStart = activeIndices.length ? activeIndices[0] : -1;
  const activeEnd = activeIndices.length ? activeIndices[activeIndices.length - 1] : -1;
  target.innerHTML = `
    <div class="pathway-metro">
      <div
        class="pathway-metro__track"
        style="--pathway-count:${items.length}; --pathway-active-start:${activeStart}; --pathway-active-end:${activeEnd};"
      >
        ${items
          .map((node, index) => {
            const isActive = Boolean(node.highlight);
            return `
              <button
                type="button"
                class="pathway-station${isActive ? " is-active" : ""}"
                data-pathway-index="${index}"
                aria-label="${node.code} ${stripHtml(node.greeting ?? "")}"
              >
                <span class="pathway-station__greeting">${node.greeting ?? ""}</span>
                ${node.city ? `<span class="pathway-station__city">${node.city}</span>` : ""}
                <span class="pathway-station__dot" aria-hidden="true"></span>
                <span class="pathway-station__code">${node.code}</span>
              </button>
            `;
          })
          .join("")}
      </div>
      <div class="pathway-note" data-pathway-note hidden style="--pathway-selected-x:0px;">
        <div class="pathway-note__body">
          <img class="pathway-note__flag" data-pathway-flag alt="" loading="lazy" decoding="async" />
          <p class="pathway-note__text" data-pathway-note-text></p>
        </div>
      </div>
    </div>
  `;

  const stations = Array.from(target.querySelectorAll("[data-pathway-index]"));
  const notePanel = target.querySelector("[data-pathway-note]");
  const noteText = target.querySelector("[data-pathway-note-text]");
  const noteFlag = target.querySelector("[data-pathway-flag]");
  let selectedIndex = -1;

  const activateStation = (index) => {
    const node = items[index];
    if (!node || !notePanel || !noteText || !noteFlag) return;
    const station = stations[index];
    if (!station) return;

    notePanel.hidden = false;
    const noteRect = notePanel.getBoundingClientRect();
    const stationRect = station.getBoundingClientRect();
    const centerX = stationRect.left + stationRect.width / 2 - noteRect.left;
    const reverse = index >= Math.floor(items.length / 2);

    stations.forEach((station, stationIndex) => {
      station.classList.toggle("is-selected", stationIndex === index);
    });
    notePanel.style.setProperty("--pathway-selected-x", `${centerX}px`);
    notePanel.classList.toggle("is-reverse", reverse);
    notePanel.classList.remove("is-visible");
    void notePanel.offsetWidth;
    notePanel.classList.add("is-visible");
    noteText.textContent = `${node.code} ${node.note ?? ""}`.trim();
    const countryName = node.country ?? getCountryNameFromCode(node.code);
    noteFlag.classList.toggle("is-square", countryName === "瑞士");
    noteFlag.src = getCountryFlagUrl(countryName);
    noteFlag.alt = countryName ? `${countryName} 国旗` : "国旗";
    selectedIndex = index;
  };

  const clearStation = () => {
    stations.forEach((station) => station.classList.remove("is-selected"));
    if (notePanel) {
      notePanel.hidden = true;
      notePanel.classList.remove("is-visible");
      notePanel.classList.remove("is-reverse");
    }
    selectedIndex = -1;
  };

  stations.forEach((station) => {
    station.addEventListener("click", () => {
      const index = Number(station.dataset.pathwayIndex);
      if (selectedIndex === index) {
        clearStation();
        return;
      }
      activateStation(index);
    });
  });
}

function stripHtml(value) {
  return String(value).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

const countryCodeMap = {
  中国: "cn",
  法国: "fr",
  德国: "de",
  瑞士: "ch",
  英国: "gb",
  意大利: "it"
};

const pathwayCountryByCode = {
  PEK: "中国",
  CDG: "法国",
  HAM: "德国",
  MUC: "德国",
  ZRH: "瑞士",
  LHR: "英国",
  FRA: "德国",
  TRN: "意大利"
};

function getCountryNameFromCode(code) {
  return pathwayCountryByCode[code] || "";
}

function getCountryFlagUrl(countryName) {
  const code = countryCodeMap[countryName] || "un";
  return `/assets/img/flag/${code}.svg`;
}

function renderCollaboration(locale) {
  const target = document.querySelector('[data-render="collaboration"]');
  if (!target) return;

  const stats = translate(locale, "home.collaboration.stats", []);
  const cells = [
    { type: "stat", item: stats[0], offset: true },
    { type: "stat", item: stats[1], offset: true },
    { type: "logo", slot: 0 },
    { type: "stat", item: stats[2], offset: true },
    { type: "logo", slot: 1 },
    { type: "logo", slot: 2 },
    { type: "logo", slot: 3 },
    { type: "logo", slot: 4 },
    { type: "logo", slot: 5 }
  ].filter((cell) => cell.type === "logo" || cell.item);

  target.innerHTML = `
    ${cells
      .map((cell) =>
        cell.type === "stat"
          ? `
          <article class="collaboration-cell${cell.offset ? " collaboration-cell--offset" : ""}">
            <div class="metric-number">${cell.item.value}</div>
            <h3>${cell.item.label}</h3>
            <p>${cell.item.text}</p>
          </article>
        `
          : `
          <article class="collaboration-cell collaboration-cell--logo">
            <div class="collaboration-logo-stack" data-logo-slot="${cell.slot}">
              <img class="collaboration-logo-image" alt="" loading="lazy" decoding="async" />
            </div>
          </article>
        `
      )
      .join("")}
  `;
}

function shuffleArray(items) {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
}

function clearCollaborationLogoTimers() {
  if (collaborationLogoInterval) {
    window.clearInterval(collaborationLogoInterval);
    collaborationLogoInterval = null;
  }
  collaborationLogoTimeouts.forEach((timeoutId) => window.clearTimeout(timeoutId));
  collaborationLogoTimeouts = [];
}

function initCollaborationLogoRotation(orgLogos = DEFAULT_ORG_LOGOS) {
  clearCollaborationLogoTimers();
  const slots = Array.from(document.querySelectorAll("[data-logo-slot]"));
  if (!slots.length || !orgLogos.length) return;
  const SHAPE_CLASSES = ["is-logo-square", "is-logo-wide", "is-logo-ultra-wide", "is-logo-portrait"];
  const currentBySlot = new Array(slots.length).fill(null);
  const lastUpdatedAt = new Array(slots.length).fill(0);

  const applyLogoToImage = (image, logo) => {
    image.src = logo.src;
    image.alt = logo.alt;
    image.classList.remove(...SHAPE_CLASSES);
    if (logo.shape === "square") image.classList.add("is-logo-square");
    if (logo.shape === "wide") image.classList.add("is-logo-wide");
    if (logo.shape === "ultra-wide") image.classList.add("is-logo-ultra-wide");
    if (logo.shape === "portrait") image.classList.add("is-logo-portrait");
    image.classList.add("is-visible");
  };

  const pickNextLogo = (slotIndex) => {
    const occupied = new Set(
      currentBySlot
        .map((logo, index) => (index === slotIndex ? null : logo?.src ?? null))
        .filter(Boolean)
    );
    const current = currentBySlot[slotIndex];
    const candidates = shuffleArray(orgLogos).filter((logo) => !occupied.has(logo.src) && logo.src !== current?.src);
    if (candidates.length) return candidates[0];
    const fallback = shuffleArray(orgLogos).filter((logo) => !occupied.has(logo.src));
    return fallback[0] ?? current ?? orgLogos[0];
  };

  const updateSlot = (slotIndex) => {
    const slot = slots[slotIndex];
    const image = slot?.querySelector(".collaboration-logo-image");
    if (!slot || !image) return;

    const nextLogo = pickNextLogo(slotIndex);
    image.classList.remove("is-visible");
    const swapTimeoutId = window.setTimeout(() => {
      currentBySlot[slotIndex] = nextLogo;
      lastUpdatedAt[slotIndex] = Date.now();
      applyLogoToImage(image, nextLogo);
    }, 460);
    collaborationLogoTimeouts.push(swapTimeoutId);
  };

  const scheduleRandomUpdate = (delay) => {
    const timeoutId = window.setTimeout(() => {
      const now = Date.now();
      const eligibleSlots = slots
        .map((_, index) => index)
        .filter((index) => now - lastUpdatedAt[index] > 4800);
      const fallbackSlots = slots.map((_, index) => index);
      const pool = eligibleSlots.length ? eligibleSlots : fallbackSlots;
      const slotIndex = pool[Math.floor(Math.random() * pool.length)];
      updateSlot(slotIndex);
      scheduleRandomUpdate(1400 + Math.random() * 2400);
    }, delay);
    collaborationLogoTimeouts.push(timeoutId);
  };

  const initialSelection = shuffleArray(orgLogos).slice(0, slots.length);
  slots.forEach((slot, index) => {
    const image = slot.querySelector(".collaboration-logo-image");
    const logo = initialSelection[index];
    if (!image || !logo) return;
    currentBySlot[index] = logo;
    lastUpdatedAt[index] = Date.now() - (slots.length - index) * 350;
    applyLogoToImage(image, logo);
  });

  scheduleRandomUpdate(4200 + Math.random() * 900);
}

async function initCobeGlobe() {
  const canvas = document.querySelector("[data-cobe-globe]");
  const cityListRoot = document.querySelector("[data-cobe-city-list]");
  if (!canvas) return;

  try {
    const { default: createGlobe } = await import("https://esm.sh/cobe?bundle");
    let phi = 0;
    let globe = null;
    let animationFrame = null;
    let resizeObserver = null;
    const theta = 0.22;
    let tick = 0;
    let activeLegendGroup = null;
    const legendGroups = [
      { key: "study", label: "学习", color: [1, 0.76, 0.48] },
      { key: "work", label: "工作", color: [0.86, 0.72, 1] },
      { key: "travel", label: "旅游", color: [0.62, 0.84, 1] },
      { key: "collab", label: "合作", color: [0.66, 0.92, 0.7] }
    ];
    const cities = [
      { group: "study", location: [39.9042, 116.4074], size: 0.034 },
      { group: "study", location: [48.1351, 11.582], size: 0.03 },
      { group: "study", location: [47.3769, 8.5417], size: 0.032 },
      { group: "study", location: [48.1173, -1.6778], size: 0.029 },
      { group: "study", location: [38.9072, -77.0369], size: 0.03 },
      { group: "study", location: [30.5088, 117.0635], size: 0.028 },
      { group: "study", location: [45.0703, 7.6869], size: 0.028 },
      { group: "work", location: [48.1351, 11.582], size: 0.029 },
      { group: "work", location: [50.1109, 8.6821], size: 0.028 },
      { group: "work", location: [51.5072, -0.1276], size: 0.028 },
      { group: "work", location: [48.8566, 2.3522], size: 0.028 },
      { group: "work", location: [53.5511, 9.9937], size: 0.028 },
      { group: "travel", location: [40.7128, -74.006], size: 0.022 },
      { group: "travel", location: [13.7563, 100.5018], size: 0.022 },
      { group: "travel", location: [35.6762, 139.6503], size: 0.022 },
      { group: "travel", location: [34.6937, 135.5023], size: 0.021 },
      { group: "travel", location: [35.0116, 135.7681], size: 0.021 },
      { group: "travel", location: [43.6532, -79.3832], size: 0.021 },
      { group: "travel", location: [49.2827, -123.1207], size: 0.021 },
      { group: "travel", location: [31.2304, 121.4737], size: 0.021 },
      { group: "travel", location: [24.4539, 54.3773], size: 0.021 },
      { group: "travel", location: [41.0082, 28.9784], size: 0.021 },
      { group: "travel", location: [22.3193, 114.1694], size: 0.021 },
      { group: "travel", location: [25.033, 121.5654], size: 0.021 },
      { group: "travel", location: [34.3416, 108.9398], size: 0.021 },
      { group: "travel", location: [25.0389, 102.7183], size: 0.021 },
      { group: "travel", location: [59.9311, 30.3609], size: 0.021 },
      { group: "travel", location: [7.8804, 98.3923], size: 0.021 },
      { group: "travel", location: [64.1466, -21.9426], size: 0.021 },
      { group: "travel", location: [36.1408, -5.3536], size: 0.021 },
      { group: "travel", location: [60.1699, 24.9384], size: 0.021 },
      { group: "travel", location: [55.9533, -3.1883], size: 0.021 },
      { group: "travel", location: [51.5072, -0.1276], size: 0.021 },
      { group: "travel", location: [53.3498, -6.2603], size: 0.021 },
      { group: "travel", location: [54.5973, -5.9301], size: 0.021 },
      { group: "travel", location: [40.8518, 14.2681], size: 0.021 },
      { group: "travel", location: [33.749, -84.388], size: 0.021 },
      { group: "travel", location: [36.8969, 30.7133], size: 0.021 },
      { group: "travel", location: [30.5728, 104.0668], size: 0.021 },
      { group: "travel", location: [29.4316, 106.9123], size: 0.021 },
      { group: "travel", location: [45.4642, 9.19], size: 0.021 },
      { group: "travel", location: [45.4408, 12.3155], size: 0.021 },
      { group: "travel", location: [40.4168, -3.7038], size: 0.021 },
      { group: "travel", location: [41.1579, -8.6291], size: 0.021 },
      { group: "travel", location: [38.7223, -9.1393], size: 0.021 },
      { group: "travel", location: [39.6953, 3.0176], size: 0.021 },
      { group: "travel", location: [28.2916, -16.6291], size: 0.021 },
      { group: "travel", location: [30.5928, 114.3055], size: 0.021 },
      { group: "travel", location: [28.2282, 112.9388], size: 0.021 },
      { group: "travel", location: [25.6065, 100.2676], size: 0.021 },
      { group: "travel", location: [52.3676, 4.9041], size: 0.021 },
      { group: "travel", location: [36.0671, 28.0182], size: 0.021 },
      { group: "travel", location: [44.7866, 20.4489], size: 0.021 },
      { group: "travel", location: [43.8563, 18.4131], size: 0.021 },
      { group: "travel", location: [44.4056, 8.9463], size: 0.021 },
      { group: "travel", location: [59.3293, 18.0686], size: 0.021 },
      { group: "travel", location: [36.0671, 120.3826], size: 0.021 },
      { group: "travel", location: [41.8057, 123.4315], size: 0.021 },
      { group: "travel", location: [43.8171, 125.3235], size: 0.021 },
      { group: "travel", location: [29.8683, 121.544], size: 0.021 },
      { group: "collab", location: [48.1351, 11.582], size: 0.028 },
      { group: "collab", location: [47.3769, 8.5417], size: 0.028 },
      { group: "collab", location: [39.9042, 116.4074], size: 0.028 },
      { group: "collab", location: [30.7466, 120.7555], size: 0.027 },
      { group: "collab", location: [46.2044, 6.1432], size: 0.027 },
      { group: "collab", location: [43.6108, 3.8767], size: 0.027 },
      { group: "collab", location: [48.1173, -1.6778], size: 0.027 },
      { group: "collab", location: [51.752, -1.2577], size: 0.027 },
      { group: "collab", location: [50.7374, 7.0982], size: 0.027 },
      { group: "collab", location: [31.8206, 117.229], size: 0.027 }
    ];
    const longArcs = [
      { from: [39.9042, 116.4074], to: [51.5072, -0.1276], groups: ["study", "work"] },
      { from: [47.3769, 8.5417], to: [38.9072, -77.0369], groups: ["study"] },
      { from: [48.1351, 11.582], to: [35.6762, 139.6503], groups: ["study", "travel"] },
      { from: [48.8566, 2.3522], to: [49.2827, -123.1207], groups: ["work", "travel"] },
      { from: [39.9042, 116.4074], to: [43.6532, -79.3832], groups: ["study", "travel"] },
      { from: [51.5072, -0.1276], to: [24.4539, 54.3773], groups: ["work", "travel"] },
      { from: [24.4539, 54.3773], to: [31.2304, 121.4737], groups: ["travel"] },
      { from: [39.9042, 116.4074], to: [13.7563, 100.5018], groups: ["travel"] },
      { from: [48.1351, 11.582], to: [28.2916, -16.6291], groups: ["travel"] },
      { from: [22.3193, 114.1694], to: [34.6937, 135.5023], groups: ["travel"] },
      { from: [48.1351, 11.582], to: [47.3769, 8.5417], groups: ["collab"] },
      { from: [47.3769, 8.5417], to: [46.2044, 6.1432], groups: ["collab"] },
      { from: [46.2044, 6.1432], to: [51.752, -1.2577], groups: ["collab"] },
      { from: [48.1173, -1.6778], to: [43.6108, 3.8767], groups: ["collab"] },
      { from: [39.9042, 116.4074], to: [31.8206, 117.229], groups: ["collab"] },
      { from: [39.9042, 116.4074], to: [30.7466, 120.7555], groups: ["collab"] }
    ];

    const setLegendState = () => {
      if (!cityListRoot) return;
      cityListRoot.querySelectorAll("[data-legend-group]").forEach((node) => {
        const isActive = node.dataset.legendGroup === activeLegendGroup;
        const isInactive = activeLegendGroup && !isActive;
        node.classList.toggle("is-active", isActive);
        node.classList.toggle("is-inactive", Boolean(isInactive));
        node.setAttribute("aria-pressed", isActive ? "true" : "false");
      });
    };

    const renderLegend = () => {
      if (!cityListRoot) return;
      cityListRoot.innerHTML = legendGroups
        .map(
          (group) => `
            <button type="button" class="collaboration-city-chip collaboration-city-chip--${group.key}" data-legend-group="${group.key}" aria-pressed="false">
              <span class="collaboration-city-chip__dot"></span>
              ${group.label}
            </button>
          `
        )
        .join("");
      cityListRoot.querySelectorAll("[data-legend-group]").forEach((button) => {
        button.addEventListener("click", () => {
          const nextGroup = button.dataset.legendGroup;
          activeLegendGroup = activeLegendGroup === nextGroup ? null : nextGroup;
          setLegendState();
          buildGlobe();
        });
      });
      setLegendState();
    };

    const size = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.45);
      return Math.round(canvas.offsetWidth * pixelRatio);
    };

    const animate = () => {
      if (!globe) return;
      phi += 0.0032;
      tick += 0.018;
      globe.update({
        phi,
        arcWidth: 0.24 + Math.sin(tick) * 0.04,
        arcHeight: 0.12 + Math.cos(tick * 0.9) * 0.02
      });
      animationFrame = window.requestAnimationFrame(animate);
    };

    const buildGlobe = () => {
      const dimension = size();
      if (!dimension) return;
      canvas.width = dimension;
      canvas.height = dimension;
      globe?.destroy?.();
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      const activeGroupConfig = legendGroups.find((group) => group.key === activeLegendGroup);
      const visibleCities = activeLegendGroup ? cities.filter((city) => city.group === activeLegendGroup) : cities;
      const activeArcs = activeLegendGroup ? longArcs.filter((arc) => arc.groups.includes(activeLegendGroup)) : longArcs;
      const defaultArcColor = [0.92, 0.62, 0.9];
      const activeArcColor = activeGroupConfig ? [...activeGroupConfig.color] : defaultArcColor;
      globe = createGlobe(canvas, {
        devicePixelRatio: Math.min(window.devicePixelRatio || 1, 1.45),
        width: dimension,
        height: dimension,
        phi: 0,
        theta: 0.22,
        dark: 0.72,
        diffuse: 1.22,
        scale: 1.06,
        mapSamples: 14000,
        mapBrightness: 5.1,
        mapBaseBrightness: 0.34,
        baseColor: [0.22, 0.3, 0.76],
        markerColor: [0.86, 0.9, 0.96],
        glowColor: [0.18, 0.28, 0.72],
        offset: [0, 0],
        opacity: 1,
        context: {
          alpha: true,
          antialias: true
        },
        markers: visibleCities.map((city) => {
          const color = legendGroups.find((group) => group.key === city.group)?.color ?? [0.86, 0.9, 0.96];
          return {
            location: city.location,
            size: city.size,
            color
          };
        }),
        arcs: activeLegendGroup ? activeArcs : longArcs,
        arcColor: activeLegendGroup ? activeArcColor : defaultArcColor,
        arcWidth: 0.24,
        arcHeight: 0.28,
        markerElevation: 0.015
      });
      animate();
    };

    renderLegend();
    buildGlobe();
    resizeObserver = new ResizeObserver(() => buildGlobe());
    resizeObserver.observe(canvas);

    window.addEventListener(
      "pagehide",
      () => {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        resizeObserver?.disconnect?.();
        globe?.destroy?.();
      },
      { once: true }
    );
  } catch (error) {
    console.error("COBE globe init failed:", error);
  }
}

function initDeferredHomeCollaboration(orgLogos = DEFAULT_ORG_LOGOS) {
  const section =
    document.querySelector("#home-collaboration") ||
    document.querySelector("[data-render='collaboration']")?.closest("section");
  if (!section) return;

  let hasStarted = false;
  const start = () => {
    if (hasStarted) return;
    hasStarted = true;
    initCollaborationLogoRotation(orgLogos);
    const schedule = window.requestIdleCallback
      ? window.requestIdleCallback.bind(window)
      : (callback) => window.setTimeout(callback, 140);
    schedule(() => {
      initCobeGlobe().catch((error) => {
        console.error("[3H Lab] render step failed: cobe-globe", error);
      });
    });
  };

  const rect = section.getBoundingClientRect();
  const isAlreadyNearViewport = rect.top < window.innerHeight + 240 && rect.bottom > -180;
  if (isAlreadyNearViewport) {
    start();
    return;
  }

  collaborationSectionObserver?.disconnect?.();
  collaborationSectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        start();
        collaborationSectionObserver?.disconnect?.();
        collaborationSectionObserver = null;
      });
    },
    { rootMargin: "240px 0px 180px 0px", threshold: 0.05 }
  );
  collaborationSectionObserver.observe(section);
}

function renderSimpleCards(selector, items) {
  const target = document.querySelector(selector);
  if (!target) return;
  target.innerHTML = items
    .map(
      (item) => `
        <article class="track-essay-card" id="${item.anchor || ""}">
          <div class="track-strip__index">${item.code || item.value || ""}</div>
          <div>
            <h3>${item.title || item.label}</h3>
            <p>${item.text || item.summary}</p>
            ${item.points ? `<ul class="plain-list detail-list">${item.points.map((point) => `<li>${point}</li>`).join("")}</ul>` : ""}
          </div>
          <div>
            <p class="eyebrow">${item.meta || ""}</p>
            <p>${item.note || item.detail || ""}</p>
          </div>
        </article>
      `
    )
    .join("");
}

function renderHeritage(locale, data, currentLang) {
  const founderGantt = document.querySelector('[data-render="history-founder-gantt"]');
  if (founderGantt) {
    const gantt = translate(locale, "history.founder.gantt", {});
    const ageTicks = gantt.ageTicks || [];
    const yearTicks = gantt.yearTicks || [];
    const milestones = gantt.milestones || [];
    const legend = gantt.legend || [];
    const birth = String(gantt.birth || "1993.04");
    const parseYearMonth = (value) => {
      if (typeof value === "number" && Number.isFinite(value)) {
        return { year: 1993 + Math.floor(value), month: 1, scalar: value };
      }
      const match = String(value || "").match(/^(\d{4})\.(\d{2})$/);
      if (!match) return null;
      const year = Number(match[1]);
      const month = Number(match[2]);
      return {
        year,
        month,
        scalar: year + (month - 1) / 12,
      };
    };
    const birthPoint = parseYearMonth(birth) || { year: 1993, month: 4, scalar: 1993.25 };
    const ageFromYearMonth = (value) => {
      const point = parseYearMonth(value);
      if (!point) return null;
      return point.scalar - birthPoint.scalar;
    };
    const entries = (gantt.entries || [])
      .slice()
      .map((item) => ({
        ...item,
        __startAge: typeof item.start === "number" ? item.start : ageFromYearMonth(item.start),
        __endAge:
          typeof item.end === "number"
            ? item.end
            : ageFromYearMonth(item.end) ?? ageFromYearMonth(item.start),
      }))
      .sort((a, b) => (a.__startAge ?? 0) - (b.__startAge ?? 0));
    const minAge = ageTicks.length ? Math.min(...ageTicks) : 15;
    const maxAge = ageTicks.length ? Math.max(...ageTicks) : 40;
    const ageSpan = Math.max(1, maxAge - minAge);
    const minYear = yearTicks.length ? Math.min(...yearTicks) : 2008;
    const maxYear = yearTicks.length ? Math.max(...yearTicks) : 2032;
    const yearSpan = Math.max(1, maxYear - minYear);
    const agePos = (age) => `${((age - minAge) / ageSpan) * 100}%`;
    const yearPos = (year) => `${((year - minYear) / yearSpan) * 100}%`;

    founderGantt.innerHTML = `
      <div class="founder-gantt">
        <div class="founder-gantt__legend">
          ${legend
            .map(
              (item) => `
                <span class="founder-gantt__legend-item">
                  <i class="founder-gantt__legend-dot founder-gantt__legend-dot--${item.key}"></i>
                  ${item.label}
                </span>
              `
            )
            .join("")}
        </div>

        <div class="founder-gantt__age-axis">
          <div class="founder-gantt__axis-line"></div>
          ${ageTicks
            .map(
              (tick) => `
                <div class="founder-gantt__age-tick" style="left:${agePos(tick)};">
                  <span>${tick}</span>
                </div>
              `
            )
            .join("")}
          <span class="founder-gantt__age-unit">${gantt.ageLabel || ""}</span>
        </div>

        <div class="founder-gantt__body">
          <div class="founder-gantt__grid">
            ${ageTicks
              .map((tick) => `<span class="founder-gantt__grid-line" style="left:${agePos(tick)};"></span>`)
              .join("")}
          </div>
          <div class="founder-gantt__rows">
            ${entries
              .map((item, index) => {
                const start = Number(item.__startAge ?? minAge);
                const end = Number(item.__endAge ?? start + 1);
                const mid = (start + end) / 2;
                const left = agePos(start);
                const width = `${Math.max(5.2, ((end - start) / ageSpan) * 100)}%`;
                const alignEnd = mid > minAge + ageSpan * 0.72;
                const logos = Array.isArray(item.logos) ? item.logos : [];
                return `
                  <article class="founder-gantt__row founder-gantt__row--${item.type}" style="--row-index:${index};">
                    <div class="founder-gantt__row-track">
                      <div class="founder-gantt__bar-wrap" style="left:${left}; width:${width};">
                        <div class="founder-gantt__bar founder-gantt__bar--${item.type}"></div>
                      </div>
                      ${
                        logos.length
                          ? `
                            <div class="founder-gantt__side founder-gantt__side--logo${alignEnd ? " founder-gantt__side--right" : " founder-gantt__side--left"}" style="${alignEnd ? `left:calc(${left} + ${width} + 0.95rem);` : `right:calc(100% - ${left} + 0.95rem);`}">
                              <div class="founder-gantt__logos">
                                ${logos
                                  .map(
                                    (logo, logoIndex) => `
                                      <span class="founder-gantt__logo">
                                        <img src="${logo}" alt="" loading="lazy" decoding="async" style="--logo-index:${logoIndex};" />
                                      </span>
                                    `
                                  )
                                  .join("")}
                              </div>
                            </div>
                          `
                          : ""
                      }
                      <div class="founder-gantt__side founder-gantt__side--text${alignEnd ? " founder-gantt__side--left" : " founder-gantt__side--right"}" style="${alignEnd ? `right:calc(100% - ${left} + 0.95rem);` : `left:calc(${left} + ${width} + 0.95rem);`}">
                        <div class="founder-gantt__title founder-gantt__title--single">${item.title}</div>
                      </div>
                    </div>
                  </article>
                `;
              })
              .join("")}
          </div>
        </div>

        <div class="founder-gantt__milestones">
          <div class="founder-gantt__milestone-axis"></div>
          ${yearTicks
            .map(
              (tick) => `
                <div class="founder-gantt__year-tick" style="left:${yearPos(tick)};">
                  <span>${tick}</span>
                </div>
              `
            )
            .join("")}
          ${milestones
            .map((item) => {
              const reverse = Number(item.year) > minYear + yearSpan * 0.72;
              return `
                <article class="founder-gantt__milestone${reverse ? " founder-gantt__milestone--reverse" : ""}" style="left:${yearPos(item.year)};">
                  <i></i>
                  <strong>${item.year}</strong>
                  <h3>${item.title}</h3>
                  <p>${item.text}</p>
                </article>
              `;
            })
            .join("")}
        </div>
      </div>
    `;
  }

  const founderHighlights = document.querySelector('[data-render="history-founder-highlights"]');
  if (founderHighlights) {
    const items = translate(locale, "history.founder.highlights", []);
    founderHighlights.innerHTML = items.map((item) => `<li>${item}</li>`).join("");
  }

  const tags = document.querySelector('[data-render="history-tech-tags"]');
  if (tags) {
    const items = translate(locale, "history.tech.tags", []);
    tags.innerHTML = items.map((item) => `<span class="chip chip--light">${item}</span>`).join("");
  }

  const techHighlights = document.querySelector('[data-render="history-tech-highlights"]');
  if (techHighlights) {
    const items = translate(locale, "history.tech.highlights", []);
    techHighlights.innerHTML = items
      .map(
        (item) => `
          <article class="chapter-card">
            <div class="metric-number">${item.value}</div>
            <h3>${item.title}</h3>
            <p>${item.text}</p>
          </article>
        `
      )
      .join("");
  }

  const libraryStats = document.querySelector('[data-render="history-library-stats"]');
  if (libraryStats) {
    const items = translate(locale, "history.library.stats", []);
    libraryStats.innerHTML = items
      .map(
        (item) => `
          <article class="chapter-card">
            <div class="metric-number">${item.value}</div>
            <h3>${item.label}</h3>
            <p>${item.text}</p>
          </article>
        `
      )
      .join("");
  }

  const filters = document.querySelector('[data-render="history-library-filters"]');
  const list = document.querySelector('[data-render="history-library"]');
  if (filters && list) {
    const labels = translate(locale, "history.library.filters", {});
    filters.innerHTML = `
      <button class="button button--ghost is-filter-active" type="button" data-lib-filter="all">${labels.all}</button>
      <button class="button button--ghost" type="button" data-lib-filter="publication">${labels.publications}</button>
      <button class="button button--ghost" type="button" data-lib-filter="patent">${labels.patents}</button>
    `;
    const renderItems = (kind) => {
      const items = data.heritageLibrary.filter((item) => kind === "all" || item.type === kind);
      list.innerHTML = items
        .map(
          (item) => `
            <article class="editorial-card">
              <div class="editorial-card__media heritage-abstract" aria-hidden="true"></div>
              <span class="chip">${textFor(item, currentLang, "tag")}</span>
              <h3>${textFor(item, currentLang, "title")}</h3>
              <p>${textFor(item, currentLang, "excerpt")}</p>
            </article>
          `
        )
        .join("");
    };
    renderItems("all");
    filters.querySelectorAll("[data-lib-filter]").forEach((button) => {
      button.addEventListener("click", () => {
        filters.querySelectorAll("[data-lib-filter]").forEach((item) => item.classList.remove("is-filter-active"));
        button.classList.add("is-filter-active");
        renderItems(button.dataset.libFilter);
      });
    });
  }

  const honors = document.querySelector('[data-render="history-honors"]');
  if (honors) {
    const items = translate(locale, "history.honors.items", []);
    honors.innerHTML = items
      .map(
        (item) => `
          <article class="chapter-card">
            <div class="metric-number">${item.code}</div>
            <h3>${item.title}</h3>
            <p>${item.text}</p>
          </article>
        `
      )
      .join("");
  }
}

function renderHedge(locale) {
  renderSimpleCards('[data-render="hedge-sections"]', translate(locale, "hedge.sections", []));
}

function renderHorizon(locale) {
  renderSimpleCards('[data-render="horizon-sections"]', translate(locale, "horizon.sections", []));
}

function renderEditorialList(selector, items, currentLang, count = items.length) {
  const target = document.querySelector(selector);
  if (!target) return;
  target.innerHTML = items
    .slice(0, count)
    .map(
      (item) => `
        <article class="editorial-item">
          <div class="editorial-item__media" aria-hidden="true"></div>
          <span class="chip">${textFor(item, currentLang, "category")}</span>
          <h3>${textFor(item, currentLang, "title")}</h3>
          <p>${textFor(item, currentLang, "excerpt")}</p>
          <small>${item.date}</small>
        </article>
      `
    )
    .join("");
}

function renderHomeNews(selector, items, currentLang, count = 3) {
  const target = document.querySelector(selector);
  if (!target) return;
  const entries = items.slice(0, count);
  const formatDateBadge = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return { day: "--", month: "---", year: "" };
    return {
      day: String(date.getDate()).padStart(2, "0"),
      month: date.toLocaleString("en-GB", { month: "short" }).toUpperCase(),
      year: String(date.getFullYear())
    };
  };

  const renderCard = (item, featured = false) => {
    const badge = formatDateBadge(item.date);
    const flag = buildRegionFlag(item.source || "UN");
    return `
      <article class="home-news-item${featured ? " home-news-item--featured" : ""}">
        <div class="home-news-item__badge">
          <div class="home-news-item__badge-date">
            <span>${badge.day}</span>
            <span>${badge.month}</span>
            <span>${badge.year}</span>
          </div>
          <div class="home-news-item__badge-flag">
            <img class="home-news-item__flag${flag.shape === "square" ? " is-square" : ""}" src="${flag.src}" alt="${flag.alt}" loading="lazy" decoding="async">
          </div>
        </div>
        <div class="home-news-item__media" aria-hidden="true"></div>
        <div class="home-news-item__content">
          <div class="home-news-item__meta">
            <span class="home-news-item__type">NEWS</span>
            <span class="home-news-item__category">${textFor(item, currentLang, "category")}</span>
          </div>
          <h3>${textFor(item, currentLang, "title")}</h3>
          ${featured ? `<p>${textFor(item, currentLang, "summary")}</p>` : ""}
        </div>
      </article>
    `;
  };

  if (!entries.length) {
    target.innerHTML = "";
    return;
  }

  target.innerHTML = `
    <div class="home-news__featured">
      ${renderCard(entries[0], true)}
    </div>
    <div class="home-news__grid">
      ${entries
        .slice(1)
        .map((item) => renderCard(item, false))
        .join("")}
    </div>
  `;
}

function renderEventList(selector, items, currentLang, count = items.length) {
  const target = document.querySelector(selector);
  if (!target) return;
  target.innerHTML = items
    .slice(0, count)
    .map(
      (item) => `
        <article class="event-item">
          <div class="event-item__media" aria-hidden="true"></div>
          <div class="event-item__content">
            <span class="event-item__date">${item.date}</span>
            <span class="chip">${textFor(item, currentLang, "category")}</span>
            <h3>${textFor(item, currentLang, "title")}</h3>
            <p>${textFor(item, currentLang, "location")}</p>
          </div>
        </article>
      `
    )
    .join("");
}

function renderAbout(locale) {
  const chaptersTarget = document.querySelector('[data-render="about-chapters"]');
  if (chaptersTarget) {
    const chapters = translate(locale, "about.chapters.items", []);
    chaptersTarget.innerHTML = chapters
      .map(
        (item) => `
          <article class="chapter-card">
            <h3>${item.title}</h3>
            <p>${item.text}</p>
          </article>
        `
      )
      .join("");
  }

  const metricsTarget = document.querySelector('[data-render="about-metrics"]');
  if (metricsTarget) {
    const metrics = translate(locale, "about.metrics.items", []);
    metricsTarget.innerHTML = metrics
      .map(
        (item) => `
          <article class="chapter-card">
            <div class="metric-number">${item.value}</div>
            <h3>${item.label}</h3>
            <p>${item.text}</p>
          </article>
        `
      )
      .join("");
  }

  const timelineTarget = document.querySelector('[data-render="timeline"]');
  if (timelineTarget) {
    const items = translate(locale, "about.timeline.items", []);
    timelineTarget.innerHTML = items
      .map(
        (item) => `
          <article class="timeline-entry">
            <div class="timeline-entry__year">${item.year}</div>
            <div>
              <h3>${item.title}</h3>
              <p>${item.text}</p>
            </div>
          </article>
        `
      )
      .join("");
  }
}

function getTeamData(locale) {
  const localized = translate(locale, "team", {});
  return {
    ...TEAM_FALLBACK,
    ...localized,
    hero: {
      ...TEAM_FALLBACK.hero,
      ...(localized.hero || {})
    },
    founder: {
      ...TEAM_FALLBACK.founder,
      ...(localized.founder || {})
    },
    provinces: Array.isArray(localized.provinces) && localized.provinces.length ? localized.provinces : TEAM_FALLBACK.provinces,
    ministries: Array.isArray(localized.ministries) && localized.ministries.length ? localized.ministries : TEAM_FALLBACK.ministries
  };
}

function getTeamAvatarMarkup(member, index) {
  if (member.avatar === "image") {
    return `
      <div class="team-card__avatar team-card__avatar--portrait" aria-hidden="true">
        <img src="/assets/img/footer/profile-pic.png" alt="" loading="lazy" decoding="async">
      </div>
    `;
  }

  const initials = String(member.name || "")
    .split(/[\s/.-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return `
    <div class="team-card__avatar team-card__avatar--glyph team-card__avatar--tone-${(index % 6) + 1}" aria-hidden="true">
      <span>${initials || "AI"}</span>
    </div>
  `;
}

function renderTeamSectionTabs({ target, groups, defaultKey, countLabel = "个角色" }) {
  if (!target || !Array.isArray(groups) || !groups.length) return;

  target.innerHTML = `
    <div class="team-switch">
      <div class="team-tabs" role="tablist" data-team-switch-tabs></div>
      <div class="team-panel" data-team-switch-panel></div>
    </div>
  `;

  const panel = target.querySelector("[data-team-switch-panel]");
  const tabsWrap = target.querySelector("[data-team-switch-tabs]");
  let activeKey = defaultKey || groups[0].key;

  const renderTabs = () => {
    if (!tabsWrap) return;
    tabsWrap.innerHTML = groups
      .map((group, index) => {
        const isActive = group.key === activeKey;
        return `
          <button
            class="team-tab${isActive ? " is-active" : ""}"
            type="button"
            role="tab"
            aria-selected="${isActive ? "true" : "false"}"
            data-team-switch-tab="${group.key}"
          >
            <span class="team-tab__index">${String(index + 1).padStart(2, "0")}</span>
            <span class="team-tab__text">
              <span class="team-tab__label">${group.title}${isActive && group.titleEn ? ` <span class="team-tab__dot">·</span> <span class="team-tab__sub">${group.titleEn}</span>` : ""}</span>
            </span>
          </button>
        `;
      })
      .join("");

    const activeTab = tabsWrap.querySelector(".team-tab.is-active");
    if (activeTab) {
      const lineEnd = activeTab.offsetLeft + activeTab.offsetWidth;
      tabsWrap.style.setProperty("--team-tab-line-end", `${lineEnd}px`);
    }

    Array.from(tabsWrap.querySelectorAll("[data-team-switch-tab]")).forEach((tab) => {
      tab.addEventListener("click", () => {
        const nextKey = tab.dataset.teamSwitchTab;
        if (!nextKey || nextKey === activeKey) return;
        activeKey = nextKey;
        renderTabs();
        renderPanel();
      });
    });
  };

  const renderPanel = () => {
    const activeGroup = groups.find((item) => item.key === activeKey) || groups[0];
    if (!panel) return;

    panel.innerHTML = `
      <div class="team-group-meta">
        <div>
          <h3>${activeGroup.chiefTitle} · ${activeGroup.chiefName}</h3>
          <p class="team-group-meta__summary">${activeGroup.summary}</p>
        </div>
        <p class="team-group-meta__count">${activeGroup.members.length} ${countLabel}</p>
      </div>
      <div class="team-grid${activeGroup.members.length === 1 ? " team-grid--compact" : ""}">
        ${activeGroup.members
          .map(
            (member, index) => `
              <article class="team-card${member.lead ? " team-card--lead" : ""}${member.role === activeGroup.chiefTitle || member.name === activeGroup.chiefName ? " team-card--chief" : ""}">
                ${getTeamAvatarMarkup(member, index)}
                <div class="team-card__body">
                  <p class="team-card__role">${member.role}</p>
                  <h4>${member.name}</h4>
                  <p class="team-card__title">${member.title}</p>
                  <p class="team-card__specialty">${member.specialty}</p>
                  <p class="team-card__duty">${member.duty}</p>
                </div>
              </article>
            `
          )
          .join("")}
      </div>
    `;
  };

  renderTabs();
  renderPanel();
}

function renderTeam(locale) {
  const target = document.querySelector('[data-render="team-page"]');
  if (!target) return;

  const content = getTeamData(locale);
  const provinces = Array.isArray(content.provinces) ? content.provinces : [];
  const ministries = Array.isArray(content.ministries) ? content.ministries : [];
  if (!provinces.length || !ministries.length) return;

  target.innerHTML = `
    <div class="team-shell">
      <section class="team-intro">
        <div class="section-heading">
          <span class="section-heading__marker"></span>
          <h2>${content.founderTitle || TEAM_FALLBACK.founderTitle}</h2>
        </div>
        <div class="team-founder">
          <div class="team-founder__portrait" aria-hidden="true">
            <img src="/assets/img/footer/profile-pic.png" alt="" loading="lazy" decoding="async">
          </div>
          <div class="team-founder__body">
            <p class="team-card__role">${content.founder.role}</p>
            <h2 class="team-founder__name">${content.founder.name}</h2>
            <p class="team-founder__title">${content.founder.title}</p>
            <p class="team-founder__specialty">${content.founder.specialty}</p>
            <p class="team-founder__summary">${content.founder.summary}</p>
            <ul class="plain-list team-founder__list">
              ${(content.founder.highlights || [])
                .map((item) => `<li>${item}</li>`)
                .join("")}
            </ul>
          </div>
        </div>
      </section>

      <section class="team-stage">
        <div class="section-heading">
          <span class="section-heading__marker section-heading__marker--alt"></span>
          <h2>${content.provincesTitle || TEAM_FALLBACK.provincesTitle}</h2>
        </div>
        <p class="team-section-summary">${content.provincesSummary || TEAM_FALLBACK.provincesSummary}</p>
        <div data-team-provinces></div>
      </section>

      <section class="team-stage">
        <div class="section-heading">
          <span class="section-heading__marker"></span>
          <h2>${content.ministriesTitle || TEAM_FALLBACK.ministriesTitle}</h2>
        </div>
        <p class="team-section-summary">${content.ministriesSummary || TEAM_FALLBACK.ministriesSummary}</p>
        <div data-team-ministries></div>
      </section>
    </div>
  `;

  renderTeamSectionTabs({
    target: target.querySelector("[data-team-provinces]"),
    groups: provinces,
    defaultKey: provinces[0].key,
    countLabel: "位 Agent"
  });

  renderTeamSectionTabs({
    target: target.querySelector("[data-team-ministries]"),
    groups: ministries,
    defaultKey: ministries[0].key,
    countLabel: "位尚書/干员"
  });
}

function renderTracksPage(data, locale, currentLang) {
  const target = document.querySelector('[data-render="tracks-page"]');
  if (target) {
    target.innerHTML = data.tracks
      .map(
        (track) => `
          <article class="track-essay-card">
            <div class="track-strip__index">${String(track.order).padStart(2, "0")}</div>
            <div>
              <h3>${textFor(track, currentLang, "title")}</h3>
              <p>${textFor(track, currentLang, "summary")}</p>
              <div class="track-strip__meta">
                ${listFor(track, currentLang, "keywords").map((word) => `<span class="chip">${word}</span>`).join("")}
              </div>
            </div>
            <div>
              <p class="eyebrow">${translate(locale, "tracks.relatedLabel")}</p>
              <p>${textFor(track, currentLang, "subtitle")}</p>
            </div>
          </article>
        `
      )
      .join("");
  }

  const mapTarget = document.querySelector('[data-render="track-map"]');
  if (mapTarget) {
    const points = [
      { title: textFor(data.tracks[0], currentLang, "title"), top: "16%", left: "16%" },
      { title: textFor(data.tracks[1], currentLang, "title"), top: "26%", right: "14%" },
      { title: textFor(data.tracks[2], currentLang, "title"), top: "48%", left: "10%" },
      { title: textFor(data.tracks[3], currentLang, "title"), top: "58%", right: "18%" },
      { title: textFor(data.tracks[4], currentLang, "title"), bottom: "18%", left: "24%" },
      { title: textFor(data.tracks[5], currentLang, "title"), bottom: "14%", right: "10%" }
    ];
    mapTarget.innerHTML = points
      .map((point) => {
        const style = Object.entries(point)
          .filter(([key]) => ["top", "left", "right", "bottom"].includes(key))
          .map(([key, value]) => `${key}:${value}`)
          .join(";");
        return `<span class="track-map-node" style="${style}">${point.title}</span>`;
      })
      .join("");
  }
}

function renderExperimentsPage(data, currentLang) {
  const target = document.querySelector('[data-render="experiments-page"]');
  if (!target) return;
  target.innerHTML = data.experiments
    .map(
      (item) => `
        <article class="editorial-card">
          <div class="editorial-card__media" aria-hidden="true"></div>
          <span class="chip">${textFor(item, currentLang, "category")}</span>
          <h3>${textFor(item, currentLang, "title")}</h3>
          <p>${textFor(item, currentLang, "excerpt")}</p>
          <div class="track-strip__meta">
            ${listFor(item, currentLang, "tags").map((tag) => `<span class="chip">${tag}</span>`).join("")}
          </div>
        </article>
      `
    )
    .join("");
}

function renderLibraryPage(data, currentLang) {
  const target = document.querySelector('[data-render="library-page"]');
  if (!target) return;
  target.innerHTML = data.resources
    .map(
      (item) => `
        <article class="resource-row">
          <div class="resource-row__meta">
            <h3>${textFor(item, currentLang, "title")}</h3>
            <p>${textFor(item, currentLang, "description")}</p>
          </div>
          <span class="chip">${textFor(item, currentLang, "type")}</span>
          <a class="button button--ghost" href="/access.html">${textFor(item, currentLang, "action")}</a>
        </article>
      `
    )
    .join("");
}

function formatPublicationDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const day = String(date.getDate()).padStart(2, "0");
  const month = date.toLocaleString("en-GB", { month: "short" }).toUpperCase();
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

function renderPublicationsPage(data, locale, currentLang) {
  const target = document.querySelector('[data-render="publications-page"]');
  if (!target) return;

  const labels = translate(locale, "publications", {});
  const items = Array.isArray(data.publications) ? [...data.publications] : [];
  const keywordFrequency = items
    .flatMap((item) => splitKeywords(textFor(item, currentLang, "policy")))
    .reduce((acc, keyword) => {
      acc[keyword] = (acc[keyword] || 0) + 1;
      return acc;
    }, {});
  const policyOptions = Object.entries(keywordFrequency)
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0], currentLang === "zh" ? "zh-CN" : "en");
    })
    .slice(0, 20)
    .map(([keyword]) => keyword);
  const typeCounts = items.reduce((acc, item) => {
    const type = textFor(item, currentLang, "type");
    if (!type) return acc;
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});
  const typeOptions = Object.entries(typeCounts)
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0], currentLang === "zh" ? "zh-CN" : "en");
    })
    .map(([type]) => type);

  target.innerHTML = `
    <div class="publications-shell">
      <section class="publications-main">
        <div class="publications-toolbar">
          <div class="publications-toolbar__meta">
            <p class="publications-result-count" data-publication-count></p>
            <label class="publications-sort">
              <span>${labels.sortLabel ?? "Sort by"}</span>
              <select data-publication-sort>
                <option value="date-desc">${labels.sortDateDesc ?? "Publication date"}</option>
                <option value="date-asc">${labels.sortDateAsc ?? "Oldest first"}</option>
                <option value="title-asc">${labels.sortTitleAsc ?? "Title A-Z"}</option>
              </select>
            </label>
          </div>
        </div>
        <div class="publications-list" data-publication-list></div>
      </section>
      <aside class="publications-filter">
        <div class="publications-filter__group">
          <div class="publications-filter__head">
            <h3>${labels.typeTitle ?? "Content type"}</h3>
          </div>
          <div class="publications-type-list">
            ${typeOptions
              .map(
                (type) => `
                  <label class="publications-type-row">
                    <input type="checkbox" value="${type}" data-publication-type />
                    <span class="publications-type-row__label">${type}</span>
                    <span class="publications-type-row__count">${typeCounts[type] ?? 0}</span>
                  </label>
                `
              )
              .join("")}
          </div>
        </div>
        <div class="publications-filter__group">
          <div class="publications-filter__head">
            <h3>${labels.policyTitle ?? "Themes"}</h3>
          </div>
          <label class="publications-search publications-search--sidebar">
            <span class="sr-only">${labels.searchLabel ?? "Search"}</span>
            <span class="publications-search__icon" aria-hidden="true">⌕</span>
            <input type="search" placeholder="${labels.searchPlaceholder ?? "Search by keywords"}" data-publication-search aria-label="${labels.searchLabel ?? "Search"}" />
          </label>
          <div class="publications-filter__options">
            ${policyOptions
              .map(
                (policy) => `
                  <label class="publications-check">
                    <input type="checkbox" value="${policy}" data-publication-policy />
                    <span class="publications-check__tag">${policy}</span>
                  </label>
                `
              )
              .join("")}
          </div>
        </div>
      </aside>
    </div>
  `;

  const list = target.querySelector("[data-publication-list]");
  const count = target.querySelector("[data-publication-count]");
  const search = target.querySelector("[data-publication-search]");
  const sort = target.querySelector("[data-publication-sort]");
  const policyChecks = Array.from(target.querySelectorAll("[data-publication-policy]"));
  const typeChecks = Array.from(target.querySelectorAll("[data-publication-type]"));

  const makeExclusive = (inputs) => {
    inputs.forEach((input) => {
      input.addEventListener("change", () => {
        if (!input.checked) {
          renderList();
          return;
        }
        inputs.forEach((peer) => {
          if (peer !== input) peer.checked = false;
        });
        renderList();
      });
    });
  };

  const renderList = () => {
    const keyword = String(search?.value || "").trim().toLowerCase();
    const selectedPolicies = policyChecks.filter((input) => input.checked).map((input) => input.value);
    const selectedTypes = typeChecks.filter((input) => input.checked).map((input) => input.value);
    const sortValue = String(sort?.value || "date-desc");

    let filtered = items.filter((item) => {
      const title = textFor(item, currentLang, "title");
      const summary = textFor(item, currentLang, "summary");
      const policy = textFor(item, currentLang, "policy");
      const type = textFor(item, currentLang, "type");
      const category = textFor(item, currentLang, "category");
      const venue = textFor(item, currentLang, "venue");
      const authors = textFor(item, currentLang, "authors");
      const keywords = splitKeywords(policy);
      const haystack = [title, summary, policy, type, category, venue, authors, ...keywords].join(" ").toLowerCase();

      if (keyword && !haystack.includes(keyword)) return false;
      if (selectedPolicies.length && !selectedPolicies.some((selected) => keywords.includes(selected))) return false;
      if (selectedTypes.length && !selectedTypes.includes(type)) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (sortValue === "date-asc") return new Date(a.date) - new Date(b.date);
      if (sortValue === "title-asc") return textFor(a, currentLang, "title").localeCompare(textFor(b, currentLang, "title"));
      return new Date(b.date) - new Date(a.date);
    });

    if (count) {
      count.textContent = `${filtered.length} ${labels.resultsLabel ?? "result(s)"}`;
    }

    if (!list) return;
    list.innerHTML = filtered
      .map(
        (item) => {
          const displayDate = textFor(item, currentLang, "displayDate") || formatPublicationDate(item.date);
          const venue = textFor(item, currentLang, "venue");
          const authors = textFor(item, currentLang, "authors");
          const keywords = splitKeywords(textFor(item, currentLang, "policy"));
          const summary = textFor(item, currentLang, "summary");
          const detailHref = item.slug && item.slug !== "#" ? item.slug : item.link || item.pdf || "#";
          const actionHref = item.link || item.pdf || item.slug || "#";
          const actionLabel = textFor(item, currentLang, "linkLabel") || labels.openLink || "链接";
          const detailAttrs = detailHref !== "#" ? ' target="_blank" rel="noreferrer"' : "";
          const actionAttrs = actionHref !== "#" ? ' target="_blank" rel="noreferrer"' : "";
          const isCompact = !venue && !summary;
          return `
          <article class="publication-row${isCompact ? " publication-row--compact" : ""}">
            <div class="publication-row__main">
              <div class="publication-row__meta">
                <span>${displayDate}</span>
                <span class="publication-row__type">${textFor(item, currentLang, "type")}</span>
              </div>
              <h3>${textFor(item, currentLang, "title")}</h3>
              ${authors ? `<p class="publication-row__authors">${authors}</p>` : ""}
              ${venue ? `<p class="publication-row__summary publication-row__summary--venue">${venue}</p>` : ""}
              ${
                keywords.length
                  ? `<div class="publication-row__policy">${keywords
                      .map((keyword) => `<span class="chip publication-row__tag">${keyword}</span>`)
                      .join("")}</div>`
                  : ""
              }
              ${summary ? `<p class="publication-row__summary">${summary}</p>` : ""}
            </div>
            <div class="publication-row__actions">
              <a class="publication-row__read" href="${detailHref}"${detailAttrs}>${labels.readMore ?? "Read more"}</a>
              <a class="publication-row__pdf" href="${actionHref}"${actionAttrs}>${actionLabel}</a>
            </div>
          </article>
        `;
        }
      )
      .join("");
  };

  search?.addEventListener("input", renderList);
  sort?.addEventListener("change", renderList);
  makeExclusive(policyChecks);
  makeExclusive(typeChecks);
  renderList();
}

function renderNewsPage(data, locale, currentLang) {
  const target = document.querySelector('[data-render="news-page"]');
  if (!target) return;

  const labels = translate(locale, "news", {});
  const items = Array.isArray(data.news) ? [...data.news] : [];
  const categories = [...new Set(items.map((item) => textFor(item, currentLang, "category")).filter(Boolean))];

  target.innerHTML = `
    <div class="news-shell">
      <div class="news-head">
        <div class="news-tabs" data-news-tabs>
          <button class="news-tab is-active" type="button" data-news-tab="all">${labels.allTab ?? "All"}</button>
          ${categories
            .map(
              (category) => `
                <button class="news-tab" type="button" data-news-tab="${category}">${category}</button>
              `
            )
            .join("")}
        </div>
        <p class="news-count" data-news-count></p>
      </div>
      <div class="news-list" data-news-list></div>
    </div>
  `;

  const count = target.querySelector("[data-news-count]");
  const list = target.querySelector("[data-news-list]");
  const tabs = Array.from(target.querySelectorAll("[data-news-tab]"));
  let activeCategory = "all";

  const renderList = () => {
    const filtered =
      activeCategory === "all"
        ? items
        : items.filter((item) => textFor(item, currentLang, "category") === activeCategory);

    filtered.sort((a, b) => new Date(b.date) - new Date(a.date));

    if (count) {
      count.textContent = `${filtered.length} ${labels.resultsLabel ?? "articles"}`;
    }

    if (!list) return;
    if (!filtered.length) {
      list.innerHTML = `<p class="news-empty">${labels.empty ?? "No news available in this category yet."}</p>`;
      return;
    }

    list.innerHTML = filtered
      .map(
        (item) => `
          <article class="news-row">
            <div class="news-row__main">
              <div class="news-row__meta">
                <span>${formatPublicationDate(item.date)}</span>
                <span class="news-row__category">${textFor(item, currentLang, "category")}</span>
              </div>
              <h3>${textFor(item, currentLang, "title")}</h3>
              <p class="news-row__summary">${textFor(item, currentLang, "summary")}</p>
            </div>
            <div class="news-row__actions">
              <a class="news-row__read" href="${item.slug || "#"}">${labels.readMore ?? "Read more"}</a>
            </div>
          </article>
        `
      )
      .join("");
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const nextCategory = tab.dataset.newsTab || "all";
      if (activeCategory === nextCategory) {
        return;
      }
      activeCategory = nextCategory;
      tabs.forEach((node) => node.classList.toggle("is-active", node === tab));
      renderList();
    });
  });

  renderList();
}

function buildSearchIndex(data, locale, currentLang) {
  const items = [];
  const pushEntry = (type, title, summary, href) => {
    if (!title) return;
    items.push({ type, title, summary: summary || "", href: href || "#" });
  };

  pushEntry("about", translate(locale, "about.hero.title"), translate(locale, "about.hero.summary"), "/about.html");
  pushEntry("team", translate(locale, "team.hero.title", TEAM_FALLBACK.hero.title), translate(locale, "team.hero.summary", TEAM_FALLBACK.hero.summary), "/team.html");
  pushEntry("history", translate(locale, "history.hero.title"), translate(locale, "history.hero.summary"), "/history.html");
  pushEntry("hedge", translate(locale, "hedge.hero.title"), translate(locale, "hedge.hero.summary"), "/hedge.html");
  pushEntry("horizon", translate(locale, "horizon.hero.title"), translate(locale, "horizon.hero.summary"), "/horizon.html");
  pushEntry("track", translate(locale, "tracks.hero.title"), translate(locale, "tracks.hero.summary"), "/tracks.html");
  pushEntry("experiment", translate(locale, "experiments.hero.title"), translate(locale, "experiments.hero.summary"), "/experiments.html");
  pushEntry("note", translate(locale, "notes.hero.title"), translate(locale, "notes.hero.summary"), "/notes.html");
  pushEntry("library", translate(locale, "library.hero.title"), translate(locale, "library.hero.summary"), "/library.html");
  pushEntry("talk", translate(locale, "talks.hero.title"), translate(locale, "talks.hero.summary"), "/talks.html");
  pushEntry("news", translate(locale, "news.hero.title"), translate(locale, "news.hero.summary"), "/news.html");
  pushEntry("publication", translate(locale, "publications.hero.title"), translate(locale, "publications.hero.summary"), "/publications.html");

  const teamContent = getTeamData(locale);
  [ ...(teamContent.provinces || []), ...(teamContent.ministries || []) ].forEach((group) => {
    pushEntry("team", group.title, group.summary, "/team.html");
    (group.members || []).forEach((member) => {
      pushEntry("team", `${member.name} · ${member.role}`, `${member.title} ${member.specialty} ${member.duty}`, "/team.html");
    });
  });

  (data.tracks || []).forEach((item) => {
    pushEntry("track", textFor(item, currentLang, "title"), textFor(item, currentLang, "summary"), "/tracks.html");
  });
  (data.experiments || []).forEach((item) => {
    pushEntry("experiment", textFor(item, currentLang, "title"), textFor(item, currentLang, "excerpt"), "/experiments.html");
  });
  (data.notes || []).forEach((item) => {
    pushEntry("note", textFor(item, currentLang, "title"), textFor(item, currentLang, "excerpt"), "/notes.html");
  });
  (data.resources || []).forEach((item) => {
    pushEntry("library", textFor(item, currentLang, "title"), textFor(item, currentLang, "description"), "/library.html");
  });
  (data.talks || []).forEach((item) => {
    pushEntry("talk", textFor(item, currentLang, "title"), textFor(item, currentLang, "location"), "/talks.html");
  });
  (data.news || []).forEach((item) => {
    pushEntry("news", textFor(item, currentLang, "title"), textFor(item, currentLang, "summary"), item.slug || "/news.html");
  });
  (data.publications || []).forEach((item) => {
    pushEntry("publication", textFor(item, currentLang, "title"), textFor(item, currentLang, "summary"), item.slug || "/publications.html");
  });
  return items;
}

function renderSearchPage(data, locale, currentLang) {
  const target = document.querySelector('[data-render="search-page"]');
  if (!target) return;

  const labels = translate(locale, "search", {});
  const typeLabels = labels.types || {};
  const index = buildSearchIndex(data, locale, currentLang);
  const types = [...new Set(index.map((item) => item.type))];
  const params = new URLSearchParams(window.location.search);
  const initialQuery = params.get("q") || "";

  target.innerHTML = `
    <div class="search-shell">
      <div class="search-head">
        <label class="publications-search search-shell__input">
          <span class="sr-only">${labels.searchLabel ?? "Search"}</span>
          <input type="search" value="${initialQuery.replace(/"/g, "&quot;")}" placeholder="${labels.searchPlaceholder ?? "Search"}" data-site-search />
          <span class="publications-search__icon" aria-hidden="true">⌕</span>
        </label>
        <div class="news-tabs" data-search-tabs>
          <button class="news-tab is-active" type="button" data-search-type="all">${labels.allTab ?? "All"}</button>
          ${types
            .map(
              (type) => `
                <button class="news-tab" type="button" data-search-type="${type}">${typeLabels[type] ?? type}</button>
              `
            )
            .join("")}
        </div>
        <p class="news-count" data-search-count></p>
      </div>
      <div class="search-list" data-search-list></div>
    </div>
  `;

  const input = target.querySelector("[data-site-search]");
  const count = target.querySelector("[data-search-count]");
  const list = target.querySelector("[data-search-list]");
  const tabs = Array.from(target.querySelectorAll("[data-search-type]"));
  let activeType = "all";

  const updateQueryString = (value) => {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set("q", value);
    else url.searchParams.delete("q");
    window.history.replaceState({}, "", url);
  };

  const renderList = () => {
    const keyword = String(input?.value || "").trim().toLowerCase();
    updateQueryString(keyword);
    let filtered = index.filter((item) => {
      const haystack = `${item.title} ${item.summary} ${typeLabels[item.type] || item.type}`.toLowerCase();
      if (activeType !== "all" && item.type !== activeType) return false;
      if (keyword && !haystack.includes(keyword)) return false;
      return true;
    });

    if (count) count.textContent = `${filtered.length} ${labels.resultsLabel ?? "results"}`;
    if (!list) return;
    if (!filtered.length) {
      list.innerHTML = `<p class="news-empty">${labels.empty ?? "No matching results yet."}</p>`;
      return;
    }
    list.innerHTML = filtered
      .map(
        (item) => `
          <article class="search-row">
            <div class="search-row__meta">
              <span class="chip">${typeLabels[item.type] ?? item.type}</span>
            </div>
            <h3><a href="${item.href}">${item.title}</a></h3>
            <p>${item.summary}</p>
          </article>
        `
      )
      .join("");
  };

  input?.addEventListener("input", renderList);
  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeType = tab.dataset.searchType || "all";
      tabs.forEach((node) => node.classList.toggle("is-active", node === tab));
      renderList();
    });
  });

  renderList();
}

function renderAccess(locale) {
  const listTarget = document.querySelector('[data-render="access-points"]');
  if (listTarget) {
    const items = translate(locale, "access.info.items", []);
    listTarget.innerHTML = items.map((item) => `<li>${item}</li>`).join("");
  }

  const form = document.querySelector("[data-access-form]");
  const status = document.querySelector("[data-access-status]");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const formData = new FormData(form);
      const username = String(formData.get("username") || "").trim();
      createPreviewSession(username || "lab-guest");
      if (status) status.textContent = translate(locale, "access.form.success");
      window.setTimeout(() => {
        window.location.href = "/dashboard.html";
      }, 450);
    });
  }
}

function renderDashboard(data, locale, currentLang) {
  const dashboardRoot = document.querySelector('[data-render="dashboard-kpis"]');
  if (!dashboardRoot) return;

  const roleNode = document.querySelector("[data-dashboard-role]");
  const session = getSession();

  if (!hasSession()) {
    window.location.href = "/access.html";
    return;
  }

  if (roleNode) roleNode.textContent = session?.role || translate(locale, "dashboard.previewRole");

  const kpiTarget = document.querySelector('[data-render="dashboard-kpis"]');
  if (kpiTarget) {
    kpiTarget.innerHTML = data.dashboard.kpis[currentLang || "en"]
      .map(
        (item) => `
          <article class="dashboard-kpi">
            <div class="dashboard-kpi__label">${item.label}</div>
            <div class="dashboard-kpi__value">${item.value}</div>
            <p>${item.text}</p>
          </article>
        `
      )
      .join("");
  }

  renderEditorialList('[data-render="dashboard-updates"]', data.notes, currentLang, 2);

  const filesTarget = document.querySelector('[data-render="dashboard-files"]');
  if (filesTarget) {
    filesTarget.innerHTML = data.dashboard.files[currentLang || "en"]
      .map(
        (item) => `
          <article class="resource-row">
            <div class="resource-row__meta">
              <h3>${item.title}</h3>
              <p>${item.description}</p>
            </div>
            <span class="chip">${item.scope}</span>
            <button class="button button--ghost" type="button">${item.action}</button>
          </article>
        `
      )
      .join("");
  }

  const profileTarget = document.querySelector('[data-render="dashboard-profile"]');
  if (profileTarget) {
    profileTarget.innerHTML = data.dashboard.profile[currentLang || "en"]
      .map(
        (item) => `
          <div class="profile-item">
            <small>${item.label}</small>
            <strong>${item.value === "__USERNAME__" ? session?.username || "guest" : item.value}</strong>
          </div>
        `
      )
      .join("");
  }

  const activityTarget = document.querySelector('[data-render="dashboard-activity"]');
  if (activityTarget) {
    activityTarget.innerHTML = data.dashboard.activity[currentLang || "en"]
      .map(
        (item) => `
          <article class="activity-item">
            <h3>${item.title}</h3>
            <p>${item.text}</p>
          </article>
        `
      )
      .join("");
  }

  const signoutButton = document.querySelector("[data-signout]");
  if (signoutButton) {
    signoutButton.addEventListener("click", () => {
      clearSession();
      window.location.href = "/access.html";
    });
  }
}

function initReveal() {
  const nodes = Array.from(document.querySelectorAll(".reveal"));
  if (!nodes.length) return;

  const shouldRevealNow = (node) => {
    const rect = node.getBoundingClientRect();
    return rect.top < window.innerHeight * 0.96 && rect.bottom > 0;
  };

  nodes.forEach((node) => {
    if (shouldRevealNow(node)) node.classList.add("is-visible");
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("is-visible");
      });
    },
    { threshold: 0.12 }
  );
  nodes.forEach((node) => observer.observe(node));
}

function runRenderStep(label, task) {
  try {
    return task();
  } catch (error) {
    console.error(`[3H Lab] render step failed: ${label}`, error);
    return null;
  }
}

async function main() {
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  const currentLang = setLanguage(urlLang || resolveInitialLanguage());
  const locale = await loadLocale(currentLang);
  const [data, orgLogos] = await Promise.all([loadAllData(), loadOrgLogos()]);

  runRenderStep("header", () => renderHeader(locale, currentLang, data));
  runRenderStep("footer", () => renderFooter(locale));
  runRenderStep("footer-scene", () => initFooterScene());
  runRenderStep("apply-locale", () => applyLocaleToDom(locale));

  runRenderStep("hero-carousel", () => renderHeroCarousel(locale, currentLang));
  runRenderStep("sdg-post", () => renderSdgPost(locale, currentLang));
  runRenderStep("focus", () => renderFocus(locale));
  runRenderStep("home-spotlight", () => renderHomeSpotlight(locale));
  runRenderStep("pathway", () => renderPathway(locale));
  runRenderStep("collaboration", () => renderCollaboration(locale));
  runRenderStep("collaboration-deferred", () => initDeferredHomeCollaboration(orgLogos));
  runRenderStep("home-news", () => renderHomeNews('[data-render="latest-home-news"]', data.news, currentLang, 3));
  runRenderStep("about", () => renderAbout(locale));
  runRenderStep("team", () => renderTeam(locale));
  runRenderStep("tracks-page", () => renderTracksPage(data, locale, currentLang));
  runRenderStep("experiments-page", () => renderExperimentsPage(data, currentLang));
  runRenderStep("notes-page", () => renderEditorialList('[data-render="notes-page"]', data.notes, currentLang, data.notes.length));
  runRenderStep("library-page", () => renderLibraryPage(data, currentLang));
  runRenderStep("news-page", () => renderNewsPage(data, locale, currentLang));
  runRenderStep("publications-page", () => renderPublicationsPage(data, locale, currentLang));
  runRenderStep("search-page", () => renderSearchPage(data, locale, currentLang));
  runRenderStep("talks-page", () => renderEventList('[data-render="talks-page"]', data.talks, currentLang, data.talks.length));
  runRenderStep("access", () => renderAccess(locale));
  runRenderStep("dashboard", () => renderDashboard(data, locale, currentLang));
  runRenderStep("history", () => renderHeritage(locale, data, currentLang));
  runRenderStep("hedge", () => renderHedge(locale));
  runRenderStep("horizon", () => renderHorizon(locale));
  runRenderStep("reveal", () => initReveal());
}

main().catch((error) => {
  console.error("3H Lab bootstrap error:", error);
});
