import React,{useEffect,useState} from "react";
import {View,Text,Pressable,StyleSheet} from "react-native";
import {demoStores,filterDemoStores,DemoProduct} from "../../lib/saudiDemoStores";

export default function SaudiDemoStorefront({lang,city,query}:{lang:"ar"|"en";city:string;query:string}){
 const ar=lang==="ar";
 const [storeId,setStoreId]=useState<string|null>(null);
 const [product,setProduct]=useState<DemoProduct|null>(null);
 const stores=filterDemoStores(city,query);
 const selected=stores.find(s=>s.id===storeId);
 useEffect(()=>{setStoreId(null);setProduct(null)},[city,query]);
 const label=ar?"تجريبي":"DEMO";
 const price=(p:DemoProduct)=>(p.priceHalalas/100).toFixed(2)+" SAR";
 return <View style={s.section}>
   <View style={s.titleRow}><Text accessibilityRole="header" style={s.title}>{ar?"متاجر تجريبية":"Demo stores"}</Text><Text style={s.badge}>{label}</Text></View>
   <Text style={s.note}>{ar?"متاجر ومنتجات افتراضية للتجربة فقط. لا يمكن الشراء أو الدفع.":"Fictional stores and sample prices for preview only. No real orders or payments."}</Text>
   {selected?<View style={s.detail}>
      <Pressable accessibilityRole="button" accessibilityLabel={ar?"جميع المتاجر":"Back to demo stores"} onPress={()=>{setStoreId(null);setProduct(null)}}><Text style={s.link}>{ar?"← جميع المتاجر":"← All demo stores"}</Text></Pressable>
      <Text style={s.storeEmoji}>{selected.emoji}</Text><Text style={s.name}>{ar?selected.ar:selected.en}</Text>
      <Text style={s.note}>{ar?selected.cityAr:selected.city} · {ar?selected.categoryAr:selected.category} · {label}</Text>
      <Text accessibilityRole="header" style={s.title}>{ar?"منتجات تجريبية":"Sample products"}</Text>
      <View style={s.grid}>{selected.products.map(p=><Pressable key={p.id} accessibilityRole="button" onPress={()=>setProduct(p)} style={s.product}>
        <Text style={s.emoji}>{p.emoji}</Text><Text style={s.name}>{ar?p.ar:p.en}</Text><Text style={s.price}>{price(p)}</Text><Text style={s.badge}>{label}</Text>
      </Pressable>)}</View>
      {product?<View style={s.productDetail}><Text style={s.emoji}>{product.emoji}</Text><Text style={s.name}>{ar?product.ar:product.en}</Text><Text style={s.price}>{price(product)}</Text><Text style={s.note}>{ar?"سعر توضيحي فقط. الشراء غير متاح.":"Illustrative price only. Not available to purchase."}</Text><Pressable accessibilityRole="button" onPress={()=>setProduct(null)}><Text style={s.link}>{ar?"إغلاق":"Close details"}</Text></Pressable></View>:null}
   </View>:<View style={s.grid}>{stores.map(store=><Pressable accessibilityRole="button" accessibilityLabel={(ar?store.ar:store.en)+" · "+label} key={store.id} onPress={()=>{setStoreId(store.id);setProduct(null)}} style={s.store}>
      <Text style={s.storeEmoji}>{store.emoji}</Text><Text style={s.name}>{ar?store.ar:store.en}</Text><Text style={s.note}>{ar?store.cityAr:store.city} · {ar?store.categoryAr:store.category}</Text><Text style={s.note}>{store.products.length} {ar?"منتجات":"products"}</Text><Text style={s.open}>{ar?"فتح المتجر":"Open store"} →</Text>
   </Pressable>)}</View>}
   {!selected&&stores.length===0?<Text style={s.note}>{ar?"لا توجد متاجر تجريبية مطابقة":"No demo stores match this city or search."}</Text>:null}
 </View>;
}
const s=StyleSheet.create({
 section:{marginTop:24,marginBottom:22,gap:12},titleRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},title:{fontSize:20,fontWeight:"900",color:"#063F32"},badge:{color:"#775B29",backgroundColor:"#F0E3BE",paddingHorizontal:9,paddingVertical:5,borderRadius:9,fontWeight:"800",fontSize:11,alignSelf:"flex-start"},note:{color:"#63776A",fontSize:12,lineHeight:18},grid:{flexDirection:"row",flexWrap:"wrap",gap:10,justifyContent:"space-between"},store:{width:"48%",backgroundColor:"#FFFCF3",borderColor:"#E4D8B8",borderWidth:1,borderRadius:18,padding:13,gap:8},storeEmoji:{fontSize:35},name:{fontSize:15,fontWeight:"800",color:"#063F32"},open:{color:"#FFF8E7",fontWeight:"800",backgroundColor:"#064B3A",borderRadius:10,padding:9,textAlign:"center",fontSize:12},detail:{backgroundColor:"#FFFCF3",borderColor:"#E4D8B8",borderWidth:1,borderRadius:18,padding:14,gap:12},link:{fontWeight:"800",color:"#08634D",paddingVertical:9},product:{width:"48%",padding:12,borderRadius:14,borderWidth:1,borderColor:"#E4D8B8",gap:7},emoji:{fontSize:34},price:{fontSize:16,fontWeight:"900",color:"#986F2B"},productDetail:{padding:14,backgroundColor:"#F4EBD6",borderRadius:14,gap:8}
});
