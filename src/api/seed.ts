import type { Counter, Order, OrderItem, OrderStatus, PrasadamItem, Temple } from './types.ts'

export interface SeedData {
  temples: Temple[]
  items: PrasadamItem[]
  counters: Counter[]
  orders: Order[]
}

const SEED_VALUE = 20261222

/** Mulberry32 deterministic pseudo-random number generator. */
function createRng(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addLocalDays(base: Date, offsetDays: number): Date {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate())
  copy.setDate(copy.getDate() + offsetDays)
  return copy
}

const TEMPLES: Temple[] = [
  {
    id: 'temple-sabarimala',
    name: 'Sabarimala Sree Dharma Sastha Temple',
    location: 'Pathanamthitta, Kerala',
    description: 'Traditional hill shrine offering Aravana, Appam, and ghee prasadam.',
  },
  {
    id: 'temple-guruvayur',
    name: 'Guruvayur Sree Krishna Temple',
    location: 'Thrissur, Kerala',
    description: 'Historic Vaishnava temple known for Palpayasam, Appam, and Neyyappam.',
  },
]

const COUNTERS: Counter[] = [
  {
    id: 'counter-sabari-east',
    templeId: 'temple-sabarimala',
    name: 'Sannidhanam East Nada Counter',
    timings: '05:00 AM – 09:00 PM',
  },
  {
    id: 'counter-sabari-west',
    templeId: 'temple-sabarimala',
    name: 'Malikappuram Prasadam Counter',
    timings: '06:00 AM – 08:00 PM',
  },
  {
    id: 'counter-guru-main',
    templeId: 'temple-guruvayur',
    name: 'East Gopuram Prasadam Counter',
    timings: '04:30 AM – 09:30 PM',
  },
  {
    id: 'counter-guru-south',
    templeId: 'temple-guruvayur',
    name: 'South Nada Vazhipadu Counter',
    timings: '06:00 AM – 08:30 PM',
  },
]

const ITEMS: PrasadamItem[] = [
  // Temple 1: Sabarimala (9 items: Aravana ₹100, Appam ₹50, 6 other active, 1 inactive)
  {
    id: 'item-sabari-aravana',
    templeId: 'temple-sabarimala',
    name: 'Aravana',
    description: 'Rich jaggery, rice, and cardamom payasam sealed in a tin.',
    price: 100,
    dailyLimit: 20,
    isActive: true,
  },
  {
    id: 'item-sabari-appam',
    templeId: 'temple-sabarimala',
    name: 'Appam',
    description: 'Traditional sweet rice-and-jaggery fritters fried in pure ghee.',
    price: 50,
    dailyLimit: 15,
    isActive: true,
  },
  {
    id: 'item-sabari-neyyappam',
    templeId: 'temple-sabarimala',
    name: 'Neyyappam',
    description: 'Cardamom-spiced jaggery cakes prepared in temple ghee.',
    price: 60,
    dailyLimit: 12,
    isActive: true,
  },
  {
    id: 'item-sabari-panchamrutham',
    templeId: 'temple-sabarimala',
    name: 'Panchamrutham',
    description: 'Five-nectar fruit and honey offering packed in a temple jar.',
    price: 80,
    dailyLimit: 10,
    isActive: true,
  },
  {
    id: 'item-sabari-adiyashishta-ney',
    templeId: 'temple-sabarimala',
    name: 'Adiyashishta Ney',
    description: 'Sacred clarified butter offered during abhishekam.',
    price: 120,
    dailyLimit: 8,
    isActive: true,
  },
  {
    id: 'item-sabari-vella-nivedyam',
    templeId: 'temple-sabarimala',
    name: 'Vella Nivedyam',
    description: 'Pure steamed raw rice offering.',
    price: 40,
    dailyLimit: 10,
    isActive: true,
  },
  {
    id: 'item-sabari-kadumpayasam',
    templeId: 'temple-sabarimala',
    name: 'Kadumpayasam',
    description: 'Thick jaggery rice pudding cooked in brass uruli.',
    price: 90,
    dailyLimit: 10,
    isActive: true,
  },
  {
    id: 'item-sabari-ellupayasam',
    templeId: 'temple-sabarimala',
    name: 'Ellupayasam',
    description: 'Black sesame and jaggery sweet offering.',
    price: 75,
    dailyLimit: 8,
    isActive: true,
  },
  {
    id: 'item-sabari-ashtadravya',
    templeId: 'temple-sabarimala',
    name: 'Ashtadravya Ganapathi Kit',
    description: 'Seasonal eight-ingredient homam prasadam kit (currently unavailable).',
    price: 250,
    dailyLimit: 5,
    isActive: false,
  },

  // Temple 2: Guruvayur (9 items: Aravana ₹100, Appam ₹50, 6 other active, 1 inactive)
  {
    id: 'item-guru-aravana',
    templeId: 'temple-guruvayur',
    name: 'Aravana',
    description: 'Slow-simmered red rice and jaggery payasam.',
    price: 100,
    dailyLimit: 15,
    isActive: true,
  },
  {
    id: 'item-guru-appam',
    templeId: 'temple-guruvayur',
    name: 'Appam',
    description: 'Classic sweet rice-and-banana appam offered at morning pooja.',
    price: 50,
    dailyLimit: 20,
    isActive: true,
  },
  {
    id: 'item-guru-palpayasam',
    templeId: 'temple-guruvayur',
    name: 'Palpayasam',
    description: 'Signature Guruvayur milk and red-rice payasam.',
    price: 150,
    dailyLimit: 10,
    isActive: true,
  },
  {
    id: 'item-guru-neyyappam',
    templeId: 'temple-guruvayur',
    name: 'Neyyappam',
    description: 'Golden ghee-fried sweet rice cakes.',
    price: 60,
    dailyLimit: 12,
    isActive: true,
  },
  {
    id: 'item-guru-unniyappam',
    templeId: 'temple-guruvayur',
    name: 'Unniyappam',
    description: 'Soft roasted-coconut and banana fritters.',
    price: 70,
    dailyLimit: 15,
    isActive: true,
  },
  {
    id: 'item-guru-thrimadhuram',
    templeId: 'temple-guruvayur',
    name: 'Thrimadhuram',
    description: 'Kadali banana, honey, and ghee offering.',
    price: 45,
    dailyLimit: 12,
    isActive: true,
  },
  {
    id: 'item-guru-aval-nivedyam',
    templeId: 'temple-guruvayur',
    name: 'Aval Nivedyam',
    description: 'Beaten rice sweetened with jaggery and grated coconut.',
    price: 35,
    dailyLimit: 20,
    isActive: true,
  },
  {
    id: 'item-guru-vena-nivedyam',
    templeId: 'temple-guruvayur',
    name: 'Vena Nivedyam',
    description: 'Fresh churned butter offering.',
    price: 85,
    dailyLimit: 8,
    isActive: true,
  },
  {
    id: 'item-guru-navaratri-special',
    templeId: 'temple-guruvayur',
    name: 'Navaratri Sarkara Payasam',
    description: 'Festival-only special jaggery payasam (currently inactive).',
    price: 180,
    dailyLimit: 5,
    isActive: false,
  },
]

