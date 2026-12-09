import React,{useState} from "react";
import {View,Text,Pressable,StyleSheet,ScrollView,TextInput,Modal,Share} from "react-native";
import {LinearGradient} from "expo-linear-gradient";
import {Ionicons} from "@expo/vector-icons";
import {SafeAreaView} from "react-native-safe-area-context";
import {Image} from "expo-image";
import {demoPhotos,demoStorePhoto,DemoPhoto} from "../../lib/saudiDemoPhotos";
import {filterDemoStores,DemoStore,DemoProduct} from "../../lib/saudiDemoStores";

const GREEN="#063F32",GOLD="#D8AC59",CREAM="#FBF7EE",INK="#163B30",MUTED="#65776D";
const price=(halalas:number)=>(halalas/100).toFixed(2)+" SAR";
type Lang="ar"|"en";
function Photo({photo,label,emoji,wide=false}:{photo?:DemoPhoto;label:string;emoji:string;wide?:boolean}){
 const [failed,setFailed]=useState(false);
 return <View style={wide?s.widePhoto:s.photoFrame}>
   <Text style={wide?s.heroEmoji:s.productEmoji}>{emoji}</Text>
   {photo&&!failed?<Image source={{uri:photo.url}} accessibilityLabel={label+" · illustrative photograph"} style={StyleSheet.absoluteFillObject} contentFit="cover" cachePolicy="memory-disk" transition={180} onError={()=>setFailed(true)}/>:null}
 </View>;
}
function StoreDetail({store,lang,onClose}:{store:DemoStore;lang:Lang;onClose:()=>void}){
 const ar=lang==="ar",label=ar?"تجريبي":"DEMO";
 const [query,setQuery]=useState("");
 const [showSearch,setShowSearch]=useState(false);
 const [filter,setFilter]=useState<"all"|"category">("all");
 const [qty,setQty]=useState<Record<string,number>>({});
 const [detail,setDetail]=useState<DemoProduct|null>(null);
 const [bag,setBag]=useState(false);
 const term=query.trim().toLowerCase();
 const shown=store.products.filter(p=>!term||[p.en,p.ar].some(v=>v.toLowerCase().includes(term)));
 const count=store.products.reduce((n,p)=>n+(qty[p.id]||0),0);
 const total=store.products.reduce((n,p)=>n+p.priceHalalas*(qty[p.id]||0),0);
 const change=(id:string,delta:number)=>setQty(old=>({...old,[id]:Math.max(0,Math.min(99,(old[id]||0)+delta))}));
 const name=ar?store.ar:store.en,category=ar?store.categoryAr:store.category,city=ar?store.cityAr:store.city;
 const share=()=>{void Share.share({message:name+" · Go Saudi · "+label+" — "+(ar?"متجر افتراضي للعرض فقط":"Fictional sample store, not available for purchase")}).catch(()=>{});};
 return <SafeAreaView style={s.page}>
  <ScrollView style={{flex:1}} contentContainerStyle={{paddingBottom:count?110:30}} stickyHeaderIndices={[2]} keyboardShouldPersistTaps="handled">
   <LinearGradient colors={["#075442","#063F32","#102E27"]} style={s.hero}>
    <View style={StyleSheet.absoluteFillObject}><Photo photo={demoStorePhoto(store.id)} emoji={store.emoji} label={name} wide/></View><LinearGradient colors={["#031F1BCC","#031F1B18","#031F1BDD"]} style={StyleSheet.absoluteFillObject}/><View style={s.heroTools}><Pressable style={s.heroBtn} onPress={onClose} accessibilityLabel={ar?"رجوع":"Back to demo stores"} accessibilityRole="button"><Ionicons name="arrow-back" color="#fff" size={23}/></Pressable>
      <View style={s.row}><Pressable style={s.heroBtn} onPress={()=>{setShowSearch(v=>!v);setBag(false)}} accessibilityLabel={ar?"بحث":"Search store"} accessibilityRole="button"><Ionicons name="search" size={22} color="#fff"/></Pressable>
      <Pressable style={s.heroBtn} onPress={share} accessibilityLabel={ar?"مشاركة":"Share demo store"} accessibilityRole="button"><Ionicons name="share-social-outline" size={22} color="#fff"/></Pressable></View>
    </View>
    <View style={s.heroBottom}><Text style={s.heroCaption}>GO SAUDI · {label}</Text><Text style={s.coverTitle}>{name}</Text></View>
   </LinearGradient>
   <View style={s.heroInfo}><Text style={s.storeTitle}>{name}</Text><Text style={s.note}>{ar?"متجر افتراضي لعرض تجربة التسوق":"Sample storefront to explore the shopping experience"}</Text>
    <View style={s.row}><Text style={s.tag}>{category}</Text><Text style={s.tag}>{city}</Text><Text style={s.badge}>{label}</Text></View>
    <Text style={s.note}>{ar?"التواصل مع البائع والشراء غير متاحين في العرض التجريبي.":"Seller contact and real purchases are unavailable in this demo."}</Text>
   </View>
   <View style={s.sticky}>
    {showSearch?<View style={s.search}><Ionicons name="search" size={19} color={MUTED}/><TextInput value={query} onChangeText={setQuery} style={s.input} placeholder={ar?"ابحث في المتجر":"Search in this store..."} placeholderTextColor={MUTED}/><Pressable onPress={()=>setQuery("")} accessibilityLabel={ar?"مسح البحث":"Clear search"}><Ionicons name="close-circle" size={19} color={MUTED}/></Pressable></View>:null}
    <View style={s.row}>{(["all","category"] as const).map(v=><Pressable key={v} style={[s.chip,filter===v&&s.activeChip]} onPress={()=>{setFilter(v);setBag(false)}} accessibilityRole="button" accessibilityState={{selected:filter===v}}><Text style={[s.chipText,filter===v&&s.white]}>{v==="all"?(ar?"الكل":"All"):category}</Text></Pressable>)}</View>
   </View>
   <View style={s.infoRow}>{[{icon:"location-outline" as const,value:city,label:ar?"المدينة":"City"},{icon:"cube-outline" as const,value:String(store.products.length),label:ar?"المنتجات":"Products"},{icon:"shield-checkmark-outline" as const,value:label,label:ar?"وضع العرض":"Preview mode"}].map(x=><View key={x.label} style={s.info}><Ionicons name={x.icon} color={GREEN} size={20}/><Text style={s.name}>{x.value}</Text><Text style={s.note}>{x.label}</Text></View>)}</View>
   <View style={s.location}><Ionicons name="location" size={22} color={GREEN}/><View style={{flex:1}}><Text style={s.name}>{ar?"موقع المتجر":"Store location"}</Text><Text style={s.note}>{city} · {ar?"المملكة العربية السعودية":"Saudi Arabia"}</Text><Text style={s.note}>{ar?"مدينة توضيحية فقط":"Illustrative city only; no physical shop address."}</Text></View></View>
   <View style={s.menu}><View style={s.titleRow}><Text style={s.title}>{bag?(ar?"سلة تجريبية":"Demo bag"):(ar?"المنتجات":"Products")}</Text><Text style={s.note}>{bag?count:shown.length} {ar?"منتجات":"items"}</Text></View>
    {(bag?store.products.filter(p=>(qty[p.id]||0)>0):shown).map(p=><View key={p.id} style={s.product}>
      <Pressable style={s.productInfo} onPress={()=>setDetail(p)} accessibilityRole="button"><Text style={s.name}>{ar?p.ar:p.en}</Text><Text style={s.note}>{ar?"منتج وسعر للتوضيح فقط":"Sample product · illustrative price"}</Text><Text style={s.price}>{price(p.priceHalalas)}</Text></Pressable>
      <View style={s.productRight}><Pressable onPress={()=>setDetail(p)} accessibilityRole="button" style={s.productImage}><Photo photo={demoPhotos[p.id]} label={ar?p.ar:p.en} emoji={p.emoji}/></Pressable>
      {qty[p.id]>0?<View style={s.qty}><Pressable onPress={()=>change(p.id,-1)} accessibilityRole="button" accessibilityLabel={ar?"إنقاص":"Decrease quantity"} style={s.qtyBtn}><Ionicons name="remove" size={18} color={GREEN}/></Pressable><Text style={s.name}>{qty[p.id]}</Text><Pressable onPress={()=>change(p.id,1)} accessibilityRole="button" accessibilityLabel={ar?"زيادة":"Increase quantity"} style={s.qtyBtn}><Ionicons name="add" size={18} color={GREEN}/></Pressable></View>:<Pressable style={s.add} onPress={()=>change(p.id,1)} accessibilityRole="button"><Ionicons name="add" size={17} color="#fff"/><Text style={s.white}>{ar?"إضافة":"ADD"}</Text></Pressable>}
      </View></View>)}
    {(!bag&&shown.length===0||bag&&count===0)?<Text style={s.note}>{ar?"لا توجد منتجات":"No matching products"}</Text>:null}
    <Text style={s.notice}>{ar?"سلة محلية للتجربة فقط. الطلب والدفع غير متاحين.":"Demo quantities stay on this screen only. No order or payment can be placed."}</Text>
   </View>
  </ScrollView>
  {count>0?<View style={s.cartBar}><View><Text style={s.white}>{count} {ar?"منتجات تجريبية":"demo items"}</Text><Text style={s.cartPrice}>{price(total)}</Text></View><Pressable onPress={()=>setBag(v=>!v)} accessibilityRole="button" style={s.cartAction}><Text style={s.white}>{bag?(ar?"المنتجات":"Back to products"):(ar?"عرض السلة":"View demo bag")} →</Text></Pressable></View>:null}
  <Modal visible={detail!==null} transparent animationType="fade" onRequestClose={()=>setDetail(null)}><View style={s.overlay}><View style={s.popup}>{detail?<><View style={s.detailPhoto}><Photo photo={demoPhotos[detail.id]} label={ar?detail.ar:detail.en} emoji={detail.emoji} wide/></View><Text style={s.storeTitle}>{ar?detail.ar:detail.en}</Text><Text style={s.price}>{price(detail.priceHalalas)}</Text><Text style={s.note}>{ar?"سعر وصورة توضيحيان فقط":"Illustrative photograph and sample price — not for sale"}</Text><Text style={s.credit}>{demoPhotos[detail.id]?.credit} · {demoPhotos[detail.id]?.license}</Text><Pressable style={s.add} accessibilityRole="button" onPress={()=>{change(detail.id,1);setDetail(null)}}><Text style={s.white}>{ar?"إضافة تجريبية":"Add to demo bag"}</Text></Pressable></>:null}<Pressable onPress={()=>setDetail(null)} accessibilityRole="button"><Text style={s.link}>{ar?"إغلاق":"Close"}</Text></Pressable></View></View></Modal>
 </SafeAreaView>;
}
export default function SaudiDemoStorefront({lang,city,query}:{lang:Lang;city:string;query:string}){
 const ar=lang==="ar",label=ar?"تجريبي":"DEMO";
 const [selected,setSelected]=useState<DemoStore|null>(null);
 const stores=filterDemoStores(city,query);
 return <View style={s.section}>
  <View style={s.titleRow}><Text style={s.title} accessibilityRole="header">{ar?"متاجر تجريبية":"Demo stores"}</Text><Text style={s.badge}>{label}</Text></View>
  <Text style={s.note}>{ar?"متاجر ومنتجات افتراضية للعرض فقط":"Fictional stores, illustrative photographs and sample products for preview only."}</Text>
  <View style={s.grid}>{stores.map(store=><Pressable key={store.id} style={s.store} accessibilityRole="button" accessibilityLabel={(ar?store.ar:store.en)+" · "+label} onPress={()=>setSelected(store)}>
   <View style={s.cover}><Photo photo={demoStorePhoto(store.id)} label={ar?store.ar:store.en} emoji={store.emoji} wide/><View style={s.coverBadge}><Text style={s.badge}>{label}</Text></View></View>
   <View style={s.storeBody}><Text style={s.name}>{ar?store.ar:store.en}</Text><Text style={s.note}>{ar?store.cityAr:store.city} · {ar?store.categoryAr:store.category}</Text><Text style={s.link}>{ar?"فتح المتجر":"Open store"} →</Text></View>
  </Pressable>)}</View>
  {stores.length===0?<Text style={s.note}>{ar?"لا توجد متاجر مطابقة":"No matching demo stores."}</Text>:null}
  <Modal visible={selected!==null} animationType="slide" onRequestClose={()=>setSelected(null)}>{selected?<StoreDetail key={selected.id} store={selected} lang={lang} onClose={()=>setSelected(null)}/>:null}</Modal>
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:CREAM},widePhoto:{flex:1,width:"100%",height:"100%",backgroundColor:"#D6C7A5",alignItems:"center",justifyContent:"center",overflow:"hidden"},photoFrame:{width:"100%",height:"100%",backgroundColor:"#F4EBD6",alignItems:"center",justifyContent:"center",overflow:"hidden"},coverBadge:{position:"absolute",top:9,right:9},heroBottom:{alignSelf:"stretch",gap:7},coverTitle:{color:"#fff",fontSize:28,fontWeight:"900"},detailPhoto:{height:190,borderRadius:15,overflow:"hidden"},credit:{color:MUTED,fontSize:10},section:{marginVertical:22,gap:12},titleRow:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:8},title:{fontSize:20,fontWeight:"900",color:INK},badge:{color:"#715626",backgroundColor:"#F0E3BE",paddingHorizontal:9,paddingVertical:5,borderRadius:8,fontWeight:"800",fontSize:11,alignSelf:"flex-start"},note:{color:MUTED,fontSize:12,lineHeight:19},grid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",gap:10},store:{width:"48%",backgroundColor:"#fff",borderWidth:1,borderColor:"#E6DCC4",borderRadius:17,overflow:"hidden"},cover:{height:125,backgroundColor:"#D8C99F",overflow:"hidden",position:"relative"},storeEmoji:{fontSize:34},storeBody:{padding:12,gap:5},name:{fontSize:15,fontWeight:"800",color:INK},link:{color:GREEN,fontWeight:"800",paddingVertical:5},hero:{height:260,padding:18,justifyContent:"space-between",alignItems:"center",overflow:"hidden"},heroTools:{width:"100%",flexDirection:"row",justifyContent:"space-between"},heroBtn:{backgroundColor:"#ffffff25",width:42,height:42,borderRadius:12,alignItems:"center",justifyContent:"center"},row:{flexDirection:"row",alignItems:"center",flexWrap:"wrap",gap:8},heroEmoji:{fontSize:83},heroCaption:{color:GOLD,letterSpacing:2,fontWeight:"800"},heroInfo:{backgroundColor:"#fff",padding:20,gap:9},storeTitle:{fontSize:24,fontWeight:"900",color:INK},tag:{color:GREEN,backgroundColor:"#E3F1E8",borderRadius:20,paddingHorizontal:11,paddingVertical:5,fontWeight:"700",fontSize:12},sticky:{backgroundColor:CREAM,paddingHorizontal:16,paddingVertical:10,gap:10},search:{flexDirection:"row",alignItems:"center",gap:8,backgroundColor:"#fff",paddingHorizontal:12,borderWidth:1,borderColor:"#E6DCC4",borderRadius:12},input:{flex:1,minHeight:44,color:INK,fontSize:14},chip:{paddingHorizontal:17,paddingVertical:9,borderWidth:1,borderColor:"#E6DCC4",borderRadius:20,backgroundColor:"#fff"},activeChip:{backgroundColor:GREEN,borderColor:GREEN},chipText:{fontWeight:"700",color:MUTED},white:{color:"#fff",fontWeight:"800",fontSize:13},infoRow:{flexDirection:"row",gap:8,paddingHorizontal:16,marginVertical:12},info:{flex:1,backgroundColor:"#fff",borderRadius:13,padding:10,gap:5},location:{marginHorizontal:16,backgroundColor:"#fff",padding:15,borderRadius:15,flexDirection:"row",gap:10},menu:{padding:16,gap:12},product:{flexDirection:"row",backgroundColor:"#fff",borderRadius:16,padding:14,gap:12,elevation:2},productInfo:{flex:1,justifyContent:"center",gap:7},price:{fontSize:17,fontWeight:"900",color:GREEN},productRight:{alignItems:"center",gap:8},productImage:{width:108,height:108,backgroundColor:"#F4EBD6",borderRadius:14,overflow:"hidden",alignItems:"center",justifyContent:"center"},productEmoji:{fontSize:44},add:{backgroundColor:GREEN,borderRadius:10,paddingHorizontal:16,paddingVertical:9,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:4},qty:{flexDirection:"row",alignItems:"center",borderWidth:1,borderColor:GREEN,borderRadius:10,gap:4},qtyBtn:{width:30,height:34,justifyContent:"center",alignItems:"center"},notice:{color:MUTED,padding:12,backgroundColor:"#F0E3BE",borderRadius:10,fontSize:12},cartBar:{position:"absolute",bottom:20,left:16,right:16,backgroundColor:GREEN,borderRadius:16,padding:15,flexDirection:"row",alignItems:"center",justifyContent:"space-between",elevation:6},cartPrice:{color:GOLD,fontSize:16,fontWeight:"900"},cartAction:{padding:10,borderColor:GOLD,borderWidth:1,borderRadius:10},overlay:{flex:1,backgroundColor:"#0008",justifyContent:"center",padding:25},popup:{backgroundColor:"#fff",borderRadius:20,padding:20,gap:12}
});
