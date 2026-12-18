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
  brandNameFa: 'نورای',
  tagline: 'عینک آفتابی اورجینال با ضمانت اصالت',
  phone: '۰۲۱-۲۲۱۳۴۵۶۷',
  phoneHref: '02122134567',
  email: 'hello@nooray.ir',
  address: 'تهران، خیابان ولیعصر، بالاتر از پارک‌وی، پلاک ۲۳۴۱',
  hours: 'شنبه تا پنجشنبه، ۱۰ تا ۲۱',
  instagram: 'https://instagram.com',
  telegram: 'https://telegram.org',
  whatsapp: 'https://wa.me/989121234567',
};

const categories = [
  {
    slug: 'men',
    name: 'عینک مردانه',
    caption: 'کلاسیک تا مدرن',
    image: 'img/cat-men.jpg',
    sortOrder: 1,
  },
  {
    slug: 'women',
    name: 'عینک زنانه',
    caption: 'کت‌آی، گرد و رنگارنگ',
    image: 'img/cat-women.jpg',
    sortOrder: 2,
  },
  {
    slug: 'sport',
    name: 'عینک اسپرت',
    caption: 'برای دوچرخه و کوه',
    image: 'img/cat-sport.jpg',
    sortOrder: 3,
  },
  {
    slug: 'kids',
    name: 'عینک بچگانه',
    caption: 'سبک و مقاوم',
    image: 'img/cat-kids.jpg',
    sortOrder: 4,
  },
  {
    slug: 'optical',
    name: 'عینک طبی',
    caption: 'فریم‌های سبک روزمره',
    image: 'img/cat-optical.jpg',
    sortOrder: 5,
  },
];

