declare const require: any;
const Q: any = require('./quran.json');
import { MORNING_AZKAR } from './morning-azkar.ts';
import { EVENING_AZKAR } from './evening-azkar.ts';

// ── أذكار حصن المسلم — يُحمَّل من azkar.json إذا وُجد، وإلا يبقى null
let AZ: any = null;
try { AZ = require('./azkar.json'); } catch { AZ = null; }

// ── Surah interface — now includes juz, hizb, page from fetch script ──
export interface Surah {
  n: number;
  ar: string;
  en: string;
  ayat: number;
  place: string;
  text: string[];
  juz: number;
  hizb: number;
  page: number;
}

// Fallback static table (Hafs / Medina Mushaf) used when quran.json
// was fetched before the fetch script added juz/hizb/page fields.
// [juz, hizb, firstPage] indexed by surah number − 1
const SURAH_JUZ_HIZB_PAGE: [number, number, number][] = [
  [ 1,  1,  1], [ 1,  1,  2], [ 3,  5, 50], [ 4,  8, 77], [ 6, 11,106],
  [ 7, 13,128], [ 8, 15,151], [ 9, 18,177], [10, 19,187], [11, 21,208],
  [11, 22,221], [12, 23,235], [13, 25,249], [13, 25,255], [14, 27,261],
  [14, 27,267], [15, 29,282], [15, 30,293], [16, 31,305], [16, 31,312],
  [17, 33,322], [17, 34,332], [18, 35,342], [18, 35,350], [18, 36,359],
  [19, 37,367], [19, 38,377], [20, 39,385], [20, 40,396], [21, 40,404],
  [21, 41,411], [21, 41,415], [21, 42,418], [22, 43,428], [22, 43,434],
  [22, 44,440], [23, 44,446], [23, 45,453], [23, 46,458], [24, 47,467],
  [24, 48,477], [25, 48,483], [25, 49,489], [25, 49,496], [25, 50,499],
  [26, 50,502], [26, 51,507], [26, 51,511], [26, 51,515], [26, 52,518],
  [26, 52,520], [27, 52,523], [27, 53,526], [27, 53,528], [27, 53,531],
  [27, 54,534], [27, 54,537], [28, 54,542], [28, 55,545], [28, 55,549],
  [28, 55,551], [28, 55,553], [28, 55,554], [28, 55,556], [28, 55,557],
  [28, 56,559], [29, 56,562], [29, 56,564], [29, 57,566], [29, 57,568],
  [29, 57,570], [29, 57,572], [29, 57,574], [29, 57,575], [29, 57,577],
  [29, 58,578], [29, 58,580], [30, 58,582], [30, 59,583], [30, 59,585],
  [30, 59,586], [30, 59,586], [30, 59,587], [30, 59,587], [30, 59,590],
  [30, 59,591], [30, 59,591], [30, 60,592], [30, 60,592], [30, 60,593],
  [30, 60,594], [30, 60,595], [30, 60,596], [30, 60,596], [30, 60,597],
  [30, 60,597], [30, 60,598], [30, 60,598], [30, 60,599], [30, 60,599],
  [30, 60,600], [30, 60,600], [30, 60,601], [30, 60,601], [30, 60,601],
  [30, 60,602], [30, 60,602], [30, 60,602], [30, 60,603], [30, 60,603],
  [30, 60,603], [30, 60,604], [30, 60,604], [30, 60,604],
];

export const SURAHS: Surah[] = (Q.surahs || []).map((s: any, i: number) => {
  const fb = SURAH_JUZ_HIZB_PAGE[i] || [1, 1, 1];
  return {
    n:     s.n,
    ar:    s.ar,
    en:    s.en,
    ayat:  s.ayat || (s.text ? s.text.length : 0),
    place: s.place,
    text:  s.text,
    juz:   s.juz  ?? fb[0],
    hizb:  s.hizb ?? fb[1],
    page:  s.page ?? fb[2],
  };
});

// ── بيانات مصدر النص (تظهر في الواجهة)
export const QSOURCE  = Q.textSource || Q.publisher || Q.source || '';
export const QLICENSE = Q.license || '';
export const QRASM    = Q.rasm || 'مصحف المدينة النبوية';
export const QRIWAYA  = Q.riwaya || 'حفص عن عاصم';
export const QVERSION = Q.version || '';
export const surah = (n: number) => SURAHS[n - 1];
export const surahJuz  = (n: number) => SURAHS[n - 1]?.juz  ?? 1;
export const surahHizb = (n: number) => SURAHS[n - 1]?.hizb ?? 1;
export const surahPage = (n: number) => SURAHS[n - 1]?.page ?? 1;
// البسملة تُؤخذ من نص الفاتحة (١:١) نفسه — رسم مجمع الملك فهد العثماني،
// لتطابق المظهر تماماً وتُعرض بنفس الخط. احتياطي: الرسم الإملائي المعتاد.
export const BASMALA =
  (Q?.surahs?.[0]?.text?.[0] as string) || 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';


