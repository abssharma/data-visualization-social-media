(function(){
    'use strict';
    function initializeParallelCoordinates() {
        let mental_health_data = [];
        let filtered_data = [];
        let active_categories = new Set(['healthy','at_risk','corrupted','severely_corrupted']);
        const color_scale = {
            'healthy':'#28a745',           
            'at_risk':'#fd7e14',          
            'corrupted':'#fd7f7f',        
            'severely_corrupted':'#dc3545'
        };       
        const axes = [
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
        const parallelContainer = d3.select('#parallel-coords');
        if (parallelContainer.empty()) {
            console.warn("No #parallel-coords container found");
            return;
        }
        const svg = parallelContainer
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
        const parallelTooltip = d3.select('body')
            .append('div')
            .attr('class', 'parallel-tooltip')
            .style('opacity', 0)
            .style('position', 'absolute')
            .style('background', 'white')
            .style('border', '1px solid #999')
            .style('padding', '8px')
            .style('border-radius', '4px')
            .style('font-size', '12px')
            .style('pointer-events', 'none');
        function create_axes() {
            const axis_groups = svg.selectAll('.parallel-axis')
                .data(axes)
                .enter()
                .append('g')
                .attr('class', 'parallel-axis')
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
            const sampled_data = mental_health_data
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
                    parallelTooltip.transition()
                        .duration(200)
                        .style('opacity', 0.9);            
                    parallelTooltip.html(`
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
                    parallelTooltip.transition()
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
            if (legend.empty()) {
                console.warn("No #parallel-legend container found");
                return;
            }
            const legend_items = legend.selectAll('.parallel-legend-item')
                .data(legend_data)
                .enter()
                .append('div')
                .attr('class', 'parallel-legend-item')
                .style('cursor', 'pointer')
                .style('margin', '5px')
                .style('display', 'inline-block')
                .on('click', function(event, d) {
                    if (active_categories.has(d.key)) {
                        active_categories.delete(d.key);
                        d3.select(this)
                            .style('opacity', 0.4)
                            .style('text-decoration', 'line-through');
                    } else {
                        active_categories.add(d.key);
                        d3.select(this)
                            .style('opacity', 1)
                            .style('text-decoration', 'none');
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
            console.warn("Could not load mental health data file.");
        });
    }   
    function initializeGroupedBarChart() {
        let processed_data = [];
        let active_categories = new Set();
        function get_addiction_level(score){
          if (score<=5) return 'Low';
          else if (score<=7) return 'Moderate';
          else return 'High';
        }
        const impact_categories = [
          {key:'academic_impact',label:'Academic Performance Impact',color:'#8B0000'},
          {key:'sleep_deprivation',label:'Sleep Deprivation',color: '#DC143C'},
          {key:'relationship_conflicts',label:'Relationship Conflicts',color:'#FF8C00'},
          {key:'mental_health_impact',label:'Mental Health Impact',color:'#FF6B6B'}
        ];
        function process_data(data) {
          const grouped = {
                'Low':[],
                'Moderate':[],
                'High':[],
            };
            data.forEach(d=>{
                const level=get_addiction_level(+d.Addicted_Score);
                grouped[level].push(d);
            });
            console.log("Group sizes:", {
              Low: grouped.Low.length,
              Moderate: grouped.Moderate.length,
              High: grouped.High.length,
            });
            const result = [];
            Object.keys(grouped).forEach(level => {
                const level_data=grouped[level];
                const total=level_data.length;
                if (total>0){
                    const academic_impact=(level_data.filter(d=>d.Affects_Academic_Performance==='Yes').length/total)*100;
                    const sleep_deprivation=(level_data.filter(d=>+d.Sleep_Hours_Per_Night<6).length/total)*100;
                    const relationship_conflicts=(level_data.filter(d=>+d.Conflicts_Over_Social_Media>2).length/total)*100;
                    const mental_health_impact=(level_data.filter(d=>+d.Mental_Health_Score<6).length/total)*100;  
                    result.push({
                        addiction:level,
                        academic_impact:Math.round(academic_impact),
                        sleep_deprivation:Math.round(sleep_deprivation),
                        relationship_conflicts:Math.round(relationship_conflicts),
                        mental_health_impact:Math.round(mental_health_impact),
                        total_students:total
                    });
                }
            });
            return result;
        }
        function update_stats(){
            const stats_container=d3.select('#statsCards');
            if (stats_container.empty()) return;     
            stats_container.html('');
            if (processed_data.length>0){
                const severe_data=processed_data.find(d=>d.addiction==='High');
                const total_students=processed_data.reduce((sum,d)=>sum+d.total_students,0);
                const severe_percentage=severe_data?Math.round((severe_data.total_students/total_students)*100):0;
                let max_impact=0;
                let max_category='';
                if (severe_data) {
                    impact_categories.forEach(cat => {
                        if (severe_data[cat.key]>max_impact) {
                            max_impact=severe_data[cat.key];
                            max_category=cat.label;
                        }
                    });
                }
                const stats=[
                    {label:'Total Students',value:total_students,sublabel:'In Dataset'},
                    {label:'Severe Addiction',value:severe_percentage+'%',sublabel:'Of All Students'},
                    {label: 'Categories',value:impact_categories.length,sublabel:'Impact Areas'}
                ];
                stats.forEach(stat => {
                    const card=stats_container.append('div').attr('class', 'stat-card');
                    card.append('div').attr('class', 'stat-value').text(stat.value);
                    card.append('div').attr('class', 'stat-label').text(stat.label);
                });
            }
        }
        const margin_grouped = {top:30,right:40,bottom:70,left:80};
        const width = 1100-margin_grouped.left-margin_grouped.right;
        const height = 550-margin_grouped.top-margin_grouped.bottom;
        const chartContainer = d3.select('#chart');
        if (chartContainer.empty()) {
            console.warn("No #chart container found");
            return;
        }
        const svg = chartContainer
            .attr('width',width+margin_grouped.left+margin_grouped.right)
            .attr('height',height+margin_grouped.top+margin_grouped.bottom)
            .append('g')
            .attr('transform',`translate(${margin_grouped.left},${margin_grouped.top})`);
        let x0, x1, y, color;
        function initialize_scales() {
            x0 = d3.scaleBand()
                .domain(processed_data.map(d => d.addiction))
                .rangeRound([0, width])
                .paddingInner(0.25)
                .paddingOuter(0.15);
            x1 = d3.scaleBand()
                .domain(impact_categories.map(c => c.key))
                .rangeRound([0, x0.bandwidth()])
                .padding(0.1);
            y = d3.scaleLinear()
                .domain([0, 100])
                .nice()
                .range([height, 0]);
            color = d3.scaleOrdinal()
                .domain(impact_categories.map(c => c.key))
                .range(impact_categories.map(c => c.color));
        }
        function create_axes() {
            svg.append('g')
                .attr('class', 'grid')
                .call(d3.axisLeft(y)
                    .tickSize(-width)
                    .tickFormat('')
                );
            const xAxis=svg.append('g')
                .attr('class','axis')
                .attr('transform',`translate(0,${height})`)
                .call(d3.axisBottom(x0));
            xAxis.selectAll('text')
                .style('font-size', '14px')
                .style('font-weight', '600');
            svg.append('g')
                .attr('class', 'axis')
                .call(d3.axisLeft(y).ticks(10).tickFormat(d => d + '%'));
            svg.append('text')
                .attr('class', 'axis-label')
                .attr('text-anchor', 'middle')
                .attr('x', width / 2)
                .attr('y', height + 55)
                .text('Level of Social Media Addiction');
            svg.append('text')
                .attr('class', 'axis-label')
                .attr('text-anchor', 'middle')
                .attr('transform', 'rotate(-90)')
                .attr('x', -height / 2)
                .attr('y', -55)
                .text('Percentage of Students Affected (%)');
        }
        const groupedTooltip = d3.select('body').append('div')
            .attr('class', 'grouped-tooltip')
            .style('position', 'absolute')
            .style('background', 'white')
            .style('border', '1px solid #999')
            .style('padding', '8px')
            .style('border-radius', '4px')
            .style('font-size', '12px')
            .style('pointer-events', 'none')
            .style('opacity', 0);
        function update_chart() {
            const groups=svg.selectAll('.bar-group')
                .data(processed_data, d => d.addiction);
            groups.exit().remove();
            const groups_enter = groups.enter()
                .append('g')
                .attr('class', 'bar-group');
            const all_groups = groups_enter.merge(groups)
                .attr('transform',d=>`translate(${x0(d.addiction)},0)`);
            const bars = all_groups.selectAll('.bar')
                .data(d=>impact_categories.map(cat=>({
                    key:cat.key,
                    value:d[cat.key],
                    addiction:d.addiction,
                    label:cat.label,
                    total_students:d.total_students
                })),d=>d.key);    
            bars.exit()
                .transition()
                .duration(400)
                .attr('y', height)
                .attr('height', 0)
                .style('opacity', 0)
                .remove();    
            const bars_enter = bars.enter()
                .append('rect')
                .attr('class', 'bar')
                .attr('x', d => x1(d.key))
                .attr('width', x1.bandwidth())
                .attr('rx', 4)
                .attr('ry', 4)
                .attr('y', height)
                .attr('height', 0)
                .attr('fill', d => color(d.key))
                .style('opacity', 0);    
            bars_enter.merge(bars)
                .on('mouseover',function(event,d) {
                    if (!active_categories.has(d.key)) return;
                    d3.select(this)
                        .transition()
                        .duration(150)
                        .style('opacity', 0.85)
                        .attr('transform', 'scale(1.05)');
                    groupedTooltip
                        .style('opacity', 1)
                        .html(`
                            <div style="font-weight: bold; margin-bottom: 5px;">${d.label}</div>
                            <div>Addiction Level: <strong>${d.addiction}</strong></div>
                            <div>Students Affected: <strong>${d.value}%</strong></div>
                            <div>Total Students: <strong>${d.total_students}</strong></div>
                        `)
                        .style('left', (event.pageX + 20) + 'px')
                        .style('top', (event.pageY - 20) + 'px');
                })
                .on('mousemove', function(event) {
                    groupedTooltip
                        .style('left', (event.pageX + 20) + 'px')
                        .style('top', (event.pageY - 20) + 'px');
                })
                .on('mouseout', function(event, d) {
                    d3.select(this)
                        .transition()
                        .duration(150)
                        .style('opacity', d => active_categories.has(d.key) ? 1 : 0)
                        .attr('transform', 'scale(1)');
                    groupedTooltip.style('opacity', 0);
                })
                .transition()
                .duration(600)
                .attr('x', d => x1(d.key))
                .attr('y', d => active_categories.has(d.key) ? y(d.value) : height)
                .attr('height', d => active_categories.has(d.key) ? height - y(d.value) : 0)
                .style('opacity', d => active_categories.has(d.key) ? 1 : 0);
        }
        function create_legend() {
            const legend = d3.select('#legend');
            if (legend.empty()) {
                console.warn("No #legend container found");
                return;
            }          
            legend.html('');    
            impact_categories.forEach(cat => {
                const item = legend.append('div')
                    .attr('class', 'grouped-legend-item')
                    .style('cursor', 'pointer')
                    .style('margin', '5px')
                    .style('display', 'inline-block')
                    .on('click', function() {
                        if (active_categories.has(cat.key)) {
                            active_categories.delete(cat.key);
                            d3.select(this)
                                .style('opacity', 0.4)
                                .style('text-decoration', 'line-through');
                            } else {
                                active_categories.add(cat.key);
                                d3.select(this)
                                .style('opacity', 1)
                                .style('text-decoration', 'none');
                            }
                            update_chart();
                    });
                item.append('div')
                    .attr('class', 'legend-color')
                    .style('width', '20px')
                    .style('height', '20px')
                    .style('background-color', cat.color)
                    .style('display', 'inline-block')
                    .style('margin-right', '10px');               
                item.append('div')
                    .attr('class', 'legend-text')
                    .style('display', 'inline-block')
                    .text(cat.label);
            });
        }
        window.selectAll = function(){
            if(processed_data.length === 0) return;
            active_categories = new Set(impact_categories.map(c => c.key));
            d3.selectAll('.grouped-legend-item')
                .style('opacity', 1)
                .style('text-decoration',' none');
            update_chart();
        };
        window.deselectAll = function() {
            if(processed_data.length === 0) return;
            active_categories.clear();
            d3.selectAll('.grouped-legend-item')
                .style('opacity',0.4)
                .style('text-decoration','line-through');
            update_chart();
        };
        window.showOnlySevereGrouped = function() {
            if(processed_data.length === 0) return;
            const severe_data = processed_data.find(d => d.addiction === 'High');
            if (severe_data) {
                const max_category = impact_categories.reduce((max, cat) => 
                    severe_data[cat.key] > severe_data[max.key] ? cat : max
                , impact_categories[0]);
                active_categories = new Set([max_category.key]);
                d3.selectAll('.grouped-legend-item').classed('inactive', function(d, i){
                    return impact_categories[i].key !== max_category.key;
                });
                update_chart();
            }
        };
        d3.csv("data/student_social_media_addiction.csv").then(data=>{
            console.log("Loaded", data.length, "student records for grouped bar chart");
            processed_data = process_data(data);
            active_categories = new Set(impact_categories.map(c=>c.key));
            initialize_scales();
            create_axes();
            create_legend();
            update_stats();
            update_chart();
        }).catch(error => {
            console.error("Error loading the grouped bar chart CSV file:", error);
            console.warn("Could not load grouped bar chart data file.");
        });
    }    
    document.addEventListener('DOMContentLoaded', function() {
        console.log('Initializing visualizations...');
        initializeParallelCoordinates();
        initializeGroupedBarChart();
        console.log('Visualizations initialized.');
    });

})();
