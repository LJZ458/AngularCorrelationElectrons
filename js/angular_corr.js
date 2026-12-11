//////////////////
//plotting
//////////////////
function plot(setup){
    var graph = document.getElementById("graph_div"),
        width = 1000,
        x1 = -1,
        x2 = 1,
        a2 = parseFloat(document.getElementById("a2").value),
        a4 = parseFloat(document.getElementById("a4").value),
        xs = 1.0 * (x2 - x1) / width,
        data = [],
        plotWidth = document.getElementById('plotCol').offsetWidth,
        plotHeight = Math.max(300, Math.min(650, plotWidth*3/4)),
        i, j, x, y, row;

    //generate data to plot
    for(i = 0; i <= width; i++) {
        x = x1 + i * xs;
        y = 1 + a2 / 2 * (3 * x * x - 1) + a4 / 8 * (35 * x * x * x * x - 30 * x * x + 3);
        row = [x];
        if(y.length > 0) {
            for(j = 0; j < y.length; j++) {
                row.push(y[j]);
            }
        } else {
            row.push(y);
        }
        data.push(row);
    }

    //dygraphs fixes div size on paint, remove to allow resize
    document.getElementById('graph_div').setAttribute('style', '');

    //first time setup the dygraphs
    if(setup === true){
        dataStore.plot = new Dygraph(graph, [[0,0],[0,0]],
            {
                xlabel: "cos &#952",
                ylabel: "W(&#952)",
                labels: ['Cos','W'],
                color: "red",
                strokeWidth: 3.0,
                valueRange: null,
                width: plotWidth,
                height: plotHeight
            }
        );
    } else {
        dataStore.plot.resize(plotWidth, plotHeight);
        dataStore.plot.updateOptions({file: data, valueRange: null});
    }
};

function plot2D(n){
    //regenerate the plot for a2 (n=2) or a4 (n=4)
    var data = [
            {
                x: dataStore.x,
                y: dataStore.y,
                z: (n==2) ? dataStore.a2 : dataStore.a4,
                type: 'contour',
                name: (n==2) ? 'a2': 'a4', 
                hoverinfo:"x+y+z",
                colorscale: 'Viridis',
                zaxis: {
                	autorange: true
                }
            }
        ],
        dim = document.getElementById('a'+n+'Wrap').offsetWidth,
        layout = {
            title: (n==2) ? 'a2' : 'a4',
            xaxis:{
                title: 'δγ₁ = L₁b / L₁a'
            },
            yaxis:{
                title: 'δγ₂ = L₂b / L₂a'
            },
            autosize: false,
            width: dim,
            height: dim
        }

    Plotly.newPlot('a'+n+'Plot', data, layout);
}

function plot_a(n, missingL1, missingL2){
    //regenerate the 1D plot for at (n==2) or a4 (n==4)
    //leave the appropriate mixing ratio unconstrained depending on who's not missing (should never be both missing)

    var data,
        dim = document.getElementById('a'+n+'Wrap').offsetWidth,
        layout = {
            autosize: false,
            width: dim,
            height: dim,
            xaxis:{
                title: missingL1 ? 'δγ₂ = L₂b / L₂a' : 'δγ₁ = L₁b / L₁a'
            },
            yaxis:{
                title: (n==2) ? 'a2' : 'a4'
            },
        }, i, zero;
    
    data = dataStore.x.map(function(delta){
        return missingL1
            ? dataStore.fixedB[n] * ElectronCorrelation.factor(dataStore.transitions[1], n, delta)
            : ElectronCorrelation.factor(dataStore.transitions[0], n, delta) * dataStore.fixedA[n];
    });

    //keep data around for the parametric plot
    if(n==2)
        dataStore.a2parametric = JSON.parse(JSON.stringify(data));
    else if (n==4)
        dataStore.a4parametric = JSON.parse(JSON.stringify(data));

    //construct the plotly data object
    data = [
        {
            x: dataStore.x,
            y: data,
            name: (n==2) ? 'a2': 'a4',
            mode: 'markers',
            type: 'scatter'
        }
    ]
    
    Plotly.newPlot('a'+n+'Plot', data, layout);    
}

function plot_parametric_a(){
    var dim = document.getElementById('a_parametric_Wrap').offsetWidth,
        layout = {
            autosize: false,
            width: dim,
            height: dim,
            xaxis:{
                title: 'a2'
            },
            yaxis:{
                title: 'a4'
            },
            hovermode:'closest'
        },
        data = [
            {
                x: dataStore.a2parametric,
                y: dataStore.a4parametric,
                text: dataStore.mixingRatioLabels,
                mode: 'markers',
                type: 'scatter',
            }
        ]

        Plotly.newPlot('aParametricPlot', data, layout); 
}