export interface Name { id: number; ar: string; tr: string; mean: string }
const NT: [string, string, string][] = [
['الرَّحْمَن','Ar-Rahman','ذو الرحمة الواسعة التي وسعت كل شيء'],['الرَّحِيم','Ar-Rahim','الموصل رحمته إلى من يشاء من عباده'],
['الْمَلِك','Al-Malik','المالك المتصرف في ملكه بلا منازع'],['الْقُدُّوس','Al-Quddus','المنزَّه عن كل نقص وعيب'],
['السَّلَام','As-Salam','السالم من كل آفة ومنه السلامة'],['الْمُؤْمِن','Al-Mumin','المصدِّق لرسله، المؤمِّن عباده من ظلمه'],
['الْمُهَيْمِن','Al-Muhaymin','الرقيب الحافظ المطلع على كل شيء'],['الْعَزِيز','Al-Aziz','الغالب الذي لا يُغلب ولا نظير له'],
['الْجَبَّار','Al-Jabbar','العظيم الذي جبر خلقه وقهرهم على مشيئته'],['الْمُتَكَبِّر','Al-Mutakabbir','المتعالي عن صفات الخلق وعن كل سوء'],
['الْخَالِق','Al-Khaliq','المبدع لخلق كل شيء على غير مثال'],['الْبَارِئ','Al-Bari','المنشئ للخلق بريئاً من التفاوت'],
['الْمُصَوِّر','Al-Musawwir','الذي صوّر جميع الموجودات فأبدع صورها'],['الْغَفَّار','Al-Ghaffar','كثير المغفرة والستر لعباده'],
['الْقَهَّار','Al-Qahhar','الغالب لكل شيء القاهر فوق عباده'],['الْوَهَّاب','Al-Wahhab','كثير العطاء والهبات بلا عوض'],
['الرَّزَّاق','Ar-Razzaq','خالق الأرزاق والمتكفل بإيصالها'],['الْفَتَّاح','Al-Fattah','الحاكم بين عباده فاتح أبواب رحمته'],
['الْعَلِيم','Al-Alim','المحيط علمه بكل شيء ظاهره وباطنه'],['الْقَابِض','Al-Qabid','الذي يقبض الأرواح والأرزاق بحكمته'],
['الْبَاسِط','Al-Basit','الذي يبسط الرزق والرحمة لمن يشاء'],['الْخَافِض','Al-Khafid','الذي يخفض المتكبرين والجبارين'],
['الرَّافِع','Ar-Rafi','الذي يرفع المؤمنين بالطاعة والإيمان'],['الْمُعِزّ','Al-Muizz','الذي يهب العزة لمن يشاء من خلقه'],
['الْمُذِلّ','Al-Mudhill','الذي يذل من يشاء بحكمته وعدله'],['السَّمِيع','As-Sami','الذي يسمع كل شيء ولا تخفى عليه الأصوات'],
['الْبَصِير','Al-Basir','الذي يرى كل شيء دقيقه وجليله'],['الْحَكَم','Al-Hakam','الحاكم العدل الذي لا يجور في حكمه'],
['الْعَدْل','Al-Adl','المنزَّه عن الظلم والجور في أفعاله'],['اللَّطِيف','Al-Latif','الرفيق بعباده العالم بدقائق الأمور'],
['الْخَبِير','Al-Khabir','العالم ببواطن الأشياء وخفاياها'],['الْحَلِيم','Al-Halim','الذي لا يعاجل العصاة بالعقوبة'],
['الْعَظِيم','Al-Azim','ذو العظمة المطلقة في ذاته وصفاته'],['الْغَفُور','Al-Ghafur','الذي يغفر الذنوب مهما عظمت'],
['الشَّكُور','Ash-Shakur','الذي يجزي على القليل بالكثير'],['الْعَلِيّ','Al-Ali','المتعالي فوق خلقه بذاته وقدره'],
['الْكَبِير','Al-Kabir','الذي هو أكبر من كل شيء وأعظم'],['الْحَفِيظ','Al-Hafiz','الحافظ لكل شيء من الضياع والنسيان'],
['الْمُقِيت','Al-Muqit','المتكفل بأقوات الخلق المقتدر عليها'],['الْحَسِيب','Al-Hasib','الكافي عباده المحاسب لهم يوم القيامة'],
['الْجَلِيل','Al-Jalil','ذو الجلال والعظمة والكمال'],['الْكَرِيم','Al-Karim','كثير الخير والجود والعطاء'],
['الرَّقِيب','Ar-Raqib','المطلع على ما تخفيه الصدور'],['الْمُجِيب','Al-Mujib','الذي يجيب دعاء الداعين وسؤال السائلين'],
['الْوَاسِع','Al-Wasi','واسع العلم والرحمة والفضل'],['الْحَكِيم','Al-Hakim','ذو الحكمة البالغة في خلقه وأمره'],
['الْوَدُود','Al-Wadud','المحب لعباده الصالحين المحبوب لهم'],['الْمَجِيد','Al-Majid','ذو المجد والشرف والكرم الكامل'],
['الْبَاعِث','Al-Baith','باعث الخلق من القبور يوم القيامة'],['الشَّهِيد','Ash-Shahid','المطلع على كل شيء الحاضر لكل مشهد'],
['الْحَقّ','Al-Haqq','الثابت الموجود الذي لا يتغير ولا يزول'],['الْوَكِيل','Al-Wakil','المتكفل بأمور عباده الكافي من توكل عليه'],
['الْقَوِيّ','Al-Qawiyy','ذو القوة الكاملة التي لا يلحقها ضعف'],['الْمَتِين','Al-Matin','شديد القوة الذي لا تنقص قوته'],
['الْوَلِيّ','Al-Waliyy','ناصر المؤمنين ومتولي أمورهم'],['الْحَمِيد','Al-Hamid','المحمود على كل حال المستحق للحمد'],
['الْمُحْصِي','Al-Muhsi','الذي أحصى كل شيء عدداً وعلمه'],['الْمُبْدِئ','Al-Mubdi','الذي بدأ الخلق وأنشأه ابتداءً'],
['الْمُعِيد','Al-Muid','الذي يعيد الخلق بعد الموت كما بدأهم'],['الْمُحْيِي','Al-Muhyi','واهب الحياة لكل حي'],
['الْمُمِيت','Al-Mumit','الذي قدّر الموت على جميع خلقه'],['الْحَيّ','Al-Hayy','الكامل الحياة الذي لا يموت أبداً'],
['الْقَيُّوم','Al-Qayyum','القائم بنفسه المقيم لغيره'],['الْوَاجِد','Al-Wajid','الذي لا يعوزه شيء ولا يفوته مطلوب'],
['الْمَاجِد','Al-Majid','واسع الكرم والمجد والعطاء'],['الْوَاحِد','Al-Wahid','المتفرد في ذاته وصفاته وأفعاله'],
['الْأَحَد','Al-Ahad','الذي لا نظير له ولا شريك ولا مثيل'],['الصَّمَد','As-Samad','السيد الذي يُصمد إليه في الحوائج'],
['الْقَادِر','Al-Qadir','ذو القدرة التامة على كل شيء'],['الْمُقْتَدِر','Al-Muqtadir','الكامل القدرة الذي لا يعجزه شيء'],
['الْمُقَدِّم','Al-Muqaddim','الذي يقدم من يشاء بحكمته'],['الْمُؤَخِّر','Al-Muakhkhir','الذي يؤخر من يشاء بحكمته'],
['الْأَوَّل','Al-Awwal','الذي ليس قبله شيء'],['الْآخِر','Al-Akhir','الذي ليس بعده شيء'],
['الظَّاهِر','Az-Zahir','الذي ظهر فوق كل شيء وعلا عليه'],['الْبَاطِن','Al-Batin','العالم بالخفايا والبواطن'],
['الْوَالِي','Al-Wali','المالك المتولي لأمور خلقه'],['الْمُتَعَالِي','Al-Mutaali','المنزَّه عن صفات المخلوقين'],
['الْبَرّ','Al-Barr','المحسن إلى عباده الواسع البر'],['التَّوَّاب','At-Tawwab','الذي يقبل توبة التائبين مراراً'],
['الْمُنْتَقِم','Al-Muntaqim','الذي يعاقب العصاة بعدله وحكمته'],['الْعَفُوّ','Al-Afuww','الذي يمحو السيئات ويتجاوز عن الذنوب'],
['الرَّؤُوف','Ar-Rauf','شديد الرحمة والرأفة بعباده'],['مَالِك الْمُلْك','Malik-ul-Mulk','مالك الملك كله يتصرف فيه كيف يشاء'],
['ذُو الْجَلَالِ وَالْإِكْرَام','Dhul-Jalali wal-Ikram','ذو العظمة والفضل والإحسان'],['الْمُقْسِط','Al-Muqsit','العادل في حكمه المنصف للمظلوم'],
['الْجَامِع','Al-Jami','الذي يجمع الخلق ليوم لا ريب فيه'],['الْغَنِيّ','Al-Ghaniyy','المستغني عن كل ما سواه'],
['الْمُغْنِي','Al-Mughni','الذي يغني من يشاء من خلقه'],['الْمَانِع','Al-Mani','الذي يمنع ما يشاء عمن يشاء بحكمته'],
['الضَّار','Ad-Darr','الذي يقدّر الضر بحكمته البالغة'],['النَّافِع','An-Nafi','الذي يقدّر النفع لمن يشاء'],
['النُّور','An-Nur','نور السماوات والأرض وهادي أهلها'],['الْهَادِي','Al-Hadi','الذي يهدي عباده لما فيه صلاحهم'],
['الْبَدِيع','Al-Badi','مبدع الخلق على غير مثال سابق'],['الْبَاقِي','Al-Baqi','الدائم الذي لا يفنى ولا يزول'],
['الْوَارِث','Al-Warith','الباقي بعد فناء الخلق الوارث لهم'],['الرَّشِيد','Ar-Rashid','الذي أرشد الخلق لمصالحهم'],
['الصَّبُور','As-Sabur','الذي لا يعاجل بالعقوبة ويُمهل بحكمة']];
export const NAMES: Name[] = NT.map((t, i) => ({ id: i + 1, ar: t[0], tr: t[1], mean: t[2] }));

