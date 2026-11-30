import Lean
namespace Httpc.Conjugate

def trace {S A O : Type} (step : S → A → O × S) (s : S) : List A → List O × S
  | [] => ([], s)
  | a :: as =>
    let (o, t) := step s a
    let (os, u) := trace step t as
    (o :: os, u)

theorem trace_conjugacy {S Q A O : Type} (π : S → Q)
    (step : S → A → O × S) (reduced : Q → A → O × Q)
    (h : ∀ s a, reduced (π s) a = ((step s a).1, π (step s a).2))
    (s : S) (as : List A) :
    trace reduced (π s) as = ((trace step s as).1, π (trace step s as).2) := by
  induction as generalizing s with
  | nil => rfl
  | cons a as ih =>
    simp only [trace]
    rw [h s a]
    simp only
    rw [ih (step s a).2]

theorem future_equivalence {S Q A O : Type} (π : S → Q)
    (step : S → A → O × S) (reduced : Q → A → O × Q)
    (h : ∀ s a, reduced (π s) a = ((step s a).1, π (step s a).2))
    (s t : S) (eq : π s = π t) (as : List A) :
    (trace step s as).1 = (trace step t as).1 := by
  have hs := congrArg Prod.fst (trace_conjugacy π step reduced h s as)
  have ht := congrArg Prod.fst (trace_conjugacy π step reduced h t as)
  rw [eq] at hs
  exact hs.symm.trans ht

def compose {S : Type} (f g : S → S × Nat) (s : S) : S × Nat :=
  let (t, a) := f s
  let (u, b) := g t
  (u, a + b)

theorem compose_assoc {S : Type} (f g h : S → S × Nat) :
    compose (compose f g) h = compose f (compose g h) := by
  funext s
  simp [compose, Nat.add_assoc]

def repeatStep {S : Type} (f : S → S × Nat) : Nat → S → S × Nat
  | 0, s => (s, 0)
  | n+1, s => compose f (repeatStep f n) s

theorem repeat_add {S : Type} (f : S → S × Nat) (m n : Nat) :
    repeatStep f (m+n) = compose (repeatStep f m) (repeatStep f n) := by
  induction m with
  | zero =>
    funext s
    simp [repeatStep, compose]
  | succ m ih =>
    rw [Nat.succ_add]
    change compose f (repeatStep f (m+n)) = compose (compose f (repeatStep f m)) (repeatStep f n)
    rw [ih, compose_assoc]

#print axioms trace_conjugacy
#print axioms future_equivalence
#print axioms compose_assoc
#print axioms repeat_add
end Httpc.Conjugate
