// dimensions and margins
const margin = {top: 50, right: 200, bottom: 60, left: 60};
const width = 800 - margin.left - margin.right;
const height = 500 - margin.top - margin.bottom;

const svg = d3.select("#scatterplot")
    .append("svg")
    .attr("width", width + margin.left + margin.right)
    .attr("height", height + margin.top + margin.bottom)
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

const tooltip = d3.select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("opacity", 0);

// scales
const xScale = d3.scaleLinear()
    .range([0, width]);

const yScale = d3.scaleLinear()
    .range([height, 0]);

const colorScale = d3.scaleOrdinal()
    .domain(["Yes", "No"])
    .range(["#8B0000", "#FF6B6B"]);

// radius scale for mental health score (1-10)
const radiusScale = d3.scaleLinear()
    .range([3, 12]);

function calculateStats(data) {
    const total = data.length;
    
    // count # of students who say affected academics
    const affectsAcademics = data.filter(d => d.Affects_Academic_Performance === "Yes").length;
    const affectsAcademicsPercent = ((affectsAcademics / total) * 100).toFixed(1);
    
    // count # of students with Avg_Daily_Usage_Hours >= 4 (moderate/severe addiction)
    const addictedCount = data.filter(d => d.Addicted_Score >= 4).length;
    const addictedPercent = ((addictedCount / total) * 100).toFixed(1);
    
    // academics and addiction stats display
    d3.select("#academic-percentage").text(`${affectsAcademicsPercent}%`);
    
    d3.select("#addicted-percentage").text(`${addictedPercent}%`);
}

// load and process the data
d3.csv("data/student_social_media_addiction.csv").then(data => {
    data.forEach(d => {
        d.Avg_Daily_Usage_Hours = +d.Avg_Daily_Usage_Hours;
        d.Sleep_Hours_Per_Night = +d.Sleep_Hours_Per_Night;
        d.Mental_Health_Score = +d.Mental_Health_Score;
        d.Affects_Academic_Performance = d.Affects_Academic_Performance;
        d.Addicted_Score = d.Addicted_Score;
    });

    calculateStats(data);

    xScale.domain(d3.extent(data, d => d.Avg_Daily_Usage_Hours));
    yScale.domain(d3.extent(data, d => d.Sleep_Hours_Per_Night));
    radiusScale.domain([1, 10]); // fixed domain for 1-10 scale

    svg.selectAll("circle")
        .data(data)
        .enter()
        .append("circle")
        .attr("cx", d => xScale(d.Avg_Daily_Usage_Hours))
        .attr("cy", d => yScale(d.Sleep_Hours_Per_Night))
        .attr("r", d => radiusScale(d.Mental_Health_Score))
        .attr("fill", d => colorScale(d.Affects_Academic_Performance))
        .attr("opacity", 0.7)
        .attr("stroke", "black")
        .attr("stroke-width", 0.5)
        .on("mouseover", function(event, d) {
        tooltip.transition()
            .duration(200)
            .style("opacity", .9);
        tooltip.html(`Usage: ${d.Avg_Daily_Usage_Hours} hrs<br>
                    Sleep: ${d.Sleep_Hours_Per_Night} hrs<br>
                    Mental Health: ${d.Mental_Health_Score}/10<br>
                    Affects Academics: ${d.Affects_Academic_Performance}`)
            .style("left", (event.pageX + 10) + "px")
            .style("top", (event.pageY - 28) + "px");
        })
        // when hover stops, tooltip disappears
        .on("mouseout", function(d) {
            tooltip.transition()
                .style("opacity", 0);
        });

    const xAxis = d3.axisBottom(xScale);
    svg.append("g")
        .attr("transform", `translate(0,${height})`)
        .call(xAxis);

    const yAxis = d3.axisLeft(yScale);
    svg.append("g")
        .call(yAxis);

    svg.append("text")
        .attr("class", "axis-label")
        .attr("x", width / 2)
        .attr("y", height + 40)
        .style("text-anchor", "middle")
        .text("Average Daily Social Media Usage (Hours)");

    svg.append("text")
        .attr("class", "axis-label")
        .attr("transform", "rotate(-90)")
        .attr("y", -40)
        .attr("x", -height / 2)
        .style("text-anchor", "middle")
        .text("Average Hours of Sleep Per Night");

    const legend = svg.append("g")
        .attr("transform", `translate(${width + 20}, 0)`);

    legend.append("text")
        .attr("x", 0)
        .attr("y", 10)
        .style("font-family", "sans-serif")
        .style("font-size", "12px")
        .style("font-weight", "700")
        .text("Affects Academic Performance");

    const performanceData = ["Yes", "No"];
    performanceData.forEach((d, i) => {
        const g = legend.append("g")
        .attr("transform", `translate(0, ${30 + i * 25})`);

        g.append("rect")
        .attr("width", 15)
        .attr("height", 15)
        .attr("fill", colorScale(d));

        g.append("text")
        .attr("class", "legend-text")
        .attr("x", 20)
        .attr("y", 12)
        .text(d);
    });

    // legend for mental health score 
    legend.append("text")
        .attr("x", 0)
        .attr("y", 100)
        .style("font-family", "sans-serif")
        .style("font-size", "12px")
        .style("font-weight", "700")
        .text("Mental Health Score");

    const sizeData = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    
    // created two columns for the mental health scores
    sizeData.forEach((d, i) => {
        // first 5 in column at 0px, next 5 in column 80px to the right
        const column = i < 5 ? 0 : 80; 
        const row = i < 5 ? i : i - 5; 
        
        const g = legend.append("g")
        .attr("transform", `translate(${column}, ${130 + row * 25})`);

        g.append("circle")
        .attr("r", radiusScale(d))
        .attr("cx", 7)
        .attr("cy", 0)
        .attr("fill", "none")
        .attr("stroke", "black");

        g.append("text")
        .attr("class", "legend-text")
        .attr("x", 20)
        .attr("y", 4)
        .text(d);
    });
});

