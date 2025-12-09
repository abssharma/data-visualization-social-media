const connection_width   = 1600, 
      connection_height  = 500, 
      radius  = Math.min(1100, connection_height) / 2 - 40;

let is_complete = false,
    active_slice = null,
    last_hovered_slice = null,
    global_sub_slices = null,
    global_all_sub_cat = null,
    update_sub_legend_global = null,
    is_second_cahrt_complete = false,
    currentY = 0,
     is_scroll_animation_triggere = false;

const donutChart = d3.select("#donut_chart2").append("g").attr("transform", `translate(${connection_width / 2 - 50}, ${connection_height/2})`);

const legendGroup = d3.select("#donut_chart2").append("g")
  .attr("class", "legend").attr("transform", `translate(${connection_width / 2 + radius + 60}, ${connection_height / 2 - 80})`);

const piecategorys = [
  {
    category: "Staying connected with people",
    value: 17.5,
    subcategory_id: [1, 10]
  },
  {
    category: "Entertainment & passing time",
    value: 37.9,
    subcategory_id: [2, 4, 8, 9, 14, 15]
  },
  {
    category: "News & information",
    value: 15.4,
    subcategory_id:  [3, 5]
  },
  {
    category: "Shopping & inspiration",
    value: 18.6,
    subcategory_id: [6, 7, 11]
  },
  {
    category: "Expressing & prof networking",
    value: 10.6,
    subcategory_id: [12, 13]
  }
],
subPieCategories = [
    { id: 1,  category: "Keeping in touch with friends and family",        value: 12.0 },
    { id: 2,  category: "Filling spare time",                              value: 9.5 },
    { id: 3,  category: "Reading news stories",                            value: 8.5 },
    { id: 4,  category: "Finding content",                                 value: 7.3 },
    { id: 5,  category: "Seeing what’s being talked about",                value: 6.9 },
    { id: 6,  category: "Finding products to purchase",                    value: 6.6 },
    { id: 7,  category: "Finding inspiration for things to do and buy",    value: 6.5 },
    { id: 8,  category: "Watching or following sports",                    value: 5.7 },
    { id: 9,  category: "Watching live streams",                           value: 5.6 },
    { id: 10, category: "Making new contacts",                             value: 5.5 },
    { id: 11, category: "Seeing content from your favourite brands",       value: 5.5 },
    { id: 12, category: "Sharing and discussing opinions with others",     value: 5.4 },
    { id: 13, category: "Work-related networking or research",             value: 5.2 },
    { id: 14, category: "Following celebrities or influencers",            value: 4.9 },
    { id: 15, category: "Avoiding missing out on things (FOMO)",           value: 4.9 }
  ];

const color = d3.scaleOrdinal().domain(piecategorys.map(d => d.category)).range(d3.schemeSet1);

const subColor = d3.scaleOrdinal()
  .domain(subPieCategories.map(d => d.category))
  .range([ "#ff6b6b", "#ff9f43", "#feca57", "#1dd1a1", "#48dbfb", "#54a0ff", "#5f27cd",  "#ee5253", "#ff6b81", "#10ac84", 
    "#2e86de", "#341f97", "#ffa801", "#00d8d6",  "#ffb8b8"  
  ]);

const arc         = d3.arc().innerRadius(radius * 0.65).outerRadius(radius),
      arcExpanded = d3.arc().innerRadius(radius * 0.65).outerRadius(radius + 15),
      outer_label_arc = d3.arc().innerRadius(radius * 1.2).outerRadius(radius * 1.05), 
      inner_label_arc = d3.arc().innerRadius(radius * 0.8).outerRadius(radius * 0.8),
      sub_inner_arc_label = d3.arc().innerRadius(radius * 0.78).outerRadius(radius * 0.78);

function splitLegendLabel(label, chars_allowed) {
  if (label.length <= chars_allowed) return [label]
  const words = label.split(" "),
        lines = [];
  let current = ""
  words.forEach(word => {
    const curr_word = current ? current + " " + word : word
    if (curr_word.length > chars_allowed && current) {
      lines.push(current)
      current = word
    } else current = curr_word
  })

  if (current) lines.push(current);
  return lines;
}

const pie = d3.pie().value(d => d.value).sort((a,b) => a.value - b.value),
      pieData = pie(piecategorys)

const slices = donutChart.selectAll("path.vis10-main-slice").data(pieData)
  .enter().append("path").attr("class", "vis10-main-slice")
  .attr("fill", d => color(d.data.category)),
  subSlicesGroup  = donutChart.append("g"),
  subPercentGroup = donutChart.append("g");

function updateLegend(subCategories) {
  legendGroup.selectAll("*").remove();
  currentY = 0;
  const itemsData = subCategories.map(d => {
    const lines = splitLegendLabel(d.category, 26);
    return {
      data: d,
      lines: lines,
      lineCount: lines.length
    };
  });

  const items = legendGroup.selectAll("g.lenged_items")
    .data(itemsData).enter()
    .append("g").attr("class", "lenged_items")
    .attr("transform", (d) => {
      const y = currentY,
            itemHeight = (d.lineCount * 14) + 8;
       currentY += itemHeight;
      return `translate(0, ${y})`;
    });

  items.append("rect").attr("fill", d => subColor(d.data.category))
    .attr("class", "legend-color-box").attr("rx", 2).attr("ry", 2).attr("y", -7);

  const text = items.append("text").attr("x", 20).attr("y", 0).attr("class", "legend-text");

  text.each(function(d) {
    const t = d3.select(this);
    d.lines.forEach((line, i) => {
      t.append("tspan")
        .attr("x", 20)
        .attr("dy", i === 0 ? "0.9em" : "1.4em")
        .text(line);
    });
  });
}

