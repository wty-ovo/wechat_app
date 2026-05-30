# Generate JS file
f = open("miniprogram/pages/index/index.js", "w", encoding="utf-8")
f.write("""Page({
  data: {
    rooms: [], headers: [], tableData: [], totalBeds: 0,
    showAddRoomModal: false, showGuestModal: false,
    newRoomNumber: "", newBedCount: "1",
  },
  noop() {},
});
""")
f.close()