const products = [
  {
    slug: 'venus-cateye',
    name: 'عینک آفتابی کت‌آی ونوس',
    tagline: 'فریم کت‌آی مشکی با لنز دودی',
    category: 'women',
    price: 2850000,
    oldPrice: 3400000,
    rating: 4.8,
    reviewCount: 128,
    badge: 'پرفروش',
    colors: ['مشکی', 'قهوه‌ای'],
    lens: 'UV400 دودی',
    frame: 'استات ایتالیایی',
    gender: 'زنانه',
    stock: 14,
    bestseller: true,
    isNew: false,
    description:
      'ونوس محبوب‌ترین فریم کت‌آی نورای است. خط بالای فریم کمی کشیده‌تر طراحی شده تا صورت را باریک‌تر نشان دهد و لنز دودی درجه‌یک، نور مستقیم آفتاب را کامل حذف می‌کند. دسته‌های فنری فشار روی گوش را کم می‌کنند و برای استفاده طولانی راحت‌اند.',
    features: ['لنز UV400 با محافظت کامل', 'فریم استات ضدحساسیت', 'جعبه و دستمال میکروفایبر همراه'],
    images: ['img/p-cateye.jpg', 'img/cat-women.jpg'],
    sortOrder: 1,
  },
  {
    slug: 'argo-aviator',
    name: 'عینک آفتابی خلبانی آرگو',
    tagline: 'فلزی، سبک و کلاسیک',
    category: 'men',
    price: 3250000,
    rating: 4.7,
    reviewCount: 96,
    badge: 'جدید',
    colors: ['طلایی', 'نقره‌ای'],
    lens: 'UV400 سبز',
    frame: 'فلز نیکل',
    gender: 'مردانه',
    stock: 9,
    bestseller: true,
    isNew: true,
    description:
      'آرگو همان فریم خلبانی همیشگی است با وزنی کمتر از ۲۲ گرم. پل فلزی قابل تنظیم است و لنز سبز آرام‌بخش، کنتراست را در نور شدید بالا می‌برد. مناسب رانندگی روزانه و سفر.',
    features: ['وزن فقط ۲۲ گرم', 'لنز سبز ضد انعکاس', 'پد بینی قابل تنظیم'],
    images: ['img/p-aviator.jpg', 'img/cat-men.jpg'],
    sortOrder: 2,
  },
  {
    slug: 'tortoise-round',
    name: 'عینک آفتابی گرد لاک‌پشتی',
    tagline: 'طرح لاک‌پشتی با لنز قهوه‌ای',
    category: 'men',
    price: 2480000,
    rating: 4.6,
    reviewCount: 74,
    badge: '',
    colors: ['لاک‌پشتی'],
    lens: 'UV400 قهوه‌ای',
    frame: 'استات',
    gender: 'یونیسکس',
    stock: 21,
    bestseller: true,
    isNew: false,
    description:
      'فریم گرد با الگوی لاک‌پشتی دست‌ساز، انتخابی آرام برای استایل روزمره. لنز قهوه‌ای رنگ‌ها را گرم‌تر نشان می‌دهد و در نور کم هم دید را تیره نمی‌کند.',
    features: ['الگوی لاک‌پشتی یکتا در هر فریم', 'لنز قهوه‌ای مناسب رانندگی', 'لولا فلزی مقاوم'],
    images: ['img/p-tortoise.jpg', 'img/cat-men.jpg'],
    sortOrder: 3,
  },
  {
    slug: 'ocean-gradient',
    name: 'عینک آفتابی آبی اوشن',
    tagline: 'لنز گرادیان آبی روی فریم گرد',
    category: 'women',
    price: 3690000,
    rating: 4.9,
    reviewCount: 212,
    badge: 'پرفروش‌ترین',
    colors: ['آبی', 'نقره‌ای'],
    lens: 'گرادیان آبی UV400',
    frame: 'فلز سبک',
    gender: 'زنانه',
    stock: 7,
    bestseller: true,
    isNew: false,
    description:
      'اوشن با لنز گرادیان آبی، از تیره در بالا تا روشن در پایین، برای عکاسی و سفر ساخته شده. فریم فلزی نازک، صورت را شلوغ نمی‌کند و برای پوشیدن طولانی‌مدت راحت است.',
    features: ['لنز گرادیان دست‌ساز', 'فریم فلز نازک ۱۹ گرمی', 'کیف چرمی همراه'],
    images: ['img/p-bluegrad.jpg', 'img/cat-women.jpg'],
    sortOrder: 4,
  },
  {
    slug: 'mono-black',
    name: 'عینک آفتابی مینیمال مونو',
    tagline: 'مشکی ساده، برای هر روز',
    category: 'men',
    price: 1980000,
    rating: 4.4,
    reviewCount: 58,
    badge: '',
    colors: ['مشکی'],
    lens: 'UV400 خاکستری',
    frame: 'پلی‌کربنات',
    gender: 'مردانه',
    stock: 32,
    bestseller: false,
    isNew: false,
    description:
      'مونو سبک‌ترین فریم مجموعه است. طراحی مینیمال بدون جزئیات اضافه، برای کسانی که عینک را مثل لباس روزمره می‌خواهند. مقاوم در برابر ضربه و خم شدن.',
    features: ['وزن ۱۸ گرم', 'فریم پلی‌کربنات نشکن', 'مناسب ورزش سبک'],
    images: ['img/p-blackwhite.jpg', 'img/cat-men.jpg'],
    sortOrder: 5,
  },
  {
    slug: 'lime-sage',
    name: 'عینک آفتابی لیمویی',
    tagline: 'گرد مشکی روی زمینه سبز',
    category: 'sport',
    price: 2150000,
    rating: 4.5,
    reviewCount: 41,
    badge: '',
    colors: ['مشکی', 'سبز'],
    lens: 'UV400 خاکستری',
    frame: 'استات مات',
    gender: 'یونیسکس',
    stock: 18,
    bestseller: false,
    isNew: true,
    description:
      'این مدل با فریم گرد مات و لنز خاکستری، برای پیاده‌روی و دوچرخه‌سواری شهری طراحی شده. دسته‌های بلندتر، عینک را روی سر ثابت نگه می‌دارند.',
    features: ['دسته‌های ضدلغزش', 'لنز خاکستری ضد انعکاس', 'مقاوم به تعریق'],
    images: ['img/p-sage.jpg', 'img/cat-sport.jpg'],
    sortOrder: 6,
  },
  {
    slug: 'carmen-round',
    name: 'عینک آفتابی گرد کارمن',
    tagline: 'فریم قرمز با لنز آینه‌ای',
    category: 'women',
    price: 3950000,
    oldPrice: 4500000,
    rating: 4.8,
    reviewCount: 163,
    badge: '٪۱۲ تخفیف',
    colors: ['قرمز', 'طلایی'],
    lens: 'آینه‌ای UV400',
    frame: 'فلز طلایی',
    gender: 'زنانه',
    stock: 6,
    bestseller: true,
    isNew: false,
    description:
      'کارمن برای روزهای پرنور ساخته شده. لنز آینه‌ای قرمز، بازتاب نور را تا ۹۰ درصد کم می‌کند و فریم فلزی طلایی، ظاهر مجلسی به آن داده است.',
    features: ['لنز آینه‌ای قرمز', 'فریم فلزی با آبکاری طلا', 'همراه با کیف پارچه‌ای'],
    images: ['img/p-redround.jpg', 'img/cat-women.jpg'],
    sortOrder: 7,
  },
  {
    slug: 'aqua-teal',
    name: 'عینک آفتابی فیروزه‌ای آکوا',
    tagline: 'لنز فیروزه‌ای با فریم طلایی',
    category: 'women',
    price: 2690000,
    rating: 4.7,
    reviewCount: 87,
    badge: '',
    colors: ['فیروزه‌ای', 'طلایی'],
    lens: 'UV400 فیروزه‌ای',
    frame: 'فلز طلایی',
    gender: 'زنانه',
    stock: 12,
    bestseller: false,
    isNew: false,
    description:
      'آکوا با لنز فیروزه‌ای و فریم گرد طلایی، ترکیبی است که در عکس‌های سفر عالی می‌شود. لنز در نور کم روشن و در نور شدید تیره‌تر دیده می‌شود.',
    features: ['لنز رنگی فیروزه‌ای', 'فریم گرد طلایی', 'مناسب صورت‌های گرد'],
    images: ['img/p-teal.jpg', 'img/cat-women.jpg'],
    sortOrder: 8,
  },
  {
    slug: 'mini-sun-kids',
    name: 'عینک آفتابی کودک مینی‌سان',
    tagline: 'سبک، رنگارنگ، نشکن',
    category: 'kids',
    price: 1450000,
    rating: 4.9,
    reviewCount: 38,
    badge: 'مناسب کودک',
    colors: ['آبی', 'زرد', 'صورتی'],
    lens: 'UV400 پلی‌کربنات',
    frame: 'سیلیکون انعطاف‌پذیر',
    gender: 'بچگانه',
    stock: 25,
    bestseller: false,
    isNew: true,
    description:
      'مینی‌سان برای کودکان ۴ تا ۱۰ سال طراحی شده. فریم سیلیکونی انعطاف‌پذیر است و با خم شدن نمی‌شکند. بند پارچه‌ای همراه، عینک را در بازی روی سر نگه می‌دارد.',
    features: ['فریم سیلیکون نشکن', 'بند پارچه‌ای قابل تنظیم', 'لنز UV400 سبک'],
    images: ['img/p-colorful.jpg', 'img/cat-kids.jpg'],
    sortOrder: 9,
  },
  {
    slug: 'flare-mirror',
    name: 'عینک آفتابی آینه‌ای فلر',
    tagline: 'لنز آبی آینه‌ای برای ورزش',
    category: 'sport',
    price: 2390000,
    rating: 4.5,
    reviewCount: 63,
    badge: '',
    colors: ['مشکی', 'آبی'],
    lens: 'آینه‌ای آبی UV400',
    frame: 'استات و فلز',
    gender: 'یونیسکس',
    stock: 16,
    bestseller: false,
    isNew: false,
    description:
      'فلر برای دوچرخه‌سواری و کوهنوردی ساخته شده. لنز آینه‌ای آبی، بازتاب سطح جاده و برف را می‌گیرد و دید را در مسیرهای روشن واضح نگه می‌دارد.',
    features: ['لنز آینه‌ای ضدخش', 'دسته‌های فنری ضدلغزش', 'مناسب نور شدید'],
    images: ['img/p-mirror.jpg', 'img/cat-sport.jpg'],
    sortOrder: 10,
  },
  {
    slug: 'turtle-driftwood',
    name: 'عینک آفتابی چوبی ساحلی',
    tagline: 'فریم چوب طبیعی با لنز قهوه‌ای',
    category: 'men',
    price: 3480000,
    rating: 4.9,
    reviewCount: 148,
    badge: 'دست‌ساز',
    colors: ['چوب گردو'],
    lens: 'UV400 قهوه‌ای',
    frame: 'چوب گردو',
    gender: 'مردانه',
    stock: 5,
    bestseller: false,
    isNew: false,
    description:
      'این فریم از چوب گردو ساخته شده و هر فریم الگوی خودش را دارد. چوب سبک است و در گرمای تابستان روی پوست گرم نمی‌شود. لنز قهوه‌ای برای رانندگی و کوه مناسب است.',
    features: ['فریم چوب گردو دست‌ساز', 'لنز قهوه‌ای ضد انعکاس', 'روغن مخصوص چوب همراه'],
    images: ['img/p-driftwood.jpg', 'img/cat-men.jpg'],
    sortOrder: 11,
  },
  {
    slug: 'onyx-matte',
    name: 'عینک آفتابی مات اونیکس',
    tagline: 'مشکی مات با فرم مربعی',
    category: 'men',
    price: 2750000,
    rating: 4.6,
    reviewCount: 71,
    badge: '',
    colors: ['مشکی مات'],
    lens: 'UV400 خاکستری تیره',
    frame: 'استات مات',
    gender: 'مردانه',
    stock: 11,
    bestseller: false,
    isNew: false,
    description:
      'اونیکس فرم مربعی و کمی ضخیم دارد که به صورت‌های پهن می‌آید. پوشش مات، اثر انگشت را کم نشان می‌دهد و در استفاده روزمره تمیز می‌ماند.',
    features: ['پوشش مات ضدلک', 'فریم ضخیم استات', 'لنز خاکستری تیره'],
    images: ['img/p-matte.jpg', 'img/cat-men.jpg'],
    sortOrder: 12,
  },
  {
    slug: 'walnut-wood',
    name: 'عینک آفتابی چوب گردو',
    tagline: 'چوب و فلز، سبک و گرم',
    category: 'men',
    price: 3150000,
    rating: 4.7,
    reviewCount: 54,
    badge: '',
    colors: ['گردو', 'مشکی'],
    lens: 'UV400 سبز',
    frame: 'چوب و فلز',
    gender: 'مردانه',
    stock: 8,
    bestseller: false,
    isNew: false,
    description:
      'ترکیب چوب گردو و فلز، فریمی گرم و سبک ساخته است. لنز سبز کنتراست را بالا می‌برد و برای مسیرهای کوهستانی انتخاب خوبی است.',
    features: ['ترکیب چوب و فلز', 'لنز سبز کنتراست', 'جعبه چوبی همراه'],
    images: ['img/p-wood.jpg', 'img/cat-men.jpg'],
    sortOrder: 13,
  },
  {
    slug: 'bluewood',
    name: 'عینک آفتابی آبی چوبی',
    tagline: 'لنز آبی با دسته چوبی',
    category: 'men',
    price: 2950000,
    rating: 4.6,
    reviewCount: 49,
    badge: '',
    colors: ['آبی', 'چوب روشن'],
    lens: 'UV400 آبی',
    frame: 'چوب و استات',
    gender: 'مردانه',
    stock: 13,
    bestseller: false,
    isNew: false,
    description:
      'لنز آبی روشن این مدل با دسته چوبی ترکیب شده. سبک و خوش‌دست است و برای سفرهای تابستانی و عکس‌های بیرون شهر انتخاب خوبی است.',
    features: ['دسته چوب طبیعی', 'لنز آبی روشن', 'وزن ۲۴ گرم'],
    images: ['img/p-bluewood.jpg', 'img/cat-men.jpg'],
    sortOrder: 14,
  },
  {
    slug: 'optic-round',
    name: 'عینک طبی فریم گرد',
    tagline: 'فریم سبک برای لنز طبی',
    category: 'optical',
    price: 1650000,
    rating: 4.8,
    reviewCount: 92,
    badge: 'قابل نمره‌گیری',
    colors: ['مشکی', 'قهوه‌ای'],
    lens: 'بدون لنز (آماده نمره)',
    frame: 'استات سبک',
    gender: 'یونیسکس',
    stock: 20,
    bestseller: false,
    isNew: false,
    description:
      'فریم گرد و سبک برای عینک طبی روزمره. در شعبه می‌توانید لنز نمره خودتان را روی همین فریم سفارش دهید. پد بینی سیلیکونی، فشار روی بینی را کم می‌کند.',
    features: ['آماده نصب لنز طبی', 'پد بینی سیلیکونی', 'وزن ۱۷ گرم'],
    images: ['img/p-optical.jpg', 'img/cat-optical.jpg'],
    sortOrder: 15,
  },
  {
    slug: 'kid-color-pop',
    name: 'عینک آفتابی کودک پاپ',
    tagline: 'چهار رنگ شاد برای روزهای آفتابی',
    category: 'kids',
    price: 1290000,
    rating: 4.7,
    reviewCount: 26,
    badge: '',
    colors: ['آبی', 'قرمز', 'زرد'],
    lens: 'UV400',
    frame: 'استات انعطاف‌پذیر',
    gender: 'بچگانه',
    stock: 30,
    bestseller: false,
    isNew: false,
    description:
      'پاپ مجموعه‌ای از رنگ‌های شاد است که بچه‌ها خودشان انتخاب می‌کنند. فریم انعطاف‌پذیر و سبک، برای بازی روزانه در پارک و سفر مناسب است.',
    features: ['فریم انعطاف‌پذیر', 'رنگ‌های شاد', 'مناسب ۳ تا ۸ سال'],
    images: ['img/p-kids.jpg', 'img/cat-kids.jpg'],
    sortOrder: 16,
  },
];

