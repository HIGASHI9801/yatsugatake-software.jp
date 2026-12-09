// やつぼしが駅にいるときに走らせる列車の時刻（JR東日本の時刻表、2026年12月の版から）
// ダイヤ改正（例年3月）のたびに作り直す。作り方は docs/trains.md
//
// 1本ずつ「向き・種類・日・（通過なら p）・着-発」を空白で区切って並べる。時刻は 0時からの分
//   向き：L＝画面の右から左へ（小海線の小淵沢行き、中央本線の松本方面）
//         R＝左から右へ（小海線の小諸方面、中央本線の甲府・新宿方面）
//   種類：l＝普通・快速、e＝特急（あずさ）
//   日：a＝毎日、w＝平日、h＝土曜・休日
//   着-発：小さな駅は発だけ（着は発の少し前にする）。terminals の駅では「着-」は終点、「-発」は始発
//   p：特急の通過。時刻は前後の停車駅から割り出した見込み
// 運転日の決まった臨時列車（◆）と、特定の日だけ時刻が変わる列車（時変）は入れていない
window.YB_TRAINS = {
  version: "2026-12",
  // 土曜・休日の時刻で走る日（祝日と年末年始）
  holidays: [
    "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-11",
    "2027-02-11", "2027-02-23", "2027-03-22", "2027-04-29", "2027-05-03", "2027-05-04",
    "2027-05-05", "2027-07-19", "2027-08-11", "2027-09-20", "2027-09-23", "2027-10-11",
    "2027-11-03", "2027-11-23",
  ],
  // 着と発の両方が時刻表に載る駅（始発・終点の列車がある）
  terminals: ["小淵沢", "野辺山"],
  // 中央本線の駅（駅舎を少し立派にする）
  chuo: ["穴山", "日野春", "長坂", "小淵沢"],
  stations: {
    穴山: "Lla-20 Rla-353 Rla-380 Lla-388 Rla-410 Lla-427 Rla-434 Reap446.3 Lla-465 Rla-466 Lla-490 Rla-490 Rla-499 Lla-516 Rla-519 Leap521.3 Reap551 Lla-551 Rla-557 Leap562.8 Lla-598 Reap606.3 Rla-620 Lla-626 Rla-647 Llh-679 Rla-681 Llw-683 Reap723.3 Lla-740 Rla-744 Leap759.5 Lla-776 Rla-806 Lla-811 Rla-864 Lla-873 Leap880.5 Reap881.3 Lla-910 Rla-912 Rla-956 Lla-966 Leap1000.5 Reap1008 Lla-1013 Rla-1023 Lla-1030 Rla-1063 Lla-1071 Rla-1089 Lla-1091 Reap1100 Rla-1105 Lla-1111 Leap1122.3 Rla-1133 Rla-1154 Lla-1155 Reap1174.3 Rla-1211 Lla-1216 Leap1246.5 Rla-1271 Lla-1273 Lla-1298 Rla-1304 Lla-1328 Rla-1361 Leap1369.5 Lla-1398 Rla-1414",
    日野春: "Lla-25 Rla-348 Rla-375 Lla-393 Rla-405 Rla-429 Lla-432 Reap443.4 Rla-461 Lla-470 Rla-485 Rla-494 Lla-495 Rla-514 Leap525.4 Lla-529 Reap548 Rla-552 Leap567.4 Lla-570 Llw-603 Reap603.4 Llh-608 Rla-615 Lla-631 Rla-642 Rla-676 Llw-689 Llh-690 Reap720.4 Rla-740 Lla-745 Leap763.9 Lla-781 Rla-801 Lla-826 Rla-860 Reap878.4 Leap884.9 Lla-888 Rla-907 Lla-915 Rla-951 Lla-971 Leap1004.9 Reap1005 Lla-1018 Rla-1019 Lla-1035 Rla-1058 Lla-1076 Rla-1084 Lla-1096 Reap1097 Rla-1100 Lla-1116 Leap1126.3 Rla-1129 Rla-1149 Lla-1160 Reap1171.4 Rla-1207 Lla-1221 Leap1250.9 Rla-1266 Lla-1278 Rla-1299 Lla-1310 Lla-1333 Rla-1356 Leap1373.9 Lla-1403 Rla-1409",
    長坂: "Lla-31 Rla-343 Rla-370 Lla-399 Rla-400 Rla-423 Lla-438 Reap439.4 Rla-455 Rla-469 Lla-476 Rla-489 Lla-500 Rla-509 Leap528.8 Lla-535 Rla-536 Reap543.7 Leap571.2 Lla-576 Reap599.4 Llw-608 Rla-609 Llh-614 Lla-637 Rla-637 Rla-671 Llw-695 Llh-696 Reap716.4 Rla-734 Lla-751 Leap767.5 Lla-787 Rla-795 Lla-832 Rla-854 Reap874.4 Leap888.5 Lla-894 Rla-896 Lla-921 Rla-945 Lla-977 Reap1000.7 Leap1008.5 Rla-1013 Lla-1024 Lla-1041 Rla-1052 Rla-1072 Lla-1082 Rla-1086 Reap1092.7 Lla-1102 Lla-1122 Rla-1123 Leap1129.8 Rla-1144 Lla-1166 Reap1167.4 Rla-1201 Lla-1227 Rla-1252 Leap1254.5 Lla-1284 Rla-1294 Lla-1316 Lla-1339 Rla-1351 Leap1377.5 Rla-1404 Lla-1408",
    小淵沢: "Lla38- Rla-335 Lla359- Rla-362 Rla-370 Rla392-392 Lla405-406 Rla415-416 Lla421- Rea434-435 Lla445-445 Rla-448 Rla460-462 Rla-465 Rla481-481 Lla482-483 Rla501-501 Lla507-508 Rla528-528 Lea533-534 Rea539-539 Lla542-542 Lla549- Lea576-576 Lla583-583 Lea593-593 Rea594-595 Rla601-602 Rla-607 Llw617- Llh622- Rla-629 Lla637- Lla644-645 Rea651-652 Rla663-663 Lla703-703 Rea711-712 Lea713-713 Rla-722 Rla726-727 Lla758-758 Lea772-772 Rea772-773 Rla787-788 Lla794- Lla797- Rla-817 Rla824- Lea831-831 Rea832-832 Lla840- Lla-845 Rla-847 Lla864- Rea869-870 Rla-889 Lea893-893 Lla901- Rla-905 Lla928-929 Rla937-938 Lea951-952 Rea957-958 Lla968- Lla984-985 Rla-989 Rea996-996 Rla-1005 Lea1013-1013 Rla1027- Lla1031- Rea1032-1032 Rla-1045 Lla1049- Lla1052- Lla-1057 Rla-1065 Rla1078-1078 Rla-1082 Lla1088-1089 Rea1088-1088 Lla1109-1115 Rla1115-1116 Lla1130- Lla1131- Lea1134-1135 Rla-1136 Rla-1142 Rea1162-1163 Rla1170- Lla1174- Lla-1180 Rla1193-1194 Lea1197-1197 Lla1231- Lla1235-1238 Rla1244-1245 Rea1251-1252 Lea1259-1259 Rla-1286 Lla1291-1298 Lla1294- Rla-1296 Lea1315-1316 Lla1324- Rla1338- Rla-1343 Lla1346- Lla-1350 Lea1382-1382 Rla1396-1396 Lla1416-",
    甲斐小泉: "Lla-351 Rla-378 Lla-414 Rla-474 Lla-541 Rla-615 Lla-629 Rla-731 Lla-789 Rla-825 Lla-857 Rla-913 Lla-960 Rla-997 Lla-1045 Rla-1091 Lla-1123 Rla-1150 Lla-1223 Lla-1286 Rla-1305",
    甲斐大泉: "Lla-345 Rla-386 Lla-407 Rla-481 Lla-535 Lla-623 Rla-624 Rla-741 Lla-782 Rla-833 Lla-850 Rla-921 Lla-953 Rla-1005 Lla-1038 Rla-1098 Lla-1116 Rla-1158 Lla-1215 Lla-1279 Rla-1312",
    清里: "Lla-337 Rla-396 Lla-399 Rla-490 Lla-527 Lla-615 Rla-633 Rla-749 Lla-774 Lla-842 Rla-846 Rla-930 Lla-945 Rla-1013 Lla-1029 Lla-1107 Rla-1110 Rla-1167 Lla-1207 Lla-1270 Rla-1321",
    野辺山: "Lla-328 Lla386-387 Rla403-404 Rla497-498 Lla518-518 Lla606-607 Rla640-641 Rla756- Lla-766 Lla827-833 Rla853-855 Rla937-940 Lla937-938 Rla1020-1023 Lla1021-1021 Lla1098-1098 Rla1117-1117 Rla1174-1175 Lla1198-1199 Lla1261-1262 Rla1328-1329",
  },
};