/////////////////////////////////
//recalculation functions
//////////////////////////////////

function recalculate_L(transition){
    // transition == 1 -> first transition; 2 -> second transition.

    var jOrig = parseFloat(document.getElementById("j" + transition).value),
        jFinal = parseFloat(document.getElementById("j" + (transition+1)).value),
        lMin, lMax, lA, lB, i, j,
        radio, label, chosenMomenta,
        momenta = ['l'+transition+'a', 'l'+transition+'b'],
        momenta_options = [document.getElementById('l'+transition+'a_value'), document.getElementById('l'+transition+'b_value')];

    lMin = Math.abs(jFinal-jOrig);
    lMax = Math.abs(jFinal+jOrig);
    if (lMin==0){
        lMin = 1;
    }
    lA = lMin;
    lB = lA+1;
    if (lMin==lMax){
        lB = lA;
    }
    chosenMomenta = [lA, lB];

    for(j=0; j<momenta.length; j++){
        momenta_options[j].innerHTML = '';

        label = document.createElement('label');
        label.innerHTML = "L<sub>" + momenta[j].slice(1) + "</sub>";
        momenta_options[j].appendChild(label);

        for (i = lMin; i<=lMax; i++){
            radio = document.createElement('input');
            radio.setAttribute('type', 'radio');
            radio.setAttribute('name', momenta[j]);
            radio.setAttribute('value', i);
            radio.setAttribute('id', momenta[j] + '_' + i);
            radio.onchange = recalculate;
            if(i == chosenMomenta[j])
                radio.setAttribute('checked', true);
            momenta_options[j].appendChild(radio);

            label = document.createElement('label');
            label.setAttribute('for', momenta[j] + '_' + i);
            label.innerHTML = i;
            momenta_options[j].appendChild(label);
        }
    } 
};

function check_jvalues(){
        
    var j1 = parseFloat(document.getElementById("j1").value),
        j2 = parseFloat(document.getElementById("j2").value),
        j3 = parseFloat(document.getElementById("j3").value);

    document.getElementById("error1").innerHTML = "";

    if (j2==0 && (j1==0 || j3==0)){
        j2 = 1;
        document.getElementById("j2").value = 1;
        alert("No 0 to 0 transitions allowed. Setting J2 to 1");
    }
};

//////////////////
// Physics
//////////////////

function calculate_a2(j1, j2, j3, l1a, l1b, l2a, l2b, delta1, delta2){
    return B(2,j2,j1,l1a,l1b,delta1)*A(2,j3,j2,l2a,l2b,delta2);
};

function calculate_a4(j1, j2, j3, l1a, l1b, l2a, l2b, delta1, delta2){
    return B(4,j2,j1,l1a,l1b,delta1)*A(4,j3,j2,l2a,l2b,delta2);
};

function ClebschGordan(j1, m1, j2, m2, j, m){
    var term, cg, term1, sum, k

    // Conditions check
    if( 2*j1 != Math.floor(2*j1) || 
        2*j2 !=   Math.floor(2*j2) || 
        2*j !=   Math.floor(2*j) || 
        2*m1 !=   Math.floor(2*m1) || 
        2*m2 !=   Math.floor(2*m2) || 
        2*m !=   Math.floor(2*m) ){

        //G4cout << "All arguments must be integers or half-integers." << G4endl;
        return 0;
    }

    if(m1 + m2 != m){
        //G4cout << "m1 + m2 must equal m." << G4endl;
        return 0;
    }

    if( j1 - m1 != Math.floor ( j1 - m1 ) ){
        //G4cout << "2*j1 and 2*m1 must have the same parity" << G4endl;
        return 0;
    }

    if( j2 - m2 != Math.floor ( j2 - m2 ) ){
        //G4cout << "2*j2 and 2*m2 must have the same parity" << G4endl;
        return 0;
    }

    if( j - m != Math.floor ( j - m ) ){
        //G4cout << "2*j and 2*m must have the same parity" << G4endl;
        return 0;
    }

    if(j > j1 + j2 || j < Math.abs(j1 - j2)){
        //G4cout << "j is out of bounds." << G4endl;
        return 0;
    }

    if(Math.abs(m1) > j1){
        //G4cout << "m1 is out of bounds." << G4endl;
        return 0;
    }

    if(Math.abs(m2) > j2){
        //G4cout << "m2 is out of bounds." << G4endl;
        return 0;
    }

    if(Math.abs(m) > j){
        //warning('m is out of bounds." << G4endl;
        return 0 ;
    }

    term1 = Math.pow((((2*j+1)/Factorial(j1+j2+j+1))*Factorial(j2+j-j1)*Factorial(j+j1-j2)*Factorial(j1+j2-j)*Factorial(j1+m1)*Factorial(j1-m1)*Factorial(j2+m2)*Factorial(j2-m2)*Factorial(j+m)*Factorial(j-m)),(0.5));
    sum = 0;
    
    for(k = 0 ; k <= 99 ; k++ ){
        if( (j1+j2-j-k < 0) || (j1-m1-k < 0) || (j2+m2-k < 0) )
            //no further terms will contribute to sum, exit loop
            break
        else if( (j-j1-m2+k < 0) || (j-j2+m1+k < 0)  )
            //jump ahead to next term that will contribute
            k = Math.max(-Math.min(j-j1-m2, j-j2+m1) - 1, k);
        else{
            term = Factorial(j1+j2-j-k)*Factorial(j-j1-m2+k)*Factorial(j-j2+m1+k)*Factorial(j1-m1-k)*Factorial(j2+m2-k)*Factorial(k);
            if((k%2) == 1){
                term = -1*term;
            }
            sum = sum + 1.0/term;
        }
    }
    
    cg = term1*sum;
    return cg;
    // Reference: An Effective Algorithm for Calculation of the C.G.
    // Coefficients Liang Zuo, et. al.
    // J. Appl. Cryst. (1993). 26, 302-304
};

