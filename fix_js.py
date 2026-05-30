# Fix: Append the rest of the JS to the partial file
js_rest = '''

  confirmAddRoom() {
    var roomNum = (this.data.newRoomNumber || "").trim();
    if (!roomNum) { wx.showToast({ title: "请输入房间号", icon: "none" }); return; }
  },
};
'''

with open('miniprogram/pages/index/index.js', 'a', encoding='utf-8') as f:
    f.write(js_rest)
print('appended')
