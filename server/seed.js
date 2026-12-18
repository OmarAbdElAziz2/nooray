require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connect, disconnect, DB_NAME } = require('./db');
const Product = require('./models/Product');
const Category = require('./models/Category');
const Branch = require('./models/Branch');
const Post = require('./models/Post');
const Review = require('./models/Review');
const Order = require('./models/Order');
const User = require('./models/User');
const Message = require('./models/Message');
const Settings = require('./models/Settings');

const settings = {
  key: 'site',
  brandName: 'NOORAY',
  brandNameAr: 'نوراي',
  tagline: 'نظارات شمسية أصلية بضمان الأصالة',
  phone: '011-456-7890',
  phoneHref: '0114567890',
  email: 'hello@nooray.sa',
  address: 'الرياض، طريق الملك فهد، حي العليا، بجوار برج المملكة',
  hours: 'السبت إلى الخميس، 10 صباحًا حتى 10 مساءً',
  instagram: 'https://instagram.com',
  telegram: 'https://telegram.org',
  whatsapp: 'https://wa.me/966500000000',
};

const categories = [
  {
    slug: 'men',
    name: 'نظارات رجالية',
    caption: 'كلاسيكية إلى عصرية',
    image: 'img/cat-men.jpg',
    sortOrder: 1,
  },
  {
    slug: 'women',
    name: 'نظارات نسائية',
    caption: 'كات آي ودائرية وملوّنة',
    image: 'img/cat-women.jpg',
    sortOrder: 2,
  },
  {
    slug: 'sport',
    name: 'نظارات رياضية',
    caption: 'للدراجة والجبال',
    image: 'img/cat-sport.jpg',
    sortOrder: 3,
  },
  {
    slug: 'kids',
    name: 'نظارات أطفال',
    caption: 'خفيفة ومتينة',
    image: 'img/cat-kids.jpg',
    sortOrder: 4,
  },
  {
    slug: 'optical',
    name: 'نظارات طبية',
    caption: 'إطارات خفيفة للاستخدام اليومي',
    image: 'img/cat-optical.jpg',
    sortOrder: 5,
  },
];