function Wigner3j(j1, j2, j3, m1, m2, m3){
    var out;
    // Conditions check
    // if( 2*j1 != Math.floor(2*j1) || 
    //     2*j2 != Math.floor(2*j2) || 
    //     2*j3 != Math.floor(2*j3) || 
    //     2*m1 != Math.floor(2*m1) || 
    //     2*m2 != Math.floor(2*m2) || 
    //     2*m3 != Math.floor(2*m3) ){
    //     // G4cout << "All arguments must be integers or half-integers." << G4endl;
    //     return 0;
    // }

    if(m1 + m2 + m3 != 0){
        //G4cout << "m1 + m2 + m3 must equal zero." << G4endl;
        return 0;
    }

    if( j1 + j2 + j3 !=   Math.floor(j1 + j2 + j3) ){
        //G4cout << "2*j1 and 2*m1 must have the same parity" << G4endl;
        return 0;
    }

    if(j3 > j1 + j2 || j3 < Math.abs(j1 - j2)){
        //G4cout << "j3 is out of bounds." << G4endl;
        return 0;
    }

    if(Math.abs(m1) > j1){
        //G4cout << "m1 is out of bounds." << G4endl;
        return 0;
    }

    if(Math.abs(m2) > j2){
        //G4cout << "m2 is out of bounds." << G4endl;
        return 0;
    }

    if(Math.abs(m3) > j3){
        return 0;
    }

    out = (Math.pow((-1),(j1-j2-m3)))/(Math.pow((2*j3+1),(1.0/2.0)))*ClebschGordan(j1,m1,j2,m2,j3,-1*m3);
    return out;
};

// Racah's finite sum avoids the original six nested magnetic-substate loops.
function Wigner6j(a, b, c, d, e, f){
    function triangle(x, y, z){
        if(x+y<z || x+z<y || y+z<x || !Number.isInteger(x+y+z)) return 0;
        return Math.sqrt(Factorial(x+y-z)*Factorial(x-y+z)*Factorial(-x+y+z)/Factorial(x+y+z+1));
    }
    var prefactor = triangle(a,b,c)*triangle(a,e,f)*triangle(d,b,f)*triangle(d,e,c);
    if(!prefactor) return 0;
    var lower = [a+b+c, a+e+f, d+b+f, d+e+c];
    var upper = [a+b+d+e, a+c+d+f, b+c+e+f];
    var sum = 0;
    for(var z=Math.max.apply(null,lower); z<=Math.min.apply(null,upper); z++){
        var denominator = 1;
        lower.forEach(function(v){ denominator *= Factorial(z-v); });
        upper.forEach(function(v){ denominator *= Factorial(v-z); });
        sum += Math.pow(-1,z)*Factorial(z+1)/denominator;
    }
    return prefactor*sum;
};

function RacahW(a, b, c, d, e, f){
    return Math.pow((-1),(a+b+d+c))*Wigner6j(a,b,e,d,c,f);
};

