/-
  Keel Formal Kernel: Axiom Audit

  Prints the exact Lean axiom dependencies of every security theorem.
  Expected output: only standard Lean axioms (`propext`, `Quot.sound`,
  optionally `Classical.choice`), with zero `sorryAx`, zero custom axioms,
  and zero `Lean.ofReduceBool` / `Lean.trustCompiler`.
-/

import Keel.Types
import Keel.Ledger
import Keel.Gateway

#print axioms Keel.scopeContained_refl
#print axioms Keel.scopeContained_trans

#print axioms Keel.reserve_conserves_budget
#print axioms Keel.commit_conserves_budget
#print axioms Keel.release_conserves_budget
#print axioms Keel.delegate_conserves_budget
#print axioms Keel.ledger_op_conserves_budget
#print axioms Keel.ledger_step_conserves_budget

#print axioms Keel.no_ambient_authority
#print axioms Keel.delegation_attenuation
#print axioms Keel.revocation_monotonicity
#print axioms Keel.parameter_hash_binding
#print axioms Keel.parameter_hash_mismatch_denied
#print axioms Keel.approval_nonce_single_use
#print axioms Keel.no_self_escalation
#print axioms Keel.receipt_chain_append_only
