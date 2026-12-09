// やつぼしが駅にいるときに走らせる列車の時刻（JR東日本の時刻表、2026年12月の版から）
// ダイヤ改正（例年3月）のたびに作り直す。作り方は docs/trains.md
//
// 1本ずつ「向き・種類・日・（通過なら p）・着-発」を空白で区切って並べる。時刻は 0時からの分
//   向き：L＝画面の右から左へ（小海線の小淵沢行き、中央本線の松本方面）
//         R＝左から右へ（小海線の小諸方面、中央本線の甲府・新宿方面）
//   種類：l＝小海線の普通（気動車）、m＝中央本線の普通・快速（電車）、e＝特急（あずさ）
//   日：a＝毎日、w＝平日、h＝土曜・休日
//   着-発：小さな駅は発だけ（着は発の少し前にする）。terminals の駅では「着-」は終点、「-発」は始発
//   p：特急の通過。時刻は前後の停車駅から割り出した見込み
// 運転日の決まった臨時列車（◆）と、特定の日だけ時刻が変わる列車（時変）は入れていない
window.YB_TRAINS = {
  version: "2026-12",
  // この日を過ぎたら列車を出さない（ダイヤ改正で時刻が変わるため。作り直したら延ばす）
  validUntil: "2027-03-12",
  // 土曜・休日の時刻で走る日（祝日と年末年始）
  holidays: [
    "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03", "2027-01-11",
    "2027-02-11", "2027-02-23", "2027-03-22", "2027-04-29", "2027-05-03", "2027-05-04",
    "2027-05-05", "2027-07-19", "2027-08-11", "2027-09-20", "2027-09-23", "2027-10-11",
    "2027-11-03", "2027-11-23",
  ],
  // 着と発の両方が時刻表に載る駅（始発・終点の列車がある）
  terminals: ["小淵沢", "野辺山"],
  // 中央本線の駅（駅舎を立派にし、線路を2本にする。時刻表がない駅は列車なし）
  chuo: ["韮崎", "新府", "穴山", "日野春", "長坂", "小淵沢", "信濃境", "富士見", "すずらんの里", "青柳", "茅野"],
  stations: {
    穴山: "Lma-20 Rma-353 Rma-380 Lma-388 Rma-410 Lma-427 Rma-434 Reap446.3 Lma-465 Rma-466 Lma-490 Rma-490 Rma-499 Lma-516 Rma-519 Leap521.3 Reap551 Lma-551 Rma-557 Leap562.8 Lma-598 Reap606.3 Rma-620 Lma-626 Rma-647 Lmh-679 Rma-681 Lmw-683 Reap723.3 Lma-740 Rma-744 Leap759.5 Lma-776 Rma-806 Lma-811 Rma-864 Lma-873 Leap880.5 Reap881.3 Lma-910 Rma-912 Rma-956 Lma-966 Leap1000.5 Reap1008 Lma-1013 Rma-1023 Lma-1030 Rma-1063 Lma-1071 Rma-1089 Lma-1091 Reap1100 Rma-1105 Lma-1111 Leap1122.3 Rma-1133 Rma-1154 Lma-1155 Reap1174.3 Rma-1211 Lma-1216 Leap1246.5 Rma-1271 Lma-1273 Lma-1298 Rma-1304 Lma-1328 Rma-1361 Leap1369.5 Lma-1398 Rma-1414",
    日野春: "Lma-25 Rma-348 Rma-375 Lma-393 Rma-405 Rma-429 Lma-432 Reap443.4 Rma-461 Lma-470 Rma-485 Rma-494 Lma-495 Rma-514 Leap525.4 Lma-529 Reap548 Rma-552 Leap567.4 Lma-570 Lmw-603 Reap603.4 Lmh-608 Rma-615 Lma-631 Rma-642 Rma-676 Lmw-689 Lmh-690 Reap720.4 Rma-740 Lma-745 Leap763.9 Lma-781 Rma-801 Lma-826 Rma-860 Reap878.4 Leap884.9 Lma-888 Rma-907 Lma-915 Rma-951 Lma-971 Leap1004.9 Reap1005 Lma-1018 Rma-1019 Lma-1035 Rma-1058 Lma-1076 Rma-1084 Lma-1096 Reap1097 Rma-1100 Lma-1116 Leap1126.3 Rma-1129 Rma-1149 Lma-1160 Reap1171.4 Rma-1207 Lma-1221 Leap1250.9 Rma-1266 Lma-1278 Rma-1299 Lma-1310 Lma-1333 Rma-1356 Leap1373.9 Lma-1403 Rma-1409",
    長坂: "Lma-31 Rma-343 Rma-370 Lma-399 Rma-400 Rma-423 Lma-438 Reap439.4 Rma-455 Rma-469 Lma-476 Rma-489 Lma-500 Rma-509 Leap528.8 Lma-535 Rma-536 Reap543.7 Leap571.2 Lma-576 Reap599.4 Lmw-608 Rma-609 Lmh-614 Lma-637 Rma-637 Rma-671 Lmw-695 Lmh-696 Reap716.4 Rma-734 Lma-751 Leap767.5 Lma-787 Rma-795 Lma-832 Rma-854 Reap874.4 Leap888.5 Lma-894 Rma-896 Lma-921 Rma-945 Lma-977 Reap1000.7 Leap1008.5 Rma-1013 Lma-1024 Lma-1041 Rma-1052 Rma-1072 Lma-1082 Rma-1086 Reap1092.7 Lma-1102 Lma-1122 Rma-1123 Leap1129.8 Rma-1144 Lma-1166 Reap1167.4 Rma-1201 Lma-1227 Rma-1252 Leap1254.5 Lma-1284 Rma-1294 Lma-1316 Lma-1339 Rma-1351 Leap1377.5 Rma-1404 Lma-1408",
    小淵沢: "Lma38- Rma-335 Lla359- Rma-362 Rla-370 Rma392-392 Lma405-406 Rma415-416 Lla421- Rea434-435 Lma445-445 Rma-448 Rma460-462 Rla-465 Rma481-481 Lma482-483 Rma501-501 Lma507-508 Rma528-528 Lea533-534 Rea539-539 Lma542-542 Lla549- Lea576-576 Lma583-583 Lea593-593 Rea594-595 Rma601-602 Rla-607 Lmw617- Lmh622- Rma-629 Lla637- Lma644-645 Rea651-652 Rma663-663 Lma703-703 Rea711-712 Lea713-713 Rla-722 Rma726-727 Lma758-758 Lea772-772 Rea772-773 Rma787-788 Lma794- Lla797- Rla-817 Rma824- Lea831-831 Rea832-832 Lma840- Lma-845 Rma-847 Lla864- Rea869-870 Rma-889 Lea893-893 Lma901- Rla-905 Lma928-929 Rma937-938 Lea951-952 Rea957-958 Lla968- Lma984-985 Rla-989 Rea996-996 Rma-1005 Lea1013-1013 Rma1027- Lma1031- Rea1032-1032 Rma-1045 Lma1049- Lla1052- Lma-1057 Rma-1065 Rma1078-1078 Rla-1082 Lma1088-1089 Rea1088-1088 Lma1109-1115 Rma1115-1116 Lma1130- Lla1131- Lea1134-1135 Rma-1136 Rla-1142 Rea1162-1163 Rma1170- Lma1174- Lma-1180 Rma1193-1194 Lea1197-1197 Lla1231- Lma1235-1238 Rma1244-1245 Rea1251-1252 Lea1259-1259 Rma-1286 Lma1291-1298 Lla1294- Rla-1296 Lea1315-1316 Lma1324- Rma1338- Rma-1343 Lma1346- Lma-1350 Lea1382-1382 Rma1396-1396 Lma1416-",
    甲斐小泉: "Lla-351 Rla-378 Lla-414 Rla-474 Lla-541 Rla-615 Lla-629 Rla-731 Lla-789 Rla-825 Lla-857 Rla-913 Lla-960 Rla-997 Lla-1045 Rla-1091 Lla-1123 Rla-1150 Lla-1223 Lla-1286 Rla-1305",
    甲斐大泉: "Lla-345 Rla-386 Lla-407 Rla-481 Lla-535 Lla-623 Rla-624 Rla-741 Lla-782 Rla-833 Lla-850 Rla-921 Lla-953 Rla-1005 Lla-1038 Rla-1098 Lla-1116 Rla-1158 Lla-1215 Lla-1279 Rla-1312",
    清里: "Lla-337 Rla-396 Lla-399 Rla-490 Lla-527 Lla-615 Rla-633 Rla-749 Lla-774 Lla-842 Rla-846 Rla-930 Lla-945 Rla-1013 Lla-1029 Lla-1107 Rla-1110 Rla-1167 Lla-1207 Lla-1270 Rla-1321",
    野辺山: "Lla-328 Lla386-387 Rla403-404 Rla497-498 Lla518-518 Lla606-607 Rla640-641 Rla756- Lla-766 Lla827-833 Rla853-855 Rla937-940 Lla937-938 Rla1020-1023 Lla1021-1021 Lla1098-1098 Rla1117-1117 Rla1174-1175 Lla1198-1199 Lla1261-1262 Rla1328-1329",
  },
};
