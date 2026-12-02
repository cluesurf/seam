import { newUuidV4 } from './crypto.ts'
import type {
  BudgetAccountSnapshot,
  ResourceAmount,
  ResourceMap,
} from './types.ts'

type AccountRecord = {
  grantId: string
  parentGrantId: string | null
  rootGrantId: string
  available: Map<string, number>
  reserved: Map<string, number>
  committed: Map<string, number>
}

type ReservationRecord = {
  reservationId: string
  grantId: string
  amounts: Map<string, number>
  status: 'active' | 'committed' | 'released'
}

export class BudgetLedgerError extends Error {
  code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'BudgetLedgerError'
    this.code = code
  }
}

export function resourceArrayToMap(items: ResourceAmount[]): ResourceMap {
  const result: ResourceMap = {}
  for (const item of items) {
    assertNonNegativeSafeInteger(item.amount, `budget unit ${item.unit}`)
    if (Object.prototype.hasOwnProperty.call(result, item.unit)) {
      throw new BudgetLedgerError(
        'invalid_budget',
        `Duplicate budget unit: ${item.unit}`,
      )
    }
    result[item.unit] = item.amount
  }
  return result
}

export function resourceMapToArray(map: ResourceMap): ResourceAmount[] {
  return Object.keys(map)
    .sort()
    .filter(unit => map[unit] !== undefined)
    .map(unit => {
      const amount = map[unit]
      assertNonNegativeSafeInteger(amount, `resource amount ${unit}`)
      return { unit, amount }
    })
}

function assertNonNegativeSafeInteger(value: number, label: string): void {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    throw new BudgetLedgerError(
      'invalid_budget',
      `${label} must be a non-negative safe integer, got ${String(value)}`,
    )
  }
}

function mapToRecord(map: Map<string, number>): ResourceMap {
  const out: ResourceMap = {}
  const keys = Array.from(map.keys()).sort()
  for (const key of keys) {
    out[key] = map.get(key) ?? 0
  }
  return out
}

/**
 * Atomic integer-unit budget ledger enforcing strict conservation across
 * root grants, delegated child trees, reservations, partial commits, and releases:
 *
 *   sum(committed) + sum(reserved) + sum(available) === rootInitialBudget
 */
export class BudgetLedger {
  private accounts: Map<string, AccountRecord>
  private rootInitialBudgets: Map<string, Map<string, number>>
  private reservations: Map<string, ReservationRecord>

  constructor() {
    this.accounts = new Map()
    this.rootInitialBudgets = new Map()
    this.reservations = new Map()
  }

  initAccount(grantId: string, limits: ResourceMap): void {
    if (this.accounts.has(grantId)) {
      throw new BudgetLedgerError(
        'invalid_budget',
        `Account already initialized for grant ${grantId}`,
      )
    }
    const available = new Map<string, number>()
    const reserved = new Map<string, number>()
    const committed = new Map<string, number>()
    const initial = new Map<string, number>()

    for (const [unit, amount] of Object.entries(limits)) {
      assertNonNegativeSafeInteger(amount, `initial limit for ${unit}`)
      available.set(unit, amount)
      reserved.set(unit, 0)
      committed.set(unit, 0)
      initial.set(unit, amount)
    }

    this.accounts.set(grantId, {
      grantId,
      parentGrantId: null,
      rootGrantId: grantId,
      available,
      reserved,
      committed,
    })
    this.rootInitialBudgets.set(grantId, initial)
  }

  hasAccount(grantId: string): boolean {
    return this.accounts.has(grantId)
  }