const branches = [
  {
    name: 'شعبه مرکزی',
    city: 'تهران',
    address: 'خیابان ولیعصر، بالاتر از پارک‌وی، نبش کوچه شهید بهرامی، پلاک ۲۳۴۱',
    phone: '۰۲۱-۲۲۱۳۴۵۶۷',
    hours: 'شنبه تا پنجشنبه، ۱۰ تا ۲۱',
    mapUrl: 'https://maps.google.com/?q=Valiasr+Street+Tehran',
    sortOrder: 1,
  },
  {
    name: 'شعبه غرب',
    city: 'تهران',
    address: 'بلوار فردوس غرب، بین چهارراه سحر و ایرانشهر، پلاک ۸۷',
    phone: '۰۲۱-۴۴۹۰۸۸۱۲',
    hours: 'شنبه تا پنجشنبه، ۱۰ تا ۲۱:۳۰',
    mapUrl: 'https://maps.google.com/?q=Ferdows+Blvd+Tehran',
    sortOrder: 2,
  },
  {
    name: 'شعبه مشهد',
    city: 'مشهد',
    address: 'بلوار سجاد، نبش چهارراه صیاد شیرازی، پلاک ۱۲',
    phone: '۰۵۱-۳۸۶۶۴۴۲۱',
    hours: 'شنبه تا پنجشنبه، ۱۰ تا ۲۲',
    mapUrl: 'https://maps.google.com/?q=Sajjad+Blvd+Mashhad',
    sortOrder: 3,
  },
  {
    name: 'شعبه شیراز',
    city: 'شیراز',
    address: 'خیابان زند، روبه‌روی بیمارستان نمازی، پلاک ۴۵',
    phone: '۰۷۱-۳۲۳۳۴۵۶۷',
    hours: 'شنبه تا پنجشنبه، ۱۰ تا ۲۱',
    mapUrl: 'https://maps.google.com/?q=Zand+Street+Shiraz',
    sortOrder: 4,
  },
];