slices.transition().duration(1800).attrTween("d", function(d) {
    const i = d3.interpolate(d.startAngle, d.endAngle);
    return function(t) {
      d.endAngle = i(t);
      return arc(d);
    }
  }).on("end", function(data, index, nodes) {
    if (index === nodes.length - 1) is_complete = true;
  });

function updateSlices() {
  if (!is_complete) return;
  const activeSlice = active_slice;

  donutChart.selectAll("path.vis10-main-slice")
    .transition().duration(200)
    .attr("d", d => (activeSlice && d === activeSlice ? arcExpanded(d) : arc(d)))
    .style("opacity", d => {
      if (!activeSlice) return 1;
      return d === activeSlice ? 1 : 0.25;
    });

  subSlicesGroup.selectAll("path").remove();
  subPercentGroup.selectAll("text").remove();
  updateLegend([]);

  if (activeSlice) {
    const ids = activeSlice.data.subcategory_id || [],
          subCategories = subPieCategories.filter(sc => ids.includes(sc.id))
    if (subCategories.length === 0) return;

    updateLegend(subCategories);
    const sliceAngleSpan = activeSlice.endAngle - activeSlice.startAngle;
    let currentAngle = activeSlice.startAngle;

    const subArcsData = subCategories.map(sc => {
      const anglePortion = sliceAngleSpan * (sc.value / activeSlice.data.value);
      const d = {
        startAngle: currentAngle,
        endAngle: currentAngle + anglePortion,
        data: sc
      };
      currentAngle += anglePortion;
      return d;
    });

    const subArc = d3.arc().innerRadius(radius * 0.65).outerRadius(radius + 15);

    subSlicesGroup.selectAll("path").data(subArcsData).enter()
      .append("path")
      .attr("d", subArc)
      .attr("fill", d => subColor(d.data.category))
      .attr("class", "sub-slice-overlay");

    donutChart.selectAll("text.percent-label")
      .transition()
      .duration(150)
      .style("opacity", 0);

    subPercentGroup.selectAll("text.sub-percent-label")
      .data(subArcsData)
      .enter()
      .append("text")
      .attr("class", "sub-percent-label")
      .attr("transform", d => `translate(${sub_inner_arc_label.centroid(d)})`)
      .attr("dy", "0.35em")
      .text(d => `${(d.data.value / activeSlice.data.value * 100).toFixed(1)}%`)
      .style("opacity", 0)
      .transition()
      .duration(200)
      .style("opacity", 1);
  } else {
    donutChart.selectAll("text.percent-label")
      .transition()
      .duration(150)
      .style("opacity", 1);

    updateLegend([]);
  }
  
  if (is_second_cahrt_complete && global_sub_slices && update_sub_legend_global) 
    highlightSubcategories(activeSlice ? activeSlice.data.subcategory_id : null);
}

function highlightSubcategories(subcategoryIds) {
  if (!global_sub_slices || !update_sub_legend_global || !global_all_sub_cat) return;
  
  if (!subcategoryIds || subcategoryIds.length === 0) {
    global_sub_slices.transition().duration(200).style("opacity", 1);
    update_sub_legend_global(global_all_sub_cat);
    return;
  }
  
  const highlightedSubCategories = global_all_sub_cat.filter(seelected_cat => 
    subcategoryIds.includes(seelected_cat.id)
  );
  
  global_sub_slices.each(function(d) {
    const isHighlighted = subcategoryIds.includes(d.data.id);
    d3.select(this).transition().duration(200).style("opacity", isHighlighted ? 1 : 0.3);
  });

  update_sub_legend_global(highlightedSubCategories);
}

donutChart.selectAll("text.category-label")
  .data(pieData).enter()
  .append("text").attr("class", "category-label")
  .attr("transform", d => `translate(${outer_label_arc.centroid(d)})`).attr("dy", "0.35em")
  .style("opacity", 0)
  .style("text-anchor", d => {
    const midAngle = (d.startAngle + d.endAngle) / 2;
    return midAngle < Math.PI ? "start" : "end";
  })
  .each(function(d) {
    const maxChars = d.data.category.length > 35 ? 13 : 17,
     lines = splitLegendLabel(d.data.category, maxChars),
      t = d3.select(this);
    
    lines.forEach((line, i) => {
      t.append("tspan") .attr("x", 0).attr("dy", i === 0 ? "0" : "1.2em")
        .text(line);
    });
  })
  .transition().delay(900).duration(900).style("opacity", 1);

donutChart.selectAll("text.percent-label")
  .data(pieData).enter()
  .append("text").attr("class", "percent-label")
  .attr("transform", d => `translate(${inner_label_arc.centroid(d)})`).attr("dy", "0.35em")
  .text(d => `${(d.data.value).toFixed(1)}%`).style("opacity", 0)
  .transition().delay(900)
  .duration(900).style("opacity", 1);

function handleSliceMouseover(event, d) {
  if (!is_complete) return;
  if (last_hovered_slice === d) return;
  last_hovered_slice = d;
  active_slice = d;
  updateSlices();
}

function handleSliceMouseout(event) {
  const r = event.relatedTarget;
  const isStillOnInteractive =
    r && r.classList &&
    (r.classList.contains("vis10-main-slice") ||
     r.classList.contains("percent-label") ||
     r.classList.contains("sub-percent-label"));
  if (!isStillOnInteractive) {
    active_slice = null;
    last_hovered_slice = null;
    updateSlices();
  }
}

slices.on("mouseover", handleSliceMouseover)
  .on("mouseout", handleSliceMouseout);

donutChart.selectAll("text.percent-label")
  .on("mouseover", handleSliceMouseover)
  .on("mouseout", handleSliceMouseout);


function getAllSubcategoriesByCategory() {
  const allSubCategories = subPieCategories.slice();
  const maxSubCategory = allSubCategories.reduce((max, current) => 
    current.value > max.value ? current : max
  );
  
  return { maxSubCategory, allSubCategories };
}