const products = [
  {
    slug: 'venus-cateye',
    name: 'نظارة كات آي فينوس',
    tagline: 'إطار كات آي أسود بعدسات دخانية',
    category: 'women',
    price: 620,
    oldPrice: 750,
    rating: 4.8,
    reviewCount: 128,
    badge: 'الأكثر مبيعًا',
    colors: ['أسود', 'بني'],
    lens: 'UV400 دخانية',
    frame: 'أسيتات إيطالي',
    gender: 'نسائي',
    stock: 14,
    bestseller: true,
    isNew: false,
    description:
      'فينوس هو الإطار الكات آي الأكثر طلبًا عندنا. الخط العلوي للإطار ممدود قليلًا ليبدو الوجه أنحف، والعدسة الدخانية من الدرجة الأولى تحجب ضوء الشمس المباشر بالكامل. ذراعا النظارة بنابض يخففان الضغط عن الأذن، لذلك تبقى مريحة في اللبس الطويل.',
    features: ['عدسة UV400 بحماية كاملة', 'إطار أسيتات مضاد للحساسية', 'علبة ومنديل مايكروفايبر مع النظارة'],
    images: ['img/p-cateye.jpg', 'img/cat-women.jpg'],
    sortOrder: 1,
  },
  {
    slug: 'argo-aviator',
    name: 'نظارة أفياتور أرغو',
    tagline: 'معدنية، خفيفة وكلاسيكية',
    category: 'men',
    price: 720,
    rating: 4.7,
    reviewCount: 96,
    badge: 'جديد',
    colors: ['ذهبي', 'فضي'],
    lens: 'UV400 خضراء',
    frame: 'معدن نيكل',
    gender: 'رجالي',
    stock: 9,
    bestseller: true,
    isNew: true,
    description:
      'أرغو هو إطار الأفياتور المعروف، لكن بوزن أقل من 22 غرامًا. الجسر المعدني قابل للتعديل، والعدسة الخضراء تريح العين وترفع التباين في الضوء القوي. مناسب للقيادة اليومية وللسفر.',
    features: ['وزن 22 غرامًا فقط', 'عدسة خضراء مضادة للانعكاس', 'أنف معدني قابل للتعديل'],
    images: ['img/p-aviator.jpg', 'img/cat-men.jpg'],
    sortOrder: 2,
  },
  {
    slug: 'tortoise-round',
    name: 'نظارة دائرية تورتويز',
    tagline: 'نقشة صدف السلحفاة بعدسة بنية',
    category: 'men',
    price: 540,
    rating: 4.6,
    reviewCount: 74,
    badge: '',
    colors: ['بني', 'عسلي'],
    lens: 'UV400 بنية',
    frame: 'أسيتات',
    gender: 'للجنسين',
    stock: 21,
    bestseller: true,
    isNew: false,
    description:
      'إطار دائري بنقشة صدف السلحفاة المصنوعة يدويًا، اختيار هادئ للأناقة اليومية. العدسة البنية تدفئ الألوان ولا تعتم الرؤية في الضوء الخفيف.',
    features: ['نقشة صدف السلحفاة مختلفة في كل إطار', 'عدسة بنية مناسبة للقيادة', 'مفصل معدني متين'],
    images: ['img/p-tortoise.jpg', 'img/cat-men.jpg'],
    sortOrder: 3,
  },
  {
    slug: 'ocean-gradient',
    name: 'نظارة أوشن الزرقاء',
    tagline: 'عدسة متدرجة زرقاء على إطار دائري',
    category: 'women',
    price: 820,
    rating: 4.9,
    reviewCount: 212,
    badge: 'الأكثر مبيعًا',
    colors: ['أزرق', 'فضي'],
    lens: 'متدرجة زرقاء UV400',
    frame: 'معدن خفيف',
    gender: 'نسائي',
    stock: 7,
    bestseller: true,
    isNew: false,
    description:
      'أوشن بعدسة متدرجة من الأزرق الغامق في الأعلى إلى الفاتح في الأسفل، صُممت للتصوير والسفر. الإطار المعدني النحيف لا يزدحم على الوجه، ولبسها لساعات لا يزعج.',
    features: ['عدسة متدرجة مصنوعة يدويًا', 'إطار معدن نحيف بوزن 19 غرامًا', 'حافظة جلدية مع النظارة'],
    images: ['img/p-bluegrad.jpg', 'img/cat-women.jpg'],
    sortOrder: 4,
  },
  {
    slug: 'mono-black',
    name: 'نظارة مونو المينيمال',
    tagline: 'أسود بسيط لكل يوم',
    category: 'men',
    price: 430,
    rating: 4.5,
    reviewCount: 58,
    badge: '',
    colors: ['أسود'],
    lens: 'UV400 رمادية',
    frame: 'بولي كربونات',
    gender: 'رجالي',
    stock: 32,
    bestseller: false,
    isNew: false,
    description:
      'مونو أخف إطار في المجموعة. تصميم بسيط بلا تفاصيل زائدة، لمن يريد نظارة تشبه ملابسه اليومية. مقاوِمة للصدمات وللانحناء.',
    features: ['وزن 18 غرامًا', 'إطار بولي كربونات غير قابل للكسر', 'مناسب للرياضة الخفيفة'],
    images: ['img/p-blackwhite.jpg', 'img/cat-men.jpg'],
    sortOrder: 5,
  },
  {
    slug: 'lime-sage',
    name: 'نظارة لايم الخضراء',
    tagline: 'دائرية سوداء على خلفية خضراء',
    category: 'men',
    price: 480,
    rating: 4.6,
    reviewCount: 41,
    badge: '',
    colors: ['أسود', 'أخضر'],
    lens: 'UV400 رمادية',
    frame: 'أسيتات مطفي',
    gender: 'للجنسين',
    stock: 18,
    bestseller: false,
    isNew: false,
    description:
      'صُممت لايم بإطار دائري مطفي وعدسة رمادية للمشي وركوب الدراجة داخل المدينة. الذراعان أطول قليلًا، فتبقى النظارة ثابتة على الرأس.',
    features: ['ذراعان مضادتان للانزلاق', 'عدسة رمادية مضادة للانعكاس', 'مقاوِمة للعرق'],
    images: ['img/p-sage.jpg', 'img/cat-sport.jpg'],
    sortOrder: 6,
  },
  {
    slug: 'carmen-round',
    name: 'نظارة كارمن الدائرية',
    tagline: 'إطار أحمر بعدسة عاكسة',
    category: 'women',
    price: 890,
    oldPrice: 1010,
    rating: 4.7,
    reviewCount: 63,
    badge: 'تخفيض',
    colors: ['أحمر', 'ذهبي'],
    lens: 'عاكسة UV400',
    frame: 'معدن ذهبي',
    gender: 'نسائي',
    stock: 6,
    bestseller: true,
    isNew: false,
    description:
      'كارمن صُنعت للأيام شديدة الضوء. العدسة العاكسة الحمراء تخفف الانعكاس حتى 90%، والإطار المعدني الذهبي يعطيها حضورًا أنيقًا للمناسبات.',
    features: ['عدسة عاكسة حمراء', 'إطار معدني مطلي بالذهب', 'حافظة قماشية مع النظارة'],
    images: ['img/p-redround.jpg', 'img/cat-women.jpg'],
    sortOrder: 7,
  },
  {
    slug: 'aqua-teal',
    name: 'نظارة أكوا الفيروزية',
    tagline: 'عدسة فيروزية وإطار ذهبي',
    category: 'women',
    price: 760,
    rating: 4.8,
    reviewCount: 88,
    badge: '',
    colors: ['فيروزي', 'ذهبي'],
    lens: 'UV400 فيروزية',
    frame: 'معدن ذهبي',
    gender: 'نسائي',
    stock: 12,
    bestseller: false,
    isNew: true,
    description:
      'أكوا بعدسة فيروزية وإطار دائري ذهبي، مزيج يظهر جيدًا في صور السفر. العدسة تفتح في الضوء الخفيف وتغمق في الضوء القوي.',
    features: ['عدسة فيروزية ملوّنة', 'إطار دائري ذهبي', 'مناسبة للوجوه المستديرة'],
    images: ['img/p-teal.jpg', 'img/cat-women.jpg'],
    sortOrder: 8,
  },
  {
    slug: 'mini-sun-kids',
    name: 'نظارة أطفال ميني صن',
    tagline: 'خفيفة وملوّنة وغير قابلة للكسر',
    category: 'kids',
    price: 290,
    rating: 4.9,
    reviewCount: 55,
    badge: '',
    colors: ['أزرق', 'وردي'],
    lens: 'UV400 بولي كربونات',
    frame: 'سيليكون مرن',
    gender: 'أطفال',
    stock: 24,
    bestseller: false,
    isNew: false,
    description:
      'صُممت ميني صن للأطفال من 4 إلى 10 سنوات. الإطار السيليكوني مرن ولا ينكسر عند الانحناء. الشريط القماشي المرفق يثبت النظارة على الرأس أثناء اللعب.',
    features: ['إطار سيليكون غير قابل للكسر', 'شريط قماشي قابل للتعديل', 'عدسة UV400 خفيفة'],
    images: ['img/p-colorful.jpg', 'img/cat-kids.jpg'],
    sortOrder: 9,
  },
  {
    slug: 'flare-mirror',
    name: 'نظارة فلير العاكسة',
    tagline: 'عدسة زرقاء عاكسة للرياضة',
    category: 'sport',
    price: 650,
    rating: 4.6,
    reviewCount: 37,
    badge: '',
    colors: ['أزرق', 'أسود'],
    lens: 'عاكسة زرقاء UV400',
    frame: 'أسيتات ومعدن',
    gender: 'للجنسين',
    stock: 15,
    bestseller: false,
    isNew: false,
    description:
      'فلير صُنعت لركوب الدراجة وتسلق الجبال. العدسة العاكسة الزرقاء تحجب انعكاس سطح الطريق والثلج، وتبقي الرؤية واضحة على الطرق المضيئة.',
    features: ['عدسة عاكسة مضادة للخدش', 'ذراعان بنابض مضادتان للانزلاق', 'مناسبة للضوء القوي'],
    images: ['img/p-mirror.jpg', 'img/cat-sport.jpg'],
    sortOrder: 10,
  },
  {
    slug: 'turtle-driftwood',
    name: 'نظارة خشب الساحل',
    tagline: 'إطار خشب طبيعي بعدسة بنية',
    category: 'men',
    price: 880,
    rating: 4.7,
    reviewCount: 44,
    badge: '',
    colors: ['بني'],
    lens: 'UV400 بنية',
    frame: 'خشب الجوز',
    gender: 'رجالي',
    stock: 5,
    bestseller: false,
    isNew: false,
    description:
      'هذا الإطار مصنوع من خشب الجوز، ولكل قطعة نقشها الخاص. الخشب خفيف ولا يسخن على البشرة في حرارة الصيف. العدسة البنية مناسبة للقيادة والجبال.',
    features: ['إطار خشب جوز مصنوع يدويًا', 'عدسة بنية مضادة للانعكاس', 'زيت خاص للخشب مع النظارة'],
    images: ['img/p-driftwood.jpg', 'img/cat-men.jpg'],
    sortOrder: 11,
  },
  {
    slug: 'onyx-matte',
    name: 'نظارة أونيكس المطفية',
    tagline: 'أسود مطفي بشكل مربع',
    category: 'men',
    price: 590,
    rating: 4.5,
    reviewCount: 51,
    badge: '',
    colors: ['أسود'],
    lens: 'UV400 رمادية داكنة',
    frame: 'أسيتات مطفي',
    gender: 'رجالي',
    stock: 13,
    bestseller: false,
    isNew: false,
    description:
      'أونيكس بشكل مربع وسمك أكبر قليلًا، يناسب الوجوه العريضة. الطلاء المطفي يخفي آثار الأصابع ويبقى نظيفًا في الاستخدام اليومي.',
    features: ['طلاء مطفي مضاد للبصمات', 'إطار أسيتات سميك', 'عدسة رمادية داكنة'],
    images: ['img/p-matte.jpg', 'img/cat-men.jpg'],
    sortOrder: 12,
  },
  {
    slug: 'walnut-wood',
    name: 'نظارة خشب الجوز',
    tagline: 'خشب ومعدن، خفيفة ودافئة',
    category: 'men',
    price: 920,
    rating: 4.8,
    reviewCount: 29,
    badge: '',
    colors: ['بني', 'فضي'],
    lens: 'UV400 خضراء',
    frame: 'خشب ومعدن',
    gender: 'رجالي',
    stock: 4,
    bestseller: false,
    isNew: true,
    description:
      'مزيج خشب الجوز والمعدن يصنع إطارًا دافئًا وخفيفًا في الوقت نفسه. العدسة الخضراء ترفع التباين، وهي خيار جيد للطرق الجبلية.',
    features: ['خشب ومعدن معًا', 'عدسة خضراء عالية التباين', 'علبة خشبية مع النظارة'],
    images: ['img/p-wood.jpg', 'img/cat-men.jpg'],
    sortOrder: 13,
  },
  {
    slug: 'bluewood',
    name: 'نظارة أزرق الخشب',
    tagline: 'عدسة زرقاء وذراع خشبية',
    category: 'men',
    price: 700,
    rating: 4.4,
    reviewCount: 33,
    badge: '',
    colors: ['أزرق', 'بني'],
    lens: 'UV400 زرقاء',
    frame: 'خشب وأسيتات',
    gender: 'رجالي',
    stock: 11,
    bestseller: false,
    isNew: false,
    description:
      'عدسة زرقاء فاتحة مع ذراع من الخشب الطبيعي. خفيفة ومريحة، واختيار مناسب لرحلات الصيف والتصوير خارج المدينة.',
    features: ['ذراع خشب طبيعي', 'عدسة زرقاء فاتحة', 'وزن 24 غرامًا'],
    images: ['img/p-bluewood.jpg', 'img/cat-men.jpg'],
    sortOrder: 14,
  },
  {
    slug: 'optic-round',
    name: 'نظارة طبية دائرية',
    tagline: 'إطار خفيف لعدسات طبية',
    category: 'optical',
    price: 480,
    rating: 4.7,
    reviewCount: 46,
    badge: '',
    colors: ['بني', 'أسود'],
    lens: 'بدون عدسات (جاهزة للقياس)',
    frame: 'أسيتات خفيف',
    gender: 'للجنسين',
    stock: 20,
    bestseller: false,
    isNew: false,
    description:
      'إطار دائري خفيف للنظارة الطبية اليومية. يمكنك تركيب عدستك الطبية على هذا الإطار في أي فرع من فروعنا. وسادة الأنف السيليكونية تخفف الضغط عن الأنف.',
    features: ['جاهزة لتركيب العدسات الطبية', 'وسادة أنف سيليكونية', 'وزن 17 غرامًا'],
    images: ['img/p-optical.jpg', 'img/cat-optical.jpg'],
    sortOrder: 15,
  },
  {
    slug: 'kid-color-pop',
    name: 'نظارة أطفال بوب',
    tagline: 'أربعة ألوان مبهجة لأيام الشمس',
    category: 'kids',
    price: 240,
    rating: 4.6,
    reviewCount: 39,
    badge: '',
    colors: ['أحمر', 'أزرق', 'أصفر'],
    lens: 'UV400',
    frame: 'أسيتات مرن',
    gender: 'أطفال',
    stock: 30,
    bestseller: false,
    isNew: false,
    description:
      'بوب مجموعة من الألوان المبهجة يختار منها الأطفال بأنفسهم. الإطار مرن وخفيف، مناسب للعب اليومي في الحديقة وللسفر.',
    features: ['إطار مرن', 'ألوان مبهجة', 'مناسبة من 3 إلى 8 سنوات'],
    images: ['img/p-colorful.jpg', 'img/cat-kids.jpg'],
    sortOrder: 16,
  },
];