export interface DhikrSourceLink { label: string; url: string }
export interface DhikrSource {
  subtitle?: string;
  body: string;
  explanation?: string;
  refsTitle?: string;
  links: DhikrSourceLink[];
  refLinks?: DhikrSourceLink[];
}
export interface Dhikr { text: string; count: number; ref: string; virtue?: string; source?: DhikrSource }
export interface ASet { id: string; title: string; tag: string; desc: string; icon: string; min: number; items: Dhikr[] }

// ── خريطة أيقونات دقيقة وشاملة لكل باب من أبواب حصن المسلم
const CATEGORY_ICONS: Record<string, string> = {
  morning: 'sunny-outline',
  evening: 'moon-outline',
  waking: 'partly-sunny-outline',
  prayer: 'business-outline',
  sleep: 'bed-outline',
  '2': 'shirt-outline',
  '3': 'sparkles-outline',
  '4': 'gift-outline',
  '5': 'body-outline',
  '6': 'enter-outline',
  '7': 'exit-outline',
  '8': 'water-outline',
  '9': 'sparkles-outline',
  '10': 'exit-outline',
  '11': 'home-outline',
  '12': 'footsteps-outline',
  '13': 'log-in-outline',
  '14': 'log-out-outline',
  '15': 'notifications-outline',
  '16': 'hand-right-outline',
  '17': 'arrow-down-circle-outline',
  '18': 'arrow-up-circle-outline',
  '19': 'disc-outline',
  '20': 'pause-circle-outline',
  '21': 'book-outline',
  '22': 'finger-print-outline',
  '23': 'heart-circle-outline',
  '24': 'shield-checkmark-outline',
  '26': 'compass-outline',
  '29': 'repeat-outline',
  '30': 'alarm-outline',
  '31': 'eye-outline',
  '32': 'moon-outline',
  '33': 'checkmark-done-circle-outline',
  '34': 'cloud-outline',
  '35': 'sunny-outline',
  '36': 'shield-outline',
  '37': 'lock-closed-outline',
  '38': 'flash-outline',
  '39': 'warning-outline',
  '40': 'help-circle-outline',
  '41': 'cash-outline',
  '42': 'volume-mute-outline',
  '43': 'key-outline',
  '44': 'refresh-circle-outline',
  '45': 'flame-outline',
  '46': 'shield-half-outline',
  '47': 'happy-outline',
  '48': 'people-outline',
  '49': 'medkit-outline',
  '50': 'fitness-outline',
  '51': 'pulse-outline',
  '52': 'chatbubble-ellipses-outline',
  '53': 'umbrella-outline',
  '54': 'eye-off-outline',
  '55': 'flower-outline',
  '56': 'ribbon-outline',
  '57': 'heart-half-outline',
  '58': 'arrow-down-outline',
  '59': 'leaf-outline',
  '60': 'trail-sign-outline',
  '61': 'swap-horizontal-outline',
  '62': 'thunderstorm-outline',
  '63': 'cloud-download-outline',
  '64': 'rainy-outline',
  '65': 'water-outline',
  '66': 'sunny-outline',
  '67': 'moon-outline',
  '68': 'cafe-outline',
  '69': 'restaurant-outline',
  '70': 'checkmark-circle-outline',
  '71': 'heart-outline',
  '72': 'wine-outline',
  '73': 'home-outline',
  '74': 'hourglass-outline',
  '75': 'hand-left-outline',
  '76': 'nutrition-outline',
  '77': 'thermometer-outline',
  '78': 'chatbox-outline',
  '79': 'heart-circle-outline',
  '80': 'car-outline',
  '81': 'lock-open-outline',
  '82': 'bonfire-outline',
  '83': 'accessibility-outline',
  '84': 'chatbubbles-outline',
  '85': 'refresh-outline',
  '86': 'shield-checkmark-outline',
  '87': 'gift-outline',
  '88': 'shield-outline',
  '89': 'heart-outline',
  '90': 'wallet-outline',
  '91': 'card-outline',
  '92': 'infinite-outline',
  '93': 'sparkles-outline',
  '94': 'navigate-circle-outline',
  '95': 'car-sport-outline',
  '96': 'airplane-outline',
  '97': 'business-outline',
  '98': 'cart-outline',
  '99': 'warning-outline',
  '100': 'hand-right-outline',
  '101': 'hand-left-outline',
  '102': 'trending-up-outline',
  '103': 'partly-sunny-outline',
  '104': 'bed-outline',
  '105': 'return-down-back-outline',
  '106': 'scale-outline',
  '107': 'star-outline',
  '108': 'megaphone-outline',
  '109': 'chatbubble-outline',
  '110': 'volume-high-outline',
  '111': 'moon-outline',
  '112': 'bandage-outline',
  '113': 'thumbs-up-outline',
  '114': 'medal-outline',
  '115': 'navigate-outline',
  '116': 'cube-outline',
  '117': 'prism-outline',
  '118': 'walk-outline',
  '119': 'flame-outline',
  '120': 'compass-outline',
  '121': 'disc-outline',
  '122': 'happy-outline',
  '123': 'trophy-outline',
  '124': 'bandage-outline',
  '125': 'eye-outline',
  '126': 'alert-circle-outline',
  '127': 'cut-outline',
  '128': 'shield-half-outline',
  '129': 'refresh-circle-outline',
  '130': 'sparkles-outline',
  '131': 'finger-print-outline',
  '132': 'library-outline',
};