function animateSubcategoriesFromUnder() {
  if (is_scroll_animation_triggere) return;
  is_scroll_animation_triggere = true;
  
  is_second_cahrt_complete = false;

  const { maxSubCategory, allSubCategories } = getAllSubcategoriesByCategory();

  const x_center_sub_chart = connection_width * 0.28,x_center_main_chart = connection_width * 0.62,
        y_chart_center = connection_height / 2,
        inner_chart_radious = radius * 0.8;

  donutChart.transition()
    .duration(1000) .attr("transform", `translate(${x_center_sub_chart}, ${y_chart_center})`);

  legendGroup.transition() .duration(1000).style("opacity", 0);

  const sub_pie_chart = d3.select("#donut_chart2").append("g").attr("class", "subcategory-pie-chart")
    .attr("transform", `translate(${x_center_main_chart}, ${y_chart_center})`).style("opacity", 0);
  
  const sub_pie_date = d3.pie().value(d => d.value).sort((a, b) => b.value - a.value)(allSubCategories);

  const subArc = d3.arc().innerRadius(inner_chart_radious * 0.65).outerRadius(inner_chart_radious),
  sub_inner_arc_label = d3.arc().innerRadius(inner_chart_radious * 0.8).outerRadius(inner_chart_radious * 0.8);
  
  const subSlices = sub_pie_chart.selectAll("path.sub-slice").data(sub_pie_date)
    .enter().append("path") .attr("class", "sub-slice")
.attr("fill", d => subColor(d.data.category))
    .attr("d", d => {
      return subArc({
        startAngle: d.startAngle,
        endAngle: d.startAngle,
        data: d.data
      });
    });
  global_sub_slices = subSlices;
  global_all_sub_cat = allSubCategories;
  const maxSlice = subSlices.filter(d => d.data.id === maxSubCategory.id);
  maxSlice.attr("class", "sub-slice max-slice");

  sub_pie_chart.transition().duration(800).delay(500).style("opacity", 1);
  subSlices.transition().duration(1500)
    .delay((d, i) => 700 + i * 100)
    .attrTween("d", function(d) {
      const interpolate = d3.interpolate(d.startAngle, d.endAngle);
      return function(t) {
        return subArc({
          startAngle: d.startAngle,
          endAngle: interpolate(t),
          data: d.data
        });
      };
    }).on("end", function(_, i, nodes) {
      if (i === nodes.length - 1) {
        is_second_cahrt_complete = true;
        
        if (active_slice && global_sub_slices && update_sub_legend_global) 
          highlightSubcategories(active_slice.data.subcategory_id)
      }
    });

  const subPercentLabels = sub_pie_chart.selectAll("text.sub-percent-label").data(sub_pie_date)
    .enter().append("text").attr("class", "sub-percent-label").attr("transform", d => `translate(${sub_inner_arc_label.centroid(d)})`)
    .attr("dy", "0.35em")
    .style("pointer-events", "none")
    .text(d => `${d.data.value}%`)
    .style("opacity", 0);

  subPercentLabels.transition().duration(300).delay((d, i) => 2200 + i * 50).style("opacity", 1);

  const legendX = x_center_main_chart + inner_chart_radious + 50; 
  const subLegendGroup = d3.select("#donut_chart2")
    .append("g")
    .attr("class", "subcategory-legend")
    .attr("transform", `translate(${legendX}, ${y_chart_center - 200})`)
    .style("opacity", 0);
  
  const updateSubLegend = function(subCategories) {
    subLegendGroup.selectAll("*").remove();
    
    if (!subCategories || subCategories.length === 0) subCategories = allSubCategories;
    
    const positions = [];
    let currentY = 0;
    
    subCategories.forEach((d, i) => {
      const lines = splitLegendLabel(d.category, 25), lineCount = lines.length,
       itemHeight = (lineCount * 14) + 22;
      positions.push({
        x: 0,
        y: currentY,
        height: itemHeight
      });
      
      currentY += itemHeight;
    });
    
    const items = subLegendGroup.selectAll("g.sub-legend-item")
      .data(subCategories).enter().append("g").attr("class", "sub-legend-item")
      .attr("transform", (d, i) => `translate(${positions[i].x}, ${positions[i].y})`);

    items.append("rect").attr("width", 14)
      .attr("height", 14).attr("rx", 2)
      .attr("ry", 2).attr("fill", d => subColor(d.category)).attr("class", "sub-legend-color-box")
      .attr("y", -7);

    const text = items.append("text").attr("x", 20)
      .attr("y", 0).attr("class", "sub-legend-text");

    text.each(function(d) {
      const lines = splitLegendLabel(d.category, 25),
       t = d3.select(this);
      lines.forEach((line, i) => {
        t.append("tspan")
          .attr("x", 20)
          .attr("dy", i === 0 ? "0.35em" : "1.4em")
          .text(line);
      });
    });
  };

  update_sub_legend_global = updateSubLegend;
  updateSubLegend(allSubCategories);
  subLegendGroup.transition().duration(600)
    .delay(800).style("opacity", 1);
  const subChartTitle = sub_pie_chart
    .append("text").attr("class", "sub-chart-title")
    .attr("text-anchor", "middle").attr("y", -inner_chart_radious - 40)
    .text("All Subcategories").style("opacity", 0)

  subChartTitle.transition().duration(600).delay(600).style("opacity", 1)

  const maxLabelGroup = sub_pie_chart
    .append("g")
    .attr("class", "max-contribution-indicator")
    .style("opacity", 0);

  const maxSliceData = sub_pie_date.find(d => d.data.id === maxSubCategory.id)

  if (maxSliceData) {
    const maxLabelArc = d3.arc().innerRadius(inner_chart_radious * 1.2).outerRadius(inner_chart_radious * 1.2);
    
    maxLabelGroup.append("text")
      .attr("class", "max-label-text").attr("transform", `translate(${maxLabelArc.centroid(maxSliceData)})`)
      .attr("text-anchor", "middle").attr("dy", "0.35em")
      .text("Max: " + maxSubCategory.value + "%");

    maxLabelGroup.transition().duration(600).delay(3000).style("opacity", 1);
  }
  const defs = d3.select("#donut_chart2").append("defs"),
  arrowMarker = defs.append("marker").attr("id", "arrowhead").attr("markerWidth", 10)
  .attr("markerHeight", 10).attr("refX", 9).attr("refY", 3).attr("orient", "auto")
  .attr("markerUnits", "strokeWidth");
  arrowMarker.append("path").attr("class", "arrow-path").attr("d", "M0,0 L0,6 L9,3 z");
  
  const connection_line = d3.select("#donut_chart2")
    .append("line").attr("class", "connection-line")
    .attr("x1", x_center_sub_chart + radius + 15).attr("y1", y_chart_center)
    .attr("x2", x_center_main_chart - inner_chart_radious - 15).attr("y2", y_chart_center)
    .attr("marker-end", "url(#arrowhead)").style("opacity", 0);

  connection_line.transition().duration(800)
    .delay(1200).style("opacity", 0.6);
}

