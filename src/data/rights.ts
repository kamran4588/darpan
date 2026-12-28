import { LINES, SCENARIOS } from './content'

/* The same law as the NGO case steps, said to the woman herself. id points at the case in SCENARIOS, which holds the sections and bail. */
export interface Right { id: string; t: string; say: string; can: [string, string, string] }
export const RIGHTS: Right[] = [
  { id: 'cruelty', t: 'Violence or cruelty at home', say: 'Cruelty by a husband or his family is a crime. So is asking for dowry.', can: ['Go to any police station and ask them to record your complaint.', 'Ask a magistrate for a protection order and the right to stay in your home, under PWDVA 2005.', 'See a doctor the same day and keep the report.'] },
  { id: 'rape', t: 'Rape', say: 'Any police station must record your complaint, wherever it happened.', can: ['Ask for a Zero FIR under BNSS 173. A station cannot refuse because of its area.', 'The medical exam needs your consent and must happen within 24 hours.', 'Treatment is free at every hospital, public or private.'] },
  { id: 'marital', t: 'Rape by a husband', say: 'The law does not call it rape when the wife is 18 or over and lives with her husband. Other laws still protect you.', can: ['File a cruelty case under BNS 85 and describe the sexual violence in full.', 'Ask for protection, residence and money orders under PWDVA 2005.', 'If the wife is under 18, it is rape. File under BNS 64 and POCSO.'] },
  { id: 'separated', t: 'Rape by a separated husband', say: 'If you live apart, it is a crime even without a divorce.', can: ['Keep proof that you live apart, such as rent papers or a neighbour’s statement.', 'Ask for a protection order before he is released.', 'Ask the court to add no-contact terms to his bail.'] },
  { id: 'acid', t: 'Acid attack', say: 'Every hospital must treat you at once and for free. It cannot wait for the police.', can: ['Go to a hospital first. Refusing treatment is punishable under BNS 200.', 'Ask for ₹1 lakh in interim help within 15 days.', 'Tell the police where the acid was sold, if you know.'] },
  { id: 'stalking', t: 'Stalking, in person or online', say: 'Following you, or watching you online after you have said no, is a crime.', can: ['Save screenshots with the web address and the time.', 'Tell the police about any threat. It adds another offence.', 'If it is online, report on 1930 or cybercrime.gov.in too.'] },
  { id: 'image', t: 'Private photos shared', say: 'Sharing private images without your consent is a crime, even if you agreed to the photo.', can: ['Ask the platform to remove it. It must act within 24 hours of your complaint.', 'Report at cybercrime.gov.in. You can stay anonymous.', 'Keep the web address, not only a screenshot.'] },
  { id: 'harassment', t: 'Sexual harassment', say: 'Unwanted touching, demands for sex and sexual remarks are crimes.', can: ['At work, write to the Internal Committee within three months.', 'If fewer than 10 people work there, go to the district Local Committee.', 'If force was used, ask the police to add BNS 74.'] },
  { id: 'trafficking', t: 'Trafficking', say: 'A woman who was trafficked is a victim, not an offender.', can: ['Ask the police to record you as a victim.', 'Ask for a woman officer from the Anti-Human Trafficking Unit.', 'Tell the magistrate what you want before any shelter order.'] },
  { id: 'dowrydeath', t: 'A death after dowry demands', say: 'When a woman dies within seven years of marriage after dowry demands, the law can treat it as a dowry death.', can: ['Ask for a magistrate’s inquiry under BNSS 196.', 'Ask for the post-mortem to be filmed.', 'Keep messages, bank transfers and gift lists.'] },
]
export const REFUSED_YOU: [string, string, string] = ['Ask for a Zero FIR under BNSS 173. Any police station must record it.', 'Send the complaint in writing to the Superintendent of Police. Keep proof that you sent it.', 'If nothing happens, ask a magistrate to order the case under BNSS 175(3).']
export const caseOf = (id: string) => SCENARIOS.find(s => s.id === id)!