const branches = [
  {
    name: 'الفرع الرئيسي',
    city: 'الرياض',
    address: 'طريق الملك فهد، حي العليا، بجوار برج المملكة',
    phone: '011-456-7890',
    hours: 'السبت إلى الخميس، 10 صباحًا حتى 10 مساءً',
    mapUrl: 'https://maps.google.com/?q=King+Fahd+Road+Riyadh',
    sortOrder: 1,
  },
  {
    name: 'فرع الياسمين',
    city: 'الرياض',
    address: 'حي الياسمين، طريق أنس بن مالك، مقابل بارك أفينيو',
    phone: '011-234-5678',
    hours: 'السبت إلى الخميس، 10 صباحًا حتى 11 مساءً',
    mapUrl: 'https://maps.google.com/?q=Al+Yasmin+Riyadh',
    sortOrder: 2,
  },
  {
    name: 'فرع جدة',
    city: 'جدة',
    address: 'شارع التحلية، حي الأندلس، بجوار رد سي مول',
    phone: '012-678-9012',
    hours: 'السبت إلى الخميس، 10 صباحًا حتى 11 مساءً',
    mapUrl: 'https://maps.google.com/?q=Tahlia+Street+Jeddah',
    sortOrder: 3,
  },
  {
    name: 'فرع الدمام',
    city: 'الدمام',
    address: 'طريق الأمير محمد بن فهد، حي الشاطئ، بجوار مجمع الشاطئ',
    phone: '013-890-1234',
    hours: 'السبت إلى الخميس، 10 صباحًا حتى 10 مساءً',
    mapUrl: 'https://maps.google.com/?q=Prince+Mohammed+Bin+Fahd+Road+Dammam',
    sortOrder: 4,
  },
];

