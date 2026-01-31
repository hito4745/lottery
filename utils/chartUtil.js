export const getTrendOptions = (periods, sums) => {
  return {
    xAxis: {
      type: 'category',
      data: periods
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        data: sums,
        type: 'line'
      }
    ]
  };
};