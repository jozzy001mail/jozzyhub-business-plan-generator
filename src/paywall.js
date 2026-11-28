// USDT (BEP20) payment verification — client-side, via public BSC RPC.
// No server, no API key, no cost.
export const PAY_WALLET = '0x5d7bBEf989bba4f18c8F2E4555d82b9E83B5C07B'
export const USDT_CONTRACT = '0x55d398326f99059fF775485246999027B3197955'
export const PRICE_USDT = 10
export const CONTACT_EMAIL = 'jozzy001mail@gmail.com'

const TRANSFER_TOPIC =
  '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef'
const RPCS = [
  'https://bsc-dataseed2.binance.org',
  'https://bsc.publicnode.com',
  'https://bsc-dataseed1.binance.org',
]

export function isTxHash(h) {
  return /^0x[0-9a-fA-F]{64}$/.test((h || '').trim())
}

// Manual unlock code scheme (for the email fallback):
// code = "JOZ-" + last 6 characters of the buyer's TX hash, uppercased.
// The seller can work this out by eye from the hash the buyer emails in.
export function codeForTxHash(hash) {
  return 'JOZ-' + hash.trim().slice(-6).toUpperCase()
}

export function checkUnlockCode(hash, code) {
  return (
    isTxHash(hash) &&
    (code || '').trim().toUpperCase() === codeForTxHash(hash)
  )
}

async function rpcCall(url, method, params) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  })
  if (!res.ok) throw new Error('RPC HTTP ' + res.status)
  const data = await res.json()
  if (data.error) throw new Error(data.error.message || 'RPC error')
  return data.result
}

// Returns { ok: true } when the tx contains a transfer of exactly 10 USDT
// (BEP20) to PAY_WALLET, confirmed on-chain. Otherwise { ok:false, reason }.
export async function verifyTxHash(hash) {
  hash = (hash || '').trim()
  if (!isTxHash(hash)) {
    return { ok: false, reason: 'That does not look like a BSC transaction hash. It should start with 0x and be 66 characters long.' }
  }
  let lastError = ''
  for (const rpc of RPCS) {
    try {
      const receipt = await rpcCall(rpc, 'eth_getTransactionReceipt', [hash])
      if (!receipt) {
        return { ok: false, reason: 'Transaction not found yet on BSC. If you just paid, wait a few seconds for it to confirm, then try again.' }
      }
      if (receipt.status !== '0x1') {
        return { ok: false, reason: 'This transaction failed on-chain (status 0). A successful 10 USDT payment is needed to unlock.' }
      }
      const want = BigInt(PRICE_USDT) * 10n ** 18n
      for (const log of receipt.logs || []) {
        if (
          log.address &&
          log.address.toLowerCase() === USDT_CONTRACT.toLowerCase() &&
          log.topics &&
          log.topics[0] &&
          log.topics[0].toLowerCase() === TRANSFER_TOPIC &&
          log.topics.length >= 3
        ) {
          const to = '0x' + log.topics[2].slice(-40)
          let value = 0n
          try { value = BigInt(log.data) } catch { value = 0n }
          if (to.toLowerCase() === PAY_WALLET.toLowerCase() && value === want) {
            return { ok: true }
          }
        }
      }
      return { ok: false, reason: `This transaction does not contain a transfer of exactly ${PRICE_USDT} USDT (BEP20) to ${PAY_WALLET}. Check you sent the right amount to the right address on BNB Smart Chain.` }
    } catch (e) {
      lastError = e.message || String(e)
    }
  }
  return { ok: false, reason: 'Could not reach the BNB Smart Chain network (' + lastError + '). Check your connection and try again, or use the email fallback below.' }
}
