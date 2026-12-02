/-
  Keel Formal Kernel: Core Capability and Request Types

  Defines verbs, hierarchical resource scopes with decidable containment and
  transitivity, capability grants, parameter-bound human approvals, and action
  requests. Pure Lean 4 standard library only.
-/

namespace Keel

/-- Unique identifier for a capability grant. -/
abbrev GrantId := String

/-- Monotonic logical or Unix timestamp. -/
abbrev Timestamp := Nat

/-- Cryptographic digest (e.g. SHA-256 hex) of canonicalized action parameters. -/
abbrev Digest := String

/-- Single-use cryptographic nonce binding an approval against replay. -/
abbrev Nonce := String

/-- Action verb governed by a capability grant. -/
inductive Verb where
  | read
  | write
  | exec
  | network
  | spend
  | custom (name : String)
  deriving DecidableEq, Repr

/-- Decidable prefix check on normalized path segments. -/
def listPrefix : List String → List String → Bool
  | [], _ => true
  | _ :: _, [] => false
  | x :: xs, y :: ys => (x == y) && listPrefix xs ys

theorem listPrefix_refl : ∀ (xs : List String), listPrefix xs xs = true
  | [] => rfl
  | x :: xs => by
      simp [listPrefix, listPrefix_refl xs]

theorem listPrefix_trans :
    ∀ {xs ys zs : List String},
      listPrefix xs ys = true →
      listPrefix ys zs = true →
      listPrefix xs zs = true
  | [], _, _, _, _ => rfl
  | _ :: _, [], _, hxy, _ => by simp [listPrefix] at hxy
  | _ :: _, _ :: _, [], _, hyz => by simp [listPrefix] at hyz
  | x :: xs, y :: ys, z :: zs, hxy, hyz => by
      simp [listPrefix] at hxy hyz ⊢
      rcases hxy with ⟨h1, h2⟩
      rcases hyz with ⟨h3, h4⟩
      exact ⟨h1.trans h3, listPrefix_trans h2 h4⟩

/--
  Normalized resource scope.
  - `scheme`: resource namespace (e.g. `"fs"`, `"http"`, `"mcp"`).
  - `segments`: canonical path segments with no traversal components.
  - `prefixMatch`: when `true`, matches the entire subtree under `segments`;
    when `false`, matches only the exact resource at `segments`.
-/
structure ResourceScope where
  scheme : String
  segments : List String
  prefixMatch : Bool
  deriving DecidableEq, Repr

/-- Decidable scope containment: `child` is contained within `parent`. -/
def scopeContained (child parent : ResourceScope) : Bool :=
  (child.scheme == parent.scheme) &&
    if parent.prefixMatch then
      listPrefix parent.segments child.segments
    else
      (!child.prefixMatch) && (child.segments == parent.segments)

theorem scopeContained_refl (s : ResourceScope) : scopeContained s s = true := by
  unfold scopeContained
  cases hp : s.prefixMatch
  · simp
  · simp [listPrefix_refl]

theorem scopeContained_trans {a b c : ResourceScope}
    (hab : scopeContained a b = true)
    (hbc : scopeContained b c = true) :
    scopeContained a c = true := by
  unfold scopeContained at hab hbc ⊢
  cases hc : c.prefixMatch <;> cases hb : b.prefixMatch <;>
    simp [hc, hb] at hab hbc ⊢
  · rcases hab with ⟨hs1, hap, hseg1⟩
    rcases hbc with ⟨hs2, hseg2⟩
    exact ⟨hs1.trans hs2, hap, hseg1.trans hseg2⟩
  · rcases hab with ⟨hs1, hap, hseg1⟩
    rcases hbc with ⟨hs2, hpref⟩
    refine ⟨hs1.trans hs2, ?_⟩
    rw [hseg1]
    exact hpref
  · rcases hab with ⟨hs1, hpref1⟩
    rcases hbc with ⟨hs2, hpref2⟩
    exact ⟨hs1.trans hs2, listPrefix_trans hpref2 hpref1⟩

/-- Signed capability grant bounding an agent's operational authority. -/
structure Grant where
  id : GrantId
  parentId : Option GrantId
  verbs : List Verb
  scopes : List ResourceScope
  expiresAt : Timestamp
  requiresApproval : Bool
  deriving DecidableEq, Repr

/-- Check whether `g` authorizes `v`. -/
def Grant.allowsVerb (g : Grant) (v : Verb) : Bool :=
  g.verbs.any (fun gv => gv == v)

/-- Check whether some scope in `g` contains `s`. -/
def Grant.allowsScope (g : Grant) (s : ResourceScope) : Bool :=
  g.scopes.any (fun ps => scopeContained s ps)

theorem Grant.allowsVerb_iff {g : Grant} {v : Verb} :
    g.allowsVerb v = true ↔ v ∈ g.verbs := by
  unfold Grant.allowsVerb
  rw [List.any_eq_true]
  constructor
  · rintro ⟨gv, hmem, heq⟩
    have hv : gv = v := beq_iff_eq.mp heq
    simpa [hv] using hmem
  · intro hmem
    exact ⟨v, hmem, beq_self_eq_true v⟩

theorem Grant.allowsScope_iff {g : Grant} {s : ResourceScope} :
    g.allowsScope s = true ↔ ∃ ps ∈ g.scopes, scopeContained s ps = true := by
  unfold Grant.allowsScope
  exact List.any_eq_true

/-- Human approval bound to a specific grant, parameter digest, expiry, and nonce. -/
structure Approval where
  grantId : GrantId
  paramsDigest : Digest
  expiresAt : Timestamp
  nonce : Nonce
  deriving DecidableEq, Repr

/-- Incoming action request submitted to the authorization gateway. -/
structure ActionRequest where
  grantId : GrantId
  verb : Verb
  scope : ResourceScope
  paramsDigest : Digest
  cost : Nat
  now : Timestamp
  approval : Option Approval
  deriving DecidableEq, Repr

end Keel
