/* Conversion-electron extension. F follows the original GRIFFIN convention.
 * Reference: M. J. Martin (2016), Guidelines for Evaluators, Appendix 2, §2.
 * Inputs are shell-specific b_k(aa), b_k(ab), b_k(bb), not conversion coefficients.
 */
var ElectronCorrelation = (function () {
    'use strict';
    var cache = new Map();

    function angularFactors(t, k) {
        var key = [t.initial, t.final, t.first, t.la, t.lb, k].join(',');
        if (!cache.has(key)) {
            var outer = t.first ? t.initial : t.final;
            var middle = t.first ? t.final : t.initial;
            cache.set(key, [F(k, outer, t.la, t.la, middle),
                F(k, outer, t.la, t.lb, middle), F(k, outer, t.lb, t.lb, middle)]);
        }
        return cache.get(key);
    }

    function requiredTerms(t, k) {
        return angularFactors(t, k).map(function (f, i) {
            return Math.abs(f) > 1e-12 && (t.la !== t.lb || i === 0);
        });
    }

    function validate(t) {
        if (!Number.isFinite(t.delta)) throw new Error('Enter a finite gamma mixing ratio.');
        if (t.radiation !== 'electron') return;
        if (t.la !== t.lb && (![t.alphaA, t.alphaB].every(function (x) {
            return Number.isFinite(x) && x > 0;
        }))) throw new Error('Enter positive subshell conversion coefficients αₐ and αᵦ for the mixed electron transition.');
        [2, 4].forEach(function (k) {
            requiredTerms(t, k).forEach(function (needed, i) {
                if (needed && (!t.b || !t.b[k] || !Number.isFinite(t.b[k][i]))) {
                    throw new Error('Enter b' + k + '(' + ['aa', 'ab', 'bb'][i] + ') for the electron transition.');
                }
            });
        });
    }

    function electronDelta(t, delta) {
        if (t.la === t.lb) return 0;
        if (t.radiation !== 'electron' || delta === 0) return delta;
        // Logs avoid overflow in alphaB / alphaA for valid finite coefficients.
        return Math.sign(delta) * Math.exp(Math.log(Math.abs(delta)) +
            (Math.log(t.alphaB) - Math.log(t.alphaA)) / 2);
    }

    function factor(t, k, gammaDelta) {
        var f = angularFactors(t, k);
        var d = electronDelta(t, gammaDelta === undefined ? t.delta : gammaDelta);
        var required = requiredTerms(t, k);
        var b = t.radiation === 'electron' ? t.b[k] : [1, 1, 1];
        var terms = f.map(function (v, i) { return required[i] ? v * b[i] : 0; });
        var phase = t.first ? Math.pow(-1, t.la + t.lb) : 1;
        // Normalize amplitudes before squaring, including the pure-b limit.
        var u, v;
        if (Math.abs(d) <= 1) {
            u = 1 / Math.sqrt(1 + d * d);
            v = d * u;
        } else {
            v = Math.sign(d) / Math.sqrt(1 + 1 / d / d);
            u = v / d;
        }
        return u * u * terms[0] + 2 * phase * u * v * terms[1] + v * v * terms[2];
    }

    function coefficients(first, second) {
        validate(first);
        validate(second);
        return {a2: factor(first, 2) * factor(second, 2),
            a4: factor(first, 4) * factor(second, 4)};
    }

    function correlation(x, a2, a4) {
        return 1 + a2 * (3 * x * x - 1) / 2 + a4 * (35 * Math.pow(x, 4) - 30 * x * x + 3) / 8;
    }

    function grid(first, second, min, max, steps) {
        if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max ||
            !Number.isFinite(max - min)) throw new Error('Minimum mixing must be less than maximum mixing, with a finite span.');
        if (!Number.isInteger(steps) || steps < 10 || steps > 400) {
            throw new Error('Mixing samples must be an integer from 10 to 400.');
        }
        validate(first);
        validate(second);
        var x = Array.from({length: steps + 1}, function (_, i) { return min + (max - min) * (i / steps); });
        var result = {x: x};
        [2, 4].forEach(function (k) {
            var b = x.map(function (d) { return factor(first, k, d); });
            var a = x.map(function (d) { return factor(second, k, d); });
            result['a' + k] = a.map(function (value) { return b.map(function (other) { return value * other; }); });
        });
        return result;
    }

    return {angularFactors: angularFactors, requiredTerms: requiredTerms, validate: validate,
        electronDelta: electronDelta, factor: factor, coefficients: coefficients, correlation: correlation, grid: grid};
}());