// sankey dims
const sankeyMargin = {top: 20, right: 20, bottom: 60, left: 20};
const sankeyWidth = 1000 - sankeyMargin.left - sankeyMargin.right;
const sankeyHeight = 500 - sankeyMargin.top - sankeyMargin.bottom;

const sankeySvg = d3.select("#sankey-diagram")
    .append("svg")
    .attr("width", sankeyWidth + sankeyMargin.left + sankeyMargin.right)
    .attr("height", sankeyHeight + sankeyMargin.top + sankeyMargin.bottom)
    .append("g")
    .attr("transform", `translate(${sankeyMargin.left + 100},${sankeyMargin.top})`);

const sankeyTooltip = d3.select("body")
    .append("div")
    .attr("class", "sankey-tooltip")
    .style("opacity", 0);

const sankeyColor = d3.scaleOrdinal()
    .domain([0, 1, 2, 3])
    .range(['#8B0000', '#DC143C', '#FF8C00', '#FF6B6B']);

// categorize usage levels
function categorizeUsage(hours) {
    if (hours >= 5) return "High Usage";
    if (hours >= 3) return "Medium Usage";
    return "Low Usage";
}

// categorize addiction levels
function categorizeAddiction(hours) {
    if (hours >= 7) return "High Addiction";
    if (hours >= 4) return "Medium Addiction";
    return "Low Addiction";
}

