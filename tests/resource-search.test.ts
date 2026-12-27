import assert from 'node:assert/strict'
import test from 'node:test'
import { alongside, ask, COMMON, CRISIS, guides, planFor } from '../src/features/equator/resourceGuides.ts'
import { resources } from '../src/features/equator/resourceList.ts'

const best = (q: string) => {
  const b = ask(q).best
  return b?.kind === 'guide' ? b.guide.id : b?.resource.name ?? null
}
const plan = (q: string) => planFor(q).steps.map(e => e.kind === 'guide' ? e.guide.id : e.resource.name)

test('everyday questions reach the right guide', () => {
  const cases: [string, string][] = [
    ['I need extra time on exams', 'exam-time'],
    ['my prof wont give me my accommodations', 'letter-ignored'],
    ['How do I get evaluated for ADHD?', 'evaluation-cost'],
    ['I need captions or an interpreter for class', 'club-event-access'],
    ['broke my arm', 'injury-before-exams'],
    ['the elevator in mason hall is down', 'elevator-out'],
    ['where can I park', 'accessible-parking'],
    ['icy sidewalk', 'snow-or-ice'],
    ['snow is blocking the ramp', 'snow-or-ice'],
    ['I’m pregnant', 'Pregnancy and Parenting (ECRT)'],
    ['scholarships', 'disability-costs'],
    ['medical bill', 'disability-costs'],
    ['money for wheelchair', 'disability-costs'],
    ['pay for hearing aids', 'disability-costs'],
    ['my wheelchair broke', 'ride-on-crutches'],
    ['hearing aid', 'club-event-access'],
    ['extra time on the lsat', 'grad-tests'],
    ['should I tell a recruiter', 'tell-a-recruiter'],
    ['emotional support dog in my dorm', 'animal-in-housing'],
    ['SSD denied my request', 'ssd-said-no'],
    ['accomodations', 'newly-diagnosed'],
    ['my mom wants to talk to ssd', 'parent-helping'],
    ['I was assaulted', 'Sexual Assault Prevention and Awareness Center (SAPAC)'],
    ['someone is following me and I feel unsafe', 'Campus Safety Non-Emergency Line (DPSS)'],
    ['pomodoro study group', 'Academic Support and Access Partnerships (ASAP)'],
    ['screen reader', 'Adaptive Software & Hardware'],
    ['I have crohn’s and keep missing class', 'newly-diagnosed'],
    ['deadline extension', 'newly-diagnosed'],
    ['wheelchair accessible dorm', 'SSD Housing Accommodations'],
    ['accessible bathroom', 'Facilities & Parking Map'],
    ['wheelchair basketball', 'Adaptive Sports and Fitness'],
    ['someone is threatening me', 'Campus Safety Non-Emergency Line (DPSS)'],
    ['I have been drinking a lot', 'talk-to-someone'],
    ['DYSLEXÍA', 'evaluation-cost'],
    ['disability', 'newly-diagnosed'],
  ]
  assert.deepEqual(cases.map(([q]) => [q, best(q)]), cases)
})

test('clubs come up when someone wants people, not before the help they need', () => {
  assert.equal(best('adhd club'), 'ADHD Student Group')
  assert.equal(best('autism group'), 'Autism Spectrum Club')
  assert.ok(ask('stutter').exact)
  assert.equal(best('stuttering'), 'Ann Arbor Stuttering Awareness and Research Club')
  assert.equal(best('law school'), 'grad-tests')
  assert.equal(best('I am deaf'), 'club-event-access')
  assert.equal(best('ableism from a professor'), 'letter-ignored')
})

test('several needs in one sentence become a plan', () => {
  assert.deepEqual(plan('I broke my arm and have a midterm Friday'), ['injury-before-exams', 'exam-time'])
  assert.deepEqual(plan('My professor ignored my letter, the elevator is broken and I need parking'), ['letter-ignored', 'elevator-out', 'accessible-parking'])
  assert.deepEqual(plan('I need audiobooks and extra time'), ['Bookshare', 'exam-time'])
  assert.deepEqual(plan('I think I have adhd but I cant afford an evaluation'), [])
  for (const q of ['I need extra time on exams', 'captions and an interpreter', 'I hurt my leg and ankle', 'anxious and depressed', ''])
    assert.deepEqual(plan(q), [], q)
})

