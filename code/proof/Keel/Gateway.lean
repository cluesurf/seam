/-
  Keel Formal Kernel: Capability Authorization Gateway

  Models the stateful authorization gateway (grants, transitive revocation,
  single-use approval nonces, atomic budget ledger, append-only receipt log)
  and proves:
    1. `no_ambient_authority`
    2. `delegation_attenuation`
    3. `revocation_monotonicity`
    4. `parameter_hash_binding` (plus tamper rejection and nonce single-use)
    5. `no_self_escalation`
    6. `receipt_chain_append_only`
-/

import Keel.Types
import Keel.Ledger

namespace Keel

/-- Authorization decision returned by the gateway. -/
inductive Decision where
  | allowed
  | denied (reason : String)
  deriving DecidableEq, Repr

/-- Immutable audit receipt appended on every gateway decision. -/
structure Receipt where
  index : Nat
  grantId : GrantId
  verb : Verb
  scope : ResourceScope
  paramsDigest : Digest
  timestamp : Timestamp
  decision : Decision
  deriving DecidableEq, Repr

/-- Complete state of the capability authorization gateway. -/
structure GatewayState where
  grants : List Grant
  revoked : List GrantId
  usedNonces : List Nonce
  ledger : LedgerState
  receipts : List Receipt
  deriving DecidableEq, Repr

/-- Look up a grant by identifier. -/
def lookupGrant (grants : List Grant) (gid : GrantId) : Option Grant :=
  grants.find? (fun g => g.id == gid)

theorem lookupGrant_cons (g : Grant) (rest : List Grant) (gid : GrantId) :
    lookupGrant (g :: rest) gid =
      if g.id == gid then some g else lookupGrant rest gid := by
  unfold lookupGrant
  cases h : (g.id == gid) <;> simp [List.find?, h]

theorem lookupGrant_some_mem_and_id :
    ∀ {grants : List Grant} {gid : GrantId} {g : Grant},
      lookupGrant grants gid = some g →
      g ∈ grants ∧ g.id = gid
  | [], _, _, h => by simp [lookupGrant] at h
  | x :: xs, gid, g, h => by
      rw [lookupGrant_cons] at h
      split at h
      · rename_i heq
        injection h with hxg
        subst hxg
        exact ⟨List.mem_cons_self, beq_iff_eq.mp heq⟩
      · rcases lookupGrant_some_mem_and_id h with ⟨hmem, hid⟩
        exact ⟨List.mem_cons_of_mem x hmem, hid⟩

/--
  Fuel-bounded transitive revocation check. Returns `true` if `gid` or any
  ancestor reached within `fuel` parent links is listed in `revoked`.
-/
def isRevokedTransitiveAux (grants : List Grant) (revoked : List GrantId) :
    Nat → GrantId → Bool
  | 0, gid => revoked.contains gid
  | fuel + 1, gid =>
      if revoked.contains gid then
        true
      else
        match lookupGrant grants gid with
        | none => false
        | some g =>
            match g.parentId with
            | none => false
            | some pid => isRevokedTransitiveAux grants revoked fuel pid

/-- Transitive revocation check bounded by `st.grants.length`. -/
def isRevokedTransitive (st : GatewayState) (gid : GrantId) : Bool :=
  isRevokedTransitiveAux st.grants st.revoked st.grants.length gid

/--
  Topological well-formedness of a grant registry: each grant has a unique id
  not already present in the tail, and any declared parent exists in the tail.
  This excludes parent cycles by construction.
-/
inductive WellFormedGrants : List Grant → Prop where
  | nil : WellFormedGrants []
  | cons {g : Grant} {rest : List Grant}
      (hfresh : lookupGrant rest g.id = none)
      (hparent : ∀ pid, g.parentId = some pid → (lookupGrant rest pid).isSome = true)
      (hrest : WellFormedGrants rest) :
      WellFormedGrants (g :: rest)

/-- Unbounded ancestry relation: `anc` is `desc` or a transitive parent of `desc`. -/
inductive IsAncestor (grants : List Grant) (anc : GrantId) : GrantId → Prop where
  | self : IsAncestor grants anc anc
  | step {pid gid : GrantId} {g : Grant}
      (hlookup : lookupGrant grants gid = some g)
      (hparent : g.parentId = some pid)
      (hanc : IsAncestor grants anc pid) :
      IsAncestor grants anc gid