const DEVOTEE_NAMES = [
  'Anandakrishnan Nair',
  'Lakshmi Menon',
  'Suresh Pillai',
  'Meera Kurup',
  'Rajeshwari Varma',
  'Hariharan Nambiar',
  'Divya Krishnan',
  'Venkatesh Iyer',
  'Gopika Panicker',
  'Praveen Warrier',
]

export function createSeedData(referenceDate: Date = new Date()): SeedData {
  const rng = createRng(SEED_VALUE)
  const orders: Order[] = []
  const dayOffsets = [-5, -4, -3, -2, -1, 0, 0, 1, 2, 3, 4]

  for (let i = 0; i < 50; i++) {
    const temple = TEMPLES[i % TEMPLES.length]
    const templeCounters = COUNTERS.filter((c) => c.templeId === temple.id)
    const counter = templeCounters[Math.floor(rng() * templeCounters.length)]
    const activeItems = ITEMS.filter((it) => it.templeId === temple.id && it.isActive)

    const itemCount = 1 + Math.floor(rng() * 3)
    const chosenItems: OrderItem[] = []
    const usedIds = new Set<string>()

    for (let j = 0; j < itemCount; j++) {
      const candidate = activeItems[Math.floor(rng() * activeItems.length)]
      if (usedIds.has(candidate.id)) {
        continue
      }
      usedIds.add(candidate.id)
      const maxQty = Math.min(4, candidate.dailyLimit)
      const quantity = 1 + Math.floor(rng() * maxQty)
      chosenItems.push({
        itemId: candidate.id,
        name: candidate.name,
        unitPrice: candidate.price,
        quantity,
        lineTotal: candidate.price * quantity,
      })
    }

    const offset = dayOffsets[Math.floor(rng() * dayOffsets.length)]
    const collectionDate = formatLocalDate(addLocalDays(referenceDate, offset))

    let status: OrderStatus
    if (offset < 0) {
      status = rng() < 0.78 ? 'collected' : 'cancelled'
    } else if (offset === 0) {
      const roll = rng()
      status = roll < 0.55 ? 'confirmed' : roll < 0.85 ? 'collected' : 'cancelled'
    } else {
      status = rng() < 0.85 ? 'confirmed' : 'cancelled'
    }

    const devoteeName = DEVOTEE_NAMES[Math.floor(rng() * DEVOTEE_NAMES.length)]
    const phoneSuffix = String(10000 + Math.floor(rng() * 90000))
    const totalAmount = chosenItems.reduce((sum, item) => sum + item.lineTotal, 0)
    const tokenNum = 1001 + i

    orders.push({
      id: `order-${tokenNum}`,
      tokenNumber: `TDB-${tokenNum}`,
      requestId: `seed-req-${tokenNum}`,
      templeId: temple.id,
      counterId: counter.id,
      devoteeName,
      devoteePhone: `98470${phoneSuffix}`,
      collectionDate,
      items: chosenItems,
      totalAmount,
      status,
      createdAt: addLocalDays(referenceDate, Math.min(0, offset)).toISOString(),
    })
  }

  return {
    temples: TEMPLES.map((t) => ({ ...t })),
    items: ITEMS.map((it) => ({ ...it })),
    counters: COUNTERS.map((c) => ({ ...c })),
    orders,
  }
}
