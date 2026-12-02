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

const UNIT_NAME_PATTERN = /^[a-z][a-z0-9_]{0,63}$/
const FORBIDDEN_UNIT_NAMES = new Set<string>([
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'valueOf',
  'hasOwnProperty',
])

export type BudgetLedgerAccountState = {
  grant_id: string
  parent_grant_id: string | null
  root_grant_id: string
  available: ResourceMap
  reserved: ResourceMap
  committed: ResourceMap
}

export type BudgetLedgerReservationState = {
  reservation_id: string
  grant_id: string
  amounts: ResourceMap
  status: 'active' | 'committed' | 'released'
}

export type BudgetLedgerSnapshot = {
  accounts: BudgetLedgerAccountState[]
  root_initial_budgets: Record<string, ResourceMap>
  reservations: BudgetLedgerReservationState[]
}

export class BudgetLedgerError extends Error {
  code: string

  constructor(code: string, message: string) {
    super(message)
    this.name = 'BudgetLedgerError'
    this.code = code
  }
}

export function createSafeResourceMap(): ResourceMap {
  return Object.create(null) as ResourceMap
}

export function assertValidUnitName(unit: string): void {
  if (
    typeof unit !== 'string' ||
    !UNIT_NAME_PATTERN.test(unit) ||
    FORBIDDEN_UNIT_NAMES.has(unit)
  ) {
    throw new BudgetLedgerError(
      'invalid_budget',
      `Invalid budget unit name: ${String(unit)}`,
    )
  }
}