const posts = [
  {
    slug: 'choose-sunglasses-for-your-face',
    title: 'چطور عینک آفتابی مناسب فرم صورتمان را انتخاب کنیم؟',
    excerpt:
      'فرم صورت تعیین می‌کند کدام فریم روی شما می‌نشیند. راهنمای کوتاه ما را برای انتخاب فریم گرد، مربعی و کت‌آی بخوانید.',
    body:
      'برای صورت گرد، فریم‌های زاویه‌دار مثل مربعی و کت‌آی خط فک را مشخص‌تر می‌کنند. برای صورت مربعی، فریم گرد یا بیضی نرمی می‌آورد. صورت بیضی تقریباً با همه فریم‌ها جور است و صورت قلبی با فریم‌های پهن‌تر در پایین بهتر می‌شود. مهم‌تر از فرم، اندازه است: عرض فریم باید با عرض صورت برابر باشد و دسته‌ها روی گوش فشار نیاورند. در شعبه‌های نورای می‌توانید همه مدل‌ها را پرو کنید.',
    image: 'img/blog-flatlay.jpg',
    tag: 'راهنمای خرید',
    readMinutes: 5,
    featured: true,
    publishedAt: new Date('2026-11-28T09:00:00Z'),
  },
  {
    slug: 'what-is-uv400',
    title: 'لنز UV400 چیست و چرا بدون آن عینک نخرید؟',
    excerpt:
      'عدد UV400 یعنی لنز تا ۴۰۰ نانومتر پرتو فرابنفش را می‌گیرد. تفاوت لنز ارزان و استاندارد همین‌جاست.',
    body:
      'چشم انسان پرتو فرابنفش را نمی‌بیند، ولی آسیب آن روی قرنیه و شبکیه واقعی است. لنز بدون محافظت، مردمک را باز می‌کند و نور بیشتری وارد چشم می‌شود؛ برای همین عینک بی‌کیفیت از چشم بدون عینک هم بدتر است. استاندارد UV400 یعنی لنز تا ۴۰۰ نانومتر را حذف می‌کند. همه عینک‌های نورای لنز UV400 دارند و آزمون انتقال نور روی هر محموله انجام می‌شود.',
    image: 'img/blog-rack.jpg',
    tag: 'سلامت چشم',
    readMinutes: 4,
    featured: false,
    publishedAt: new Date('2026-11-12T09:00:00Z'),
  },
  {
    slug: 'sunglasses-care-on-trip',
    title: 'مراقبت از عینک آفتابی در سفر',
    excerpt:
      'سه عادت ساده که لنز و فریم عینک شما را سالم نگه می‌دارد، از کیف پارچه‌ای تا شست‌وشو با آب ولرم.',
    body:
      'عینک را همیشه در کیف پارچه‌ای بگذارید، نه در جیب. برای تمیز کردن، اول گرد و خاک را با آب ولرم بشویید و بعد با دستمال میکروفایبر خشک کنید؛ دستمال کاغذی روی لنز خط می‌اندازد. عینک را با دسته روی سر نگه ندارید چون لولا شل می‌شود. در سفرهای ساحلی، بعد از هر بار شنا با آب شیرین بشویید تا نمک روی لولا نماند.',
    image: 'img/ed-car.jpg',
    tag: 'مراقبت',
    readMinutes: 3,
    featured: false,
    publishedAt: new Date('2026-10-30T09:00:00Z'),
  },
];

