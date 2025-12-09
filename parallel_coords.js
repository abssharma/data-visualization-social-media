(function(){
let mental_health_data=[];
let filtered_data=[];
let active_categories=new Set(['healthy','at_risk','corrupted','severely_corrupted']);
const color_scale={
    'healthy':'#28a745',           
    'at_risk':'#fd7e14',          
    'corrupted':'#fd7f7f',        
    'severely_corrupted':'#dc3545'
};
const axes=[
    {key:'digital_addiction',label:'Digital Addiction', domain: [0, 10]},
    {key:'attention_destruction',label:'Attention Destruction', domain: [0, 10]},
    {key:'mental_health_damage',label:'Mental Health Damage', domain: [0, 10]},
    {key:'theft_of_time',label:'Theft of Time', domain: [0, 10]}
];
function calculate_derived_scores(d) {
    const max_tech_usage = 15;
    const digital_addiction = Math.min(10, 
        ((+d.Technology_Usage_Hours + +d.Social_Media_Usage_Hours + +d.Gaming_Hours) / max_tech_usage) * 10
    );
    const max_screen_time = 16;
    const attention_destruction = Math.min(10, 
        ((+d.Screen_Time_Hours + +d.Gaming_Hours * 2) / max_screen_time) * 10
    ); 
    let mental_health_damage = 0;
    if (d.Mental_Health_Status === 'Poor') mental_health_damage += 4;
    else if (d.Mental_Health_Status === 'Fair') mental_health_damage += 2;
    else if (d.Mental_Health_Status === 'Good') mental_health_damage += 1;
    if (d.Stress_Level === 'High') mental_health_damage += 3;
    else if (d.Stress_Level === 'Medium') mental_health_damage += 1.5;
    if (+d.Sleep_Hours < 6) mental_health_damage += 2;
    else if (+d.Sleep_Hours < 7) mental_health_damage += 1;
    mental_health_damage = Math.min(10, mental_health_damage);   
    const total_screen_time = +d.Technology_Usage_Hours + +d.Social_Media_Usage_Hours + +d.Gaming_Hours + +d.Screen_Time_Hours;
    const productive_time = +d.Physical_Activity_Hours;
    const theftOfTime = Math.min(10, 
        (total_screen_time / (total_screen_time + productive_time + 0.1)) * 10
    );    
    return {
        digital_addiction: Math.round(digital_addiction * 10) / 10,
        attention_destruction: Math.round(attention_destruction * 10) / 10,
        mental_health_damage: Math.round(mental_health_damage * 10) / 10,
        theft_of_time: Math.round(theftOfTime * 10) / 10
    };
}
function classifyUser(scores) {
    const average_score = (scores.digital_addiction + scores.attention_destruction + 
                         scores.mental_health_damage + scores.theft_of_time) / 4;
    if (average_score >= 8) return 'severely_corrupted';
    else if (average_score >= 6) return 'corrupted';
    else if (average_score >= 3) return 'at_risk';
    else return 'healthy';
}
function process_data(data) {
    return data.map(d => {
        const scores = calculate_derived_scores(d);
        const classification = classifyUser(scores);    
        return {
            user_id: d.User_ID,
            age: +d.Age,
            gender: d.Gender,
            classification: classification,
            ...scores,
            original: d
        };
    });
}
const parallel_margin = {top: 50, right: 100, bottom: 50, left: 100};
const parallel_width = 1000 - parallel_margin.left - parallel_margin.right;
const parallel_height = 500 - parallel_margin.top - parallel_margin.bottom;
const svg = d3.select('#parallel-coords')
    .append('svg')
    .attr('width', parallel_width + parallel_margin.left + parallel_margin.right)
    .attr('height', parallel_height + parallel_margin.top + parallel_margin.bottom)
    .append('g')
    .attr('transform', `translate(${parallel_margin.left},${parallel_margin.top})`);
const xScale = d3.scalePoint()
    .range([0, parallel_width])
    .domain(axes.map(d => d.key));
const yScales = {};
axes.forEach(axis => {
    yScales[axis.key] = d3.scaleLinear()
        .domain(axis.domain)
        .range([parallel_height, 0]);
});
const line = d3.line()
    .defined(d => !isNaN(d[1]))
    .x(d => d[0])
    .y(d => d[1]);
const tooltip = d3.select('body')
    .append('div')
    .attr('class', 'tooltip')
    .style('opacity', 0);
function create_axes() {
    const axis_groups = svg.selectAll('.axis')
        .data(axes)
        .enter()
        .append('g')
        .attr('class', 'axis')
        .attr('transform', d => `translate(${xScale(d.key)}, 0)`);
    axis_groups.append('g')
        .each(function(d) {
            d3.select(this).call(d3.axisLeft(yScales[d.key]));
        });
    axis_groups.append('text')
        .style('text-anchor', 'middle')
        .attr('y', -20)
        .style('font-size', '12px')
        .style('font-weight', 'bold')
        .text(d => d.label);
    axis_groups.each(function(d){
      d3.select(this).selectAll('.grid-line')
        .data(d3.range(0,11,1))
        .enter()
        .append('line')
        .attr('class','grid-line')
        .attr('x1',-5)
        .attr('x2',5)
        .attr('y1',tick=>yScales[d.key](tick))
        .attr('y2',tick=>yScales[d.key](tick))
        .style('stroke','#ddd')
        .style('stroke-width',0.5);
});
}
function update_chart() {
    filtered_data = mental_health_data.filter(d => active_categories.has(d.classification));
    const sampled_data=mental_health_data
        .filter(d=>active_categories.has(d.classification))
        .slice(0,1500);
    const lines = svg.selectAll('.user-line')
        .data(sampled_data, d => d.user_id);
    lines.exit()
        .transition()
        .duration(300)
        .style('opacity', 0)
        .remove();
    const lines_enter = lines.enter()
        .append('path')
        .attr('class', 'user-line')
        .style('stroke-width', 1.5)
        .style('opacity', 0.6)
        .style('fill', 'none')
        .style('stroke', d => color_scale[d.classification]);
    lines_enter.merge(lines)
        .on('mouseover', function(event, d) {
            d3.selectAll('.user-line')
                .style('stroke-width',0.5)
                .style('opacity',0.1);
            d3.select(this)
                .style('stroke','#e91e63')
                .style('stroke-width',4)
                .style('opacity',1)
                .raise();
            tooltip.transition()
                .duration(200)
                .style('opacity', 0.9);            
            tooltip.html(`
                <strong>User: ${d.user_id}</strong><br>
                Digital Addiction: ${d.digital_addiction}<br>
                Attention Destruction: ${d.attention_destruction}<br>
                Mental Health Damage: ${d.mental_health_damage}<br>
                Theft of Time: ${d.theft_of_time}<br>
                Classification: ${d.classification.replace('_', ' ')}<br>
                Age: ${d.age}, Gender: ${d.gender}
            `)
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 28) + 'px');
        })
        .on('mouseout', function(event, d) {
            d3.selectAll('.user-line')
                .style('stroke',d=>color_scale[d.classification])
                .style('stroke-width', 1.5)
                .style('opacity', 0.6);            
            tooltip.transition()
                .duration(500)
                .style('opacity', 0);
        })
        .transition()
        .duration(500)
        .attr('d', d => {
            const line_data = axes.map(axis => [
                xScale(axis.key),
                yScales[axis.key](d[axis.key])
            ]);
            return line(line_data);
        });
}
function create_legend() {
    const legend_data = [
        {key: 'healthy', label: 'Healthy Users', percentage: '18%'},
        {key: 'at_risk', label: 'At Risk Users', percentage: '62%'},
        {key: 'corrupted', label: 'Corrupted Users', percentage: '18.6%'},
        {key: 'severely_corrupted', label: 'Severely Corrupted', percentage: '1.4%'}
    ];
    const legend = d3.select('#parallel-legend');
    const legend_items = legend.selectAll('.legend-item')
        .data(legend_data)
        .enter()
        .append('div')
        .attr('class', 'legend-item')
        .style('cursor', 'pointer')
        .on('click', function(event, d) {
            if (active_categories.has(d.key)) {
                active_categories.delete(d.key);
                d3.select(this)
                    .style('opacity', 0.4)
                    .style('text-decoration','line-through');
            } else {
                active_categories.add(d.key);
                d3.select(this)
                    .style('opacity', 1)
                    .style('text-decoration','none');
            }
            update_chart();
        });
    legend_items.append('div')
        .attr('class', 'legend-color')
        .style('width', '20px')
        .style('height', '20px')
        .style('background-color', d => color_scale[d.key])
        .style('display', 'inline-block')
        .style('margin-right', '10px');    
    legend_items.append('span')
        .text(d => `${d.label} (${d.percentage})`);
}
d3.csv("data/mental_health_and_technology_usage_2024.csv").then(data => {
    console.log("Loaded", data.length, "mental health records");
    mental_health_data = process_data(data);    
    const classifications = d3.group(mental_health_data, d => d.classification);
    const total = mental_health_data.length;    
    console.log("Classification distribution:");
    for (let [key, values] of classifications) {
        console.log(`${key}: ${values.length} (${Math.round(values.length/total*100)}%)`);
    }
    create_axes();
    create_legend();
    update_chart();
    
}).catch(error => {
    console.error("Error loading mental health data:", error);
    alert("Could not load mental health data file.");
});
})();