/-- Step-bounded ancestry relation (`anc` reaches `desc` in at most `k` steps). -/
inductive AncestorWithin (grants : List Grant) (anc : GrantId) : Nat → GrantId → Prop where
  | self (k : Nat) :
      AncestorWithin grants anc k anc
  | step {k : Nat} {pid gid : GrantId} {g : Grant}
      (hlookup : lookupGrant grants gid = some g)
      (hparent : g.parentId = some pid)
      (hanc : AncestorWithin grants anc k pid) :
      AncestorWithin grants anc (k + 1) gid

theorem ancestorWithin_mono {grants : List Grant} {anc desc : GrantId} {k₁ k₂ : Nat}
    (h : AncestorWithin grants anc k₁ desc) (hle : k₁ ≤ k₂) :
    AncestorWithin grants anc k₂ desc := by
  induction h generalizing k₂ with
  | self _ => exact AncestorWithin.self k₂
  | step hlookup hparent _ ih =>
      cases k₂ with
      | zero => omega
      | succ m =>
          exact AncestorWithin.step hlookup hparent (ih (by omega))

theorem wellFormed_parent_exists :
    ∀ {grants : List Grant} {gid pid : GrantId} {g : Grant},
      WellFormedGrants grants →
      lookupGrant grants gid = some g →
      g.parentId = some pid →
      (lookupGrant grants pid).isSome = true
  | [], _, _, _, _, h, _ => by simp [lookupGrant] at h
  | x :: xs, gid, pid, g, .cons hfresh hpar hrest, hlookup, hp => by
      rw [lookupGrant_cons] at hlookup
      split at hlookup
      · injection hlookup with hxg
        subst hxg
        have hxs := hpar pid hp
        rw [lookupGrant_cons]
        split
        · rfl
        · exact hxs
      · have hxs := wellFormed_parent_exists hrest hlookup hp
        rw [lookupGrant_cons]
        split
        · rfl
        · exact hxs

theorem ancestor_in_tail {g : Grant} {rest : List Grant} {anc desc : GrantId}
    (hfresh : lookupGrant rest g.id = none)
    (hrest : WellFormedGrants rest)
    (hanc : IsAncestor (g :: rest) anc desc)
    (hne : desc ≠ g.id) :
    IsAncestor rest anc desc := by
  induction hanc with
  | self => exact IsAncestor.self
  | @step pid gid gx hlookup hpar _ ih =>
      rw [lookupGrant_cons] at hlookup
      have hbeq : (g.id == gid) = false := beq_false_of_ne (Ne.symm hne)
      rw [hbeq] at hlookup
      simp only [Bool.false_eq_true, ↓reduceIte] at hlookup
      have hpid_some : (lookupGrant rest pid).isSome = true :=
        wellFormed_parent_exists hrest hlookup hpar
      have hpid_ne : pid ≠ g.id := by
        intro heq
        subst heq
        simp [hfresh] at hpid_some
      exact IsAncestor.step hlookup hpar (ih hpid_ne)

theorem ancestorWithin_cons {g : Grant} {rest : List Grant} {anc desc : GrantId} {k : Nat}
    (hfresh : lookupGrant rest g.id = none)
    (h : AncestorWithin rest anc k desc) :
    AncestorWithin (g :: rest) anc k desc := by
  induction h with
  | self k => exact AncestorWithin.self k
  | @step k pid gid gx hlookup hpar _ ih =>
      have hne : g.id ≠ gid := by
        intro heq
        subst heq
        rw [hfresh] at hlookup
        cases hlookup
      have hlookup' : lookupGrant (g :: rest) gid = some gx := by
        rw [lookupGrant_cons]
        have hbeq : (g.id == gid) = false := beq_false_of_ne hne
        simp [hbeq, hlookup]
      exact AncestorWithin.step hlookup' hpar ih

