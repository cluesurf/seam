/-
  Keel Formal Kernel: Atomic Budget Conservation Ledger

  Models per-grant budget accounts (available, reserved, committed) and proves
  strict budget conservation across reserve, commit, release, child budget
  delegation, and arbitrary sequences of ledger transitions.
-/

import Keel.Types

namespace Keel

/-- Per-grant budget compartments. All values are in integer minor units. -/
structure Account where
  available : Nat
  reserved : Nat
  committed : Nat
  deriving DecidableEq, Repr

/-- Total budget held inside a single account. -/
def Account.total (a : Account) : Nat :=
  a.available + a.reserved + a.committed

/-- Sum of budgets across an account list. -/
def sumBudgets : List (GrantId × Account) → Nat
  | [] => 0
  | (_, a) :: rest => a.total + sumBudgets rest

/-- Ledger state mapping grants to their budget accounts. -/
structure LedgerState where
  accounts : List (GrantId × Account)
  deriving DecidableEq, Repr

/-- Initialize a ledger with a single root grant holding `rootBudget`. -/
def LedgerState.init (rootId : GrantId) (rootBudget : Nat) : LedgerState :=
  { accounts := [(rootId, { available := rootBudget, reserved := 0, committed := 0 })] }

/-- Sum of `available + reserved + committed` across all accounts in the ledger. -/
def LedgerState.totalBudget (l : LedgerState) : Nat :=
  sumBudgets l.accounts

theorem LedgerState.init_totalBudget (rootId : GrantId) (rootBudget : Nat) :
    (LedgerState.init rootId rootBudget).totalBudget = rootBudget := by
  simp [LedgerState.init, LedgerState.totalBudget, sumBudgets, Account.total]

/-- Look up the first account entry for `gid`. -/
def LedgerState.lookup (l : LedgerState) (gid : GrantId) : Option Account :=
  (l.accounts.find? (fun entry => entry.1 == gid)).map Prod.snd

/-- Update the first account matching `gid` using a partial transition `f`. -/
def updateFirst (gid : GrantId) (f : Account → Option Account) :
    List (GrantId × Account) → Option (List (GrantId × Account))
  | [] => none
  | (id, acct) :: rest =>
      if id == gid then
        match f acct with
        | none => none
        | some acct' => some ((id, acct') :: rest)
      else
        match updateFirst gid f rest with
        | none => none
        | some rest' => some ((id, acct) :: rest')