const posts = [
  {
    slug: 'choose-sunglasses-for-your-face',
    title: 'كيف تختار النظارة الشمسية المناسبة لشكل وجهك؟',
    excerpt: 'شكل الوجه هو ما يحدد الإطار الذي يناسبك. اقرأ دليلنا القصير لاختيار الإطار الدائري والمربع والكات آي.',
    body:
      'الوجه المستدير تحتاج إطارات ذات زوايا مثل المربع والكات آي لأنها تحدد خط الفك أكثر. الوجه المربع يناسبه الإطار الدائري أو البيضاوي لأنه يلطّف الحدود. الوجه البيضاوي يتناسب تقريبًا مع كل الإطارات، والوجه القلبي يتحسن مع الإطارات الأعرض في الأسفل. والأهم من الشكل هو المقاس: عرض الإطار يجب أن يساوي عرض الوجه، وألا تضغط الذراعان على الأذن. في فروع نوراي يمكنك تجربة كل الموديلات.',
    image: 'img/blog-flatlay.jpg',
    tag: 'دليل الشراء',
    readMinutes: 5,
    featured: true,
    publishedAt: '2026-11-28T09:00:00.000Z',
  },
  {
    slug: 'what-is-uv400',
    title: 'ما هي عدسة UV400 ولماذا لا تشتري نظارة بدونها؟',
    excerpt: 'رقم UV400 يعني أن العدسة تحجب الأشعة فوق البنفسجية حتى 400 نانومتر. الفرق بين عدسة رخيصة وعدسة معتمدة هنا.',
    body:
      'لا ترى العين الأشعة فوق البنفسجية، لكن أثرها على القرنية والشبكية حقيقي. العدسة بلا حماية تفتح حدقة العين وتدخل ضوءًا أكثر؛ لذلك النظارة الرديئة أسوأ من عدم لبس النظارة أصلًا. معيار UV400 يعني أن العدسة تحجب الأشعة حتى 400 نانومتر. كل نظارات نوراي بعدسات UV400، ويُجرى اختبار نفاذ الضوء على كل شحنة.',
    image: 'img/blog-rack.jpg',
    tag: 'صحة العين',
    readMinutes: 4,
    featured: false,
    publishedAt: '2026-11-12T09:00:00.000Z',
  },
  {
    slug: 'sunglasses-care-on-trip',
    title: 'العناية بالنظارة الشمسية في السفر',
    excerpt: 'ثلاث عادات بسيطة تحفظ العدسة والإطار، من الحافظة القماشية إلى الغسل بالماء الفاتر.',
    body:
      'ضع النظارة دائمًا في حافظتها القماشية، لا في الجيب. للتنظيف، اغسل الغبار أولًا بماء فاتر ثم جفف بمنديل مايكروفايبر؛ المنديل الورقي يترك خطوطًا على العدسة. لا تضع النظارة على الرأس بذراع واحدة لأن المفصل يرتخي. في الرحلات الساحلية اغسلها بماء عذب بعد كل سباحة حتى لا يبقى الملح على المفصل.',
    image: 'img/ed-car.jpg',
    tag: 'العناية',
    readMinutes: 3,
    featured: false,
    publishedAt: '2026-10-30T09:00:00.000Z',
  },
];