function F(k, jf, L1, L2, ji){
    var W;
    var CG = ClebschGordan(L1,1,L2,-1,k,0);

    if(CG == 0){
        return 0;
    }
    W = RacahW(ji,ji,L1,L2,k,jf);
    if(W == 0){
        return 0;
    }
    return Math.pow((-1),(jf-ji-1))*(Math.pow((2*L1+1)*(2*L2+1)*(2*ji+1),(1.0/2.0)))*CG*W;
    // Reference: Tables of coefficients for angular distribution of gamma rays from aligned nuclei
    // T. Yamazaki. Nuclear Data A, 3(1):1?23, 1967.
};

function A(k, ji, jf, L1, L2, delta){
    var f1 = F(k,ji,L1,L1,jf),
        f2 = F(k,ji,L1,L2,jf),
        f3 = F(k,ji,L2,L2,jf);

    tabulateA(k, f1,f2,f3);

    return (1/(1+Math.pow(delta,2)))*(f1+2*delta*f2+delta*delta*f3);
};

function tabulateA(k, f1, f2, f3){
    //given precomputed values of F, reconstruct the table of A values for the currently selected momenta, across a range of mixing ratios.
    var i, delta,
        min = dataStore.minMix,
        max = dataStore.maxMix;

    if(k==2)
        dataStore.A2 = [];
    else if(k==4)
        dataStore.A4 = []
    for(i=0; i<=dataStore.steps; i++){
        delta = min + (max-min)*i/dataStore.steps;
        if(k==2)
            dataStore.A2.push( (1/(1+Math.pow(delta,2)))*(f1+2*delta*f2+delta*delta*f3) );
        else if(k==4)
            dataStore.A4.push( (1/(1+Math.pow(delta,2)))*(f1+2*delta*f2+delta*delta*f3) );
    }
}

function B(k, ji, jf, L1, L2, delta){
    var f1 = F(k,jf,L1,L1,ji),
        f2 = F(k,jf,L1,L2,ji),
        f3 = F(k,jf,L2,L2,ji)

    tabulateB(k, f1,f2,f3,L1,L2);

    return (1/(1+Math.pow(delta,2)))*(f1+(Math.pow((-1),((L1+L2))))*2*delta*f2+delta*delta*f3);
};

function tabulateB(k, f1, f2, f3, L1, L2){
    //given precomputed values of F, reconstruct the table of B values for the currently selected momenta, across a range of mixing ratios.
    var i, delta,
        min = dataStore.minMix,
        max = dataStore.maxMix;

    if(k==2)
        dataStore.B2 = [];
    else if(k==4)
        dataStore.B4 = [];
    for(i=0; i<=dataStore.steps; i++){
        delta = min + (max-min)*i/dataStore.steps;
        if(k==2)
            dataStore.B2.push( (1/(1+Math.pow(delta,2)))*(f1+(Math.pow((-1),((L1+L2))))*2*delta*f2+delta*delta*f3) );
        else if (k==4)
            dataStore.B4.push( (1/(1+Math.pow(delta,2)))*(f1+(Math.pow((-1),((L1+L2))))*2*delta*f2+delta*delta*f3) );
    }
}

function evenA(){
    
    var select, option, i, spin;

    for(spin = 1; spin<4; spin++){
        select = document.getElementById('j'+spin);
        select.innerHTML = '';
        for (i = 0;i<10;i++){
                option = document.createElement('option');
                option.setAttribute('value', i);
                option.innerHTML = i;
                select.appendChild(option);
        }
    }

    document.getElementById("j1").value = 4;
    document.getElementById("j2").value = 2;
    document.getElementById("j3").value = 0;
};

function oddA(){
    var select, option, i, spin;

    for(spin = 1; spin<4; spin++){
        select = document.getElementById('j'+spin);
        select.innerHTML = '';
        for (i = 0;i<10;i++){
                var value = (2*i+1)/2;
                var numerator = 2*i+1;
                
                option = document.createElement('option');
                option.setAttribute('value', value);
                option.innerHTML = numerator + '/2';
                select.appendChild(option);                
        }  
    }

    document.getElementById("j1").value = 2.5;
    document.getElementById("j2").value = 1.5;
    document.getElementById("j3").value = 0.5;
};

/////////////////
// helpers
/////////////////

function Factorial(value){

    var fac;

    if(dataStore.cache.factorial[value]){
        return dataStore.cache.factorial[value];
    } else {
        if(value > 1){
            fac = value*Factorial(value-1);
        } else {
            fac = 1;
        }
        dataStore.cache.factorial[value] = fac;

        return fac;
    }
}

function syncElements(source, dest){
    //source: string; id of element to read value from
    //dest: string; id of element to write value to
    //onchange callback to set the value of another element to that of this one.

    var val = document.getElementById(source).value;
    document.getElementById(dest).value = val;
}


function updateMixingSamples(){ recalculate(); }
function updateMixLimits(){ recalculate(); }
