Page({
  data: {
    rooms: [], headers: [], tableData: [], totalBeds: 0,
    showAddRoomModal: false, showGuestModal: false,
    newRoomNumber: "", newBedCount: "1",
    selectedFlatIndex: -1,
    selectedDateStr: "", selectedDateLabel: "",
    selectedRoomInfo: "",
    guestName: "", guestDays: "1",
    isEditing: false, editingGuestId: "",
    editingGuestExpired: false,
  },
  onLoad() {
    // 清空之前损坏的数据
    try { wx.removeStorageSync('guestRoomData'); } catch(e) {}
    this.setData({ rooms: [], headers: [], tableData: [], totalBeds: 0 });
  },
  onShow() {
    // 不自动刷新，避免数据量过大
  },
  loadData() {
    try {
      var saved = wx.getStorageSync("guestRoomData");
      if (saved && Array.isArray(saved) && saved.length > 0) { this.setData({ rooms: saved }); return; }
    } catch(e) {}
    this.setData({ rooms: [] });
  },
  saveData() {
    try { wx.setStorageSync("guestRoomData", this.data.rooms); } catch(e) { console.error(e); }
  },
  formatDate(d) {
    var y = d.getFullYear();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return y + "-" + (m < 10 ? "0" + m : "" + m) + "-" + (day < 10 ? "0" + day : "" + day);
  },
  parseDate(str) {
    if (!str) return null;
    var p = str.split("-");
    if (p.length !== 3) return null;
    return new Date(parseInt(p[0]), parseInt(p[1]) - 1, parseInt(p[2]));
  },
  getTodayStr() { return this.formatDate(new Date()); },
  daysBetween(s1, s2) {
    var d1 = this.parseDate(s1);
    var d2 = this.parseDate(s2);
    if (!d1 || !d2) return -1;
    return Math.round((d2 - d1) / 86400000);
  },
  refreshTable() {
    this.autoDeleteExpired();
    var rooms = this.data.rooms;
    if (!rooms || rooms.length === 0) { this.setData({ headers: [], tableData: [], totalBeds: 0 }); return; }
    var today = new Date();
    var todayStr = this.getTodayStr();
    var headers = [];
    for (var i = -1; i <= 30; i++) {
      var d = new Date(today); d.setDate(today.getDate() + i);
      var ds = this.formatDate(d);
      var occ = 0;
      for (var r = 0; r < rooms.length; r++) {
        if (this.findGuestOnDate(rooms[r], ds)) occ++;
      }
      var lbl = (i === -1 ? "昨天" : (i === 0 ? "今天" : (d.getMonth() + 1) + "/" + d.getDate()));
      headers.push({ dateStr: ds, label: lbl, remaining: rooms.length - occ, isYesterday: i === -1, isToday: i === 0 });
    }
    var tableData = [];
    for (var fi = 0; fi < rooms.length; fi++) {
      var room = rooms[fi];
      var cells = [];
      for (var hi = 0; hi < headers.length; hi++) {
        var guest = this.findGuestOnDate(room, headers[hi].dateStr);
        var cls = "";
        if (guest) {
          var de = this.daysBetween(guest.checkInDate, headers[hi].dateStr);
          if (guest.checkInDate > todayStr) cls = "cell-orange";
          else if (de >= 8) cls = "cell-red";
          else cls = "cell-blue";
        }
        cells.push({ guest: guest, cellClass: cls });
      }
      tableData.push({ rowId: room.id, roomNumber: room.roomNumber, bedNumber: room.bedNumber, flatIndex: fi, cells: cells });
    }
    this.setData({ headers: headers, tableData: tableData, totalBeds: rooms.length });
  },
  findGuestOnDate(room, dateStr) {
    if (!room.guests || room.guests.length === 0) return null;
    var date = this.parseDate(dateStr);
    if (!date) return null;
    for (var gi = 0; gi < room.guests.length; gi++) {
      var g = room.guests[gi];
      var ci = this.parseDate(g.checkInDate);
      if (!ci) continue;
      var co = new Date(ci); co.setDate(ci.getDate() + g.stayDays);
      if (date >= ci && date <= co) return g;
    }
    return null;
  },
  autoDeleteExpired() {
    var today = new Date();
    var changed = false;
    var self = this;
    var newRooms = this.data.rooms.map(function(room) {
      if (!room.guests || room.guests.length === 0) return room;
      var remaining = room.guests.filter(function(guest) {
        var ci = self.parseDate(guest.checkInDate);
        if (!ci) return false;
        var delDay = new Date(ci); delDay.setDate(ci.getDate() + guest.stayDays + 1);
        return today <= delDay;
      });
      if (remaining.length !== room.guests.length) changed = true;
      return Object.assign({}, room, { guests: remaining });
    });
    if (changed) { this.setData({ rooms: newRooms }); this.saveData(); }
  },
  showAddRoom() {
    this.setData({ showAddRoomModal: true, newRoomNumber: "", newBedCount: "1" });
  },
  hideAddRoom() {
    this.setData({ showAddRoomModal: false, showGuestModal: false });
  },
  onRoomNumberInput(e) { this.setData({ newRoomNumber: e.detail.value }); },
  onBedCountInput(e) { this.setData({ newBedCount: e.detail.value }); },
  confirmAddRoom() {
    var roomNum = (this.data.newRoomNumber || "").trim();
    if (!roomNum) { wx.showToast({ title: "请输入房间号", icon: "none" }); return; }
    var bedCount = parseInt(this.data.newBedCount);
    if (isNaN(bedCount) || bedCount < 1) { wx.showToast({ title: "请输入有效床位数", icon: "none" }); return; }
    var existing = this.data.rooms.filter(function(r) { return r.roomNumber === roomNum; }).map(function(r) { return parseInt(r.bedNumber); });
    var newBeds = [];
    for (var i = 1; i <= bedCount; i++) {
      if (existing.indexOf(i) >= 0) { wx.showToast({ title: "床位 " + roomNum + "-" + i + " 已存在", icon: "none" }); return; }
      newBeds.push({ id: "bed_" + Date.now() + "_" + i, roomNumber: roomNum, bedNumber: String(i), guests: [] });
    }
    var newRooms = this.data.rooms.concat(newBeds);
    this.setData({ rooms: newRooms, showAddRoomModal: false });
    this.saveData();
    // 最小化数据直接显示（不调用 refreshTable）
    var today = new Date();
    var hdrs = [];
    for (var i = -1; i <= 30; i++) {
      var d = new Date(today); d.setDate(today.getDate() + i);
      var ds = d.getFullYear() + "-" + ((d.getMonth()+1)<10?"0":"") + (d.getMonth()+1) + "-" + (d.getDate()<10?"0":"") + d.getDate();
      hdrs.push({ dateStr: ds, label: (i===-1?"昨天":(i===0?"今天":(d.getMonth()+1)+"/"+d.getDate())), remaining: newRooms.length, isYesterday: i===-1, isToday: i===0 });
    }
    var rows = [];
    for (var fi = 0; fi < newRooms.length; fi++) {
      var cells = [];
      for (var hi = 0; hi < hdrs.length; hi++) { cells.push({ guest: null, cellClass: "" }); }
      rows.push({ rowId: newRooms[fi].id, roomNumber: newRooms[fi].roomNumber, bedNumber: newRooms[fi].bedNumber, flatIndex: fi, cells: cells });
    }
    this.setData({ headers: hdrs, tableData: rows, totalBeds: newRooms.length });
    wx.showToast({ title: "已添加 " + roomNum + " 共 " + bedCount + " 个床位", icon: "success" });
  },
  onCellTap(e) {
    var ds = e.currentTarget.dataset;
    var fi = parseInt(ds.flatIndex);
    var room = this.data.rooms[fi];
    if (!room) return;
    var guest = this.findGuestOnDate(room, ds.date);
    if (guest) {
      this.setData({ showGuestModal: true, selectedFlatIndex: fi, selectedDateStr: ds.date, selectedDateLabel: ds.label, selectedRoomInfo: room.roomNumber + " - " + room.bedNumber + "床", guestName: guest.name, guestDays: "1", isEditing: true, editingGuestId: guest.id });
    } else {
      this.setData({ showGuestModal: true, selectedFlatIndex: fi, selectedDateStr: ds.date, selectedDateLabel: ds.label, selectedRoomInfo: room.roomNumber + " - " + room.bedNumber + "床", guestName: "", guestDays: "1", isEditing: false, editingGuestId: "" });
    }
  },
  hideGuestModal() { this.setData({ showGuestModal: false }); },
  onGuestNameInput(e) { this.setData({ guestName: e.detail.value }); },
  onGuestDaysInput(e) { this.setData({ guestDays: e.detail.value }); },
  confirmGuest() {
    var rooms = this.data.rooms;
    var fi = this.data.selectedFlatIndex;
    var days = parseInt(this.data.guestDays);
    if (isNaN(days) || days < 1) { wx.showToast({ title: "请输入有效天数", icon: "none" }); return; }
    if (this.data.isEditing) {
      var newRooms = JSON.parse(JSON.stringify(rooms));
      var found = false;
      for (var gi = 0; gi < newRooms[fi].guests.length; gi++) {
        if (newRooms[fi].guests[gi].id === this.data.editingGuestId) {
          newRooms[fi].guests[gi].stayDays += days; found = true; break;
        }
      }
      if (!found) { wx.showToast({ title: "住客信息异常", icon: "none" }); return; }
      this.setData({ rooms: newRooms, showGuestModal: false });
      this.saveData(); this.refreshTable();
      wx.showToast({ title: "已续住 " + days + " 天" });
    } else {
      var name = (this.data.guestName || "").trim();
      if (!name) { wx.showToast({ title: "请输入住客姓名", icon: "none" }); return; }
      if (this.hasDateConflict(rooms[fi], this.data.selectedDateStr, days)) {
        wx.showToast({ title: "该时段已有住客", icon: "none" }); return; }
      var newGuest = { id: "g_" + Date.now() + "_" + Math.random().toString(36).slice(2,6), name: name, checkInDate: this.data.selectedDateStr, stayDays: days };
      var newRooms = JSON.parse(JSON.stringify(rooms));
      newRooms[fi].guests.push(newGuest);
      this.setData({ rooms: newRooms, showGuestModal: false });
      this.saveData(); this.refreshTable();
      wx.showToast({ title: name + " 入住 " + days + " 天" });
    }
  },
  hasDateConflict(room, dateStr, stayDays) {
    if (!room.guests || room.guests.length === 0) return false;
    var ci = this.parseDate(dateStr);
    var ce = new Date(ci); ce.setDate(ci.getDate() + stayDays);
    for (var gi = 0; gi < room.guests.length; gi++) {
      var g = room.guests[gi];
      var gci = this.parseDate(g.checkInDate);
      var gce = new Date(gci); gce.setDate(gci.getDate() + g.stayDays);
      if (!(ce < gci || ci > gce)) return true;
    }
    return false;
  },
  deleteGuest() {
    var fi = this.data.selectedFlatIndex;
    var gid = this.data.editingGuestId;
    var room = this.data.rooms[fi];
    var guest = room.guests ? room.guests.filter(function(g) { return g.id === gid; })[0] : null;
    var name = guest ? guest.name : "该住客";
    var self = this;
    wx.showModal({
      title: "确认删除", content: "确定删除住客" + name + "的信息吗？",
      success: function(res) {
        if (res.confirm) {
          var newRooms = JSON.parse(JSON.stringify(self.data.rooms));
          newRooms[fi].guests = newRooms[fi].guests.filter(function(g) { return g.id !== gid; });
          self.setData({ rooms: newRooms, showGuestModal: false });
          self.saveData(); self.refreshTable();
          wx.showToast({ title: "已删除" });
        }
      },
    });
  },
  onRoomTap(e) {
    var rn = e.currentTarget.dataset.roomNumber;
    if (!rn) return;
    var beds = this.data.rooms.filter(function(r) { return r.roomNumber === rn; });
    var gc = 0;
    for (var i = 0; i < beds.length; i++) { if (beds[i].guests) gc += beds[i].guests.length; }
    var self = this;
    wx.showModal({
      title: "删除房间", content: "确定删除房间" + rn + "吗？\n共 " + beds.length + " 个床位，" + gc + " 位住客",
      confirmText: "删除", confirmColor: "#e53935",
      success: function(res) {
        if (res.confirm) {
          var newRooms = self.data.rooms.filter(function(r) { return r.roomNumber !== rn; });
          self.setData({ rooms: newRooms }); self.saveData(); self.refreshTable();
          wx.showToast({ title: "已删除房间 " + rn, icon: "success" });
        }
      },
    });
  },
  noop() {},
});