//  process data and create sankey nodes/links
function processSankeyData(data) {
    const counters = {
        usage: {
            "High Usage": 0,
            "Medium Usage": 0,
            "Low Usage": 0
        },
        addiction: {
            "High Addiction": 0,
            "Medium Addiction": 0,
            "Low Addiction": 0
        },
        academic: {
            "Affects Academics": 0,
            "No Academic Impact": 0
        },
        relationship: {
            "High Relationship Impact": 0,
            "Medium Relationship Impact": 0,
            "Low Relationship Impact": 0
        },
        transitions: {
            "usage_to_addiction": {},
            "addiction_to_academic": {},
            "academic_to_relationship": {}
        }
    };

    // process each student
    data.forEach(d => {
        const usageCategory = categorizeUsage(d.Avg_Daily_Usage_Hours);
        const addictionCategory = categorizeAddiction(d.Addicted_Score);
        const academicImpact = d.Affects_Academic_Performance === "Yes" ? "Affects Academics" : "No Academic Impact";
        
        counters.usage[usageCategory]++;
        counters.addiction[addictionCategory]++;
        counters.academic[academicImpact]++;
        
        // usage → addiction transition
        const usageAddictionKey = `${usageCategory}→${addictionCategory}`;
        counters.transitions.usage_to_addiction[usageAddictionKey] = 
        (counters.transitions.usage_to_addiction[usageAddictionKey] || 0) + 1;
        
        // addiction → academic transition
        const addictionAcademicKey = `${addictionCategory}→${academicImpact}`;
        counters.transitions.addiction_to_academic[addictionAcademicKey] = 
        (counters.transitions.addiction_to_academic[addictionAcademicKey] || 0) + 1;
        
        // relationship counts
        let relationshipCategory = ""; 
        
        if (d.Conflicts_Over_Social_Media >= 3) relationshipCategory = "High Relationship Impact";
        else if (d.Conflicts_Over_Social_Media >= 1) relationshipCategory = "Medium Relationship Impact";
        else relationshipCategory = "Low Relationship Impact";
        
        counters.relationship[relationshipCategory]++;
        
        // academic → relationship transition
        const academicRelationshipKey = `${academicImpact}→${relationshipCategory}`;
        counters.transitions.academic_to_relationship[academicRelationshipKey] = 
        (counters.transitions.academic_to_relationship[academicRelationshipKey] || 0) + 1;
    });

    // sankey nodes
    const nodes = [
        // Column 1: Usage Levels
        { name: "High Usage", value: counters.usage["High Usage"], group: 0 },
        { name: "Medium Usage", value: counters.usage["Medium Usage"], group: 0 },
        { name: "Low Usage", value: counters.usage["Low Usage"], group: 0 },
        
        // Column 2: Addiction Levels
        { name: "High Addiction", value: counters.addiction["High Addiction"], group: 1 },
        { name: "Medium Addiction", value: counters.addiction["Medium Addiction"], group: 1 },
        { name: "Low Addiction", value: counters.addiction["Low Addiction"], group: 1 },
        
        // Column 3: Academic Impact
        { name: "Affects Academics", value: counters.academic["Affects Academics"], group: 2 },
        { name: "No Academic Impact", value: counters.academic["No Academic Impact"], group: 2 },
        
        // Column 4: Relationship Impact
        { name: "High Relationship Impact", value: counters.relationship["High Relationship Impact"], group: 3 },
        { name: "Medium Relationship Impact", value: counters.relationship["Medium Relationship Impact"], group: 3 },
        { name: "Low Relationship Impact", value: counters.relationship["Low Relationship Impact"], group: 3 }
    ];

    // sankey links
    const links = [];

    // usage → addiction links
    Object.entries(counters.transitions.usage_to_addiction).forEach(([key, value]) => {
        const [source, target] = key.split("→");
        links.push({ source, target, value });
    });

    // addiction → academic links
    Object.entries(counters.transitions.addiction_to_academic).forEach(([key, value]) => {
        const [source, target] = key.split("→");
        links.push({ source, target, value });
    });

    // academic → relationship links
    Object.entries(counters.transitions.academic_to_relationship).forEach(([key, value]) => {
        const [source, target] = key.split("→");
        links.push({ source, target, value });
    });

    return { nodes, links };
}

