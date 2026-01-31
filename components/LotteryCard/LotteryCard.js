Component({
  properties: {
    name: {
      type: String,
      value: ''
    },
    type: {
      type: String,
      value: ''
    }
  },
  methods: {
    onTap() {
      this.triggerEvent('tap', { name: this.data.name, type: this.data.type });
    }
  }
});