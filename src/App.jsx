import { useMemo, useState } from 'react'
import {
  PAY_WALLET,
  PRICE_USDT,
  CONTACT_EMAIL,
  verifyTxHash,
  checkUnlockCode,
} from './paywall.js'

const EMPTY = {
  name: '',
  type: '',
  customers: '',
  products: '',
  pricing: '',
  location: '',
  goals: '',
}

const SAMPLE = {
  name: 'Fresh Bites Catering',
  type: 'Food & catering business',
  customers: 'Busy office workers and event organisers in Lagos who want fresh, affordable lunch and party food',
  products: 'Daily lunch packs, small-chops platters, and full catering for weddings and birthdays',
  pricing: 'Lunch packs from ₦3,500; small-chops platters from ₦25,000; event catering from ₦150,000',
  location: 'Lagos, Nigeria — starting from a home kitchen, delivering across Ikeja and Lekki',
  goals: 'Reach 100 lunch-pack orders a day within 6 months, then open a small shop in year 2',
}

const TYPES = [
  'Retail / shop',
  'Food & catering business',
  'Online store / e-commerce',
  'Services (salon, cleaning, repairs, etc.)',
  'Fashion / tailoring',
  'Agriculture / agro-processing',
  'Tech / digital services',
  'Other',
]

function buildPlan(f) {
  const name = f.name.trim() || 'Your Business'
  return [
    {
      id: 'summary',
      title: '1. Executive Summary',
      free: true,
      body: `${name} is a ${f.type || 'business'} based in ${f.location || 'your area'}, serving ${f.customers || 'its target customers'}. It offers ${f.products || 'its products and services'} at ${f.pricing || 'competitive prices'}. The goal is simple: ${f.goals || 'grow steadily, win loyal customers, and become profitable'}. This plan lays out the market, the offer, how customers will be reached, how the business will run day to day, and the money side of it.`,
    },
    {
      id: 'market',
      title: '2. Market Analysis',
      free: true,
      body: `Target customers: ${f.customers || '—'}\n\nLocation: ${f.location || '—'}\n\nOpportunity: There is demand in ${f.location || 'this area'} from ${f.customers || 'these customers'}. The business wins by being closer, faster, or better value than the alternatives they use today. Keep watching competitors' prices and what customers complain about — that is where the advantage is.\n\nRisks to watch: price changes, slow seasons, and bigger competitors. The answer is loyal customers and keeping costs lean.`,
    },
    {
      id: 'products',
      title: '3. Products & Services',
      free: false,
      body: `Core offer: ${f.products || '—'}\n\nPricing: ${f.pricing || '—'}\n\nWhat makes it different: focus on quality and consistency. Every product or service should solve one clear problem for ${f.customers || 'the customer'}. Start with a small, strong range — 3 to 5 best sellers — and add more only when customers ask for them. Package the offer clearly so a new customer understands it in 10 seconds.`,
    },
    {
      id: 'marketing',
      title: '4. Marketing Strategy',
      free: false,
      body: `Where customers are: ${f.customers || 'your target customers'} are best reached where they already spend time — WhatsApp, Instagram, TikTok, and word of mouth in ${f.location || 'your area'}.\n\nPlan:\n• Post the offer 3–5 times a week (photos, prices, customer reviews).\n• Offer a first-order deal to turn viewers into buyers.\n• Ask every happy customer for a referral — reward them for it.\n• List the business on Google and local directories so people searching nearby can find it.\n• Track what brings orders and double down on it; drop what does not.`,
    },
    {
      id: 'operations',
      title: '5. Operations Plan',
      free: false,
      body: `Location & setup: ${f.location || '—'}\n\nDaily routine: prepare stock, confirm orders, deliver or serve, record every sale and expense the same day.\n\nSuppliers: keep at least 2 suppliers for anything important, so one delay never stops the business.\n\nTools: a phone, WhatsApp Business, a simple sales notebook or spreadsheet, and a separate wallet/account for business money.\n\nStaff: start lean — the owner plus help only when orders prove it is needed.`,
    },
    {
      id: 'financials',
      title: '6. Financials Outline',
      free: false,
      body: `Pricing: ${f.pricing || '—'}\n\nStartup costs to budget for: stock/ingredients, packaging, transport, phone/data, and marketing for the first month.\n\nMonthly costs to track: rent (if any), supplies, transport, data/airtime, and marketing.\n\nMoney rules:\n• Record every naira/dollar in and out.\n• Price to cover costs plus profit — never sell at a loss to "get customers".\n• Keep business money separate from personal money.\n• Aim to break even within the first 3–6 months, then reinvest profit into growth.\n\nGoal: ${f.goals || '—'}`,
    },
  ]
}