theorem wellFormed_ancestor_within :
    ∀ {grants : List Grant} {anc desc : GrantId},
      WellFormedGrants grants →
      IsAncestor grants anc desc →
      AncestorWithin grants anc grants.length desc
  | [], anc, desc, _, hanc => by
      cases hanc with
      | self => exact AncestorWithin.self 0
      | step hlookup _ _ => simp [lookupGrant] at hlookup
  | g :: rest, anc, desc, .cons hfresh hparent hrest, hanc => by
      by_cases hdesc : desc = g.id
      · subst hdesc
        cases hanc with
        | self => exact AncestorWithin.self (rest.length + 1)
        | step hlookup hp hanc_pid =>
            rename_i pid gx
            have hlookup_g : lookupGrant (g :: rest) g.id = some g := by
              rw [lookupGrant_cons]
              simp
            rw [hlookup_g] at hlookup
            injection hlookup with hgx
            subst hgx
            have hpid_some := hparent pid hp
            have hpid_ne : pid ≠ g.id := by
              intro heq
              subst heq
              simp [hfresh] at hpid_some
            have hanc_rest := ancestor_in_tail hfresh hrest hanc_pid hpid_ne
            have hwithin_rest := wellFormed_ancestor_within hrest hanc_rest
            have hwithin_cons := ancestorWithin_cons hfresh hwithin_rest
            exact AncestorWithin.step hlookup_g hp hwithin_cons
      · have hanc_rest := ancestor_in_tail hfresh hrest hanc hdesc
        have hwithin_rest := wellFormed_ancestor_within hrest hanc_rest
        have hwithin_cons := ancestorWithin_cons hfresh hwithin_rest
        exact ancestorWithin_mono hwithin_cons (Nat.le_succ rest.length)

theorem isRevokedTransitiveAux_of_ancestorWithin
    {grants : List Grant} {revoked : List GrantId} {anc : GrantId}
    (hrev : revoked.contains anc = true) :
    ∀ {k fuel : Nat} {desc : GrantId},
      AncestorWithin grants anc k desc →
      k ≤ fuel →
      isRevokedTransitiveAux grants revoked fuel desc = true
  | _, fuel, _, .self _, _ => by
      cases fuel with
      | zero => exact hrev
      | succ f =>
          unfold isRevokedTransitiveAux
          rw [hrev]
          rfl
  | _ + 1, fuel, _, .step hlookup hpar hanc, hle => by
      cases fuel with
      | zero => omega
      | succ f =>
          unfold isRevokedTransitiveAux
          split
          · rfl
          · rw [hlookup]
            dsimp only
            rw [hpar]
            dsimp only
            exact isRevokedTransitiveAux_of_ancestorWithin hrev hanc (by omega)

theorem isRevokedTransitiveAux_mono
    {grants : List Grant} {revoked₁ revoked₂ : List GrantId}
    (hsub : ∀ x, revoked₁.contains x = true → revoked₂.contains x = true) :
    ∀ (fuel : Nat) (gid : GrantId),
      isRevokedTransitiveAux grants revoked₁ fuel gid = true →
      isRevokedTransitiveAux grants revoked₂ fuel gid = true
  | 0, gid, h => hsub gid h
  | fuel + 1, gid, h => by
      unfold isRevokedTransitiveAux at h ⊢
      cases hc1 : revoked₁.contains gid with
      | true =>
          have hc2 := hsub gid hc1
          rw [hc2]
          rfl
      | false =>
          rw [hc1] at h
          simp only [Bool.false_eq_true, ↓reduceIte] at h
          cases hc2 : revoked₂.contains gid with
          | true => rfl
          | false =>
              simp only [Bool.false_eq_true, ↓reduceIte]
              cases hl : lookupGrant grants gid with
              | none => simp [hl] at h
              | some g =>
                  rw [hl] at h
                  dsimp only at h ⊢
                  cases hp : g.parentId with
                  | none => simp [hp] at h
                  | some pid =>
                      rw [hp] at h
                      dsimp only at h ⊢
                      exact isRevokedTransitiveAux_mono hsub fuel pid h

/-- Check whether an optional human approval is valid and unused for `req`. -/
def approvalValid (st : GatewayState) (req : ActionRequest) : Bool :=
  match req.approval with
  | none => false
  | some appr =>
      (appr.grantId == req.grantId) &&
      (appr.paramsDigest == req.paramsDigest) &&
      decide (req.now ≤ appr.expiresAt) &&
      !(st.usedNonces.contains appr.nonce)