const observerOptions = {
  root: null,
  rootMargin: '0px',
  threshold: 0.5
};

const chartObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && is_complete && !is_scroll_animation_triggere) {
      setTimeout(() => {
        animateSubcategoriesFromUnder();
      }, 500);
    }
  });
}, observerOptions);

const chartSection = document.getElementById('chart-section');
if (chartSection) chartObserver.observe(chartSection);

let scrollTimeout;
window.addEventListener('scroll', () => {
  clearTimeout(scrollTimeout);
  scrollTimeout = setTimeout(() => {
    const chartSectionRect = document.getElementById('chart-section')?.getBoundingClientRect();
    if (chartSectionRect && chartSectionRect.top < window.innerHeight * 0.7 && 
        chartSectionRect.bottom > window.innerHeight * 0.3 && is_complete && !is_scroll_animation_triggere) {
      setTimeout(() => {
        animateSubcategoriesFromUnder();
      }, 300);
    }
  }, 100);
});

function create_vis11() {
  const svg = d3.select("#connection2");
  if (svg.empty()) return;

  const margin = { top: 40, right: 40, bottom: 40, left: 60 },
   innerWidth = +svg.attr("width") - margin.left - margin.right,
  innerHeight = +svg.attr("height") - margin.top - margin.bottom;

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);

  const data = [
    {
      date: new Date(2019, 11, 1),
      label: "2019-12",
      cases: "0 (baseline)",
      onlineChange: 0,
      offlineIndex: 1.00,
      onlineHighlight: "Normal social & work patterns",
      offlineHighlight: "No restrictions in place"
    },
    {
      date: new Date(2020, 2, 1),
      label: "2020-03",
      cases: "~850,000",
      onlineChange: 5,
      offlineIndex: 0.95,
      onlineHighlight: "Online platforms start seeing early growth",
      offlineHighlight: "Mobility begins to dip, mild travel restrictions emerge"
    },
    {
      date: new Date(2020, 3, 1),
      label: "2020-04",
      cases: "~3,000,000",
      onlineChange: 45,
      offlineIndex: 0.50,
      onlineHighlight: "Remote work, Zoom calls, streaming spike",
      offlineHighlight: "Shops closed, global stay-at-home orders"
    },
    {
      date: new Date(2020, 5, 1),
      label: "2020-06",
      cases: "~10,000,000",
      onlineChange: 10,
      offlineIndex: 0.85,
      onlineHighlight: "Social media & messaging steady post-peak",
      offlineHighlight: "Lockdowns ease, mobility begins to return"
    },
    {
      date: new Date(2021, 0, 1),
      label: "2021-01",
      cases: "~100,000,000",
      onlineChange: 20,
      offlineIndex: 0.80,
      onlineHighlight: "Digital routines deepen during winter wave",
      offlineHighlight: "Partial shutdowns and reduced mobility"
    },
    {
      date: new Date(2021, 7, 1),
      label: "2021-08",
      cases: "~210,000,000",
      onlineChange: 15,
      offlineIndex: 0.70,
      onlineHighlight: "Hybrid work & continued digital engagement",
      offlineHighlight: "Delta wave prompts new restrictions"
    },
    {
      date: new Date(2022, 0, 1),
      label: "2022-01",
      cases: "~360,000,000",
      onlineChange: 25,
      offlineIndex: 0.85,
      onlineHighlight: "Information seeking, remote tools still strong",
      offlineHighlight: "Mild caution returns, Omicron slows mobility"
    },
    {
      date: new Date(2022, 11, 1),
      label: "2022-12",
      cases: "~650,000,000",
      onlineChange: 15,
      offlineIndex: 0.95,
      onlineHighlight: "Online use stabilizes at elevated levels",
      offlineHighlight: "Most restrictions lifted, mobility resumes"
    },
    {
      date: new Date(2023, 11, 1),
      label: "2023-12",
      cases: "~770,000,000",
      onlineChange: 10,
      offlineIndex: 1.00,
      onlineHighlight: "Digital habits now part of daily life",
      offlineHighlight: "Offline world fully reopened"
    }
  ];
  
  data.forEach(d => {
    d.offlineChange = (d.offlineIndex - 1) * 100;
  });

  const x = d3.scaleTime().domain(d3.extent(data, d => d.date)).range([0, innerWidth]),
        y = d3.scaleLinear().domain([-70, 70]).range([innerHeight, 0]),
  line_area = d3.area().x(d => x(d.date)).y0(() => y(0)).y1(d => y(d.onlineChange)).curve(d3.curveMonotoneX),
  line_off_area = d3.area().x(d => x(d.date)).y0(() => y(0)).y1(d => y(d.offlineChange)).curve(d3.curveMonotoneX);
  const bands = [
    {
      label: "First lockdown",
      start: new Date(2020, 2, 1),
      end:   new Date(2020, 5, 30)
    },
    {
      label: "Delta wave",
      start: new Date(2021, 6, 1),
      end:   new Date(2021, 9, 30)
    },
    {
      label: "Omicron / adaptations",
      start: new Date(2021, 11, 1),
      end:   new Date(2022, 2, 28)
    }
  ];

  const bandGroup = g.append("g").attr("class", "connection2-bands")

  const band_labelss = bandGroup.selectAll("text")
    .data(bands).enter().append("text").attr("x", d => (x(d.start) + x(d.end)) / 2)
    .attr("y", y(60)).attr("text-anchor", "middle")
    .attr("fill", "#444").style("font-size", "11px")
    .style("opacity", 0).text(d => d.label);

  band_labelss.transition().duration(900).delay(450).style("opacity", 1);

  const x_axis_years = d3.axisBottom(x).ticks(d3.timeYear.every(1)).tickFormat(d3.timeFormat("%Y"));
  const month_display = d3.timeFormat("%m"),
  xAxisMonths = d3.axisBottom(x).ticks(d3.timeMonth.every(3))
  .tickFormat(d => {
    return d.getMonth() === 0 ? "" : month_display(d);
  });

  const yAxis = d3.axisLeft(y).tickValues([-60, -30, 0, 30, 60]).tickFormat(d => `${d}%`),
  xAxisBottomYears = g.append("g").attr("class", "connection2-axis connection2-axis-x connection2-axis-years")
    .attr("transform", `translate(0,${innerHeight})`).style("opacity", 0)
    .call(x_axis_years);

  const xAxisBottomMonths = g.append("g")
    .attr("class", "connection2-axis connection2-axis-x connection2-axis-months").attr("transform", `translate(0,${innerHeight})`)
    .style("opacity", 0).call(xAxisMonths.tickSize(4));

  const yAxisGroup = g.append("g")
    .attr("class", "connection2-axis connection2-axis-y").style("opacity", 0)
    .call(yAxis);

  xAxisBottomYears.transition().duration(800).delay(200).style("opacity", 1);
  xAxisBottomMonths.transition().duration(800).delay(200).style("opacity", 1);
  yAxisGroup.transition().duration(800).delay(200).style("opacity", 1);

  g.append("line").attr("x1", 0)
    .attr("x2", innerWidth).attr("y1", y(0))
    .attr("y2", y(0))
    .attr("stroke", "#999").attr("stroke-width", 1);

  const baseline_on_line = data.map(d => ({ ...d, onlineChange: 0 })),
   baseline_off_line = data.map(d => ({ ...d, offlineChange: 0 }));

  const onlinePath = g.append("path").datum(baseline_on_line).attr("class", "connection2-area-online")
    .attr("d", line_area);

  onlinePath.transition().duration(1400).delay(400).attrTween("d", function() {
      const interp = d3.interpolateArray(baseline_on_line, data);
      return t => line_area(interp(t));
    });

  const offlinePath = g.append("path").datum(baseline_off_line)
    .attr("class", "connection2-area-offline").attr("d", line_off_area);

  offlinePath
    .transition().duration(1400)
    .delay(550).attrTween("d", function() {
      const interp = d3.interpolateArray(baseline_off_line, data);
      return t => line_off_area(interp(t));
    });

  const points_group = g.append("g").attr("class", "connection2-points");

  const points_on_line = points_group.selectAll("circle.connection2-point-online")
    .data(data)
    .enter().append("circle").attr("class", "connection2-point-online")
    .attr("cx", d => x(d.date)).attr("cy", d => y(d.onlineChange))
    .attr("r", 3.5).style("opacity", 0);

  points_on_line.transition().duration(600).delay(1100).style("opacity", 1);

  const points_off_line = points_group.selectAll("circle.connection2-point-offline")
    .data(data)
    .enter().append("circle").attr("class", "connection2-point-offline").attr("cx", d => x(d.date))
    .attr("cy", d => y(d.offlineChange)).attr("r", 3.5).style("opacity", 0);

  points_off_line.transition().duration(600).delay(1200).style("opacity", 1);

  const onlineLabels = points_group.selectAll("text.connection2-label-online")
    .data(data).enter()
    .append("text").attr("class", "connection2-label-online").attr("x", d => x(d.date))
    .attr("y", d => y(d.onlineChange) - 8).attr("text-anchor", "middle")
    .text(d => `${d.onlineChange >= 0 ? "+" : ""}${d.onlineChange}%`).style("opacity", 0);

  onlineLabels.transition().duration(600).delay(1250)
    .style("opacity", 1);

  const offlineLabels = points_group.selectAll("text.connection2-label-offline")
    .data(data).enter()
    .append("text").attr("class", "connection2-label-offline").attr("x", d => x(d.date))
    .attr("y", d => y(d.offlineChange) + 14)
    .attr("text-anchor", "middle")
    .text(d => `${d.offlineChange.toFixed(0)}%`)
    .style("opacity", 0);

  offlineLabels.transition().duration(600).delay(1300).style("opacity", 1);

  const focus_line = g.append("line").attr("class", "connection2-focus-line")
    .attr("y1", 0).attr("y2", innerHeight).style("opacity", 0);

  const tool_tip_group = g.append("g").attr("class", "connection2-tooltip").style("opacity", 0),
  tooltipBg = tool_tip_group.append("rect")
    .attr("fill", "white").attr("stroke", "#ccc").attr("rx", 4)
    .attr("ry", 4).attr("opacity", 0.9),
    tooltipText = tool_tip_group.append("text").attr("x", 8).attr("y", 14)
    .style("font-size", "11px").style("fill", "#222");

  function showTooltip(event, d, mode) {
    focus_line.attr("x1", x(d.date)).attr("x2", x(d.date)).style("opacity", 0.6);
    const lines = [`Cases: ${d.cases}`];
    if (mode === "online") lines.push(d.onlineHighlight || "Online behaviour highlight unavailable")
    else lines.push(d.offlineHighlight || "Offline behaviour highlight unavailable")
    tooltipText.selectAll("tspan").remove()
    lines.forEach((line, i) => {
      tooltipText.append("tspan") .attr("x", 8).attr("dy", i === 0 ? "0" : "1.3em").text(line);
    });

    const bbox = tooltipText.node().getBBox();
    tooltipBg.attr("width", bbox.width + 16).attr("height", bbox.height + 12);

    let tx = x(d.date) + 10;
    if (tx + bbox.width + 20 > innerWidth) {
      tx = x(d.date) - bbox.width - 26;
    }
    const ty = mode === "online" ? y(d.onlineChange) - 40 : y(d.offlineChange) + 20;
    tool_tip_group.attr("transform", `translate(${tx},${ty})`).style("opacity", 1);
  }

  function hideTooltip() {
    focus_line.style("opacity", 0);
    tool_tip_group.style("opacity", 0);
  }
  points_on_line.on("mouseover", function(event, d) { showTooltip(event, d, "online"); }).on("mouseout", hideTooltip);

  points_off_line.on("mouseover", function(event, d) { showTooltip(event, d, "offline"); }).on("mouseout", hideTooltip);
}
let connection2Triggered = false;
const vis11_observer_opts = {
  root: null,
  rootMargin: '0px',
  threshold: 0.4
};
const connection2Observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !connection2Triggered) {
      connection2Triggered = true;
      create_vis11();
    }
  });
}, vis11_observer_opts);