const reviews = [
  { productSlug: 'venus-cateye', author: 'نورة س.', rating: 5, title: 'مثل الصورة تمامًا', body: 'الإطار خفيف ومريح في اليد. العدسة تحجب الضوء فعلًا، وصارت القيادة في الزحام أسهل.' },
  { productSlug: 'venus-cateye', author: 'مريم ك.', rating: 5, title: 'توصيل سريع', body: 'وصلت في يومين، مع العلبة والمنديل. المقاس كان مضبوطًا على وجهي.' },
  { productSlug: 'venus-cateye', author: 'إلهام ر.', rating: 4, title: 'جيدة', body: 'الجودة جيدة، لكنها كانت كبيرة قليلًا على وجهي. غيّرتها بعد استشارة خدمة العملاء.' },
  { productSlug: 'argo-aviator', author: 'سعيد م.', rating: 5, title: 'خفيفة ومتينة', body: 'لا أشعر بوزنها على الوجه. وسادة الأنف تعدّلت ولم تعد تنزلق.' },
  { productSlug: 'argo-aviator', author: 'حسين ط.', rating: 4, title: 'تستحق السعر', body: 'جودة المعدن جيدة. لو كانت معها حافظة جلدية لكانت أكمل.' },
  { productSlug: 'ocean-gradient', author: 'بريسا ن.', rating: 5, title: 'ممتازة للتصوير', body: 'لون العدسة يظهر جميلًا جدًا في الصور. خفيفة ولا تزعج.' },
  { productSlug: 'ocean-gradient', author: 'شهد ب.', rating: 5, title: 'تستحق كونها الأكثر مبيعًا', body: 'استخدمتها يوميًا شهرين ولم يظهر أي خط على العدسة.' },
  { productSlug: 'ocean-gradient', author: 'عايدة ح.', rating: 4, title: 'جميلة', body: 'شكلها جميل جدًا، فقط الذراع رقيقة قليلًا.' },
  { productSlug: 'carmen-round', author: 'سارة م.', rating: 5, title: 'أنيقة للمناسبات', body: 'أخذتها لمناسبة، تليق مع أي ملابس. العدسة العاكسة تحجب الضوء بالكامل.' },
  { productSlug: 'turtle-driftwood', author: 'بدر ف.', rating: 5, title: 'مصنوعة يدويًا فعلًا', body: 'نقشة الخشب مختلفة عن الصورة لكنها أجمل. خفيفة ولا تضغط على الأذن.' },
  { productSlug: 'optic-round', author: 'منى ج.', rating: 5, title: 'إطار طبي جيد', body: 'ركّبوا العدسة الطبية في الفرع، والعمل كان نظيفًا. الإطار خفيف.' },
  { productSlug: 'mini-sun-kids', author: 'زهراء أ.', rating: 5, title: 'أخذتها لابنتي', body: 'ابنتي تحبها ولم تنكسر. الشريط مفيد جدًا أثناء اللعب.' },
];

