// tableRow 组件 — 每一行独立作用域，picker 事件不再依赖 mark/data-id
Component({
  properties: {
    row: { type: Object, value: {} },
    index: { type: Number, value: 0 },
  },

  methods: {
    /** 输入事件：姓名 / 房间号 / 入住天数 */
    onInput(e) {
      const field = e.currentTarget.dataset.field;
      const value = e.detail.value;
      this.triggerEvent('rowinput', { index: this.properties.index, field, value });
    },

    /** 日期选择确认（直接用 this.properties.index，无任何传值问题） */
    onDateChange(e) {
      const value = e.detail.value;
      this.triggerEvent('datechange', { index: this.properties.index, value });
    },

    /** 删除行 */
    onDelete() {
      this.triggerEvent('delete', { index: this.properties.index });
    },
  },
});