const connection2Section = document.getElementById('visualization11');
if (connection2Section) connection2Observer.observe(connection2Section);

let connection2ScrollTimeout;
window.addEventListener('scroll', () => {
  if (connection2Triggered) return;
  clearTimeout(connection2ScrollTimeout);
  connection2ScrollTimeout = setTimeout(() => {
    const sectionRect = document.getElementById('visualization11')?.getBoundingClientRect();
    if (sectionRect && sectionRect.top < window.innerHeight * 0.7 &&
        sectionRect.bottom > window.innerHeight * 0.3 && !connection2Triggered) {
      connection2Triggered = true;
      create_vis11();
    }
  }, 100);
});


function create_vis12() {
  const connection_width_2 = 1600,
  mapHeight = 700
  let margin = { top: 60, right: 40, bottom: 30, left: 40 }; 

  const svg = d3.select("#connection3")
    .attr("viewBox", `0 0 ${connection_width_2} ${mapHeight}`).attr("preserveAspectRatio", "xMidYMid meet")
    .style("width", "100%").style("height", "auto").style("max-width", "1600px").style("display", "block")
    .style("overflow", "visible");

  svg.selectAll("*").remove();
  const defs = svg.append("defs"),
   g = svg.append("g"),
   projection = d3.geoNaturalEarth1().scale(connection_width_2 / 6.3).translate([connection_width_2 / 2, mapHeight / 2]);
   path = d3.geoPath().projection(projection);

  const colorScale = d3.scaleSequential(d3.interpolateYlOrRd).domain([0, 100]);

  let currentYear = 2007;
  const years = [];
  for (let y = 2000; y <= 2023; y++) years.push(y);

  // Note: When opening as file://, browsers block external requests due to CORS
  // Solution: Run a local server (e.g., 'python -m http.server' or 'npx http-server')
  const worldMapUrls = [
    "https://unpkg.com/world-atlas@2/countries-110m.json",
    "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json",
    "https://raw.githubusercontent.com/topojson/world-atlas/master/countries-110m.json"
  ];

  d3.csv("data/internet_usage.csv").then(csvData => {
    let internetData = {};
    csvData.forEach(d => {
      const country_code = d["Country Code"],
            country_name = d["Country Name"];
      if (!internetData[country_code]) {
        internetData[country_code] = {
          name: country_name,
          data: {}
        };
      }
      years.forEach(year => {
        const value = d[year.toString()];
        if (value && value !== ".." && value !== "") {
          const numValue = parseFloat(value);
          if (!isNaN(numValue)) internetData[country_code].data[year] = numValue;
        }
      });
    });

    Object.keys(internetData).forEach(country_code => {
      let lastKnownValue = null;
      years.forEach(year => {
        if (internetData[country_code].data.hasOwnProperty(year) && !isNaN(internetData[country_code].data[year])) {
          lastKnownValue = internetData[country_code].data[year];
        } else if (lastKnownValue != null)  internetData[country_code].data[year] = lastKnownValue;
      });
    });
    let world_data_retreival = null, useTopoJSON = true;

    world_data_retreival = d3.json(worldMapUrls[0])
      .catch(() => {
        return d3.json(worldMapUrls[1]);
      })
      .catch(() => {
        useTopoJSON = false;
        return d3.json(worldMapUrls[2]);
      })
      .catch(error => {
        console.error("All world map sources failed:", error);
        throw error;
      });

    world_data_retreival.then(world => {
      let countries;
      if (useTopoJSON && world.objects && world.objects.countries) countries = topojson.feature(world, world.objects.countries);
      else if (world.features) countries = world;
      else throw new Error("Unknown world map format");
      
      const nameToCode = {};
      csvData.forEach(d => {
        const code = d["Country Code"], name = d["Country Name"],
        normalised_name = name.toLowerCase().trim();
        nameToCode[normalised_name] = code;
        nameToCode[normalised_name.replace(/[^a-z0-9]/g, '')] = code;
      });
      function getcountry_code(feature) {
        if (feature.id) return feature.id;
        const props = feature.properties || {};
        return props.ISO_A3 || props.iso_a3 || props.ISO_A3_EH || props.ISO_A3_UN || props.ADM0_A3 || props.adm0_a3 || props.ISO3 ||
               props.iso3 || null;
      }

      function get_usage_for_country(feature, year) {
        function finding_last_available_time(code, curr_year) {
          if (!internetData[code] || !internetData[code].data) return null;
          
          if (internetData[code].data.hasOwnProperty(curr_year) &&  !isNaN(internetData[code].data[curr_year])) return internetData[code].data[curr_year];

          for (let y = curr_year - 1; y >= years[0]; y--) {
            if (internetData[code].data.hasOwnProperty(y) &&  !isNaN(internetData[code].data[y])) return internetData[code].data[y];
          }
          return null;
        }

        let country_code = getcountry_code(feature);
        if (country_code) {
          let value = finding_last_available_time(country_code, year);
          if (value != null) return value;
          const upperCode = country_code.toUpperCase();
          if (upperCode !== country_code) {
            value = finding_last_available_time(upperCode, year);
            if (value != null) return value;
          }
        }
        
        const props = feature.properties || {},
         country_name = props.NAME || props.NAME_LONG || props.name || props.ADMIN || props.admin;
        if (country_name) {
          const normalised_name = country_name.toLowerCase().trim(),
                matchedCode = nameToCode[normalised_name] || nameToCode[normalised_name.replace(/[^a-z0-9]/g, '')];
          if (matchedCode) {
            const value = finding_last_available_time(matchedCode, year);
            if (value != null) return value;
          }
        }
        return null;
      }

      let matched_count = 0,
       unmatched_sample = [];
      countries.features.forEach(d => {
        const code = getcountry_code(d),
         usage = get_usage_for_country(d, currentYear);
        if (usage != null)  matched_count++;
        else if (unmatched_sample.length < 5) {
          unmatched_sample.push({
            id: d.id,
            props: Object.keys(d.properties || {}),
            name: d.properties?.NAME || d.properties?.name || d.properties?.ADMIN,
            code: code
          });
        }
      });
    
    const tooltip = d3.select("body").append("div")
      .attr("class", "connection3-tooltip").style("opacity", 0).style("position", "absolute")
      .style("background", "rgba(0, 0, 0, 0.8)").style("color", "white")
      .style("padding", "8px 12px").style("border-radius", "4px")
      .style("font-size", "12px").style("pointer-events", "none")

    const countries_group = g.append("g").attr("class", "countries").attr("clip-path", "url(#map-clip)");

    const countryPaths = countries_group.selectAll("path")
      .data(countries.features).enter().append("path")
      .attr("d", path).attr("fill", d => {
        const usage = get_usage_for_country(d, currentYear)
        if (usage != null && !isNaN(usage) && usage >= 0)  return colorScale(Math.min(100, Math.max(0, usage)));
        return "#ddd";
      })
      .attr("stroke", "#fff").attr("stroke-width", 0.5).style("opacity", 0)
      .on("mouseover", function(event, d) {
        const usage = get_usage_for_country(d, currentYear)
        if (usage != null) {
          d3.select(this).attr("stroke", "#333").attr("stroke-width", 2);

          tooltip.transition().duration(200).style("opacity", 0.9);

          const country_code = getcountry_code(d),
          country_name = (country_code && internetData[country_code]?.name) || 
                              internetData[country_code?.toUpperCase()]?.name || d.properties?.NAME || 
                              d.properties?.NAME_LONG || d.properties?.name || d.properties?.ADMIN ||
                              d.properties?.admin || "Unknown";
          tooltip.html(`${country_name}<br/>Internet Usage: ${usage.toFixed(1)}%`).style("left", (event.pageX + 10) + "px")
            .style("top", (event.pageY - 28) + "px");
        }
      })
      .on("mouseout", function(event, d) { d3.select(this)
          .attr("stroke", "#fff") .attr("stroke-width", 0.5);

        tooltip.transition().duration(200).style("opacity", 0);
      })
      .on("mousemove", function(event) {
        tooltip.style("left", (event.pageX + 10) + "px").style("top", (event.pageY - 28) + "px");
      });

    countryPaths.transition().duration(1000).delay((d, i) => i * 0.5).style("opacity", 1);

    const legendGroup = g.append("g")
      .attr("class", "connection3-legend")
      .attr("transform", `translate(${margin.left}, ${mapHeight * 0.55})`)
      .style("opacity", 0);

    const legendWidth = 20,
    legendHeight = 200;
    legendSteps = 100;

    const gradient = defs.append("linearGradient").attr("id", "connection3-legend-gradient")
      .attr("x1", "0%").attr("x2", "0%").attr("y1", "100%").attr("y2", "0%");

    for (let i = 0; i <= legendSteps; i++) {
      const value = (i / legendSteps) * 100;
      gradient.append("stop").attr("offset", `${(i / legendSteps) * 100}%`).attr("stop-color", colorScale(value));
    }

    legendGroup.append("rect")
      .attr("width", legendWidth).attr("height", legendHeight).attr("fill", "url(#connection3-legend-gradient)")
      .attr("stroke", "#333").attr("stroke-width", 1);

    legendGroup.append("text")
      .attr("x", legendWidth / 2).attr("y", -10)
      .attr("text-anchor", "middle").style("font-size", "12px").style("font-weight", "600")
      .style("fill", "#333").text("Internet Usage %");

    const lenegd_values = [0, 25, 50, 75, 100];
    lenegd_values.forEach((value, i) => {
      const yPos = legendHeight - (value / 100) * legendHeight;
      
      legendGroup.append("line").attr("x1", legendWidth)
        .attr("x2", legendWidth + 5).attr("y1", yPos)
        .attr("y2", yPos).attr("stroke", "#333").attr("stroke-width", 1);

      legendGroup.append("text")
        .attr("x", legendWidth + 8).attr("y", yPos + 4)
        .style("font-size", "11px").style("fill", "#333").text(`${value}%`);
    });
    legendGroup.transition() .duration(1000).delay(500)
      .style("opacity", 1);

    const controls_container = d3.select("#connection3-controls");
    controls_container.selectAll("*").remove();
    
    const sliderWrapper = controls_container.append("div").style("position", "relative")
      .style("width", "100%").style("margin", "0 auto")
      .style("padding", "0").style("box-sizing", "border-box")
      .style("overflow", "visible");

    const controlsPadding = 40,
    slider_width = connection_width_2 - (controlsPadding * 2);

    const yearSlider = sliderWrapper.append("input")
      .attr("type", "range").attr("class", "connection3-slider")
      .attr("min", 2000).attr("max", 2023).attr("value", currentYear)
      .attr("step", 1).style("width", "100%").style("display", "block").style("max-width", slider_width + "px")
      .style("margin", "0 auto").on("input", function() {
        const year = +this.value;
        update_map(year);
      });
    const sliderTicksContainer = sliderWrapper.append("div")
      .attr("class", "connection3-slider-ticks").style("position", "relative")
      .style("width", "100%")
      .style("max-width", slider_width + "px").style("height", "25px").style("margin", "5px auto 0").style("box-sizing", "border-box")
      .style("overflow", "visible");

    const tickValues = [];
    for (let y = 2000; y <= 2022; y += 2) tickValues.push(y)
    tickValues.push(2023)

    const label_padding = 30,
    scale_tick = d3.scaleLinear().domain([2000, 2023]).range([label_padding, slider_width - label_padding])
    const tickSvg = sliderTicksContainer.append("svg")
      .attr("viewBox", `-${label_padding} 0 ${slider_width + (label_padding * 2)} 25`)
      .attr("preserveAspectRatio", "xMidYMid meet").style("width", "100%").style("height", "25px").style("display", "block")
      .style("overflow", "visible");

    const tickGroup = tickSvg.append("g").attr("transform", `translate(${label_padding}, 0)`);

    tickGroup.selectAll("line")
      .data(tickValues)
      .enter()
      .append("line")
      .attr("x1", d => scale_tick(d))
      .attr("x2", d => scale_tick(d))
      .attr("y1", 0)
      .attr("y2", 4)
      .attr("stroke", "#666")
      .attr("stroke-width", 1);

    const textLabels = tickGroup.selectAll("text")
      .data(tickValues).enter().append("text").attr("x", d => scale_tick(d))
      .attr("y", 20)
      .style("font-size", "10px").style("fill", "#666")
      .text(d => d);

    textLabels.each(function(d) {
      const textElem = d3.select(this);
      if (d === 2000)  textElem.attr("text-anchor", "start")
      else if (d === 2023) textElem.attr("text-anchor", "end");
      else textElem.attr("text-anchor", "middle");
    });

    function update_map(year) {
      currentYear = year;
      countryPaths.transition().duration(300)
        .attr("fill", d => {
          const usage = get_usage_for_country(d, year);
          if (usage != null && !isNaN(usage) && usage >= 0) return colorScale(Math.min(100, Math.max(0, usage)));
          return "#ddd";
        });
      yearSlider.property("value", year);
    }
    }).catch(error => {
      console.error("Error loading world map:", error);
      const is_file_protocol = window.location.protocol === 'file:';
      
      svg.append("text").attr("x", connection_width_2 / 2)
      .attr("y", mapHeight / 2 - 30).attr("text-anchor", "middle").style("fill", "red")
        .style("font-size", "14px").style("font-weight", "bold")
        .text("Error loading world map data.");
      
      if (is_file_protocol) {
        svg.append("text")
          .attr("x", connection_width_2 / 2).attr("y", mapHeight / 2)
          .attr("text-anchor", "middle").style("fill", "#666").style("font-size", "12px")
          .text("Browsers block external requests when opening files directly.");
        
        svg.append("text").attr("x", connection_width_2 / 2)
          .attr("y", mapHeight / 2 + 20).attr("text-anchor", "middle")
          .style("fill", "#0066cc").style("font-size", "12px")
          .text("Solution: Run 'python -m http.server' in this folder, then open http://localhost:8000");
      } else {
        svg.append("text").attr("x", connection_width_2 / 2)
          .attr("y", mapHeight / 2 + 10).attr("text-anchor", "middle")
          .style("fill", "#666").style("font-size", "12px")
          .text("Please check your internet connection and try again.");
      }
    });
  }).catch(error => {
    console.error("Error loading CSV:", error);
    svg.append("text").attr("x", connection_width_2 / 2)
      .attr("y", mapHeight / 2).attr("text-anchor", "middle").style("fill", "red").style("font-size", "14px")
      .text("Error loading internet usage data. Make sure internet_usage.csv is in the data folder.");
  });
}
let triggered_vis_connection3 = false;
const connection3_observor_opts = {
  root: null,
  rootMargin: '0px',
  threshold: 0.4
};

const connection3Observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting && !triggered_vis_connection3) {
      triggered_vis_connection3 = true;
      create_vis12();
    }
  });
}, connection3_observor_opts);

const connection3_section = document.getElementById('visualization12');
if (connection3_section) connection3Observer.observe(connection3_section);

let connection3ScrollTimeout;
window.addEventListener('scroll', () => {
  if (triggered_vis_connection3) return;
  clearTimeout(connection3ScrollTimeout);
  connection3ScrollTimeout = setTimeout(() => {
    const sectionRect = document.getElementById('visualization12')?.getBoundingClientRect();
    if (sectionRect && sectionRect.top < window.innerHeight * 0.7 && sectionRect.bottom > window.innerHeight * 0.3 &&
        !triggered_vis_connection3) {
      triggered_vis_connection3 = true;
      create_vis12();
    }
  }, 100);
});