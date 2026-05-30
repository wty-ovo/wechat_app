# -*- coding: utf-8 -*-
import sys
import json
f = open("miniprogram/pages/index/index.js", "w", encoding="utf-8")
f.write("Page({\n")
f.write("  data: {\n")
f.write("    rooms: [], headers: [], tableData: [], totalBeds: 0,\n")
f.write("    showAddRoomModal: false, showGuestModal: false,\n")
