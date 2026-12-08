export type DemoProduct={id:string;en:string;ar:string;emoji:string;priceHalalas:number};
export type DemoStore={id:string;en:string;ar:string;city:string;cityAr:string;category:string;categoryAr:string;emoji:string;products:DemoProduct[]};
export const demoStores:DemoStore[]=[
 {id:"demo-riyadh-grocery",en:"Riyadh Fresh Market",ar:"سوق الرياض الطازج",city:"Riyadh",cityAr:"الرياض",category:"Grocery",categoryAr:"بقالة",emoji:"🛒",products:[
 {id:"demo-dates",en:"Premium dates · 500 g",ar:"تمر فاخر · ٥٠٠ غ",emoji:"🌴",priceHalalas:2500},
 {id:"demo-milk",en:"Fresh milk · 1 L",ar:"حليب طازج · ١ لتر",emoji:"🥛",priceHalalas:750},
 {id:"demo-rice",en:"Basmati rice · 5 kg",ar:"أرز بسمتي · ٥ كغ",emoji:"🍚",priceHalalas:4200}]},
 {id:"demo-jeddah-fashion",en:"Jeddah Style Boutique",ar:"بوتيك جدة للأزياء",city:"Jeddah",cityAr:"جدة",category:"Fashion",categoryAr:"أزياء",emoji:"👗",products:[
 {id:"demo-abaya",en:"Classic abaya",ar:"عباية كلاسيكية",emoji:"🧥",priceHalalas:12900},
 {id:"demo-thobe",en:"Cotton thobe",ar:"ثوب قطني",emoji:"👔",priceHalalas:8900},
 {id:"demo-bag",en:"Everyday handbag",ar:"حقيبة يومية",emoji:"👜",priceHalalas:6900}]},
 {id:"demo-makkah-food",en:"Makkah Kitchen",ar:"مطبخ مكة",city:"Makkah",cityAr:"مكة",category:"Food",categoryAr:"طعام",emoji:"🍽️",products:[
 {id:"demo-kabsa",en:"Chicken kabsa",ar:"كبسة دجاج",emoji:"🍗",priceHalalas:2800},
 {id:"demo-shawarma",en:"Chicken shawarma",ar:"شاورما دجاج",emoji:"🌯",priceHalalas:1200},
 {id:"demo-coffee",en:"Arabic coffee",ar:"قهوة عربية",emoji:"☕",priceHalalas:1000}]},
 {id:"demo-madinah-beauty",en:"Madinah Oud & Beauty",ar:"عود وجمال المدينة",city:"Madinah",cityAr:"المدينة",category:"Beauty",categoryAr:"جمال",emoji:"🌷",products:[
 {id:"demo-oud",en:"Oud fragrance · 50 ml",ar:"عطر عود · ٥٠ مل",emoji:"🧴",priceHalalas:9900},
 {id:"demo-bakhoor",en:"Bakhoor incense",ar:"بخور",emoji:"🪔",priceHalalas:4500},
 {id:"demo-musk",en:"Musk oil · 12 ml",ar:"زيت مسك · ١٢ مل",emoji:"🌸",priceHalalas:3500}]},
 {id:"demo-dammam-tech",en:"Dammam Tech Hub",ar:"مركز الدمام للتقنية",city:"Dammam",cityAr:"الدمام",category:"Electronics",categoryAr:"إلكترونيات",emoji:"📱",products:[
 {id:"demo-earbuds",en:"Wireless earbuds",ar:"سماعات لاسلكية",emoji:"🎧",priceHalalas:7900},
 {id:"demo-powerbank",en:"10,000 mAh power bank",ar:"شاحن متنقل",emoji:"🔋",priceHalalas:5900},
 {id:"demo-charger",en:"USB-C charger",ar:"شاحن USB-C",emoji:"🔌",priceHalalas:2900}]},
 {id:"demo-khobar-home",en:"Khobar Home Living",ar:"الخبر للمنزل",city:"Khobar",cityAr:"الخبر",category:"Home",categoryAr:"منزل",emoji:"🏡",products:[
 {id:"demo-lamp",en:"Table lamp",ar:"مصباح طاولة",emoji:"💡",priceHalalas:8900},
 {id:"demo-cups",en:"Coffee cup set",ar:"طقم فناجين",emoji:"☕",priceHalalas:3900},
 {id:"demo-cushion",en:"Decorative cushion",ar:"وسادة زينة",emoji:"🛋️",priceHalalas:4900}]}
];
// Local illustrative data only: never send IDs to merchant, order or payment APIs.
export function filterDemoStores(city:string,query:string):DemoStore[]{
 const q=query.trim().toLowerCase();
 return demoStores.filter(s=>(city==="All"||city===s.city)&&(!q||[s.en,s.ar,s.city,s.cityAr,s.category,s.categoryAr,...s.products.flatMap(p=>[p.en,p.ar])].some(v=>v.toLowerCase().includes(q))));
}