/* NALSA Compensation Scheme for Women Victims, 2018, Schedule. Amounts in lakh rupees, lowest and highest. */
export const SCHEDULE: { g: string; rows: [string, number, number][] }[] = [
  { g: 'Sexual violence', rows: [['Rape', 4, 7], ['Gang rape', 5, 10], ['Unnatural sexual assault', 4, 7], ['Pregnancy from rape', 3, 4]] },
  { g: 'Acid attack', rows: [['Face disfigured', 7, 8], ['Injury above 50%', 5, 8], ['Injury below 50%', 3, 5], ['Injury below 20%', 3, 4]] },
  { g: 'Burns', rows: [['Disfigurement', 7, 8], ['Injury above 50%', 5, 8], ['Injury below 50%', 3, 7], ['Injury below 20%', 2, 3]] },
  { g: 'Death or injury', rows: [['Loss of life', 5, 10], ['Lasting disability, 80% or more', 2, 5], ['Lasting disability, 40 to 80%', 2, 4], ['Lasting disability, 20 to 40%', 1, 3], ['Lost pregnancy or fertility', 2, 3], ['Serious injury, or mental injury that needs care', 1, 2]] },
]
export const lakh = (a: number, b: number) => `₹${a}–${b} lakh`
export const PAYRULES = ['Apply to the District Legal Services Authority with a copy of the FIR.', 'She, her dependants or the station officer can apply.', 'Apply within 3 years of the crime or the end of the trial.', 'For a girl under 18, the limits are 50% higher.', 'More than one kind of harm can be added together.']