const demoOrders = [
  {
    orderNumber: 'NR-1001-1042',
    customer: {
      name: 'سارة محمد',
      phone: '0551234567',
      email: 'demo@nooray.sa',
      city: 'الرياض',
      address: 'حي الياسمين، شارع أنس بن مالك، مبنى 12، شقة 3',
      postalCode: '13325',
      note: 'يرجى الاتصال قبل التوصيل.',
    },
    items: [{ slug: 'venus-cateye', name: 'نظارة كات آي فينوس', price: 620, qty: 1, image: 'img/p-cateye.jpg' }],
    subtotal: 620,
    shipping: 0,
    total: 620,
    paymentMethod: 'online',
    shippingMethod: 'post',
    status: 'delivered',
    createdAt: '2026-12-02T10:24:00.000Z',
  },
  {
    orderNumber: 'NR-1001-1077',
    customer: {
      name: 'أمير رضا',
      phone: '0559876543',
      email: 'amir@example.com',
      city: 'جدة',
      address: 'شارع التحلية، برج الأندلس، الطابق السابع',
      postalCode: '23433',
      note: '',
    },
    items: [
      { slug: 'argo-aviator', name: 'نظارة أفياتور أرغو', price: 720, qty: 1, image: 'img/p-aviator.jpg' },
      { slug: 'optic-round', name: 'نظارة طبية دائرية', price: 480, qty: 1, image: 'img/p-optical.jpg' },
    ],
    subtotal: 1200,
    shipping: 0,
    total: 1200,
    paymentMethod: 'online',
    shippingMethod: 'post',
    status: 'shipped',
    createdAt: '2026-12-09T15:40:00.000Z',
  },
  {
    orderNumber: 'NR-1001-1103',
    customer: {
      name: 'نوف العتيبي',
      phone: '0532223344',
      email: 'nouf@example.com',
      city: 'الدمام',
      address: 'حي الشاطئ، شارع الأمير محمد بن فهد، مبنى 9',
      postalCode: '32414',
      note: 'هدية، يرجى التغليف.',
    },
    items: [
      { slug: 'carmen-round', name: 'نظارة كارمن الدائرية', price: 890, qty: 1, image: 'img/p-redround.jpg' },
      { slug: 'mini-sun-kids', name: 'نظارة أطفال ميني صن', price: 290, qty: 1, image: 'img/p-colorful.jpg' },
    ],
    subtotal: 1180,
    shipping: 0,
    total: 1180,
    paymentMethod: 'cod',
    shippingMethod: 'express',
    status: 'pending',
    createdAt: '2026-12-16T08:12:00.000Z',
  },
];