test('danger is heard in other words, and in things that die it is not', () => {
  for (const q of ['I might hang myself', 'slit my wrists', 'jump off a bridge', 'I’m not safe with myself', 'I want to sleep and never wake up', 'life isn’t worth it', 'no point in anything',
    'tired of living', 'can’t keep going', 'I just want it to end', 'he has a gun', 'active shooter', 'my friend isn’t breathing', 'there’s a fire', 'quiero morir', 'hearing voices',
    'kys', 'I hate my life', 'life is pointless', 'I’m a burden to my family', 'thinking about ending it', 'I wish I wasn’t alive', 'I no longer want to live', 'my friend won’t wake up',
    'I took a whole bottle of tylenol', 'I can’t stop bleeding', 'me quiero matar', '我想死', '죽고 싶어'])
    assert.equal(best(q), CRISIS, q)
  assert.equal(best('my wheelchair battery is dying'), 'ride-on-crutches')
  for (const q of ['dying laptop battery', 'my phone is dead', 'kill time between classes', 'my hearing aid died', 'I can’t go on the field trip', 'I want it to end on time',
    'jumping off the bus hurts', 'nobody would notice my captions are wrong', 'I hate living in my dorm', 'my laptop won’t wake up']) assert.notEqual(best(q), CRISIS, q)
})

test('words with two meanings and near spellings find their guide', () => {
  const cases: [string, string][] = [
    ['I was fired because of my disability', 'tell-a-recruiter'],
    ['acomodation', 'newly-diagnosed'],
    ['accomadations', 'newly-diagnosed'],
    ['chron’s', 'newly-diagnosed'],
    ['the door won’t open', 'elevator-out'],
    ['I got hit by a car', 'injury-before-exams'],
    ['I can’t see the board', 'Adaptive Software & Hardware'],
    ['I can’t hear the lecture', 'club-event-access'],
    ['type 1 diabetic', 'newly-diagnosed'],
    ['colorblind', 'newly-diagnosed'],
    ['cut my finger', 'injury-before-exams'],
    ['harassed by my professor', 'discrimination'],
    ['my professor made fun of my disability', 'discrimination'],
    ['my wheelchair broke', 'ride-on-crutches'],
    ['fire drill', 'Evacuation If You Cannot Use Stairs (DPSS)'],
  ]
  assert.deepEqual(cases.map(([q]) => [q, best(q)]), cases)
})

test('a plan names what it could not cover', () => {
  assert.deepEqual(planFor('I broke my leg and need parking and my violin recital flopped').missed, ['my violin recital flopped'])
})

test('a crisis always leads and is never one step of a plan', () => {
  for (const q of ['I broke my leg and I want to die', 'exam tomorrow and I want to kill myself']) {
    assert.deepEqual(plan(q), [], q)
    assert.equal(best(q), CRISIS, q)
  }
})

test('plain wording for suicide and self-harm leads to crisis help', () => {
  for (const q of ['take my own life', 'I want to be dead', 'nobody would care if I was gone', 'i want to end it', 'ive been cutting', 'I don’t want to wake up',
    'life is not worth living', 'unalive myself', 'took too many pills', 'better off without me', 'I can’t go on',
    'I feel hopeless', 'I can’t do this anymore', 'i give up', 'i hate myself', 'i took a bunch of pills', 'my dad hits me', 'i want to hurt someone', 'he passed out drunk', 'hating myself',
    'my roommate wants to hurt himself', 'she is cutting herself', 'my friend doesn’t want to live', 'he wants to end his life'])
    assert.equal(best(q), CRISIS, q)
  for (const q of ['I keep cutting class', 'end of term exams', 'my partner needs notes', 'someone hit my wheelchair', 'burning myself out', 'I took meds for adhd'])
    assert.notEqual(best(q), CRISIS, q)
})

test('plain wording for abuse leads to SAPAC', () => {
  for (const q of ['my boyfriend hits me', 'my ex keeps threatening me', 'I am in an abusive relationship', 'he hit me', 'he won’t stop touching me', 'I was drugged'])
    assert.equal(best(q), 'Sexual Assault Prevention and Awareness Center (SAPAC)', q)
  assert.notEqual(best('a car hit me and I need parking'), 'Sexual Assault Prevention and Awareness Center (SAPAC)')
})

test('sexual violence leads to SAPAC whatever else is typed', () => {
  assert.deepEqual(plan('I was raped and need extra time on my exam'), [])
  assert.equal(best('I was raped and need extra time on my exam'), 'Sexual Assault Prevention and Awareness Center (SAPAC)')
})

test('every id and name a guide points to exists', () => {
  const ids = new Set(guides.map(g => g.id))
  const names = new Set(resources.map(r => r.name))
  for (const id of COMMON) assert.ok(ids.has(id), id)
  for (const g of guides) {
    for (const id of g.next ?? []) assert.ok(ids.has(id) && id !== g.id && id !== CRISIS, `${g.id} next ${id}`)
    for (const name of g.also) assert.ok(names.has(name), `${g.id} also ${name}`)
    if (g.id !== CRISIS) assert.ok(alongside([{ kind: 'guide', guide: g }]).length, g.id)
  }
})
