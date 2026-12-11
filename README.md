# Angular Correlation Calculator — Conversion Electrons

A static, offline-capable extension of the [GRIFFIN AngularCorrelationUtility](https://github.com/GRIFFINCollaboration/AngularCorrelationUtility), retaining its Bootstrap layout, blue/orange styling, Dygraphs correlation plot, and Plotly mixing-ratio plots.

Supports **γ–γ, γ–e⁻, e⁻–γ, and e⁻–e⁻** cascades. Particle parameters are **entered by the user**; the app does not estimate them or include an atomic database.

## Run

Open `index.html` in a browser. No installation, build step, or network connection is required. Alternatively, from this directory:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit http://127.0.0.1:8000. All calculations and plotting run locally. External links in the references are optional.

## Use

1. Choose even or odd mass and the three spins, in cascade order **J₁ → J₂ → J₃**.
2. Select each transition's two multipole orders, Lₐ and Lᵦ. For a **pure transition, choose the same order twice**; its mixing ratio is then fixed to zero.
3. Choose **γ ray** or **Conversion electron** independently for each transition.
4. For each electron, select its subshell and the electric/magnetic character of Lₐ. The character of Lᵦ follows from the requirement that both multipoles connect the same nuclear parities. Enter your dimensionless **b₂ and b₄ particle parameters**. The columns correspond to the aa, ab (interference), and bb terms. Disabled cells have vanishing angular-momentum factors and are not required. Zero and negative particle parameters are accepted.
5. For a **mixed electron transition**, enter positive, pure-component subshell conversion coefficients **αₐ and αᵦ**. Use the same element, transition energy, subshell, and multipoles as the b parameters. Do not substitute the total or mixed ICC. Enter the signed **gamma** mixing ratio δγ = amplitude(Lᵦ)/amplitude(Lₐ); the calculator converts it to δₑ.
6. Results update when controls change. **Recalculate** also applies all current entries. Set scan limits and 10–400 mixing intervals for the lower plots. One mixed transition gives two one-dimensional scans and an a₂–a₄ parametric plot; two mixed transitions give two contour plots. Scan axes always use δγ.
7. **Download W(θ) CSV** exports angles from 0° to 180° at 1° intervals, the correlation, and commented metadata containing all calculation inputs. Import with `#` as the comment prefix if your analysis tool requires it.

Changing a subshell, multipole order, or electric/magnetic character clears that transition's electron entries to avoid reusing parameters for a different transition. Merely changing the spin or mixing ratio does not clear them. Required missing or nonfinite inputs clear the result and disable export. For mixed transitions, parameters needed by the full scan are required even at δγ = 0.

## Physics and conventions

The displayed expansion is

```text
W(θ) = 1 + a₂ P₂(cos θ) + a₄ P₄(cos θ)
aₖ = Bₖ(transition 1) Aₖ(transition 2)
δₑ = δγ sqrt(αᵦ / αₐ)

Aₖ(e) = [bₖ(aa) Fₖ(aa) + 2δₑ bₖ(ab) Fₖ(ab)
          + δₑ² bₖ(bb) Fₖ(bb)] / (1 + δₑ²)
```

For the first transition, Bₖ uses the original GRIFFIN spin ordering and multiplies the interference term by `(-1)^(Lₐ+Lᵦ)`. Gamma transitions use b = 1 and δγ. A pure converted transition simply multiplies its gamma angular factor by the appropriate bₖ; a pure e⁻–e⁻ cascade therefore acquires one particle-parameter factor from each transition. ICCs cancel for a normalized pure transition and are not needed.

The conversion prescription follows [M. J. Martin, *Guidelines for Evaluators* (September 2016), Appendix 2, §2, Eq. (8), printed p. 57](https://www-nds.iaea.org/nsdd/GuidelinesforEvaluators_September2016.pdf#page=61). See also [Rose, Biedenharn and Arfken, *Internal Conversion Angular Correlations*, Phys. Rev. **85**, 5 (1952)](https://doi.org/10.1103/PhysRev.85.5).

The app retains the reference program's **rank-2/rank-4 expansion**. A visible notice identifies cascades where higher ranks can contribute. It assumes an unpolarized ensemble and ideal directional detection of two successive transitions. E0 conversion, penetration corrections, finite detector acceptance, unresolved-shell combinations, and intermediate-state perturbations are not implemented. Supplied b values are not checked against atomic tables. A negative sampled W(θ) produces a notice, not a claim that the supplied atomic inputs are valid or invalid.

## Verification

With Node.js 18 or newer:

```sh
node --test tests/physics.test.cjs
```

Tests cover known pure-gamma coefficients, the upstream gamma mixing convention, pure and mixed electrons in both positions, electron–electron correlations, ICC rescaling, zero/missing particle parameters, forbidden angular ranks, scan indexing and endpoints, input limits, large mixing ratios, and normalization. Open `tests/tests.html` for the retained QUnit A/B tabulation checks.

Useful analytic checks:

| Pure cascade | a₂ | a₄ |
| --- | ---: | ---: |
| 4 → 2 → 0, E2–E2 | 5/49 | 4/441 |
| 0 → 2 → 0, E2–E2 | 5/14 | 8/7 |
| 0 → 1 → 0, dipole–dipole | 1/2 | 0 |

For a purely mathematical smoke test, replacing one E2 gamma in the 4 → 2 → 0 cascade with an electron and entering b₂ = 1.3, b₄ = 0.8 gives a₂ ≈ 0.1326530612 and a₄ ≈ 0.0072562358. These inputs are **synthetic test values**, not recommended values for any nucleus.

## Source and attribution

Based on upstream commit `66c26924ed5478d23157fe60308973ab8d1b8601` (branch `gh-pages`). Original copyright and [MIT license](LICENSE) are preserved. The footer distinguishes the original utility's DOI from this extension; that DOI does not identify this version.

`js/angular_corr.js` retains the upstream angular-momentum convention and plotting helpers. The slow six-loop Wigner 6-j calculation is replaced by Racah's finite sum. `js/conversion.js` contains the electron calculation and scan functions; `js/conversion-ui.js` handles parameter entry, validation, and export. The original Bootstrap stylesheet is vendored so the app can run offline. The lower-plot slicing now evaluates the pure transition directly, including scan ranges that omit zero.