async function seed({ fresh = false } = {}) {
  await connect();

  if (fresh) {
    await Promise.all([
      Product.deleteMany({}),
      Category.deleteMany({}),
      Branch.deleteMany({}),
      Post.deleteMany({}),
      Review.deleteMany({}),
      Order.deleteMany({}),
      Message.deleteMany({}),
    ]);
    await User.deleteMany({});
  }

  await Promise.all([
    Category.deleteMany({}),
    Branch.deleteMany({}),
    Post.deleteMany({}),
    Review.deleteMany({}),
  ]);

  await Category.insertMany(categories);
  await Product.deleteMany({});
  await Product.insertMany(products);
  await Branch.insertMany(branches);
  await Post.insertMany(posts);
  await Review.insertMany(reviews);
  await Settings.findOneAndUpdate({ key: 'site' }, { $set: settings }, { upsert: true });

  const demoEmail = (process.env.DEMO_EMAIL || 'demo@nooray.ir').toLowerCase();
  const demoPassword = process.env.DEMO_PASSWORD || 'demo1234';
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@nooray.ir').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin1234';

  const demoHash = await bcrypt.hash(demoPassword, 10);
  const adminHash = await bcrypt.hash(adminPassword, 10);

  await User.deleteMany({ email: { $in: [demoEmail, adminEmail] } });
  const demoUser = await User.create({
    name: 'سارة محمد',
    email: demoEmail,
    phone: '09121234567',
    passwordHash: demoHash,
    role: 'customer',
  });
  await User.create({
    name: 'مدير نوراي',
    email: adminEmail,
    phone: '02122134567',
    passwordHash: adminHash,
    role: 'admin',
  });

  const existingOrders = await Order.countDocuments();
  if (!existingOrders) {
    for (const order of demoOrders) {
      await Order.create({ ...order, user: order.customer.email === demoEmail ? demoUser._id : null });
    }
  }

  const counts = {
    products: await Product.countDocuments(),
    categories: await Category.countDocuments(),
    branches: await Branch.countDocuments(),
    posts: await Post.countDocuments(),
    reviews: await Review.countDocuments(),
    orders: await Order.countDocuments(),
    users: await User.countDocuments(),
  };

  console.log(`[seed] database: ${DB_NAME}`);
  console.log('[seed] seeded:', counts);
  console.log(`[seed] demo login  : ${demoEmail} / ${demoPassword}`);
  console.log(`[seed] admin login : ${adminEmail} / ${adminPassword}`);

  await disconnect();
}

if (require.main === module) {
  const fresh = process.argv.includes('--fresh');
  seed({ fresh })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[seed] failed:', err);
      process.exit(1);
    });
}

module.exports = { seed, products, categories, branches, posts, reviews, settings };