export function assertNonNegativeSafeInteger(value: number, label: string): void {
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

export function resourceArrayToMap(items: ResourceAmount[]): ResourceMap {
  if (!Array.isArray(items)) {
    throw new BudgetLedgerError('invalid_budget', 'Resource array must be an array')
  }
  const result = createSafeResourceMap()
  for (const item of items) {
    if (!item || typeof item !== 'object') {
      throw new BudgetLedgerError('invalid_budget', 'Invalid resource amount entry')
    }
    assertValidUnitName(item.unit)
    assertNonNegativeSafeInteger(item.amount, `budget unit ${item.unit}`)
    if (Object.hasOwn(result, item.unit)) {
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
  if (!map || typeof map !== 'object' || Array.isArray(map)) {
    throw new BudgetLedgerError('invalid_budget', 'Resource map must be a plain object')
  }
  return Object.keys(map)
    .sort()
    .filter(unit => Object.hasOwn(map, unit) && map[unit] !== undefined)
    .map(unit => {
      assertValidUnitName(unit)
      const amount = map[unit]
      assertNonNegativeSafeInteger(amount, `resource amount ${unit}`)
      return { unit, amount }
    })
}

function mapToRecord(map: Map<string, number>): ResourceMap {
  const out = createSafeResourceMap()
  const keys = Array.from(map.keys()).sort()
  for (const key of keys) {
    out[key] = map.get(key) ?? 0
  }
  return out
}

function recordToMap(record: ResourceMap, label: string): Map<string, number> {
  const out = new Map<string, number>()
  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new BudgetLedgerError('invalid_budget', `${label} must be an object`)
  }
  for (const unit of Object.keys(record)) {
    if (!Object.hasOwn(record, unit)) {
      continue
    }
    assertValidUnitName(unit)
    const amount = record[unit]
    assertNonNegativeSafeInteger(amount, `${label}.${unit}`)
    out.set(unit, amount)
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

    for (const unit of Object.keys(limits)) {
      if (!Object.hasOwn(limits, unit)) {
        continue
      }
      assertValidUnitName(unit)
      const amount = limits[unit]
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
    for (const unit of Object.keys(childLimits)) {
      if (!Object.hasOwn(childLimits, unit)) {
        continue
      }
      assertValidUnitName(unit)
      const amount = childLimits[unit]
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
    for (const unit of Object.keys(amounts)) {
      if (!Object.hasOwn(amounts, unit)) {
        continue
      }
      assertValidUnitName(unit)
      const amount = amounts[unit]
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
    for (const unit of Object.keys(actualAmounts)) {
      if (!Object.hasOwn(actualAmounts, unit)) {
        continue
      }
      assertValidUnitName(unit)
      const actual = actualAmounts[unit]
      assertNonNegativeSafeInteger(actual, `commit amount for ${unit}`)
      const reservedAmt = reservation.amounts.get(unit) ?? 0
      if (actual > reservedAmt) {
        throw new BudgetLedgerError(
          'insufficient_budget',
          `Cannot commit ${actual} ${unit}: only ${reservedAmt} reserved`,
        )
      }
    }

    const committedSummary = createSafeResourceMap()
    for (const [unit, reservedAmt] of reservation.amounts.entries()) {
      const actual = Object.hasOwn(actualAmounts, unit)
        ? actualAmounts[unit]
        : 0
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

  getRootGrantId(grantId: string): string | null {
    return this.accounts.get(grantId)?.rootGrantId ?? null
  }

  getRootTreeReserved(rootGrantId: string, unit: string): number {
    let total = 0
    for (const account of this.accounts.values()) {
      if (account.rootGrantId === rootGrantId) {
        total += account.reserved.get(unit) ?? 0
      }
    }
    return total
  }

  exportSnapshot(): BudgetLedgerSnapshot {
    const accounts: BudgetLedgerAccountState[] = Array.from(
      this.accounts.values(),
    ).map(acc => ({
      grant_id: acc.grantId,
      parent_grant_id: acc.parentGrantId,
      root_grant_id: acc.rootGrantId,
      available: mapToRecord(acc.available),
      reserved: mapToRecord(acc.reserved),
      committed: mapToRecord(acc.committed),
    }))
    const rootInitialBudgets = Object.create(null) as Record<string, ResourceMap>
    for (const [rootId, map] of this.rootInitialBudgets.entries()) {
      rootInitialBudgets[rootId] = mapToRecord(map)
    }
    const reservations: BudgetLedgerReservationState[] = Array.from(
      this.reservations.values(),
    ).map(res => ({
      reservation_id: res.reservationId,
      grant_id: res.grantId,
      amounts: mapToRecord(res.amounts),
      status: res.status,
    }))
    return {
      accounts,
      root_initial_budgets: rootInitialBudgets,
      reservations,
    }
  }

  loadSnapshot(snapshot: BudgetLedgerSnapshot): void {
    const nextAccounts = new Map<string, AccountRecord>()
    const nextRoots = new Map<string, Map<string, number>>()
    const nextReservations = new Map<string, ReservationRecord>()

    for (const acc of snapshot.accounts) {
      nextAccounts.set(acc.grant_id, {
        grantId: acc.grant_id,
        parentGrantId: acc.parent_grant_id,
        rootGrantId: acc.root_grant_id,
        available: recordToMap(acc.available, `${acc.grant_id}.available`),
        reserved: recordToMap(acc.reserved, `${acc.grant_id}.reserved`),
        committed: recordToMap(acc.committed, `${acc.grant_id}.committed`),
      })
    }

    for (const rootId of Object.keys(snapshot.root_initial_budgets)) {
      if (!Object.hasOwn(snapshot.root_initial_budgets, rootId)) {
        continue
      }
      nextRoots.set(
        rootId,
        recordToMap(
          snapshot.root_initial_budgets[rootId],
          `root_initial.${rootId}`,
        ),
      )
    }

    for (const res of snapshot.reservations) {
      if (
        res.status !== 'active' &&
        res.status !== 'committed' &&
        res.status !== 'released'
      ) {
        throw new BudgetLedgerError(
          'invalid_budget',
          `Invalid reservation status: ${String(res.status)}`,
        )
      }
      nextReservations.set(res.reservation_id, {
        reservationId: res.reservation_id,
        grantId: res.grant_id,
        amounts: recordToMap(res.amounts, `reservation.${res.reservation_id}`),
        status: res.status,
      })
    }

    const prevAccounts = this.accounts
    const prevRoots = this.rootInitialBudgets
    const prevReservations = this.reservations
    this.accounts = nextAccounts
    this.rootInitialBudgets = nextRoots
    this.reservations = nextReservations

    try {
      this.assertConservation()
    } catch (error) {
      this.accounts = prevAccounts
      this.rootInitialBudgets = prevRoots
      this.reservations = prevReservations
      throw error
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