// أيقونات بديلة متنوعة مستوحاة من السكينة الإسلامية لمنع أي تكرار
const VARIETY_ICONS = [
  'sparkles-outline',
  'book-outline',
  'heart-outline',
  'shield-checkmark-outline',
  'leaf-outline',
  'star-outline',
  'library-outline',
  'compass-outline',
  'flower-outline',
  'moon-outline',
  'sunny-outline',
  'ribbon-outline',
];

function iconForTitle(title: string, id?: string): string {
  if (id && CATEGORY_ICONS[id]) return CATEGORY_ICONS[id];
  for (const [kws, icon] of ICON_MAP) {
    if (kws.some(kw => title.includes(kw))) return icon;
  }
  // توزيع متوازن مبني على عنوان الذكر لمنع تكرار أيقونة واحدة
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = (hash << 5) - hash + title.charCodeAt(i);
  return VARIETY_ICONS[Math.abs(hash) % VARIETY_ICONS.length];
}

const ICON_MAP: [string[], string][] = [
  [['صباح'],            'sunny-outline'],
  [['مساء'],            'moon-outline'],
  [['استيقاظ', 'نوم'],  'bed-outline'],
  [['صلاة', 'سلام'],    'business-outline'],
  [['سفر', 'طريق'],     'airplane-outline'],
  [['طعام', 'أكل', 'شرب', 'ماء'], 'restaurant-outline'],
  [['مسجد', 'أذان'],    'location-outline'],
  [['استئذان', 'بيت', 'منزل', 'دخول', 'خروج'], 'home-outline'],
  [['وضوء', 'خلاء'],    'water-outline'],
  [['مرض', 'ريح', 'ألم', 'وجع'], 'medkit-outline'],
  [['استغفار', 'توبة'],  'refresh-circle-outline'],
  [['تسبيح', 'تحميد', 'تكبير'], 'repeat-outline'],
  [['قرآن'],            'book-outline'],
  [['حصن', 'تعوذ', 'شيطان', 'سحر', 'عين'], 'shield-outline'],
  [['جنازة', 'قبر', 'موت'], 'flower-outline'],
  [['زواج', 'نكاح'],    'heart-outline'],
  [['تجارة', 'سوق'],    'storefront-outline'],
  [['هم', 'غم', 'حزن', 'كرب'], 'thunderstorm-outline'],
];
const KURSI = 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ';
const QUL = 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِنْ شَرِّ مَا خَلَقَ ۝ وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ';
const SUBH = 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ';
const TAHLIL = 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ';
// ── البيانات الثابتة الافتراضية (تُستخدم إذا لم يُشغَّل fetch:azkar بعد)
const ADHKAR_STATIC: ASet[] = [
  { id: 'waking', title: 'أذكار الاستيقاظ', tag: 'أول ما تفتح عينيك', desc: 'حمدٌ وثناء عند بداية اليوم', icon: 'partly-sunny-outline', min: 2, items: [
    { text: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', count: 1, ref: 'رواه البخاري' },
    { text: 'الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي فِي جَسَدِي، وَرَدَّ عَلَيَّ رُوحِي، وَأَذِنَ لِي بِذِكْرِهِ', count: 1, ref: 'رواه الترمذي' },
    { text: TAHLIL + '، سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ الْعَلِيِّ الْعَظِيمِ', count: 1, ref: 'رواه البخاري', virtue: 'من قالها ثم دعا استُجيب له' }] },
  { id: 'prayer', title: 'أذكار بعد الصلاة', tag: 'دبر كل صلاة مكتوبة', desc: 'تسبيح وتحميد وتكبير', icon: 'business-outline', min: 3, items: [
    { text: 'أَسْتَغْفِرُ اللَّهَ', count: 3, ref: 'رواه مسلم' },
    { text: 'اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', count: 1, ref: 'رواه مسلم' },
    { text: TAHLIL + '، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ', count: 1, ref: 'متفق عليه' },
    { text: 'سُبْحَانَ اللَّهِ', count: 33, ref: 'رواه مسلم' },
    { text: 'الْحَمْدُ لِلَّهِ', count: 33, ref: 'رواه مسلم' },
    { text: 'اللَّهُ أَكْبَرُ', count: 33, ref: 'رواه مسلم' },
    { text: TAHLIL, count: 1, ref: 'رواه مسلم', virtue: 'تمام المائة — غُفرت خطاياه وإن كانت مثل زبد البحر' },
    { text: KURSI, count: 1, ref: 'رواه النسائي', virtue: 'لم يمنعه من دخول الجنة إلا أن يموت' }] },
  { id: 'sleep', title: 'أذكار النوم', tag: 'نم على ذكر الله', desc: 'راحة القلب وطمأنينة الليل', icon: 'bed-outline', min: 4, items: [
    { text: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', count: 1, ref: 'رواه البخاري' },
    { text: 'اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ', count: 3, ref: 'رواه أبو داود' },
    { text: 'بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي وَبِكَ أَرْفَعُهُ، إِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ', count: 1, ref: 'متفق عليه' },
    { text: 'اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ، وَفَوَّضْتُ أَمْرِي إِلَيْكَ، وَوَجَّهْتُ وَجْهِي إِلَيْكَ، وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ، رَغْبَةً وَرَهْبَةً إِلَيْكَ، لَا مَلْجَأَ وَلَا مَنْجَا مِنْكَ إِلَّا إِلَيْكَ، آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ، وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ', count: 1, ref: 'متفق عليه', virtue: 'من قالها ثم مات من ليلته مات على الفطرة' },
    { text: QUL, count: 3, ref: 'رواه البخاري', virtue: 'تُقرأ مع النفث في الكفين ومسح الجسد' },
    { text: 'سُبْحَانَ اللَّهِ', count: 33, ref: 'متفق عليه' },
    { text: 'الْحَمْدُ لِلَّهِ', count: 33, ref: 'متفق عليه' },
    { text: 'اللَّهُ أَكْبَرُ', count: 34, ref: 'متفق عليه' }] },
];

// ── البيانات الوصفية للمجموعات الأساسية الخمس (ثابتة دائماً)
const CORE_META: Omit<ASet, 'items'>[] = [
  { id: 'morning', title: 'أذكار الصباح',    tag: 'ابدأ يومك بذكر الله',   desc: 'حصِّن يومك بعد الفجر',       icon: 'sunny-outline',       min: 9 },
  { id: 'evening', title: 'أذكار المساء',    tag: 'اختم يومك بذكر الله',   desc: 'حصِّن ليلتك بعد العصر',      icon: 'moon-outline',        min: 12 },
  { id: 'waking',  title: 'أذكار الاستيقاظ', tag: 'أول ما تفتح عينيك',    desc: 'حمدٌ وثناء عند بداية اليوم',  icon: 'partly-sunny-outline', min: 2 },
  { id: 'prayer',  title: 'أذكار بعد الصلاة', tag: 'دبر كل صلاة مكتوبة', desc: 'تسبيح وتحميد وتكبير',         icon: 'business-outline',    min: 3 },
  { id: 'sleep',   title: 'أذكار النوم',     tag: 'نم على ذكر الله',        desc: 'راحة القلب وطمأنينة الليل',   icon: 'bed-outline',         min: 4 },
];

const CORE_IDS = new Set(CORE_META.map(m => m.id));

// ── يبني مجموعة أساسية: الصباح والمساء من إسلام بوك، والباقي يفضل JSON على الثابت
function buildCoreSet(id: string): ASet {
  const meta = CORE_META.find(m => m.id === id)!;
  if (id === 'morning') return { ...meta, items: MORNING_AZKAR };
  if (id === 'evening') return { ...meta, items: EVENING_AZKAR };
  if (AZ?.sets?.[id]?.length) {
    return { ...meta, items: AZ.sets[id] as Dhikr[] };
  }
  return ADHKAR_STATIC.find(s => s.id === id)!;
}

// ── المجموعات الأساسية الخمس
export const ADHKAR: ASet[] = CORE_META.map(m => buildCoreSet(m.id));
export const getSet = (id: string): ASet | undefined => {
  // ابحث أولاً في الأساسية
  const core = ADHKAR.find(s => s.id === id);
  if (core) return core;
  // ثم في جميع الفئات من azkar.json
  return ALL_ADHKAR.find(s => s.id === id);
};

// ── جميع فئات حصن المسلم (بعد تشغيل fetch:azkar)
export const ALL_ADHKAR: ASet[] = (() => {
  if (!AZ?.categories?.length) return ADHKAR;
  return (AZ.categories as any[])
    .map((cat: any) => {
      const id    = String(cat.id);
      const title = String(cat.title || '');
      // إذا كانت فئة أساسية نستخدمها كما هي
      if (CORE_IDS.has(id)) return buildCoreSet(id);
      return {
        id,
        title,
        tag:   title,
        desc:  'حصن المسلم — الأذكار المأثورة',
        icon:  CATEGORY_ICONS[id] || iconForTitle(title, id),
        min:   Math.max(1, Math.round((cat.items as any[]).reduce((s: number, x: any) => s + (Number(x.count) || 1), 0) / 60)),
        items: (cat.items as any[]) as Dhikr[],
      } as ASet;
    });
})();

// ── كل الأذكار المتاحة: الأساسية الخمس + فئات حصن المسلم الظاهرة في قاعدة البيانات
export const BUNDLED_ADHKAR: ASet[] = (() => {
  const byId = new Map<string, ASet>();
  for (const cat of [...ADHKAR, ...ALL_ADHKAR]) {
    if (!byId.has(cat.id)) byId.set(cat.id, cat);
  }
  return [...byId.values()];
})();

// ── مصدر الأذكار للعرض (يُظهر "حصن المسلم" بعد الجلب وإلا يبقى فارغاً)
export const ASOURCE: string = AZ?.source || '';

export interface Dua { id: string; title: string; sub: string; icon: string; text: string; cat: string }
export const DUAS: Dua[] = [
  { id: 'morning', title: 'دعاء الصباح', sub: 'بداية موفقة', icon: 'sunny-outline', cat: 'm', text: 'اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ' },
  { id: 'sleep', title: 'دعاء قبل النوم', sub: 'راحة البال', icon: 'moon-outline', cat: 'm', text: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا' },
  { id: 'travel', title: 'دعاء السفر', sub: 'حفظ ورعاية', icon: 'airplane-outline', cat: 'm', text: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ، اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ، اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ وَالْخَلِيفَةُ فِي الْأَهْلِ' },
  { id: 'rizq', title: 'دعاء الرزق', sub: 'تيسير وبركة', icon: 'gift-outline', cat: 'm', text: 'اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ، اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا' },
  { id: 'healing', title: 'دعاء الشفاء', sub: 'صحة وعافية', icon: 'medkit-outline', cat: 'm', text: 'اللَّهُمَّ رَبَّ النَّاسِ، أَذْهِبِ الْبَاسَ، اشْفِ أَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا' },
  { id: 'karb', title: 'دعاء الكرب', sub: 'فرج بعد همّ', icon: 'thunderstorm-outline', cat: 'm', text: 'لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ' },
  { id: 'istikhara', title: 'دعاء الاستخارة', sub: 'توفيق في الاختيار', icon: 'compass-outline', cat: 'm', text: 'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ، اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ، وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ، وَاقْدُرْ لِيَ الْخَيْرَ حَيْثُ كَانَ ثُمَّ أَرْضِنِي بِهِ' },
  { id: 'home', title: 'دعاء دخول المنزل', sub: 'بركة وحفظ', icon: 'enter-outline', cat: 'm', text: 'بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى اللَّهِ رَبِّنَا تَوَكَّلْنَا' },
  { id: 'exit', title: 'دعاء الخروج من المنزل', sub: 'كفاية وحماية', icon: 'exit-outline', cat: 'm', text: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ' },
  { id: 'rain', title: 'دعاء المطر', sub: 'رحمة وغوث', icon: 'rainy-outline', cat: 'm', text: 'اللَّهُمَّ صَيِّبًا نَافِعًا' },
  { id: 'q1', title: 'خير الدنيا والآخرة', sub: 'دعاء جامع', icon: 'sparkles-outline', cat: 'q', text: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ' },
  { id: 'q2', title: 'طلب العلم', sub: 'زيادة ونفع', icon: 'school-outline', cat: 'q', text: 'رَبِّ زِدْنِي عِلْمًا' },
  { id: 'q3', title: 'ثبات القلب', sub: 'هداية ورحمة', icon: 'heart-outline', cat: 'q', text: 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً ۚ إِنَّكَ أَنْتَ الْوَهَّابُ' },
  { id: 'q4', title: 'شرح الصدر', sub: 'تيسير الأمر', icon: 'sunny-outline', cat: 'q', text: 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي يَفْقَهُوا قَوْلِي' },
  { id: 'q5', title: 'قرة العين', sub: 'صلاح الأسرة', icon: 'people-outline', cat: 'q', text: 'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا' },
  { id: 'q6', title: 'إقامة الصلاة', sub: 'ذرية صالحة', icon: 'hand-right-outline', cat: 'q', text: 'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ' },
];
export const getDua = (id: string) => DUAS.find((d) => d.id === id);

export interface City { id: string; ar: string; country: string; lat: number; lng: number; tz: string; off: number; method: string }
export const CITIES: City[] = [
  { id: 'dubai', ar: 'دبي', country: 'الإمارات', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai', off: 4, method: 'umm' },
  { id: 'abudhabi', ar: 'أبوظبي', country: 'الإمارات', lat: 24.4539, lng: 54.3773, tz: 'Asia/Dubai', off: 4, method: 'umm' },
  { id: 'makkah', ar: 'مكة المكرمة', country: 'السعودية', lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh', off: 3, method: 'umm' },
  { id: 'madinah', ar: 'المدينة المنورة', country: 'السعودية', lat: 24.4672, lng: 39.6111, tz: 'Asia/Riyadh', off: 3, method: 'umm' },
  { id: 'riyadh', ar: 'الرياض', country: 'السعودية', lat: 24.7136, lng: 46.6753, tz: 'Asia/Riyadh', off: 3, method: 'umm' },
  { id: 'jeddah', ar: 'جدة', country: 'السعودية', lat: 21.4858, lng: 39.1925, tz: 'Asia/Riyadh', off: 3, method: 'umm' },
  { id: 'doha', ar: 'الدوحة', country: 'قطر', lat: 25.2854, lng: 51.531, tz: 'Asia/Qatar', off: 3, method: 'umm' },
  { id: 'kuwait', ar: 'مدينة الكويت', country: 'الكويت', lat: 29.3759, lng: 47.9774, tz: 'Asia/Kuwait', off: 3, method: 'umm' },
  { id: 'manama', ar: 'المنامة', country: 'البحرين', lat: 26.2235, lng: 50.5876, tz: 'Asia/Bahrain', off: 3, method: 'umm' },
  { id: 'muscat', ar: 'مسقط', country: 'عُمان', lat: 23.588, lng: 58.3829, tz: 'Asia/Muscat', off: 4, method: 'umm' },
  { id: 'amman', ar: 'عمّان', country: 'الأردن', lat: 31.9539, lng: 35.9106, tz: 'Asia/Amman', off: 3, method: 'mwl' },
  { id: 'quds', ar: 'القدس', country: 'فلسطين', lat: 31.7683, lng: 35.2137, tz: 'Asia/Hebron', off: 2, method: 'mwl' },
  { id: 'cairo', ar: 'القاهرة', country: 'مصر', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo', off: 2, method: 'egypt' },
  { id: 'alex', ar: 'الإسكندرية', country: 'مصر', lat: 31.2001, lng: 29.9187, tz: 'Africa/Cairo', off: 2, method: 'egypt' },
  { id: 'rabat', ar: 'الرباط', country: 'المغرب', lat: 34.0209, lng: -6.8416, tz: 'Africa/Casablanca', off: 1, method: 'mwl' },
  { id: 'casa', ar: 'الدار البيضاء', country: 'المغرب', lat: 33.5731, lng: -7.5898, tz: 'Africa/Casablanca', off: 1, method: 'mwl' },
  { id: 'tunis', ar: 'تونس', country: 'تونس', lat: 36.8065, lng: 10.1815, tz: 'Africa/Tunis', off: 1, method: 'mwl' },
  { id: 'algiers', ar: 'الجزائر', country: 'الجزائر', lat: 36.7538, lng: 3.0588, tz: 'Africa/Algiers', off: 1, method: 'mwl' },
  { id: 'istanbul', ar: 'إسطنبول', country: 'تركيا', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul', off: 3, method: 'turkey' },
  { id: 'london', ar: 'لندن', country: 'بريطانيا', lat: 51.5074, lng: -0.1278, tz: 'Europe/London', off: 0, method: 'mwl' },
  { id: 'paris', ar: 'باريس', country: 'فرنسا', lat: 48.8566, lng: 2.3522, tz: 'Europe/Paris', off: 1, method: 'mwl' },
  { id: 'nyc', ar: 'نيويورك', country: 'أمريكا', lat: 40.7128, lng: -74.006, tz: 'America/New_York', off: -5, method: 'isna' },
  { id: 'toronto', ar: 'تورونتو', country: 'كندا', lat: 43.6532, lng: -79.3832, tz: 'America/Toronto', off: -5, method: 'isna' },
  { id: 'jakarta', ar: 'جاكرتا', country: 'إندونيسيا', lat: -6.2088, lng: 106.8456, tz: 'Asia/Jakarta', off: 7, method: 'mwl' },
  { id: 'kl', ar: 'كوالالمبور', country: 'ماليزيا', lat: 3.139, lng: 101.6869, tz: 'Asia/Kuala_Lumpur', off: 8, method: 'mwl' },
  { id: 'karachi', ar: 'كراتشي', country: 'باكستان', lat: 24.8607, lng: 67.0011, tz: 'Asia/Karachi', off: 5, method: 'karachi' },
  { id: 'delhi', ar: 'دلهي', country: 'الهند', lat: 28.6139, lng: 77.209, tz: 'Asia/Kolkata', off: 5.5, method: 'karachi' },
];
export const getCity = (id: string) => CITIES.find((c) => c.id === id) || CITIES[0];