  /**
   * Atomically carves a child grant's budget out of its parent's available budget.
   * Rejects without mutation if any requested unit exceeds parent available budget
   * or introduces a unit not governed by the parent.
   */
  delegateBudget(
    parentGrantId: string,
    childGrantId: string,
    childLimits: ResourceMap,
  ): void {
    const parent = this.accounts.get(parentGrantId)
    if (!parent) {
      throw new BudgetLedgerError(
        'missing_grant',
        `Parent budget account not found: ${parentGrantId}`,
      )
    }
    if (this.accounts.has(childGrantId)) {
      throw new BudgetLedgerError(
        'invalid_budget',
        `Child budget account already exists: ${childGrantId}`,
      )
    }

    // Validate all units before mutating any state (atomic all-or-nothing).
    const parsedLimits: Array<[string, number]> = []
    for (const [unit, amount] of Object.entries(childLimits)) {
      assertNonNegativeSafeInteger(amount, `delegated limit for ${unit}`)
      if (!parent.available.has(unit)) {
        throw new BudgetLedgerError(
          'delegation_budget_escalation',
          `Child requested unit '${unit}' not present in parent budget`,
        )
      }
      const parentAvailable = parent.available.get(unit) ?? 0
      if (amount > parentAvailable) {
        throw new BudgetLedgerError(
          'delegation_budget_escalation',
          `Child requested ${amount} ${unit}, but parent only has ${parentAvailable} available`,
        )
      }
      parsedLimits.push([unit, amount])
    }

    const childAvailable = new Map<string, number>()
    const childReserved = new Map<string, number>()
    const childCommitted = new Map<string, number>()

    for (const [unit, amount] of parsedLimits) {
      const parentAvailable = parent.available.get(unit) ?? 0
      parent.available.set(unit, parentAvailable - amount)
      childAvailable.set(unit, amount)
      childReserved.set(unit, 0)
      childCommitted.set(unit, 0)
    }

    this.accounts.set(childGrantId, {
      grantId: childGrantId,
      parentGrantId,
      rootGrantId: parent.rootGrantId,
      available: childAvailable,
      reserved: childReserved,
      committed: childCommitted,
    })
  }

  /**
   * Atomically reserves resource units from a grant's available balance.
   * All-or-nothing: if any single unit would go negative, zero units are modified.
   */
  reserve(grantId: string, amounts: ResourceMap): string {
    const account = this.accounts.get(grantId)
    if (!account) {
      throw new BudgetLedgerError(
        'missing_grant',
        `Budget account not found for grant ${grantId}`,
      )
    }

    const requested: Array<[string, number]> = []
    for (const [unit, amount] of Object.entries(amounts)) {
      assertNonNegativeSafeInteger(amount, `reservation for ${unit}`)
      if (amount === 0) {
        continue
      }
      const available = account.available.get(unit) ?? 0
      if (amount > available) {
        throw new BudgetLedgerError(
          'insufficient_budget',
          `Insufficient ${unit}: requested ${amount}, available ${available}`,
        )
      }
      requested.push([unit, amount])
    }

    const reservedMap = new Map<string, number>()
    for (const [unit, amount] of requested) {
      const available = account.available.get(unit) ?? 0
      const currentReserved = account.reserved.get(unit) ?? 0
      account.available.set(unit, available - amount)
      account.reserved.set(unit, currentReserved + amount)
      reservedMap.set(unit, amount)
    }

    const reservationId = newUuidV4()
    this.reservations.set(reservationId, {
      reservationId,
      grantId,
      amounts: reservedMap,
      status: 'active',
    })
    return reservationId
  }

  /**
   * Commits actual usage <= reserved amounts and refunds unused remainder to available.
   */
  commit(reservationId: string, actualAmounts: ResourceMap): ResourceMap {
    const reservation = this.reservations.get(reservationId)
    if (!reservation) {
      throw new BudgetLedgerError(
        'invalid_budget',
        `Reservation not found: ${reservationId}`,
      )
    }
    if (reservation.status !== 'active') {
      throw new BudgetLedgerError(
        'invalid_budget',
        `Reservation ${reservationId} is already ${reservation.status}`,
      )
    }
    const account = this.accounts.get(reservation.grantId)
    if (!account) {
      throw new BudgetLedgerError(
        'missing_grant',
        `Budget account not found for reservation ${reservationId}`,
      )
    }

    // Validate all actual amounts against reserved amounts first.
    for (const [unit, actual] of Object.entries(actualAmounts)) {
      assertNonNegativeSafeInteger(actual, `commit amount for ${unit}`)
      const reservedAmt = reservation.amounts.get(unit) ?? 0
      if (actual > reservedAmt) {
        throw new BudgetLedgerError(
          'insufficient_budget',
          `Cannot commit ${actual} ${unit}: only ${reservedAmt} reserved`,
        )
      }
    }

    const committedSummary: ResourceMap = {}
    for (const [unit, reservedAmt] of reservation.amounts.entries()) {
      const actual = actualAmounts[unit] ?? 0
      const refund = reservedAmt - actual
      const currentReserved = account.reserved.get(unit) ?? 0
      const currentCommitted = account.committed.get(unit) ?? 0
      const currentAvailable = account.available.get(unit) ?? 0

      account.reserved.set(unit, currentReserved - reservedAmt)
      account.committed.set(unit, currentCommitted + actual)
      account.available.set(unit, currentAvailable + refund)
      committedSummary[unit] = actual
    }

    reservation.status = 'committed'
    return committedSummary
  }

