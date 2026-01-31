import * as echarts from '../../utils/ec-canvas/echarts';

Component({
  properties: {
    canvasId: {
      type: String,
      value: 'chart'
    },
    options: {
      type: Object,
      value: {}
    }
  },
  data: {
    ec: {
      lazyLoad: true
    }
  },
  methods: {
    initChart() {
      const chartComponent = this.selectComponent(`#${this.data.canvasId}`);
      chartComponent.init((canvas, width, height) => {
        const chart = echarts.init(canvas, null, {
          width: width,
          height: height
        });
        chart.setOption(this.data.options);
        return chart;
      });
    }
  }
});