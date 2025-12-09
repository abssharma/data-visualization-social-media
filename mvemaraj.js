// mvemaraj.js

(function(){
d3.csv("data/Students Social Media Addiction(1).csv").then(data => {

    data.forEach(d => {
        d.Addicted_Score = +d.Addicted_Score;
        d.Conflicts_Over_Social_Media = +d.Conflicts_Over_Social_Media;
    });

    let scores = [...new Set(data.map(d => d.Addicted_Score))].sort((a,b)=>a-b);
    let conflicts = [...new Set(data.map(d => d.Conflicts_Over_Social_Media))].sort((a,b)=>a-b);

    let countMap = d3.rollup(
        data,
        v => v.length,
        d => d.Conflicts_Over_Social_Media,
        d => d.Addicted_Score
    );

    let heatmapData = [];
    conflicts.forEach(conf => {
        scores.forEach(score => {
            heatmapData.push({
                conflict: conf,
                score: score,
                count: countMap.get(conf)?.get(score) || 0
            });
        });
    });

    const margin = {top: 40, right: 140, bottom: 50, left: 100},
          width  = 950 - margin.left - margin.right,
          height = 600 - margin.top - margin.bottom;

    const svg = d3.select("#heatmap")
        .append("svg")
        .attr("width",  width  + margin.left + margin.right)
        .attr("height", height + margin.top  + margin.bottom)
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const x = d3.scaleBand().domain(scores).range([0, width]).padding(0.05);
    const y = d3.scaleBand().domain(conflicts).range([0, height]).padding(0.05);

    const color = d3.scaleLinear()
        .domain([0, d3.max(heatmapData, d => d.count) || 1])
        .range(["#fde0dd", "#a50f15"]);
    const tooltip = d3.select("#heatmap-tooltip");

    svg.selectAll(".cell")
        .data(heatmapData)
        .enter()
        .append("rect")
        .attr("class","cell")
        .attr("x", d => x(d.score))
        .attr("y", d => y(d.conflict))
        .attr("width",  x.bandwidth())
        .attr("height", y.bandwidth())
        .attr("fill", d => color(d.count))
        .style("stroke", "white")
        .on("mouseover", function(event, d) {
            tooltip.style("opacity", 1)
                .html(
                    `Addiction Score: <b>${d.score}</b><br>
                     Conflicts: <b>${d.conflict}</b><br>
                     Students: <b>${d.count}</b>`
                );
        })
        .on("mousemove", function(event) {
            const container = document.querySelector("#heatmap").getBoundingClientRect();
            tooltip.style("left", (event.clientX - container.left + 20) + "px")
                   .style("top",  (event.clientY - container.top - 20) + "px");
        })
        .on("mouseout", function() {
            tooltip.style("opacity", 0);
        });

    svg.selectAll(".cell-text")
        .data(heatmapData)
        .enter()
        .append("text")
        .attr("class","cell-text")
        .attr("x", d => x(d.score) + x.bandwidth()/2)
        .attr("y", d => y(d.conflict) + y.bandwidth()/2)
        .attr("text-anchor", "middle")
        .attr("dominant-baseline", "middle")
        .style("font-size","11px")
        .text(d => d.count);

    svg.append("g")
        .attr("transform", `translate(0, ${height})`)
        .call(d3.axisBottom(x));

    svg.append("g")
        .call(d3.axisLeft(y));

    svg.append("text")
        .attr("x", width/2)
        .attr("y", height+40)
        .attr("text-anchor", "middle")
        .style("font-size", "15px")
        .text("Addiction Score");

    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -height/2)
        .attr("y", -70)
        .attr("text-anchor", "middle")
        .style("font-size", "15px")
        .text("Conflicts Over Social Media");

    const legendHeight = 200;
    const legendWidth = 12;

    const defs = svg.append("defs");
    const gradient = defs.append("linearGradient")
        .attr("id", "color-gradient")
        .attr("x1", "0%").attr("y1", "100%")
        .attr("x2", "0%").attr("y2", "0%");

    gradient.append("stop").attr("offset", "0%").attr("stop-color", "#fde0dd");
    gradient.append("stop").attr("offset", "100%").attr("stop-color", "#a50f15");

    const legend = svg.append("g")
        .attr("transform", `translate(${width + 40}, 50)`);

    legend.append("rect")
        .attr("width", legendWidth)
        .attr("height", legendHeight)
        .style("fill", "url(#color-gradient)");

    const legendScale = d3.scaleLinear()
        .domain([0, d3.max(heatmapData, d => d.count) || 1])
        .range([legendHeight, 0]);

    legend.append("g")
        .attr("transform", `translate(${legendWidth}, 0)`)
        .call(d3.axisRight(legendScale).ticks(6));

    legend.append("text")
        .attr("x", -20)
        .attr("y", -15)
        .style("font-size", "13px")
        .text("Number of Students");

}).catch(err=>{
    console.error("Heatmap CSV load error:", err);
});

(async function () {

    function pickFieldName(sampleRow, candidates) {
        for (const c of candidates) {
            if (c in sampleRow) return c;
           
            const normalizedCandidates = Object.keys(sampleRow).map(k => k.toLowerCase().replace(/[^a-z0-9]+/g,''));
            const targetNorm = c.toLowerCase().replace(/[^a-z0-9]+/g,'');
            const idx = normalizedCandidates.indexOf(targetNorm);
            if (idx !== -1) return Object.keys(sampleRow)[idx];
        }
        return null;
    }

    
    let raw;
    try {
        raw = await d3.csv("data/smmh.csv");
    } catch (e) {
        console.error("Boxplot CSV load error:", e);
        return;
    }
    if (!raw || raw.length === 0) {
        console.warn("Boxplot CSV appears empty or not loaded.");
        return;
    }

    const sample = raw[0];

    const selfCandidates = [
        "self-comparision",
        "self-comparison",
        "self comparision",
        "self compari son",
        "self_comparison",
        "Self_Comparison",
        "Self Comparison",
        "compare",
        "compare_self",
        "15. On a scale of 1-5, how often do you compare yourself to other successful people through the use of social media?"
    ];

    const depCandidates = [
        "feeling depressed",
        "feeling_depressed",
        "feelingdepressed",
        "depression",
        "depression_level",
        "Depression_Level",
        "18. How often do you feel depressed or down?"
    ];

    const selfField = pickFieldName(sample, selfCandidates);
    const depField = pickFieldName(sample, depCandidates);

    if (!selfField) console.warn("Couldn't find a self-comparison column automatically. Looked for:", selfCandidates);
    if (!depField) console.warn("Couldn't find a depression column automatically. Looked for:", depCandidates);

    const data = raw.map(d => {
        const s = selfField ? d[selfField] : (d.self_comparison || d["Self_Comparison"] || d["self-comparision"] || d["self-comparison"]);
        const p = depField ? d[depField] : (d.depression || d.Depression || d.depression_level || d["Feeling Depressed"] || d["feeling depressed"]);
        return {
            Self_Comparison: s === undefined || s === null || s === "" ? NaN : +s,
            Depression_Level: p === undefined || p === null || p === "" ? NaN : +p
        };
    }).filter(d => !isNaN(d.Self_Comparison) && !isNaN(d.Depression_Level));

    if (data.length === 0) {
        console.warn("Boxplot: No valid numeric rows found after parsing. Check column names and data formatting.");
        return;
    }

    const colors = ["#8B0000", "#DC143C", "#FF8C00", "#FF6B6B", "#FF6B6B"];
    function hexToRgba(hex, alpha = 1.0) {
        const h = hex.replace('#', '');
        const bigint = parseInt(h, 16);
        const r = (bigint >> 16) & 255;
        const g = (bigint >> 8) & 255;
        const b = bigint & 255;
        return `rgba(${r},${g},${b},${alpha})`;
    }


    const groups = d3.group(data, d => d.Self_Comparison);
    const levels = [1,2,3,4,5];
    const stats = levels.map(l => {
        const arr = groups.get(l) ? groups.get(l).map(x => x.Depression_Level).sort(d3.ascending) : [];
        const q1 = arr.length ? d3.quantile(arr, 0.25) : 0;
        const median = arr.length ? d3.quantile(arr, 0.5) : 0;
        const q3 = arr.length ? d3.quantile(arr, 0.75) : 0;
        const min = arr.length ? d3.min(arr) : 0;
        const max = arr.length ? d3.max(arr) : 0;
        return { level: l, values: arr, q1, median, q3, min, max };
    });

    const margin = { top: 20, right: 10, bottom: 60, left: 70 };
    const outerW = 820;
    const outerH = 560;
    const width = outerW - margin.left - margin.right;
    const height = outerH - margin.top - margin.bottom;

    const boxContainer = d3.select("#boxplot");
    if (boxContainer.empty()) {
        console.warn("No #boxplot container found in DOM — creating one at end of body.");
        d3.select("body").append("div").attr("id","boxplot");
    }

    const svg = d3.select("#boxplot")
        .append("svg")
        .attr("width", outerW)
        .attr("height", outerH);

    const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

    const x = d3.scaleBand()
        .domain(levels.map(String))
        .range([0, width])
        .paddingInner(0.45)
        .paddingOuter(0.1);

    const y = d3.scaleLinear()
        .domain([0, 5])
        .nice()
        .range([height, 0]);

    g.append("g")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(x).tickSize(0).tickPadding(12));

    g.append("g").call(d3.axisLeft(y).ticks(6));

    svg.append("text")
        .attr("class", "axis-label")
        .attr("x", margin.left + width / 2)
        .attr("y", outerH - 12)
        .attr("text-anchor", "middle")
        .text("Frequency of Comparing Yourself to Others on Social Media");

    svg.append("text")
        .attr("class", "axis-label")
        .attr("transform", `translate(14,${margin.top + height / 2}) rotate(-90)`)
        .attr("text-anchor", "middle")
        .text("Frequency of Feeling Depressed or Down");

    const boxWidth = x.bandwidth();
    const statSel = g.selectAll(".stat")
        .data(stats)
        .enter()
        .append("g")
        .attr("class", "stat")
        .attr("transform", d => `translate(${x(String(d.level))},0)`);

    statSel.each(function (d, i) {
        const node = d3.select(this);
        const cx = boxWidth / 2;

        node.append("line")
            .attr("class", "whisker")
            .attr("x1", cx).attr("x2", cx)
            .attr("y1", y(d.q1)).attr("y2", y(d.q1))
            .attr("stroke", hexToRgba(colors[i], 1))
            .transition().duration(700)
            .attr("y1", y(d.min));

        node.append("line")
            .attr("class", "whisker")
            .attr("x1", cx).attr("x2", cx)
            .attr("y1", y(d.q3)).attr("y2", y(d.q3))
            .attr("stroke", hexToRgba(colors[i], 1))
            .transition().duration(700)
            .attr("y2", y(d.max));

        node.append("line")
            .attr("class", "whisker")
            .attr("x1", cx - boxWidth * 0.18)
            .attr("x2", cx + boxWidth * 0.18)
            .attr("y1", y(d.q1)).attr("y2", y(d.q1))
            .attr("stroke", hexToRgba(colors[i], 1))
            .transition().duration(700)
            .attr("y1", y(d.min)).attr("y2", y(d.min));

        node.append("line")
            .attr("class", "whisker")
            .attr("x1", cx - boxWidth * 0.18)
            .attr("x2", cx + boxWidth * 0.18)
            .attr("y1", y(d.q3)).attr("y2", y(d.q3))
            .attr("stroke", hexToRgba(colors[i], 1))
            .transition().duration(700)
            .attr("y1", y(d.max)).attr("y2", y(d.max));
    });

    statSel.append("rect")
        .attr("class", "box")
        .attr("x", 0)
        .attr("y", d => y(d.median))
        .attr("width", boxWidth)
        .attr("height", 0)
        .attr("fill", (d, i) => hexToRgba(colors[i], 0.35))
        .attr("stroke", (d, i) => hexToRgba(colors[i], 1))
        .transition()
        .duration(700)
        .delay(150)
        .attr("y", d => y(d.q3))
        .attr("height", d => Math.max(1, y(d.q1) - y(d.q3)));
    

    statSel.append("line")
        .attr("class", "median-line")
        .attr("x1", 0).attr("x2", boxWidth)
        .attr("y1", d => y(d.q1))
        .attr("y2", d => y(d.q1))
        .attr("stroke", (d, i) => hexToRgba(colors[i], 1))
        .transition()
        .duration(600)
        .delay(250)
        .attr("y1", d => y(d.median))
        .attr("y2", d => y(d.median));

    const jitter = 0.16 * boxWidth;
    g.selectAll(".point")
        .data(data)
        .enter()
        .append("circle")
        .attr("class", "point")
        .attr("cx", d => x(String(d.Self_Comparison)) + boxWidth / 2 + (Math.random() - 0.5) * jitter)
        .attr("cy", d => y(0))
        .attr("r", 6)
        .attr("fill", d => {
            const idx = Math.max(0, Math.min(4, Math.round(d.Self_Comparison) - 1));
            return hexToRgba(colors[idx], 0.85);
        })
        .attr("opacity", 0)
        .transition()
        .duration(800)
        .delay((d, i) => 100 + (i % 120) * 6) 
        .attr("opacity", 1)
        .attr("cy", d => y(d.Depression_Level));

    const tooltipId = "boxplot-tooltip";
    let tip = d3.select("#" + tooltipId);
    if (tip.empty()) {
        tip = d3.select("body").append("div")
            .attr("id", tooltipId)
            .attr("class", "tooltip")
            .style("position","absolute")
            .style("pointer-events","none")
            .style("display","none")
            .style("background","white")
            .style("border","1px solid #999")
            .style("padding","6px 10px")
            .style("border-radius","6px")
            .style("font-size","13px");
    }
    g.selectAll(".box")
    .on("mouseover", function(event, d) {
        tip.style("display","block")
           .html(`Comparison Level: <b>${d.level}</b><br>
                  Min: <b>${d.min.toFixed(2)}</b><br>
                  Q1: <b>${d.q1.toFixed(2)}</b><br>
                  Median: <b>${d.median.toFixed(2)}</b><br>
                  Q3: <b>${d.q3.toFixed(2)}</b><br>
                  Max: <b>${d.max.toFixed(2)}</b><br>
                  Count: <b>${d.values.length}</b>`);
    })
    .on("mousemove", function(event) {
        tip.style("left", (event.pageX + 10) + "px")
           .style("top", (event.pageY - 35) + "px");
    })
    .on("mouseout", function() {
        tip.style("display","none");
    });

    g.selectAll(".point")
        .on("mouseover", function(event, d) {
            tip.style("display","block")
               .html(`<strong>Comparison Level:</strong> ${d.Self_Comparison}<br><strong>Depression Level:</strong> ${d.Depression_Level}`);
        })
        .on("mousemove", function(event) {
            tip.style("left", (event.pageX + 12) + "px")
               .style("top", (event.pageY - 28) + "px");
        })
        .on("mouseout", function() {
            tip.style("display","none");
        });

    let legendContainer = d3.select("#boxplot-legend");
    if (legendContainer.empty()) {
        legendContainer = d3.select("#boxplot").append("div").attr("id","boxplot-legend").style("margin-top","10px");
    }
    legendContainer.html("");
    const legendItems = [
        { label: "1", color: colors[0] },
        { label: "2", color: colors[1] },
        { label: "3", color: colors[2] },
        { label: "4", color: colors[3] },
        { label: "5", color: colors[4] }
    ];
    legendItems.forEach(item => {
        const row = legendContainer.append("div").attr("class", "legend-item").style("display","inline-flex").style("align-items","center").style("gap","8px").style("margin-right","12px");
        row.append("div")
            .attr("class", "legend-swatch")
            .style("width","18px")
            .style("height","18px")
            .style("background-color", item.color)
            .style("border-radius","4px");
        row.append("span").text(item.label);
    });

})(); 

})(); // end file IIFE