  /**
   * Releases an entire active reservation back to available (for execution rollback).
   */
  release(reservationId: string): void {
    const reservation = this.reservations.get(reservationId)
    if (!reservation) {
      throw new BudgetLedgerError(
        'invalid_budget',
        `Reservation not found: ${reservationId}`,
      )
    }
    if (reservation.status !== 'active') {
      throw new BudgetLedgerError(
        'invalid_budget',
        `Reservation ${reservationId} is already ${reservation.status}`,
      )
    }
    const account = this.accounts.get(reservation.grantId)
    if (!account) {
      throw new BudgetLedgerError(
        'missing_grant',
        `Budget account not found for reservation ${reservationId}`,
      )
    }

    for (const [unit, reservedAmt] of reservation.amounts.entries()) {
      const currentReserved = account.reserved.get(unit) ?? 0
      const currentAvailable = account.available.get(unit) ?? 0
      account.reserved.set(unit, currentReserved - reservedAmt)
      account.available.set(unit, currentAvailable + reservedAmt)
    }

    reservation.status = 'released'
  }

  getAccountSnapshot(grantId: string): BudgetAccountSnapshot {
    const account = this.accounts.get(grantId)
    if (!account) {
      throw new BudgetLedgerError(
        'missing_grant',
        `Budget account not found for grant ${grantId}`,
      )
    }
    return {
      grant_id: account.grantId,
      parent_grant_id: account.parentGrantId,
      available: mapToRecord(account.available),
      reserved: mapToRecord(account.reserved),
      committed: mapToRecord(account.committed),
    }
  }

  /**
   * Verifies strict integer conservation across every root grant tree and every unit:
   *   sum(committed) + sum(reserved) + sum(available) === rootInitialBudget
   * Also verifies non-negativity and exact match with active reservations.
   */
  assertConservation(): void {
    const activeReservedByAccount = new Map<string, Map<string, number>>()
    for (const reservation of this.reservations.values()) {
      if (reservation.status !== 'active') {
        continue
      }
      let bucket = activeReservedByAccount.get(reservation.grantId)
      if (!bucket) {
        bucket = new Map()
        activeReservedByAccount.set(reservation.grantId, bucket)
      }
      for (const [unit, amt] of reservation.amounts.entries()) {
        bucket.set(unit, (bucket.get(unit) ?? 0) + amt)
      }
    }

    for (const [rootGrantId, rootInitial] of this.rootInitialBudgets.entries()) {
      const totals = new Map<string, number>()

      for (const account of this.accounts.values()) {
        if (account.rootGrantId !== rootGrantId) {
          continue
        }
        const units = new Set<string>([
          ...account.available.keys(),
          ...account.reserved.keys(),
          ...account.committed.keys(),
        ])
        for (const unit of units) {
          const avail = account.available.get(unit) ?? 0
          const res = account.reserved.get(unit) ?? 0
          const comm = account.committed.get(unit) ?? 0
          assertNonNegativeSafeInteger(avail, `${account.grantId}.available.${unit}`)
          assertNonNegativeSafeInteger(res, `${account.grantId}.reserved.${unit}`)
          assertNonNegativeSafeInteger(comm, `${account.grantId}.committed.${unit}`)

          const expectedActiveRes =
            activeReservedByAccount.get(account.grantId)?.get(unit) ?? 0
          if (res !== expectedActiveRes) {
            throw new BudgetLedgerError(
              'invalid_budget',
              `Reserved mismatch on ${account.grantId} (${unit}): ledger=${res}, active_reservations=${expectedActiveRes}`,
            )
          }

          totals.set(unit, (totals.get(unit) ?? 0) + avail + res + comm)
        }
      }

      const allUnits = new Set<string>([
        ...rootInitial.keys(),
        ...totals.keys(),
      ])
      for (const unit of allUnits) {
        const expected = rootInitial.get(unit) ?? 0
        const actual = totals.get(unit) ?? 0
        if (actual !== expected) {
          throw new BudgetLedgerError(
            'invalid_budget',
            `Budget conservation violated for root ${rootGrantId} unit '${unit}': expected ${expected}, actual ${actual}`,
          )
        }
      }
    }
  }
}
