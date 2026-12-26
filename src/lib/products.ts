
import { telegramProducts } from "./telegram-products";

export type ProductVariant = {
  id: string;
  size: string | null;
  color: string | null;
  stock: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  price: number;
  /** Optional manual wholesale price in EGP, set by an administrator. */
  wholesalePrice?: number | null;
  compareAtPrice?: number;
  category: string;
  image: string | null;
  /** All product photos, ordered with the primary image first. */
  images?: string[];
  sizes?: string[];
  colors?: string[];
  featured?: boolean;
  stock: number;
  rating: number;
  reviews: number;
  variants?: ProductVariant[];
};

export type CategoryId =
  | "thobes"
  | "abayas"
  | "shoes"
  | "accessories";

export const categories: {
  id: CategoryId;
  name: string;
  desc: string;
  image: string | null;
}[] = [
  {
    id: "thobes",
    name: "الثياب الرجالية",
    desc: "ثياب ودشداشة بخامة فاخرة",
    image: "/products/blue-thobe.jpg",
  },
  {
    id: "abayas",
    name: "العبايات",
    desc: "عبايات أنيقة لكل المناسبات",
    image: "/products/abaya.jpg",
  },
  {
    id: "shoes",
    name: "الأحذية",
    desc: "جلد طبيعي بتفصيل يدوي",
    image: "/products/babouche.jpg",
  },
  {
    id: "accessories",
    name: "الإكسسوارات",
    desc: "مسبحة وعدّاد أصابع رقمي",
    image: "/products/tasbih.jpg",
  },
];

const baseProducts: Product[] = [
  {
    id: "p1",
    slug: "thobe-al-fakhama-gift",
    name: "ثوب الفخامة — علبة هدية",
    subtitle: "أبيض فاخر مع علبة هدية بتفاصيل ذهبية",
    description:
      "ثوب أبيض فاخر بخامة قطنية ناعمة، يُقدَّم داخل علبة هدية أنيقة بتفاصيل ذهبية هندسية — مثالي للهدايا في رمضان والعيد. تفاصيل ياقة مطرزة وقصّة عصرية مريحة مع تطريز داخلي فاخر.",
    price: 1850,
    compareAtPrice: 2400,
    category: "gifts",
    image: "/products/gift-thobe.jpg",
    sizes: ["54", "56", "58", "60"],
    featured: true,
    stock: 24,
    rating: 4.9,
    reviews: 128,
  },
  {
    id: "p2",
    slug: "thobe-blot-denim",
    name: "ثوب بلوط — بطبعة جينز",
    subtitle: "رمادي مزرق مع تفاصيل كحلي وذهبية",
    description:
      "ثوب بلوط بطبعة الجينز الأنيقة، بطباعة أمامية كحلية وأزرار معدنية ذهبية وياقة مطرزة. خامة مريحة مناسبة للاستخدام اليومي والمناسبات غير الرسمية.",
    price: 1450,
    compareAtPrice: 1750,
    category: "thobes",
    image: "/products/blue-thobe.jpg",
    sizes: ["S", "M", "L", "XL", "XXL"],
    featured: true,
    stock: 40,
    rating: 4.7,
    reviews: 86,
  },
  {
    id: "p3",
    slug: "leather-babouche-black",
    name: "بشّت جلد — أسود",
    subtitle: "جلد طبيعي مخدّد بخياطة يدوية",
    description:
      "حذاء بشّت بجلد طبيعي أسود فاخر، بملمس مخدّد ناعم وخياطة يدوية متينة. مريح للاستخدام اليومي ومناسب للصلاة والمناسبات.",
    price: 650,
    category: "shoes",
    image: "/products/babouche.jpg",
    sizes: ["40", "41", "42", "43", "44", "45"],
    featured: true,
    stock: 60,
    rating: 4.6,
    reviews: 54,
  },
  {
    id: "p4",
    slug: "digital-finger-counter",
    name: "عدّاد الأصابع الرقمي",
    subtitle: "شاشة رقمية — عدّ حتى 99999",
    description:
      "عدّاد أصابع رقمي خفيف بشاشة واضحة وعدّاد حتى 99999، مثالي للذكر والتسبيح أثناء السفر أو في الصلاة. متوفر بألوان متعددة.",
    price: 120,
    compareAtPrice: 160,
    category: "accessories",
    image: "/products/tasbih.jpg",
    colors: ["بنفسجي", "أسود", "أحمر", "أخضر", "أزرق", "أبيض"],
    featured: true,
    stock: 200,
    rating: 4.5,
    reviews: 212,
  },
  {
    id: "p5",
    slug: "classic-abaya-black",
    name: "عباية كلاسيكية",
    subtitle: "أسود بتطريز هادئ على الأكمام",
    description:
      "عباية سوداء كلاسيكية بقصّة انسيابية وتطريز هادئ على الأكمام، بخامة خفيفة مريحة ومناسبة للاستخدام اليومي والمناسبات.",
    price: 1200,
    compareAtPrice: 1450,
    category: "abayas",
    image: "/products/abaya.jpg",
    sizes: ["M", "L", "XL"],
    featured: true,
    stock: 30,
    rating: 4.8,
    reviews: 67,
  },
  {
    id: "p6",
    slug: "prayer-gift-set",
    name: "طقم هدية الصلاة",
    subtitle: "مسبحة خشبية + عدّاد رقمي في علبة",
    description:
      "طقم هدية أنيق يضم مسبحة خشبية مصقولة وعدّاد أصابع رقمي داخل علبة هدية بتصميم راقٍ — هدية عملية لكل مسلم.",
    price: 350,
    compareAtPrice: 450,
    category: "gifts",
    image: null,
    featured: true,
    stock: 80,
    rating: 4.7,
    reviews: 41,
  },
  {
    id: "p7",
    slug: "summer-linen-thobe",
    name: "ثوب كتان صيفي",
    subtitle: "بيج فاتح بخامة تتنفّس",
    description:
      "ثوب كتان صيفي بلون بيج فاتح، خامة خفيفة تسمح بمرور الهواء — مثالي لصيف القاهرة والرحلات. قصّة مستقيمة أنيقة.",
    price: 990,
    category: "thobes",
    image: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    stock: 35,
    rating: 4.4,
    reviews: 29,
  },
  {
    id: "p8",
    slug: "wooden-prayer-beads",
    name: "مسبحة خشبية مصقولة",
    subtitle: "خشب طبيعي بخيط قوي",
    description:
      "مسبحة من الخشب الطبيعي المصقول بلمسة دافئة وخيط متين، مناسبة للذكر اليومي والإهداء.",
    price: 220,
    category: "accessories",
    image: null,
    stock: 120,
    rating: 4.6,
    reviews: 33,
  },
];

export const products: Product[] = [...baseProducts, ...telegramProducts];

export function getProduct(slug: string): Product | undefined {
  return products.find((product) => product.slug === slug);
}

export function getFeatured(): Product[] {
  return products.filter((product) => product.featured);
}

export function getByCategory(category: string): Product[] {
  if (!category || category === "all") {
    return products;
  }

  return products.filter((product) => product.category === category);
}

export function formatPrice(n: number): string {
  return new Intl.NumberFormat("ar-EG", {
    maximumFractionDigits: 0,
  }).format(n);
}