function planMarkdown(f, sections) {
  const name = f.name.trim() || 'Your Business'
  const lines = [`# Business Plan — ${name}`, '', `Business type: ${f.type || '—'}`, `Location: ${f.location || '—'}`, '']
  for (const s of sections) {
    lines.push('## ' + s.title, '', s.body, '')
  }
  lines.push('---', '', '*Generated with the Jozzyhub Business Plan Generator.*')
  return lines.join('\n')
}

export default function App() {
  const [form, setForm] = useState(EMPTY)
  const [plan, setPlan] = useState(null)
  const [unlocked, setUnlocked] = useState(
    () => localStorage.getItem('bpg_unlocked') === 'yes'
  )
  const [txHash, setTxHash] = useState('')
  const [code, setCode] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [verifyMsg, setVerifyMsg] = useState('')
  const [copied, setCopied] = useState('')
  const [showPay, setShowPay] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  function generate() {
    if (!form.name.trim()) {
      alert('Please enter your business name first.')
      return
    }
    setPlan(buildPlan(form))
    setShowPay(false)
    document.getElementById('plan')?.scrollIntoView({ behavior: 'smooth' })
  }

  function unlock() {
    localStorage.setItem('bpg_unlocked', 'yes')
    setUnlocked(true)
    setVerifyMsg('')
  }

  async function verifyPayment() {
    setVerifying(true)
    setVerifyMsg('Checking the transaction on BNB Smart Chain…')
    const res = await verifyTxHash(txHash)
    setVerifying(false)
    if (res.ok) {
      localStorage.setItem('bpg_tx', txHash.trim())
      unlock()
      setVerifyMsg('Payment confirmed — full plan unlocked!')
    } else {
      setVerifyMsg(res.reason)
    }
  }

  function verifyCode() {
    if (checkUnlockCode(txHash, code)) {
      localStorage.setItem('bpg_tx', txHash.trim())
      unlock()
      setVerifyMsg('Unlock code accepted — full plan unlocked!')
    } else {
      setVerifyMsg('That code does not match this transaction hash. Check both and try again — or email the hash to ' + CONTACT_EMAIL + '.')
    }
  }

  function copyText(text, label) {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(label)
      setTimeout(() => setCopied(''), 2000)
    })
  }

  function downloadMd() {
    if (!plan) return
    const md = planMarkdown(form, plan)
    const blob = new Blob([md], { type: 'text/markdown' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `business-plan-${(form.name || 'business').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const visibleSections = useMemo(() => {
    if (!plan) return []
    return unlocked ? plan : plan.filter((s) => s.free)
  }, [plan, unlocked])

  const lockedSections = useMemo(() => {
    if (!plan) return []
    return plan.filter((s) => !s.free)
  }, [plan])

  return (
    <div className="wrap">
      <header>
        <div className="brand">JOZZYHUB</div>
        <h1>Business Plan Generator</h1>
        <p className="sub">
          Answer 7 quick questions and get a structured business plan in
          minutes. Free to generate and view the basics — unlock the full
          plan + download for <strong>$10 USDT</strong> (one-time).
        </p>
      </header>

      <section className="card">
        <h2>Your business</h2>
        <label>Business name *<input value={form.name} onChange={set('name')} placeholder="e.g. Fresh Bites Catering" /></label>
        <label>Business type
          <select value={form.type} onChange={set('type')}>
            <option value="">Choose a type…</option>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>Target customers
          <textarea rows="2" value={form.customers} onChange={set('customers')} placeholder="Who buys from you? e.g. busy office workers in Lagos" />
        </label>
        <label>Products / services
          <textarea rows="2" value={form.products} onChange={set('products')} placeholder="What do you sell? e.g. lunch packs, catering for events" />
        </label>
        <label>Pricing
          <input value={form.pricing} onChange={set('pricing')} placeholder="e.g. Lunch packs from ₦3,500" />
        </label>
        <label>Location
          <input value={form.location} onChange={set('location')} placeholder="e.g. Lagos, Nigeria" />
        </label>
        <label>Goals
          <textarea rows="2" value={form.goals} onChange={set('goals')} placeholder="What do you want to achieve in 6–12 months?" />
        </label>
        <div className="btnrow">
          <button className="primary" onClick={generate}>Generate my business plan</button>
          <button className="ghost" onClick={() => setForm(SAMPLE)}>Try a sample</button>
        </div>
      </section>

      {plan && (
        <section className="card" id="plan">
          <h2>Your business plan — {form.name}</h2>
          {visibleSections.map((s) => (
            <div key={s.id} className="section">
              <h3>{s.title}</h3>
              <p style={{ whiteSpace: 'pre-line' }}>{s.body}</p>
            </div>
          ))}

          {!unlocked && lockedSections.length > 0 && (
            <div className="locked">
              <h3>🔒 Full plan locked — {lockedSections.length} more sections</h3>
              <ul>
                {lockedSections.map((s) => <li key={s.id}>{s.title}</li>)}
              </ul>
              <p>Unlock the full plan plus <strong>Download as Markdown</strong> and <strong>Copy</strong> for a one-time payment of <strong>$10 USDT (BEP20)</strong>.</p>
              <button className="primary" onClick={() => setShowPay(true)}>Unlock full plan — $10 USDT</button>
            </div>
          )}

          {unlocked && (
            <div className="btnrow">
              <button className="primary" onClick={downloadMd}>Download as Markdown</button>
              <button className="ghost" onClick={() => copyText(planMarkdown(form, plan), 'Plan copied to clipboard!')}>Copy plan</button>
            </div>
          )}
          {copied && <p className="ok">{copied}</p>}
        </section>
      )}

      {plan && !unlocked && showPay && (
        <section className="card paywall" id="paywall">
          <h2>Unlock the full plan — $10 USDT</h2>
          <p><strong>Step 1 — Pay:</strong> send exactly <strong>10 USDT (BEP20)</strong> on BNB Smart Chain to:</p>
          <div className="walletbox">
            <code>{PAY_WALLET}</code>
            <button className="ghost" onClick={() => copyText(PAY_WALLET, 'Wallet address copied!')}>Copy address</button>
          </div>
          <p className="warn">Send USDT on BNB Smart Chain (BEP20) only. Sending any other token or network may lose your money.</p>

          <p><strong>Step 2 — Verify:</strong> paste your BSC transaction hash below and tap Verify. The page checks the BNB Smart Chain directly — no account needed.</p>
          <label>Transaction hash
            <input value={txHash} onChange={(e) => setTxHash(e.target.value)} placeholder="0x…" />
          </label>
          <div className="btnrow">
            <button className="primary" onClick={verifyPayment} disabled={verifying}>
              {verifying ? 'Checking…' : 'Verify my payment'}
            </button>
          </div>
          {verifyMsg && <p className={verifyMsg.includes('unlocked') || verifyMsg.includes('confirmed') ? 'ok' : 'err'}>{verifyMsg}</p>}

          <hr />
          <p><strong>Prefer email?</strong> Send your transaction hash to <strong>{CONTACT_EMAIL}</strong> and you will receive an unlock code. Paste the hash and the code here:</p>
          <label>Unlock code
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="JOZ-XXXXXX" />
          </label>
          <div className="btnrow">
            <button className="ghost" onClick={verifyCode}>Unlock with code</button>
          </div>
          <p className="fine">One payment unlocks this tool on this device/browser. The full plan stays unlocked here after you close the page.</p>
        </section>
      )}

      <footer>
        <p>Free: generate &amp; view the Executive Summary and Market Analysis. Full plan (all 6 sections + download/copy) — $10 USDT one-time.</p>
        <p>Built by <strong>Jozzyhub</strong> — AI tools for small business. Questions? Email {CONTACT_EMAIL}.</p>
      </footer>
    </div>
  )
}