/-- Build a receipt recording `decision` for `req` at the next log index. -/
def mkReceipt (st : GatewayState) (req : ActionRequest) (decision : Decision) : Receipt :=
  {
    index := st.receipts.length
    grantId := req.grantId
    verb := req.verb
    scope := req.scope
    paramsDigest := req.paramsDigest
    timestamp := req.now
    decision := decision
  }

/-- Record a denied decision, leaving grants, revocations, nonces, and ledger unchanged. -/
def denyWith (st : GatewayState) (req : ActionRequest) (reason : String) :
    Decision × GatewayState :=
  let dec := Decision.denied reason
  (dec, { st with receipts := st.receipts ++ [mkReceipt st req dec] })

/--
  Authorize an incoming action request against the gateway state.
  Enforces grant existence, expiration, transitive revocation, verb and scope
  containment, parameter-bound single-use approval when required, and atomic
  budget reservation, appending a receipt on every decision.
-/
def authorizeAction (st : GatewayState) (req : ActionRequest) : Decision × GatewayState :=
  match lookupGrant st.grants req.grantId with
  | none => denyWith st req "grant_not_found"
  | some g =>
      if req.now > g.expiresAt then
        denyWith st req "grant_expired"
      else if isRevokedTransitive st g.id then
        denyWith st req "grant_revoked"
      else if !g.allowsVerb req.verb then
        denyWith st req "verb_not_allowed"
      else if !g.allowsScope req.scope then
        denyWith st req "scope_not_allowed"
      else if g.requiresApproval && !approvalValid st req then
        denyWith st req "approval_invalid"
      else
        match st.ledger.reserve req.grantId req.cost with
        | none => denyWith st req "insufficient_budget"
        | some ledger' =>
            let usedNonces' :=
              if g.requiresApproval then
                match req.approval with
                | some appr => appr.nonce :: st.usedNonces
                | none => st.usedNonces
              else
                st.usedNonces
            let dec := Decision.allowed
            (dec, {
              st with
              usedNonces := usedNonces'
              ledger := ledger'
              receipts := st.receipts ++ [mkReceipt st req dec]
            })

/--
  Attenuated child delegation: mint a child grant whose verbs, resource scopes,
  and expiration are strictly bounded by its unrevoked parent, while atomically
  carving `budget` out of the parent's available ledger balance.
