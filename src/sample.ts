import type { Centre, Log, Msg, Shared } from './team'

/* A made-up conversation for demos. It is only ever drawn on this screen, never saved to the shared space.
   Places are called "Sample district" on purpose, so nobody takes an invented event for a real one. */
const day = (d: number, h: number, m = 0) => { const t = new Date(); t.setDate(t.getDate() - d); t.setHours(h, m, 0, 0); return Math.min(t.getTime(), Date.now() - 6e4) }
const A = 'sample-field', M = 'sample-program', L = 'sample-legal', P = 'sample-paralegal'
const msg = (id: string, ch: string, by: string, at: number, text: string, more: Partial<Msg> = {}): Msg => ({ id, ch, by, at, text, sample: true, ...more })
export const SAMPLE: { names: Record<string, string>; msgs: Msg[]; logs: Log[]; centres: Centre[]; reports: Record<string, Shared> } = {
  names: { [A]: 'Field team', [M]: 'Program team', [L]: 'Legal counsel', [P]: 'Regional paralegal' },
  msgs: [
    msg('s1', 'weekly-sync', M, day(1, 10, 5), 'Plan for this week:\n- Two station visits in Bihar\n- Draft the marital rape note\n- Agree the budget split'),
    msg('s2', 'weekly-sync', A, day(1, 10, 40), 'Bihar visits are on. FIRs there **rose 35.3%** in two years, but police chargesheet only 67.1% of finished cases.'),
    msg('s3', 'weekly-sync', M, day(0, 9, 15), '', { card: { id: 'sample-report', title: 'Bihar: rising cases, weak chargesheets', format: 'Executive state briefing' } }),
    msg('s4', 'weekly-sync', A, day(0, 9, 32), 'Read it. I would add what we heard at the two stations. Both are in the field logs now.'),
    msg('s5', 'bihar-dowry-aid', P, day(1, 16, 20), 'One station in Sample district 1 told a woman to settle at home. I logged it as *pressure to settle*, no names.'.replace(/\*/g, '_')),
    msg('s6', 'pil-marital-rape', L, day(1, 12, 0), 'The hearing is listed for 12 January 2027. Please send case records only with consent, and with names removed.'),
    msg('s7', 'field-escalations', P, day(0, 8, 50), 'A hospital in Sample district 2 asked for a police letter before treating her. BNSS 397 says they cannot.'),
    msg('s8', 'manipur-field-audit', A, day(1, 15, 0), 'FIRs fell 21.4% since 2022. Before we call it good news, let us compare two station registers with the NCRB count.'),
  ],
  logs: [
    { id: 'sl1', st: 'BR', place: 'Sample district 1', kind: 'pressure', at: day(1, 16), note: 'Told to settle at home', by: P, xy: [150, 130], sample: true },
    { id: 'sl2', st: 'BR', place: 'Sample district 1', kind: 'police', at: day(1, 13), note: 'Refused a Zero FIR and said to go to another station', by: A, xy: [190, 170], sample: true },
    { id: 'sl3', st: 'BR', place: 'Sample district 2', kind: 'hospital', at: day(0, 8), note: 'Asked for a police letter before treatment', by: P, xy: [260, 110], sample: true },
  ],
  centres: [
    { id: 'sc1', st: 'BR', place: 'Sample district 1', kind: 'osc', status: 'short', at: day(1, 12), by: A, xy: [170, 200], sample: true },
    { id: 'sc2', st: 'BR', place: 'Sample district 2', kind: 'ahtu', status: 'silent', at: day(1, 11), by: P, xy: [280, 160], sample: true },
  ],
  reports: { 'sample-report': { title: 'Bihar: rising cases, weak chargesheets', format: 'Executive state briefing', tone: 'field', at: 'as a sample', secs: { context: 'Bihar registered 27,359 crimes against women in 2024, up 35.3% from 2022. Police chargesheeted 67.1% of the cases they finished, against 77.2% for India. [1]', chains: '- In court, 97.9% of Bihar’s cases were still pending at the end of 2024. [2]', people: '- Of 1,164 rape cases with women over 18 in Bihar, 155 were recorded in the SC chapter and 3 in the ST chapter. [3]', law: '- Any police station must record a Zero FIR under BNSS 173.', plan: '- Visit two stations and compare their registers with the NCRB count.\n- Help women who were refused an FIR write to the Superintendent of Police.' }, sources: ['Crime in India 2024, Table 3A.1', 'Crime in India 2024, police and court disposal tables', 'Crime in India 2024, chapters on Scheduled Castes and Scheduled Tribes'], split: { total: 5000000, rows: [{ code: 'BR', share: 100 }] } } },
}
