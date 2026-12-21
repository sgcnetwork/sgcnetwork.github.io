// The original area's index is part of saved sample store IDs.
export const original=['Bosmont','Newclare','Westbury','Coronationville','Sophiatown','Brixton','Auckland Park','Melville','Orlando East','Orlando West','Meadowlands','Dobsonville','Diepkloof','Dube','Mapetla','Zola','Lenasia','Eldorado Park','Mayfair','Fordsburg','Greymont','Florida','Soweto','Johannesburg CBD']
export const national='South Africa'
export const towns={
 'Eastern Cape':['Bhisho','East London','Gqeberha','Makhanda','Mthatha','Kariega','Komani','Butterworth','Jeffreys Bay'],
 'Free State':['Bloemfontein','Welkom','Bethlehem','Kroonstad','Phuthaditjhaba','Sasolburg','Parys','Botshabelo'],
 'Gauteng':['Johannesburg','Soweto','Pretoria','Midrand','Centurion','Sandton','Roodepoort','Randburg','Krugersdorp','Alberton','Benoni','Boksburg','Germiston','Kempton Park','Springs','Vereeniging','Vanderbijlpark','Tembisa'],
 'KwaZulu-Natal':['Durban','Pietermaritzburg','Richards Bay','Newcastle','Port Shepstone','Pinetown','Ladysmith','Umlazi','Ballito','Phoenix'],
 'Limpopo':['Polokwane','Thohoyandou','Tzaneen','Mokopane','Musina','Makhado','Giyani','Bela-Bela'],
 'Mpumalanga':['Mbombela','Nelspruit','Emalahleni','Witbank','Middelburg','Secunda','Ermelo','Barberton','Hazyview'],
 'North West':['Mahikeng','Rustenburg','Klerksdorp','Potchefstroom','Brits','Mmabatho','Vryburg'],
 'Northern Cape':['Kimberley','Upington','Kuruman','Kathu','De Aar','Springbok','Postmasburg'],
 'Western Cape':['Cape Town','George','Stellenbosch','Paarl','Worcester','Mossel Bay','Knysna','Hermanus','Oudtshoorn','Malmesbury']
}
export const provinces=Object.keys(towns)
export const tidy=value=>String(value||'').trim().replace(/\s+/g,' ').replace(/[’‘]/g,"'")
export const fold=value=>tidy(value).toLowerCase()
export function parts(value){
 const raw=tidy(value)
 const legacy=original.find(a=>fold(a)===fold(raw))
 if(legacy)return {province:'Gauteng',town:'Johannesburg',suburb:legacy}
 const [province='',town='',suburb='']=raw===national?[]:raw.split(',').map(tidy).reverse()
 return {province,town,suburb}
}
export const validPlace=name=>/^(?=.*\p{L})[\p{L}\p{M}0-9 '.()&/!‑–-]{2,64}$/u.test(tidy(name))
export function areaKey({province,town,suburb}){
 if(!provinces.includes(province)||!validPlace(town)||(tidy(suburb)&&!validPlace(suburb)))return ''
 const pick=(list,v)=>list.find(s=>fold(v)===fold(s))||tidy(v)
 return [fold(town)===fold(suburb)?'':pick(original,suburb),pick(towns[province],town),province].filter(Boolean).join(', ')
}
export const fullArea=area=>areaKey(parts(area))||national
export const sameArea=(a,b)=>fold(fullArea(a))===fold(fullArea(b))
export function covers(service,destination){
 if(!service||!destination||destination===national)return false
 const s=parts(service),d=parts(destination)
 return !!s.town&&s.province===d.province&&fold(s.town)===fold(d.town)&&(!s.suburb||fold(s.suburb)===fold(d.suburb))
}
export function sampleId(area){
 const legacy=original.findIndex(item=>sameArea(item,area))
 if(legacy!==-1)return legacy
 return area===national?'za':encodeURIComponent(fold(fullArea(area))).replaceAll('-','%2D')
}
export const emptyAddress={street:'',unit:'',postal:''}
export function addressText(d){
 return [tidy(d.street),tidy(d.unit),tidy(d.postal)].filter(Boolean).join(', ')
}
export function addressError(d,required){
 const street=tidy(d.street)
 if(!required&&!addressText(d))return ''
 if(street.length<3||!/[0-9\p{L}]/u.test(street))return 'Enter your street address, stand number or a delivery landmark.'
 if(tidy(d.postal)&&!/^[0-9]{4}$/.test(tidy(d.postal)))return 'Enter a four-digit postal code or leave it blank.'
 if(addressText(d).length>200)return 'Shorten the address to 200 characters.'
 return ''
}
