/* Browser controls for user-supplied conversion-electron parameters. */
'use strict';
var dataStore;

function element(id) { return document.getElementById(id); }
function numeric(id) { return element(id).value.trim() === '' ? NaN : Number(element(id).value); }

function buildElectronControls(n) {
    var rows = [2, 4].map(function (k) {
        return '<tr><th scope="row">b<sub>' + k + '</sub></th>' + ['aa', 'ab', 'bb'].map(function (term) {
            return '<td><input id="b' + n + '-' + k + '-' + term + '" type="number" step="any" ' +
                'aria-label="Transition ' + n + ' b' + k + '(' + term + ')" placeholder="Required" onchange="recalculate()"></td>';
        }).join('') + '</tr>';
    }).join('');
    element('electron-controls-' + n).innerHTML =
        '<label for="radiation' + n + '">Observed radiation:</label>' +
        '<select id="radiation' + n + '" onchange="recalculate()"><option value="gamma">γ ray</option><option value="electron">Conversion electron</option></select>' +
        '<div id="electron-panel-' + n + '" class="electron-panel hidden">' +
        '<label for="shell' + n + '">Subshell:</label><select id="shell' + n + '" onchange="recalculate()">' +
        ['K', 'L1', 'L2', 'L3', 'M1', 'M2', 'M3', 'M4', 'M5', 'Other'].map(function (s) { return '<option>' + s + '</option>'; }).join('') + '</select>' +
        '<div><label for="type' + n + '">L<sub>' + n + 'a</sub> character:</label>' +
        '<select id="type' + n + '" onchange="recalculate()"><option value="E">Electric</option><option value="M">Magnetic</option></select></div>' +
        '<p id="multipole-label-' + n + '" class="help-block"></p>' +
        '<div id="alpha-panel-' + n + '"><p id="alpha-help-' + n + '" class="help-block">' +
        '<strong>User-input conversion coefficients</strong><br>' +
        'Enter α<sub>a</sub> and α<sub>b</sub> for the pure L<sub>a</sub> and L<sub>b</sub> multipoles in the selected subshell. ' +
        'Use subshell-specific values, not total or mixed conversion coefficients.</p>' +
        '<label for="alpha' + n + '-a">α<sub>a</sub>:</label>' +
        '<input id="alpha' + n + '-a" class="alpha-input" type="number" min="0" step="any" aria-describedby="alpha-help-' + n + '" placeholder="Required" onchange="recalculate()">' +
        '<label for="alpha' + n + '-b">α<sub>b</sub>:</label>' +
        '<input id="alpha' + n + '-b" class="alpha-input" type="number" min="0" step="any" aria-describedby="alpha-help-' + n + '" placeholder="Required" onchange="recalculate()"></div>' +
        '<table class="particle-table"><caption>User-supplied particle parameters</caption><thead><tr><th scope="col">Rank</th>' +
        '<th scope="col" id="term-' + n + '-aa">aa</th><th scope="col" id="term-' + n + '-ab">ab</th><th scope="col" id="term-' + n + '-bb">bb</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<p id="electron-delta-' + n + '" class="help-block"></p>' +
        '<p class="help-block">Use values for the same element, transition energy, and subshell. Changing the subshell or multipoles clears the entries.</p></div>';
}

function readTransition(n) {
    return {first: n === 1, initial: numeric('j' + n), final: numeric('j' + (n + 1)),
        la: Number(document.querySelector('input[name="l' + n + 'a"]:checked').value),
        lb: Number(document.querySelector('input[name="l' + n + 'b"]:checked').value),
        delta: numeric('mix' + n), radiation: element('radiation' + n).value,
        shell: element('shell' + n).value, type: element('type' + n).value,
        alphaA: numeric('alpha' + n + '-a'), alphaB: numeric('alpha' + n + '-b'),
        b: {2: ['aa', 'ab', 'bb'].map(function (term) { return numeric('b' + n + '-2-' + term); }),
            4: ['aa', 'ab', 'bb'].map(function (term) { return numeric('b' + n + '-4-' + term); })}};
}