-/
def delegateGrant (st : GatewayState) (child : Grant) (budget : Nat) :
    Option GatewayState :=
  match child.parentId with
  | none => none
  | some pid =>
      if (lookupGrant st.grants child.id).isSome then
        none
      else
        match lookupGrant st.grants pid with
        | none => none
        | some parent =>
            if isRevokedTransitive st pid then
              none
            else if !child.verbs.all (fun v => parent.allowsVerb v) then
              none
            else if !child.scopes.all (fun cs => parent.allowsScope cs) then
              none
            else if child.expiresAt > parent.expiresAt then
              none
            else if parent.requiresApproval && !child.requiresApproval then
              none
            else
              match st.ledger.delegateBudget pid child.id budget with
              | none => none
              | some ledger' =>
                  some { st with grants := child :: st.grants, ledger := ledger' }

/-- Immediately revoke `gid` (and transitively all of its descendants). -/
def revokeGrant (st : GatewayState) (gid : GrantId) : GatewayState :=
  { st with revoked := gid :: st.revoked }

theorem delegateGrant_preserves_wellFormed
    {st st' : GatewayState} {child : Grant} {budget : Nat}
    (hwf : WellFormedGrants st.grants)
    (hdel : delegateGrant st child budget = some st') :
    WellFormedGrants st'.grants := by
  unfold delegateGrant at hdel
  cases hpid : child.parentId with
  | none => simp [hpid] at hdel
  | some pid =>
      simp only [hpid] at hdel
      cases hchild : lookupGrant st.grants child.id with
      | some _ => simp [hchild] at hdel
      | none =>
          simp only [hchild, Option.isSome_none, Bool.false_eq_true, ↓reduceIte] at hdel
          cases hpar : lookupGrant st.grants pid with
          | none => simp [hpar] at hdel
          | some parent =>
              simp only [hpar] at hdel
              split at hdel
              · cases hdel
              · split at hdel
                · cases hdel
                · split at hdel
                  · cases hdel
                  · split at hdel
                    · cases hdel
                    · split at hdel
                      · cases hdel
                      · cases hled : st.ledger.delegateBudget pid child.id budget with
                        | none => simp [hled] at hdel
                        | some ledger' =>
                            simp only [hled, Option.some.injEq] at hdel
                            subst hdel
                            refine WellFormedGrants.cons hchild ?_ hwf
                            intro p hp
                            rw [hpid] at hp
                            injection hp with hpeq
                            subst hpeq
                            simp [hpar]

/-! ### Security Theorems -/

/--
  Theorem 1 (No Ambient Authority):
  If `authorizeAction` returns `Decision.allowed`, then the grant exists in
  `st.grants`, is unexpired (`req.now ≤ g.expiresAt`), is not transitively
  revoked, authorizes `req.verb`, and covers `req.scope`.
-/
theorem no_ambient_authority {st : GatewayState} {req : ActionRequest}
    (hallow : (authorizeAction st req).1 = Decision.allowed) :
    ∃ g,
      lookupGrant st.grants req.grantId = some g ∧
      g ∈ st.grants ∧
      req.now ≤ g.expiresAt ∧
      isRevokedTransitive st g.id = false ∧
      g.allowsVerb req.verb = true ∧
      g.allowsScope req.scope = true := by
  unfold authorizeAction at hallow
  cases hl : lookupGrant st.grants req.grantId with
  | none =>
      simp [hl, denyWith] at hallow
  | some g =>
      have hmem : g ∈ st.grants := (lookupGrant_some_mem_and_id hl).1
      simp only [hl] at hallow
      by_cases hexp : req.now > g.expiresAt
      · simp [hexp, denyWith] at hallow
      · simp only [hexp, ↓reduceIte] at hallow
        by_cases hrev : isRevokedTransitive st g.id = true
        · simp [hrev, denyWith] at hallow
        · have hrev_false : isRevokedTransitive st g.id = false :=
            Bool.eq_false_iff.mpr hrev
          simp only [hrev_false, Bool.false_eq_true, ↓reduceIte] at hallow
          by_cases hverb : g.allowsVerb req.verb = true
          · simp only [hverb, Bool.not_true, Bool.false_eq_true, ↓reduceIte] at hallow
            by_cases hscope : g.allowsScope req.scope = true
            · exact ⟨g, rfl, hmem, Nat.le_of_not_lt hexp, hrev_false, hverb, hscope⟩
            · have hsf : g.allowsScope req.scope = false := Bool.eq_false_iff.mpr hscope
              simp [hsf, denyWith] at hallow
          · have hvf : g.allowsVerb req.verb = false := Bool.eq_false_iff.mpr hverb
            simp [hvf, denyWith] at hallow

/--
  Theorem 2 (Strict Delegation Attenuation):
  If `delegateGrant` succeeds from a parent to `child`, then every verb of
  `child` is permitted by `parent`, every scope of `child` is contained in
  some scope of `parent`, `child.expiresAt ≤ parent.expiresAt`, and total
  budget is conserved.
-/
theorem delegation_attenuation {st st' : GatewayState} {child : Grant} {budget : Nat}
    (hdel : delegateGrant st child budget = some st') :
    ∃ parent,
      child.parentId = some parent.id ∧
      lookupGrant st.grants parent.id = some parent ∧
      (∀ v ∈ child.verbs, v ∈ parent.verbs) ∧
      (∀ cs ∈ child.scopes, ∃ ps ∈ parent.scopes, scopeContained cs ps = true) ∧
      child.expiresAt ≤ parent.expiresAt ∧
      st'.ledger.totalBudget = st.ledger.totalBudget := by
  unfold delegateGrant at hdel
  cases hpid : child.parentId with
  | none => simp [hpid] at hdel
  | some pid =>
      simp only [hpid] at hdel
      split at hdel
      · cases hdel
      · cases hpar : lookupGrant st.grants pid with
        | none => simp [hpar] at hdel
        | some parent =>
            simp only [hpar] at hdel
            have hpar_id : parent.id = pid := (lookupGrant_some_mem_and_id hpar).2
            split at hdel
            · cases hdel
            · split at hdel
              · cases hdel
              · rename_i hverbs_not
                split at hdel
                · cases hdel
                · rename_i hscopes_not
                  split at hdel
                  · cases hdel
                  · rename_i hexp_not
                    split at hdel
                    · cases hdel
                    · cases hled : st.ledger.delegateBudget pid child.id budget with
                      | none => simp [hled] at hdel
                      | some ledger' =>
                          simp only [hled, Option.some.injEq] at hdel
                          subst hdel
                          have hverbs_all :
                              child.verbs.all (fun v => parent.allowsVerb v) = true := by
                            cases hv : child.verbs.all (fun v => parent.allowsVerb v)
                            · exfalso; exact hverbs_not (by simp [hv])
                            · rfl
                          have hscopes_all :
                              child.scopes.all (fun cs => parent.allowsScope cs) = true := by
                            cases hs : child.scopes.all (fun cs => parent.allowsScope cs)
                            · exfalso; exact hscopes_not (by simp [hs])
                            · rfl
                          refine ⟨parent, ?_, ?_, ?_, ?_, ?_, ?_⟩
                          · rw [hpar_id]
                          · rw [hpar_id]; exact hpar
                          · intro v hv
                            have hall := List.all_eq_true.mp hverbs_all v hv
                            exact Grant.allowsVerb_iff.mp hall
                          · intro cs hcs
                            have hall := List.all_eq_true.mp hscopes_all cs hcs
                            exact Grant.allowsScope_iff.mp hall
                          · exact Nat.le_of_not_lt hexp_not
                          · exact delegate_conserves_budget hled

/--
  Theorem 3 (Revocation Monotonicity):
  After `revokeGrant st gid`:
  1. Any previously transitively revoked grant remains transitively revoked.
  2. `gid` and every descendant `desc` of `gid` are transitively revoked.
  3. `authorizeAction` returns `Decision.denied` for any request using `desc`.
-/
theorem revocation_monotonicity
    {st : GatewayState} {gid desc : GrantId}
    (hwf : WellFormedGrants st.grants)
    (hanc : IsAncestor st.grants gid desc) :
    (∀ x, isRevokedTransitive st x = true →
          isRevokedTransitive (revokeGrant st gid) x = true) ∧
    isRevokedTransitive (revokeGrant st gid) desc = true ∧
    ∀ (req : ActionRequest),
      req.grantId = desc →
      ∃ reason, (authorizeAction (revokeGrant st gid) req).1 = Decision.denied reason := by
  have hmono :
      ∀ x, isRevokedTransitive st x = true →
           isRevokedTransitive (revokeGrant st gid) x = true := by
    intro x hx
    unfold isRevokedTransitive at hx ⊢
    unfold revokeGrant
    apply isRevokedTransitiveAux_mono _ st.grants.length x hx
    intro y hy
    simp only [List.contains_iff_mem] at hy ⊢
    exact List.mem_cons_of_mem gid hy
  have hwithin : AncestorWithin st.grants gid st.grants.length desc :=
    wellFormed_ancestor_within hwf hanc
  have hrev_gid : (revokeGrant st gid).revoked.contains gid = true := by
    simp [revokeGrant]
  have hrev_desc : isRevokedTransitive (revokeGrant st gid) desc = true := by
    unfold isRevokedTransitive
    exact isRevokedTransitiveAux_of_ancestorWithin hrev_gid hwithin (Nat.le_refl _)
  refine ⟨hmono, hrev_desc, ?_⟩
  intro req hreq
  unfold authorizeAction
  cases hl : lookupGrant (revokeGrant st gid).grants req.grantId with
  | none =>
      exact ⟨"grant_not_found", rfl⟩
  | some g =>
      simp only []
      by_cases hexp : req.now > g.expiresAt
      · exact ⟨"grant_expired", by simp [hexp, denyWith]⟩
      · have hgid : g.id = desc := by
          have hid := (lookupGrant_some_mem_and_id hl).2
          rw [hid, hreq]
        have hrg : isRevokedTransitive (revokeGrant st gid) g.id = true := by
          rw [hgid]
          exact hrev_desc
        exact ⟨"grant_revoked", by simp [hexp, hrg, denyWith]⟩

/--
  Theorem 4 (Parameter-Hash Binding):
  When `g.requiresApproval = true`, if `authorizeAction` returns `allowed`,
  then there exists an unused, unexpired approval matching both `req.grantId`
  and `req.paramsDigest`.
-/
theorem parameter_hash_binding {st : GatewayState} {req : ActionRequest} {g : Grant}
    (hl : lookupGrant st.grants req.grantId = some g)
    (hreqAppr : g.requiresApproval = true)
    (hallow : (authorizeAction st req).1 = Decision.allowed) :
    ∃ appr,
      req.approval = some appr ∧
      appr.grantId = req.grantId ∧
      appr.paramsDigest = req.paramsDigest ∧
      req.now ≤ appr.expiresAt ∧
      st.usedNonces.contains appr.nonce = false := by
  unfold authorizeAction at hallow
  simp only [hl] at hallow
  split at hallow
  · simp [denyWith] at hallow
  · split at hallow
    · simp [denyWith] at hallow
    · split at hallow
      · simp [denyWith] at hallow
      · split at hallow
        · simp [denyWith] at hallow
        · split at hallow
          · simp [denyWith] at hallow
          · rename_i hnotBad
            have hvalid : approvalValid st req = true := by
              cases hv : approvalValid st req
              · exfalso
                exact hnotBad (by simp [hreqAppr, hv])
              · rfl
            unfold approvalValid at hvalid
            cases hap : req.approval with
            | none => simp [hap] at hvalid
            | some appr =>
                simp only [hap, Bool.and_eq_true, beq_iff_eq, decide_eq_true_eq,
                  Bool.not_eq_true'] at hvalid
                rcases hvalid with ⟨⟨⟨h1, h2⟩, h3⟩, h4⟩
                exact ⟨appr, rfl, h1, h2, h3, h4⟩

/--
  Corollary (Tamper Rejection):
  If a grant requires approval and the supplied approval carries a different
  `paramsDigest` than `req.paramsDigest`, `authorizeAction` denies the request.
-/
theorem parameter_hash_mismatch_denied
    {st : GatewayState} {req : ActionRequest} {g : Grant} {appr : Approval}
    (hl : lookupGrant st.grants req.grantId = some g)
    (hreqAppr : g.requiresApproval = true)
    (hap : req.approval = some appr)
    (hmismatch : appr.paramsDigest ≠ req.paramsDigest) :
    ∃ reason, (authorizeAction st req).1 = Decision.denied reason := by
  cases hdec : (authorizeAction st req).1 with
  | denied reason => exact ⟨reason, rfl⟩
  | allowed =>
      exfalso
      rcases parameter_hash_binding hl hreqAppr hdec with ⟨appr', hap', _, hdig, _, _⟩
      rw [hap] at hap'
      injection hap' with heq
      subst heq
      exact hmismatch hdig

/--
  Corollary (Single-Use Approval Nonce):
  Once an approval is accepted for an approval-gated grant, its nonce is
  recorded in `st'.usedNonces`, so replaying the same approval against `st'`
  is denied.
-/
theorem approval_nonce_single_use
    {st : GatewayState} {req : ActionRequest} {g : Grant} {appr : Approval}
    (hl : lookupGrant st.grants req.grantId = some g)
    (hreqAppr : g.requiresApproval = true)
    (hap : req.approval = some appr)
    (hallow : (authorizeAction st req).1 = Decision.allowed) :
    let st' := (authorizeAction st req).2
    st'.usedNonces.contains appr.nonce = true ∧
    ∀ (req₂ : ActionRequest),
      req₂.grantId = req.grantId →
      req₂.approval = some appr →
      ∃ reason, (authorizeAction st' req₂).1 = Decision.denied reason := by
  have hst : (authorizeAction st req).2.grants = st.grants ∧
             (authorizeAction st req).2.usedNonces = appr.nonce :: st.usedNonces := by
    unfold authorizeAction at hallow ⊢
    rw [hl] at hallow ⊢
    dsimp only at hallow ⊢
    by_cases h1 : req.now > g.expiresAt
    · simp [h1, denyWith] at hallow
    · simp only [h1, ↓reduceIte] at hallow ⊢
      by_cases h2 : isRevokedTransitive st g.id = true
      · simp [h2, denyWith] at hallow
      · simp only [h2] at hallow ⊢
        by_cases h3 : (!g.allowsVerb req.verb) = true
        · simp [h3, denyWith] at hallow
        · simp only [h3] at hallow ⊢
          by_cases h4 : (!g.allowsScope req.scope) = true
          · simp [h4, denyWith] at hallow
          · simp only [h4] at hallow ⊢
            by_cases h5 : (g.requiresApproval && !approvalValid st req) = true
            · simp [h5, denyWith] at hallow
            · simp only [h5] at hallow ⊢
              cases hres : st.ledger.reserve req.grantId req.cost with
              | none => simp [hres, denyWith] at hallow
              | some ledger' =>
                  simp [hreqAppr, hap]
  dsimp only
  have hmem : (authorizeAction st req).2.usedNonces.contains appr.nonce = true := by
    rw [hst.2]
    simp
  refine ⟨hmem, ?_⟩
  intro req₂ hgid₂ hap₂
  cases hdec₂ : (authorizeAction (authorizeAction st req).2 req₂).1 with
  | denied reason => exact ⟨reason, rfl⟩
  | allowed =>
      exfalso
      have hl₂ : lookupGrant (authorizeAction st req).2.grants req₂.grantId = some g := by
        rw [hst.1, hgid₂, hl]
      rcases parameter_hash_binding hl₂ hreqAppr hdec₂ with ⟨appr', hap', _, _, _, hunused⟩
      rw [hap₂] at hap'
      injection hap' with heq
      subst heq
      rw [hmem] at hunused
      cases hunused

/--
  Theorem 5 (No Self-Escalation):
  `authorizeAction` never modifies `st.grants`, never removes any element from
  `st.revoked`, never removes any used nonce, only appends to `st.receipts`,
  and strictly conserves total ledger budget.
-/
theorem no_self_escalation (st : GatewayState) (req : ActionRequest) :
    let st' := (authorizeAction st req).2
    st'.grants = st.grants ∧
    st'.revoked = st.revoked ∧
    (∀ n, n ∈ st.usedNonces → n ∈ st'.usedNonces) ∧
    (∃ r, st'.receipts = st.receipts ++ [r]) ∧
    st'.ledger.totalBudget = st.ledger.totalBudget := by
  dsimp only
  unfold authorizeAction
  cases hl : lookupGrant st.grants req.grantId with
  | none =>
      exact ⟨rfl, rfl, fun _ h => h, ⟨_, rfl⟩, rfl⟩
  | some g =>
      simp only []
      split
      · exact ⟨rfl, rfl, fun _ h => h, ⟨_, rfl⟩, rfl⟩
      · split
        · exact ⟨rfl, rfl, fun _ h => h, ⟨_, rfl⟩, rfl⟩
        · split
          · exact ⟨rfl, rfl, fun _ h => h, ⟨_, rfl⟩, rfl⟩
          · split
            · exact ⟨rfl, rfl, fun _ h => h, ⟨_, rfl⟩, rfl⟩
            · split
              · exact ⟨rfl, rfl, fun _ h => h, ⟨_, rfl⟩, rfl⟩
              · cases hres : st.ledger.reserve req.grantId req.cost with
                | none =>
                    dsimp only [denyWith]
                    exact ⟨rfl, rfl, fun _ h => h, ⟨_, rfl⟩, rfl⟩
                | some ledger' =>
                    dsimp only
                    refine ⟨rfl, rfl, ?_, ⟨_, rfl⟩, reserve_conserves_budget hres⟩
                    intro n hn
                    cases g.requiresApproval with
                    | false => exact hn
                    | true =>
                        cases req.approval with
                        | none => exact hn
                        | some appr => exact List.mem_cons_of_mem appr.nonce hn

/--
  Theorem 6 (Receipt Chain Append-Only):
  Every gateway decision strictly increases `receipts.length` by 1 and
  preserves all prior receipts as an exact prefix.
-/
theorem receipt_chain_append_only (st : GatewayState) (req : ActionRequest) :
    let st' := (authorizeAction st req).2
    st'.receipts.length = st.receipts.length + 1 ∧
    st'.receipts.take st.receipts.length = st.receipts ∧
    ∃ r, st'.receipts = st.receipts ++ [r] := by
  have ⟨_, _, _, ⟨r, hrec⟩, _⟩ := no_self_escalation st req
  dsimp only at hrec ⊢
  refine ⟨?_, ?_, ⟨r, hrec⟩⟩
  · rw [hrec]
    simp
  · rw [hrec]
    simp

end Keel