/* The field card in Hindi. Written for sharing by phone, so the sentences are short. */
export const HI: Record<string, Omit<Right, 'id'>> = {
  cruelty: { t: 'घर में हिंसा या क्रूरता', say: 'पति या ससुराल वालों की क्रूरता अपराध है। दहेज माँगना भी अपराध है।', can: ['किसी भी पुलिस थाने में जाकर शिकायत दर्ज करने को कहें।', 'घरेलू हिंसा कानून 2005 के तहत मजिस्ट्रेट से सुरक्षा आदेश और घर में रहने का अधिकार माँगें।', 'उसी दिन डॉक्टर को दिखाएँ और रिपोर्ट सँभालकर रखें।'] },
  rape: { t: 'बलात्कार', say: 'घटना कहीं भी हुई हो, हर पुलिस थाने को आपकी शिकायत दर्ज करनी होगी।', can: ['BNSS 173 के तहत ज़ीरो FIR की माँग करें। थाना इलाके के नाम पर मना नहीं कर सकता।', 'मेडिकल जाँच आपकी सहमति से और 24 घंटे के भीतर होनी चाहिए।', 'सरकारी और निजी, हर अस्पताल में इलाज मुफ़्त है।'] },
  marital: { t: 'पति द्वारा बलात्कार', say: 'पत्नी 18 साल या उससे बड़ी हो और पति के साथ रहती हो, तो कानून इसे बलात्कार नहीं मानता। पर दूसरे कानून आपकी रक्षा करते हैं।', can: ['BNS 85 के तहत क्रूरता का मामला दर्ज कराएँ और यौन हिंसा की पूरी बात लिखवाएँ।', 'घरेलू हिंसा कानून 2005 के तहत सुरक्षा, घर और खर्च के आदेश माँगें।', 'पत्नी 18 साल से छोटी हो तो यह बलात्कार है। BNS 64 और POCSO के तहत मामला दर्ज कराएँ।'] },
  separated: { t: 'अलग रह रहे पति द्वारा बलात्कार', say: 'आप अलग रहती हैं तो यह अपराध है, तलाक न हुआ हो तब भी।', can: ['अलग रहने का सबूत रखें, जैसे किराये के कागज़ या पड़ोसी का बयान।', 'उसकी रिहाई से पहले सुरक्षा आदेश माँगें।', 'ज़मानत में यह शर्त माँगें कि वह आपसे संपर्क न करे।'] },
  acid: { t: 'तेज़ाब हमला', say: 'हर अस्पताल को तुरंत और मुफ़्त इलाज करना होगा। वह पुलिस का इंतज़ार नहीं कर सकता।', can: ['सबसे पहले अस्पताल जाएँ। इलाज से मना करना BNS 200 के तहत दंडनीय है।', '15 दिन के भीतर ₹1 लाख की अंतरिम सहायता माँगें।', 'पता हो तो पुलिस को बताएँ कि तेज़ाब कहाँ से खरीदा गया।'] },
  stalking: { t: 'पीछा करना, सामने या ऑनलाइन', say: 'मना करने के बाद भी पीछा करना या ऑनलाइन नज़र रखना अपराध है।', can: ['वेब पते और समय के साथ स्क्रीनशॉट रखें।', 'कोई धमकी मिली हो तो पुलिस को बताएँ। इससे एक और अपराध जुड़ता है।', 'ऑनलाइन मामला हो तो 1930 या cybercrime.gov.in पर भी शिकायत करें।'] },
  image: { t: 'बिना सहमति निजी तस्वीरें फैलाना', say: 'आपकी सहमति के बिना निजी तस्वीरें साझा करना अपराध है, चाहे तस्वीर आपकी मर्ज़ी से ली गई हो।', can: ['प्लेटफ़ॉर्म से उसे हटाने को कहें। शिकायत के 24 घंटे के भीतर कार्रवाई ज़रूरी है।', 'cybercrime.gov.in पर शिकायत करें। आप अपना नाम छिपा सकती हैं।', 'सिर्फ़ स्क्रीनशॉट नहीं, वेब पता भी सँभालकर रखें।'] },
  harassment: { t: 'यौन उत्पीड़न', say: 'बिना मर्ज़ी छूना, यौन संबंध की माँग और यौन टिप्पणियाँ अपराध हैं।', can: ['काम की जगह पर हुआ हो तो तीन महीने के भीतर आंतरिक समिति को लिखें।', '10 से कम लोग काम करते हों तो ज़िले की स्थानीय समिति के पास जाएँ।', 'ज़बरदस्ती हुई हो तो पुलिस से BNS 74 जोड़ने को कहें।'] },
  trafficking: { t: 'मानव तस्करी', say: 'तस्करी की शिकार महिला पीड़ित है, अपराधी नहीं।', can: ['पुलिस से कहें कि आपको पीड़ित के रूप में दर्ज करे।', 'मानव तस्करी विरोधी इकाई से महिला अधिकारी की माँग करें।', 'आश्रय के किसी भी आदेश से पहले मजिस्ट्रेट को अपनी इच्छा बताएँ।'] },
  dowrydeath: { t: 'दहेज की माँग के बाद मौत', say: 'दहेज की माँग के बाद शादी के सात साल के भीतर महिला की मौत हो, तो कानून इसे दहेज मृत्यु मान सकता है।', can: ['BNSS 196 के तहत मजिस्ट्रेट जाँच की माँग करें।', 'पोस्टमॉर्टम की वीडियो रिकॉर्डिंग की माँग करें।', 'संदेश, बैंक लेन-देन और उपहारों की सूची सँभालकर रखें।'] },
}
const LINE_HI: Record<string, string> = { '112': 'आपातकाल', '181': 'महिला हेल्पलाइन', '1930': 'साइबर अपराध', '1091': 'पुलिस महिला हेल्पलाइन', '15100': 'मुफ़्त कानूनी सहायता', '14490': 'राष्ट्रीय महिला आयोग' }
/* One card, ready to draw or copy. */
export interface Face { head: string; say: string; points: string[]; law?: string; calls: [string, string][]; warn?: string; foot: string }
export function fieldFace(id: string, lang: 'en' | 'hi', wb: boolean): Face {
  const s = caseOf(id), r = lang === 'hi' ? HI[id] : RIGHTS.find(x => x.id === id)!, lines = s.lines.filter(l => !(wb && l === '181')).slice(0, 4)
  return { head: r.t, say: r.say, points: r.can, law: s.bail === 'none' ? undefined : lang === 'hi' ? `कानून: ${s.bns} (पहले ${s.ipc})` : `Law: ${s.bns} (earlier ${s.ipc})`, calls: lines.map(l => [l, lang === 'hi' ? LINE_HI[l] : LINES[l].name]), warn: wb ? (lang === 'hi' ? 'पश्चिम बंगाल में 181 की पुष्टि नहीं हुई है। 112 या 1091 पर कॉल करें।' : '181 is not confirmed in West Bengal. Call 112 or 1091.') : undefined, foot: lang === 'hi' ? 'दिसंबर 2026 में जाँचा गया। यह सरकारी सेवा नहीं है।' : 'Checked December 2026. Not a government service' }
}