const reviews = [
  { productSlug: 'venus-cateye', author: 'نگار ص.', rating: 5, title: 'دقیقاً مثل عکس', body: 'فریم سبک و خوش‌دست است. لنزش واقعاً نور را می‌گیرد و در ترافیک رانندگی راحت‌تر شدم.' },
  { productSlug: 'venus-cateye', author: 'مریم ک.', rating: 5, title: 'ارسال سریع', body: 'دو روزه رسید، با جعبه و دستمال. اندازه‌اش برای صورت من دقیق بود.' },
  { productSlug: 'venus-cateye', author: 'الهام ر.', rating: 4, title: 'خوب بود', body: 'کیفیت خوبه، فقط کمی برای صورتم بزرگ بود. با مشورت پشتیبانی عوضش کردم.' },
  { productSlug: 'argo-aviator', author: 'سعید م.', rating: 5, title: 'سبک و محکم', body: 'وزنش را روی صورت حس نمی‌کنم. پد بینی تنظیم شد و روی بینی نمی‌لغزد.' },
  { productSlug: 'argo-aviator', author: 'حسین ط.', rating: 4, title: 'ارزش خرید دارد', body: 'کیفیت فلز خوب است. کاش کیف چرمی هم داشت.' },
  { productSlug: 'ocean-gradient', author: 'پریسا ن.', rating: 5, title: 'برای عکاسی عالی', body: 'رنگ لنز در عکس خیلی قشنگ درمی‌آید. سبک است و اذیت نمی‌کند.' },
  { productSlug: 'ocean-gradient', author: 'شیدا ب.', rating: 5, title: 'پرفروش حقش است', body: 'دو ماه استفاده روزانه، هیچ خطی روی لنز نیفتاد.' },
  { productSlug: 'ocean-gradient', author: 'آیدا ح.', rating: 4, title: 'زیبا', body: 'خیلی خوشگله، فقط دسته‌اش کمی نازک است.' },
  { productSlug: 'carmen-round', author: 'سارا م.', rating: 5, title: 'مجلسی و شیک', body: 'برای مهمانی گرفتم، با هر لباسی می‌آید. آینه‌ای بودنش نور را کامل می‌گیرد.' },
  { productSlug: 'turtle-driftwood', author: 'بابک ف.', rating: 5, title: 'دست‌ساز واقعی', body: 'الگوی چوبش با عکس فرق داشت ولی همین قشنگ‌ترش کرده. سبک است و روی گوش فشار نمی‌آورد.' },
  { productSlug: 'optic-round', author: 'مینا ج.', rating: 5, title: 'فریم طبی خوب', body: 'لنز نمره را در شعبه انداختن، کار تمیز بود. فریم سبک است.' },
  { productSlug: 'mini-sun-kids', author: 'زهرا ا.', rating: 5, title: 'برای بچه‌ام گرفتم', body: 'دخترم دوستش دارد و نشکسته. بندش برای بازی خیلی خوب است.' },
];

