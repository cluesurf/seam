/-
  Seam Formal Kernel: Axiom Audit

  Prints the exact Lean axiom dependencies of every security theorem.
  Expected output: only standard Lean axioms (`propext`, `Quot.sound`,
  optionally `Classical.choice`), with zero `sorryAx`, zero custom axioms,
  and zero `Lean.ofReduceBool` / `Lean.trustCompiler`.
-/

import Seam.Types
import Seam.Ledger
import Seam.Gateway

#print axioms Seam.scopeContained_refl
#print axioms Seam.scopeContained_trans

#print axioms Seam.reserve_conserves_budget
#print axioms Seam.commit_conserves_budget
#print axioms Seam.release_conserves_budget
#print axioms Seam.delegate_conserves_budget
#print axioms Seam.ledger_op_conserves_budget
#print axioms Seam.ledger_step_conserves_budget

#print axioms Seam.no_ambient_authority
#print axioms Seam.delegation_attenuation
#print axioms Seam.revocation_monotonicity
#print axioms Seam.parameter_hash_binding
#print axioms Seam.parameter_hash_mismatch_denied
#print axioms Seam.approval_nonce_single_use
#print axioms Seam.no_self_escalation
#print axioms Seam.receipt_chain_append_only