// load the CSV data for Sankey (reuse the same data loading as scatterplot)
d3.csv("data/student_social_media_addiction.csv").then(data => {
    // Process the data
    data.forEach(d => {
        d.Avg_Daily_Usage_Hours = +d.Avg_Daily_Usage_Hours;
        d.Sleep_Hours_Per_Night = +d.Sleep_Hours_Per_Night;
        d.Mental_Health_Score = +d.Mental_Health_Score;
        d.Affects_Academic_Performance = d.Affects_Academic_Performance;
        d.Addicted_Score = +d.Addicted_Score;
        d.Conflicts_Over_Social_Media = +d.Conflicts_Over_Social_Media;
    });

    // create sankey
    sankeySvg.selectAll("*").remove();

    const sankeyData = processSankeyData(data);

    const nodeWidth = 20;
    const nodePadding = 10;
    const columns = 4;
    const columnWidth = sankeyWidth / columns;

    const nodesByGroup = {};
    sankeyData.nodes.forEach(node => {
        if (!nodesByGroup[node.group]) nodesByGroup[node.group] = [];
        nodesByGroup[node.group].push(node);
    });

    Object.keys(nodesByGroup).forEach(group => {
        const groupNodes = nodesByGroup[group];
        const totalValue = groupNodes.reduce((sum, n) => sum + n.value, 0);
        let currentY = 0;
        
        groupNodes.forEach(node => {
        const height = Math.max(10, (node.value / totalValue) * sankeyHeight);
        node.x = group * columnWidth;
        node.y = currentY;
        node.height = height;
        currentY += height + nodePadding;
        });
    });

    // draw links
    const links = sankeySvg.selectAll(".sankey-link")
        .data(sankeyData.links)
        .enter().append("path")
        .attr("class", "sankey-link")
        .attr("d", d => {
            const source = sankeyData.nodes.find(n => n.name === d.source);
            const target = sankeyData.nodes.find(n => n.name === d.target);
                    
            const sourceY = source.y + source.height / 2;
            const targetY = target.y + target.height / 2;
            
            // curved path
            return d3.line().curve(d3.curveBasis)([
                [source.x + nodeWidth, sourceY],
                [source.x + nodeWidth + (target.x - source.x - nodeWidth) / 3, sourceY],
                [source.x + nodeWidth + 2 * (target.x - source.x - nodeWidth) / 3, targetY],
                [target.x, targetY]
            ]);
        })
        .style("stroke", d => {
            const sourceNode = sankeyData.nodes.find(n => n.name === d.source);
            return sankeyColor(sourceNode.group);
        })
        .style("stroke-width", d => Math.max(d.value * 0.5, 10))
        .style("opacity", 0.6)
        .on("mouseover", function(event, d) {
            sankeyTooltip.transition()
                .duration(200)
                .style("opacity", .9);
            sankeyTooltip.html(`<strong>${d.source} → ${d.target}</strong><br>Count: ${d.value} students`)
                .style("left", (event.pageX + 10) + "px")
                .style("top", (event.pageY - 28) + "px");
            
            // Highlight this link
            d3.select(this)
                .style("opacity", 1)
        })
        .on("mouseout", function(d) {
            // tooltip disappears on mouseout
            sankeyTooltip.transition()
                .style("opacity", 0);
            
            // link opacity goes back to 0.6
            d3.select(this)
                .style("opacity", 0.6)
        });

    // nodes
    const nodes = sankeySvg.selectAll(".sankey-node")
        .data(sankeyData.nodes)
        .enter().append("g")
        .attr("transform", d => `translate(${d.x},${d.y})`);

    // rectangles for nodes
    nodes.append("rect")
        .attr("width", nodeWidth)
        .attr("height", d => d.height)
        .attr("fill", d => sankeyColor(d.group))
        .on("mouseover", function(event, d) {
        sankeyTooltip.transition()
            .duration(200)
            .style("opacity", .9);
        sankeyTooltip.html(`<strong>${d.name}</strong><br>Count: ${d.value} students`)
            .style("left", (event.pageX + 10) + "px")
            .style("top", (event.pageY - 28) + "px");
        
        d3.select(this)
            .style("opacity", 1);
        })
        .on("mouseout", function(d) {
            sankeyTooltip.transition()
                .duration(500)
                .style("opacity", 0);
            
            d3.select(this)
                .style("opacity", 0.9);
        });

    // labels
    nodes.append("text")
        .attr("x", nodeWidth / 2)
        .attr("y", d => d.height / 2)
        .attr("dy", "0.35em")
        .attr("text-anchor", "middle")
        .attr("transform", d => `rotate(-90, ${nodeWidth/2}, ${d.height/2})`)
        .text(d => `${d.name.split(' ')[0]}`)
        .style("font-size", "9px")
        .style("fill", "white")
        .style("font-weight", "bold");

    const columnLabels = ["Usage Level", "Addiction Level", "Academic Impact", "Relationship Impact"];
    columnLabels.forEach((label, i) => {
        sankeySvg.append("text")
        .attr("x", i * columnWidth - 50 )
        .attr("y", sankeyHeight + 40)
        .text(label)
        .style("font-size", "14px")
        .style("font-weight", "bold")
    });
})