const demoOrders = [
  {
    orderNumber: 'NR-1405-1042',
    customer: {
      name: 'سارا محمدی',
      phone: '09121234567',
      email: 'demo@nooray.ir',
      city: 'تهران',
      address: 'سعادت‌آباد، بلوار دریا، کوچه صادقی، پلاک ۱۲، واحد ۳',
      postalCode: '1998745632',
      note: 'لطفا قبل از ارسال تماس بگیرید.',
    },
    items: [
      { slug: 'venus-cateye', name: 'عینک آفتابی کت‌آی ونوس', price: 2850000, qty: 1, image: 'img/p-cateye.jpg' },
    ],
    subtotal: 2850000,
    shipping: 0,
    total: 2850000,
    status: 'delivered',
    createdAt: new Date('2026-12-02T10:24:00Z'),
  },
  {
    orderNumber: 'NR-1405-1077',
    customer: {
      name: 'امیر رضایی',
      phone: '09351112233',
      email: 'amir@example.com',
      city: 'مشهد',
      address: 'بلوار وکیل‌آباد، نبش صدف، برج آسمان، طبقه ۷',
      postalCode: '9177654321',
      note: '',
    },
    items: [
      { slug: 'argo-aviator', name: 'عینک آفتابی خلبانی آرگو', price: 3250000, qty: 1, image: 'img/p-aviator.jpg' },
      { slug: 'optic-round', name: 'عینک طبی فریم گرد', price: 1650000, qty: 1, image: 'img/p-optical.jpg' },
    ],
    subtotal: 4900000,
    shipping: 0,
    total: 4900000,
    status: 'shipped',
    createdAt: new Date('2026-12-09T15:40:00Z'),
  },
  {
    orderNumber: 'NR-1405-1103',
    customer: {
      name: 'نیلوفر کاظمی',
      phone: '09127778899',
      email: 'niloofar@example.com',
      city: 'اصفهان',
      address: 'خیابان چهارباغ بالا، کوچه ۲۳، پلاک ۹',
      postalCode: '8154673210',
      note: 'هدیه است، کادو پیچ شود.',
    },
    items: [
      { slug: 'carmen-round', name: 'عینک آفتابی گرد کارمن', price: 3950000, qty: 1, image: 'img/p-redround.jpg' },
      { slug: 'mini-sun-kids', name: 'عینک آفتابی کودک مینی‌سان', price: 1450000, qty: 1, image: 'img/p-colorful.jpg' },
    ],
    subtotal: 5400000,
    shipping: 0,
    total: 5400000,
    status: 'pending',
    createdAt: new Date('2026-12-16T08:12:00Z'),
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
    name: 'سارا محمدی',
    email: demoEmail,
    phone: '09121234567',
    passwordHash: demoHash,
    role: 'customer',
  });
  await User.create({
    name: 'مدیر نورای',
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