function updateTransitionControls(n, t) {
    var pure = t.la === t.lb;
    if (pure) { element('mix' + n).value = 0; element('delta' + n + '-slider').value = 0; t.delta = 0; }
    element('mix' + n).disabled = pure;
    element('delta' + n + '-slider').disabled = pure;
    element('electron-panel-' + n).classList.toggle('hidden', t.radiation !== 'electron');
    element('alpha-panel-' + n).classList.toggle('hidden', pure);
    var typeB = (t.la + t.lb) % 2 === 0 ? t.type : (t.type === 'E' ? 'M' : 'E');
    var a = t.type + t.la, b = typeB + t.lb;
    element('multipole-label-' + n).textContent = pure ? 'Pure ' + a : a + ' + ' + b + ' (same transition parity)';
    ['aa', 'ab', 'bb'].forEach(function (term, i) {
        element('term-' + n + '-' + term).textContent = [a + ',' + a, a + ',' + b, b + ',' + b][i];
    });
    var signature = [t.la, t.lb, t.type, t.shell].join(',');
    if (dataStore.signatures[n] && dataStore.signatures[n] !== signature) {
        element('electron-panel-' + n).querySelectorAll('input').forEach(function (input) { input.value = ''; });
        t.alphaA = t.alphaB = NaN;
        t.b = {2: [NaN, NaN, NaN], 4: [NaN, NaN, NaN]};
    }
    dataStore.signatures[n] = signature;
    [2, 4].forEach(function (k) {
        ElectronCorrelation.requiredTerms(t, k).forEach(function (needed, i) {
            var input = element('b' + n + '-' + k + '-' + ['aa', 'ab', 'bb'][i]);
            input.disabled = !needed;
            input.placeholder = needed ? 'Required' : '—';
        });
    });
    var delta = ElectronCorrelation.electronDelta(t, t.delta);
    element('electron-delta-' + n).textContent = pure ? 'Pure multipole: α is not needed for normalized W(θ).' :
        'δₑ = δγ √(αᵦ / αₐ)' + (Number.isFinite(delta) && t.alphaA > 0 && t.alphaB > 0 ? ' = ' + delta.toPrecision(6) : ' — enter both α values.');
}

function clearResults(message) {
    dataStore.valid = false;
    element('a2').value = element('a4').value = '';
    element('graph_div').classList.add('hidden');
    element('export-csv').disabled = true;
    element('calculation-status').textContent = message;
    element('calculation-status').classList.add('text-danger');
    element('physical-warning').classList.add('hidden');
    clearAuxiliaryPlots();
}

function clearAuxiliaryPlots() {
    ['a2Plot', 'a4Plot', 'aParametricPlot'].forEach(function (id) {
        // Plotly 1.5 predates the public purge API; retain upstream compatibility.
        if (typeof Plotly.purge === 'function') Plotly.purge(id);
        element(id).innerHTML = '';
    });
}