theorem sumBudgets_updateFirst
    {gid : GrantId} {f : Account → Option Account}
    (hpres : ∀ a a', f a = some a' → a'.total = a.total) :
    ∀ {entries entries' : List (GrantId × Account)},
      updateFirst gid f entries = some entries' →
      sumBudgets entries' = sumBudgets entries
  | [], _, h => by simp [updateFirst] at h
  | (id, acct) :: rest, entries', h => by
      unfold updateFirst at h
      split at h
      · cases hf : f acct with
        | none => simp [hf] at h
        | some acct' =>
            simp [hf] at h
            subst h
            simp [sumBudgets, hpres acct acct' hf]
      · cases hr : updateFirst gid f rest with
        | none => simp [hr] at h
        | some rest' =>
            simp [hr] at h
            subst h
            have ih := sumBudgets_updateFirst hpres hr
            simp [sumBudgets, ih]

theorem sumBudgets_updateFirst_debit
    {gid : GrantId} {amount : Nat} {f : Account → Option Account}
    (hdebit : ∀ a a', f a = some a' → a'.total + amount = a.total) :
    ∀ {entries entries' : List (GrantId × Account)},
      updateFirst gid f entries = some entries' →
      sumBudgets entries' + amount = sumBudgets entries
  | [], _, h => by simp [updateFirst] at h
  | (id, acct) :: rest, entries', h => by
      unfold updateFirst at h
      split at h
      · cases hf : f acct with
        | none => simp [hf] at h
        | some acct' =>
            simp [hf] at h
            subst h
            have hd := hdebit acct acct' hf
            simp [sumBudgets]
            omega
      · cases hr : updateFirst gid f rest with
        | none => simp [hr] at h
        | some rest' =>
            simp [hr] at h
            subst h
            have ih := sumBudgets_updateFirst_debit hdebit hr
            simp [sumBudgets]
            omega

/-- Reserve `amount` from `gid`'s available balance before executing an action. -/
def LedgerState.reserve (l : LedgerState) (gid : GrantId) (amount : Nat) :
    Option LedgerState :=
  match updateFirst gid (fun a =>
    if amount ≤ a.available then
      some { a with available := a.available - amount, reserved := a.reserved + amount }
    else
      none) l.accounts with
  | none => none
  | some accounts' => some { accounts := accounts' }

/--
  Commit `actual` cost against a prior reservation `reservedAmount` (`actual ≤ reservedAmount`),
  refunding `reservedAmount - actual` back to `available`.
-/
def LedgerState.commit (l : LedgerState) (gid : GrantId) (reservedAmount actual : Nat) :
    Option LedgerState :=
  match updateFirst gid (fun a =>
    if actual ≤ reservedAmount ∧ reservedAmount ≤ a.reserved then
      some {
        available := a.available + (reservedAmount - actual)
        reserved := a.reserved - reservedAmount
        committed := a.committed + actual
      }
    else
      none) l.accounts with
  | none => none
  | some accounts' => some { accounts := accounts' }

/-- Release `amount` from `gid`'s reserved balance back to `available`. -/
def LedgerState.release (l : LedgerState) (gid : GrantId) (amount : Nat) :
    Option LedgerState :=
  match updateFirst gid (fun a =>
    if amount ≤ a.reserved then
      some { a with available := a.available + amount, reserved := a.reserved - amount }
    else
      none) l.accounts with
  | none => none
  | some accounts' => some { accounts := accounts' }

/--
  Carve `amount` out of `parentId`'s available balance into a fresh child account `childId`.
  Requires `childId` not to exist yet and `amount ≤ parent.available`.
-/
def LedgerState.delegateBudget (l : LedgerState) (parentId childId : GrantId) (amount : Nat) :
    Option LedgerState :=
  if l.lookup childId != none then
    none
  else
    match updateFirst parentId (fun a =>
      if amount ≤ a.available then
        some { a with available := a.available - amount }
      else
        none) l.accounts with
    | none => none
    | some accounts' =>
        some {
          accounts :=
            (childId, { available := amount, reserved := 0, committed := 0 }) :: accounts'
        }

theorem reserve_conserves_budget {l l' : LedgerState} {gid : GrantId} {amount : Nat}
    (h : l.reserve gid amount = some l') :
    l'.totalBudget = l.totalBudget := by
  unfold LedgerState.reserve at h
  cases hu : updateFirst gid (fun a =>
    if amount ≤ a.available then
      some { a with available := a.available - amount, reserved := a.reserved + amount }
    else
      none) l.accounts with
  | none => simp [hu] at h
  | some accounts' =>
      simp [hu] at h
      subst h
      unfold LedgerState.totalBudget
      apply sumBudgets_updateFirst _ hu
      intro a a' hf
      split at hf
      · rename_i hle
        injection hf with ha
        subst ha
        simp [Account.total]
        omega
      · cases hf

theorem commit_conserves_budget
    {l l' : LedgerState} {gid : GrantId} {reservedAmount actual : Nat}
    (h : l.commit gid reservedAmount actual = some l') :
    l'.totalBudget = l.totalBudget := by
  unfold LedgerState.commit at h
  cases hu : updateFirst gid (fun a =>
    if actual ≤ reservedAmount ∧ reservedAmount ≤ a.reserved then
      some {
        available := a.available + (reservedAmount - actual)
        reserved := a.reserved - reservedAmount
        committed := a.committed + actual
      }
    else
      none) l.accounts with
  | none => simp [hu] at h
  | some accounts' =>
      simp [hu] at h
      subst h
      unfold LedgerState.totalBudget
      apply sumBudgets_updateFirst _ hu
      intro a a' hf
      split at hf
      · rename_i hcond
        injection hf with ha
        subst ha
        rcases hcond with ⟨h1, h2⟩
        simp [Account.total]
        omega
      · cases hf

theorem release_conserves_budget {l l' : LedgerState} {gid : GrantId} {amount : Nat}
    (h : l.release gid amount = some l') :
    l'.totalBudget = l.totalBudget := by
  unfold LedgerState.release at h
  cases hu : updateFirst gid (fun a =>
    if amount ≤ a.reserved then
      some { a with available := a.available + amount, reserved := a.reserved - amount }
    else
      none) l.accounts with
  | none => simp [hu] at h
  | some accounts' =>
      simp [hu] at h
      subst h
      unfold LedgerState.totalBudget
      apply sumBudgets_updateFirst _ hu
      intro a a' hf
      split at hf
      · rename_i hle
        injection hf with ha
        subst ha
        simp [Account.total]
        omega
      · cases hf

theorem delegate_conserves_budget
    {l l' : LedgerState} {parentId childId : GrantId} {amount : Nat}
    (h : l.delegateBudget parentId childId amount = some l') :
    l'.totalBudget = l.totalBudget := by
  unfold LedgerState.delegateBudget at h
  split at h
  · cases h
  · cases hu : updateFirst parentId (fun a =>
      if amount ≤ a.available then
        some { a with available := a.available - amount }
      else
        none) l.accounts with
    | none => simp [hu] at h
    | some accounts' =>
        simp [hu] at h
        subst h
        have hdeb : sumBudgets accounts' + amount = sumBudgets l.accounts := by
          apply sumBudgets_updateFirst_debit _ hu
          intro a a' hf
          split at hf
          · rename_i hle
            injection hf with ha
            subst ha
            simp [Account.total]
            omega
          · cases hf
        unfold LedgerState.totalBudget
        simp [sumBudgets, Account.total]
        omega

/-- Atomic ledger operations. -/
inductive LedgerOp where
  | reserve (gid : GrantId) (amount : Nat)
  | commit (gid : GrantId) (reservedAmount actual : Nat)
  | release (gid : GrantId) (amount : Nat)
  | delegate (parentId childId : GrantId) (amount : Nat)
  deriving DecidableEq, Repr

/-- Apply a single ledger transition. -/
def LedgerState.step (l : LedgerState) : LedgerOp → Option LedgerState
  | .reserve gid amount => l.reserve gid amount
  | .commit gid reservedAmount actual => l.commit gid reservedAmount actual
  | .release gid amount => l.release gid amount
  | .delegate parentId childId amount => l.delegateBudget parentId childId amount

/-- Apply a finite sequence of ledger transitions. -/
def LedgerState.runOps : LedgerState → List LedgerOp → Option LedgerState
  | l, [] => some l
  | l, op :: ops =>
      match l.step op with
      | none => none
      | some l' => l'.runOps ops

theorem ledger_op_conserves_budget {l l' : LedgerState} {op : LedgerOp}
    (h : l.step op = some l') :
    l'.totalBudget = l.totalBudget := by
  cases op with
  | reserve gid amount => exact reserve_conserves_budget h
  | commit gid reservedAmount actual => exact commit_conserves_budget h
  | release gid amount => exact release_conserves_budget h
  | delegate parentId childId amount => exact delegate_conserves_budget h

/--
  Any valid sequence of ledger transitions preserves `totalBudget = rootBudget`.
-/
theorem ledger_step_conserves_budget :
    ∀ {ops : List LedgerOp} {l l' : LedgerState} {rootBudget : Nat},
      l.totalBudget = rootBudget →
      l.runOps ops = some l' →
      l'.totalBudget = rootBudget
  | [], l, l', rootBudget, hroot, hrun => by
      simp [LedgerState.runOps] at hrun
      subst hrun
      exact hroot
  | op :: ops, l, l', rootBudget, hroot, hrun => by
      unfold LedgerState.runOps at hrun
      cases hs : l.step op with
      | none => simp [hs] at hrun
      | some lmid =>
          simp [hs] at hrun
          have hmid : lmid.totalBudget = rootBudget := by
            rw [ledger_op_conserves_budget hs, hroot]
          exact ledger_step_conserves_budget hmid hrun

end Keel