function recalculate() {
    try {
        var transitions = [readTransition(1), readTransition(2)];
        transitions.forEach(function (t, i) { updateTransitionControls(i + 1, t); });
        var mode = transitions.map(function (t) { return t.radiation === 'electron' ? 'e⁻(' + t.shell + ')' : 'γ'; }).join('–');
        element('cascade-title').textContent = mode + ' angular correlation';
        var maxRank = Math.min(2 * transitions[0].final,
            2 * Math.max(transitions[0].la, transitions[0].lb), 2 * Math.max(transitions[1].la, transitions[1].lb));
        element('rank-warning').classList.toggle('hidden', maxRank <= 4);
        transitions.forEach(function (t, i) {
            try { ElectronCorrelation.validate(t); }
            catch (error) { throw new Error('Transition ' + (i + 1) + ': ' + error.message); }
        });
        var result = ElectronCorrelation.coefficients(transitions[0], transitions[1]);
        var min = numeric('minMix'), max = numeric('maxMix'), steps = numeric('mixingSamples');
        var grid = ElectronCorrelation.grid(transitions[0], transitions[1], min, max, steps);
        if (![result.a2, result.a4].every(Number.isFinite) || [grid.a2, grid.a4].some(function (matrix) {
            return matrix.some(function (row) { return row.some(function (v) { return !Number.isFinite(v); }); });
        })) throw new Error('These input magnitudes exceed the numerical range.');
        Object.assign(dataStore, grid, {minMix: min, maxMix: max, steps: steps, y: grid.x,
            transitions: transitions, valid: true, coefficients: result});
        dataStore.mixingRatioLabels = grid.x.map(function (d) { return 'δγ: ' + d.toPrecision(6); });
        dataStore.fixedB = {2: ElectronCorrelation.factor(transitions[0], 2, 0), 4: ElectronCorrelation.factor(transitions[0], 4, 0)};
        dataStore.fixedA = {2: ElectronCorrelation.factor(transitions[1], 2, 0), 4: ElectronCorrelation.factor(transitions[1], 4, 0)};
        element('a2').value = result.a2;
        element('a4').value = result.a4;
        element('calculation-status').textContent = 'J₁ = ' + transitions[0].initial + ' → J₂ = ' + transitions[0].final +
            ' → J₃ = ' + transitions[1].final + '   ·   a₂ = ' + result.a2.toPrecision(7) + '   ·   a₄ = ' + result.a4.toPrecision(7);
        element('calculation-status').classList.remove('text-danger');
        element('export-csv').disabled = false;
        element('graph_div').classList.remove('hidden');
        plot();
        var negative = Array.from({length: 1001}, function (_, i) {
            return ElectronCorrelation.correlation(-1 + i / 500, result.a2, result.a4);
        }).some(function (w) { return w < -1e-10; });
        element('physical-warning').classList.toggle('hidden', !negative);
        renderAuxiliaryPlots();
    } catch (error) { clearResults(error.message); }
}

function renderAuxiliaryPlots() {
    clearAuxiliaryPlots();
    var firstPure = dataStore.transitions[0].la === dataStore.transitions[0].lb;
    var secondPure = dataStore.transitions[1].la === dataStore.transitions[1].lb;
    if (firstPure && secondPure) return;
    if (firstPure || secondPure) {
        plot_a(2, firstPure, secondPure);
        plot_a(4, firstPure, secondPure);
        plot_parametric_a();
    } else { plot2D(2); plot2D(4); }
}

function exportCorrelation() {
    if (!dataStore.valid) return;
    var result = dataStore.coefficients;
    var lines = ['# Angular correlation: user-supplied conversion-electron parameters',
        '# Model: a0=1; ranks 2 and 4 only; ideal point detectors',
        '# ' + JSON.stringify(dataStore.transitions), '# a2=' + result.a2 + ', a4=' + result.a4,
        'theta_deg,cos_theta,W'];
    for (var theta = 0; theta <= 180; theta++) {
        var x = Math.cos(theta * Math.PI / 180);
        lines.push([theta, x, ElectronCorrelation.correlation(x, result.a2, result.a4)].join(','));
    }
    var url = URL.createObjectURL(new Blob([lines.join('\n') + '\n'], {type: 'text/csv;charset=utf-8'}));
    var link = document.createElement('a');
    link.href = url;
    link.download = 'angular-correlation.csv';
    link.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function initializeCalculator() {
    dataStore = {cache: {factorial: []}, signatures: {}};
    buildElectronControls(1);
    buildElectronControls(2);
    evenA();
    recalculate_L(1);
    recalculate_L(2);
    plot(true);
    recalculate();
    var resizeTimer;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            if (dataStore.valid) { plot(); renderAuxiliaryPlots(); }
        }, 150);
    });
}
