/* Legion Island (Dec 4 2026): the American Legion Post 405 peninsula becomes an island.
   Three new channels of pond water (the Pine Swamp Brook neck on the NW/W side, the NE brook band that Mill St crosses, and the long Pine Swamp
   valley corridor to the north) join the existing pond / east arm. Banks, sand, bridges on King Philip St (both sides) and Mill St.
   Everything here is added at runtime on top of the existing world (terrain tiles under the new water are swapped for a finer carved mesh,
   water surface, road bridges with piers and rails, tree cull, walking hooks). Streets: (c) OpenStreetMap contributors (ODbL). */
(function () {
  'use strict';
  const D = {"ch":{"wneck":{"ring":[[131.1,-740.3],[123.7,-733.6],[120.0,-728.0],[116.7,-718.6],[116.2,-708.7],[117.5,-702.1],[121.7,-693.1],[128.4,-685.7],[137.0,-680.6],[208.5,-665.3],[230.9,-663.9],[253.4,-660.9],[285.1,-650.0],[294.9,-647.9],[310.2,-647.0],[329.3,-650.1],[338.7,-653.5],[350.4,-659.5],[372.9,-676.9],[402.4,-704.2],[438.7,-742.0],[464.6,-767.1],[488.3,-788.3],[508.8,-804.0],[532.6,-819.6],[563.2,-836.7],[584.1,-846.1],[610.7,-854.1],[617.8,-858.4],[623.3,-864.4],[626.8,-871.9],[628.0,-880.0],[626.8,-888.1],[621.6,-897.8],[613.2,-904.7],[605.5,-907.5],[594.5,-907.5],[569.4,-900.0],[555.3,-894.7],[531.8,-883.4],[506.3,-869.1],[478.1,-850.8],[444.0,-824.0],[405.1,-787.5],[350.9,-732.2],[325.7,-710.3],[313.9,-704.0],[309.1,-703.5],[303.1,-704.8],[274.0,-717.2],[252.3,-730.3],[237.6,-737.8],[227.7,-741.9],[217.0,-744.2],[194.4,-745.9],[150.0,-746.0],[140.1,-744.5],[131.1,-740.3]],"cl":[[150.0,-712.0,34.0],[153.0,-711.7,34.3],[160.2,-711.1,34.9],[168.3,-710.3,35.7],[174.9,-709.7,36.3],[182.5,-709.0,37.0],[190.5,-708.2,37.8],[198.2,-707.2,38.5],[205.6,-706.0,39.2],[212.8,-704.8,39.5],[219.6,-703.3,38.8],[226.2,-701.7,37.4],[232.5,-699.9,36.1],[238.5,-698.0,34.8],[244.4,-696.0,33.5],[250.5,-693.8,32.2],[256.8,-691.6,30.9],[263.1,-689.2,30.0],[269.6,-686.8,29.7],[276.3,-684.3,29.4],[283.1,-681.7,29.2],[290.0,-679.0,28.9],[297.0,-676.8,28.7],[303.9,-675.6,28.5],[310.9,-675.4,28.2],[317.8,-676.2,28.1],[324.6,-678.1,28.0],[331.4,-681.1,28.0],[338.2,-685.0,28.0],[345.0,-690.0,28.0],[351.8,-695.6,28.0],[357.4,-700.5,28.0],[362.0,-704.5,28.0],[366.5,-708.7,28.0],[371.1,-712.9,28.0],[375.7,-717.2,28.0],[380.3,-721.8,28.0],[384.9,-726.3,28.0],[389.5,-731.0,28.0],[394.2,-735.8,28.0],[398.8,-740.8,28.0],[403.5,-745.8,28.0],[408.2,-750.7,28.0],[412.9,-755.6,28.0],[417.7,-760.5,28.0],[422.5,-765.3,28.0],[427.3,-770.1,28.0],[432.1,-774.8,28.0],[437.0,-779.5,28.0],[441.9,-784.2,28.0],[446.8,-788.8,28.0],[451.8,-793.3,28.0],[456.8,-797.9,28.0],[461.8,-802.4,28.0],[466.9,-806.8,28.0],[472.1,-811.1,28.0],[477.3,-815.3,28.0],[482.7,-819.4,28.0],[488.1,-823.5,28.0],[493.6,-827.5,28.0],[499.2,-831.4,28.0],[504.9,-835.2,28.0],[510.7,-838.9,28.0],[516.6,-842.6,28.0],[522.5,-846.1,28.0],[528.5,-849.6,28.0],[534.2,-852.8,28.0],[539.7,-855.8,28.0],[545.0,-858.7,28.0],[552.5,-862.6,28.0],[559.5,-865.9,28.0],[566.0,-868.8,28.0],[572.0,-871.3,28.0],[582.5,-874.8,28.0],[590.6,-877.2,28.0],[596.2,-878.9,28.0],[599.4,-879.8,28.0]],"lev":[16.5,16.5]},"b":{"ring":[[553.0,-849.0],[609.8,-847.1],[625.7,-843.9],[636.9,-838.7],[646.0,-830.5],[653.5,-817.9],[666.7,-771.1],[675.1,-751.6],[684.7,-737.0],[698.2,-722.8],[708.8,-714.1],[722.6,-705.4],[743.3,-693.9],[761.9,-685.2],[770.0,-684.0],[780.7,-686.1],[787.8,-690.4],[793.3,-696.4],[796.8,-703.9],[798.0,-712.0],[796.8,-720.1],[793.3,-727.6],[789.8,-731.8],[783.2,-736.7],[756.6,-745.8],[743.1,-751.6],[733.4,-756.6],[725.1,-763.4],[718.0,-773.2],[712.9,-784.1],[701.9,-825.0],[693.9,-844.4],[682.3,-861.9],[673.3,-871.1],[664.7,-877.7],[644.5,-888.0],[624.5,-893.4],[593.8,-896.0],[560.0,-896.0],[553.0,-895.0],[546.7,-892.0],[540.0,-885.3],[536.5,-876.7],[536.5,-867.3],[540.0,-858.7],[546.7,-852.0],[553.0,-849.0]],"cl":[[560.0,-872.0,24.0],[562.8,-872.0,24.0],[569.4,-872.0,24.0],[579.7,-872.0,24.0],[586.2,-872.0,24.0],[593.8,-872.0,24.0],[600.9,-871.8,24.0],[607.6,-871.3,24.0],[613.9,-870.7,24.0],[619.8,-869.8,24.0],[630.5,-867.4,24.0],[639.7,-864.1,24.0],[647.7,-860.1,24.0],[654.8,-855.2,24.0],[661.0,-849.7,24.0],[666.2,-843.4,24.0],[670.7,-836.6,24.0],[674.5,-829.4,24.0],[677.6,-821.9,24.0],[680.1,-814.0,24.0],[682.3,-806.0,24.0],[684.4,-798.0,24.0],[686.5,-790.0,24.0],[688.5,-782.0,24.0],[691.1,-774.2,24.0],[694.4,-766.6,24.0],[698.4,-759.3,24.0],[703.2,-752.2,24.0],[708.9,-745.7,24.0],[715.3,-739.8,24.1],[722.5,-734.5,24.6],[730.6,-729.9,25.1],[738.4,-725.8,25.6],[745.8,-722.1,26.0],[752.7,-719.0,26.6],[759.1,-716.4,27.1],[764.1,-714.3,27.5],[767.7,-712.9,27.8],[769.6,-712.2,28.0]],"lev":[16.5,15.5]},"n":{"ring":[[306.5,-1662.7],[302.1,-1666.6],[296.8,-1669.1],[291.0,-1670.0],[285.2,-1669.1],[279.9,-1666.6],[275.5,-1662.7],[272.5,-1657.7],[271.1,-1652.0],[266.2,-1595.3],[263.9,-1553.4],[261.1,-1489.4],[260.8,-1452.7],[266.9,-1393.3],[274.8,-1358.8],[283.0,-1336.4],[295.5,-1312.4],[385.6,-1176.6],[471.7,-1037.8],[479.6,-1029.1],[489.7,-1023.0],[501.1,-1020.2],[508.9,-1020.2],[516.6,-1021.7],[527.2,-1026.7],[533.3,-1031.7],[538.3,-1037.8],[542.0,-1044.7],[544.2,-1052.2],[545.0,-1060.0],[544.2,-1067.8],[542.0,-1075.3],[497.3,-1155.2],[463.1,-1211.1],[436.5,-1251.7],[360.5,-1355.0],[352.6,-1368.6],[344.2,-1389.8],[339.5,-1408.5],[325.7,-1496.1],[321.8,-1528.7],[318.1,-1587.3],[314.8,-1618.5],[310.6,-1653.9],[306.5,-1662.7]],"cl":[[505.0,-1060.0,40.0],[502.8,-1063.8,40.1],[497.7,-1072.5,40.3],[494.0,-1078.8,40.5],[489.6,-1086.2,40.7],[486.2,-1092.1,40.8],[482.5,-1098.3,41.0],[478.6,-1105.0,41.1],[474.6,-1111.7,41.3],[470.6,-1118.5,41.5],[466.5,-1125.2,41.6],[462.4,-1132.1,41.8],[458.8,-1138.0,41.9],[455.7,-1143.2,42.0],[452.5,-1148.4,42.0],[449.4,-1153.6,42.0],[446.2,-1158.8,42.0],[443.0,-1164.0,42.0],[439.7,-1169.3,42.0],[436.4,-1174.6,42.0],[433.2,-1179.8,42.0],[429.8,-1185.2,42.0],[426.5,-1190.4,42.0],[423.2,-1195.6,42.0],[419.9,-1200.8,42.0],[416.6,-1205.9,42.0],[413.3,-1211.0,42.0],[410.0,-1216.0,42.0],[406.1,-1221.9,42.0],[401.7,-1228.4,41.9],[397.3,-1234.9,41.7],[392.9,-1241.3,41.5],[388.4,-1247.6,41.4],[384.0,-1253.8,41.2],[379.6,-1260.0,41.0],[375.2,-1266.1,40.9],[370.9,-1272.1,40.7],[366.6,-1278.0,40.5],[362.4,-1283.9,40.4],[358.3,-1289.7,40.2],[354.2,-1295.4,40.1],[350.2,-1301.2,39.9],[346.4,-1306.8,39.7],[342.5,-1312.3,39.5],[338.7,-1317.9,39.4],[335.0,-1323.3,39.2],[331.4,-1328.7,39.0],[327.8,-1334.0,38.9],[324.5,-1339.6,38.7],[321.4,-1345.3,38.5],[318.5,-1351.1,38.3],[315.8,-1357.2,38.2],[313.3,-1363.4,38.0],[311.0,-1369.8,37.9],[309.0,-1376.3,37.7],[307.1,-1383.0,37.5],[305.4,-1389.9,37.4],[304.0,-1397.0,37.2],[302.8,-1404.2,37.1],[301.7,-1411.5,36.9],[300.7,-1418.6,36.7],[299.8,-1425.7,36.6],[298.9,-1432.7,36.4],[298.1,-1439.4,36.3],[297.3,-1446.1,36.1],[296.6,-1452.7,35.8],[296.0,-1459.1,35.3],[295.4,-1465.4,34.7],[294.9,-1471.6,34.2],[294.5,-1477.6,33.7],[294.0,-1485.0,33.0],[293.5,-1493.8,32.3],[293.1,-1502.5,31.5],[292.8,-1511.2,30.8],[292.5,-1520.0,30.1],[292.3,-1528.8,29.5],[292.1,-1537.5,29.0],[292.0,-1546.2,28.5],[292.0,-1555.0,28.0],[292.0,-1563.7,27.5],[292.0,-1572.2,27.0],[291.9,-1580.5,26.5],[291.9,-1588.8,26.0],[291.8,-1596.8,25.3],[291.7,-1604.7,24.5],[291.6,-1612.4,23.8],[291.5,-1620.0,23.0],[291.4,-1627.0,22.3],[291.2,-1635.9,21.4],[291.1,-1644.4,20.6],[291.0,-1649.1,20.1]],"lev":[16.5,16.5]}},"roads":{"kpnw":[[-148.0,-859.9],[-143.6,-857.3],[-139.1,-854.6],[-134.7,-852.0],[-130.8,-849.8],[-126.8,-847.6],[-122.9,-845.4],[-118.9,-843.1],[-115.0,-840.9],[-109.9,-838.2],[-104.9,-835.6],[-101.2,-833.8],[-97.5,-831.9],[-93.7,-830.1],[-90.0,-828.3],[-86.3,-826.5],[-82.5,-824.7],[-78.8,-822.8],[-75.1,-821.0],[-71.5,-819.1],[-67.9,-817.2],[-64.3,-815.3],[-60.7,-813.4],[-57.1,-811.5],[-53.5,-809.6],[-49.7,-807.7],[-45.9,-805.7],[-42.1,-803.8],[-38.3,-801.9],[-34.5,-800.0],[-30.7,-798.0],[-26.6,-796.1],[-22.6,-794.1],[-18.5,-792.2],[-14.5,-790.3],[-10.4,-788.3],[-6.4,-786.4],[-2.5,-784.4],[1.4,-782.5],[5.2,-780.5],[9.1,-778.6],[13.0,-776.6],[18.0,-774.5],[23.0,-772.4],[27.9,-770.8],[32.8,-769.2],[37.9,-767.8],[43.0,-766.5],[47.2,-765.6],[51.4,-764.7],[55.5,-763.8],[59.7,-762.9],[63.9,-762.0],[68.2,-761.4],[72.5,-760.8],[76.8,-760.1],[81.1,-759.5],[85.4,-758.8],[90.4,-758.3],[95.3,-757.8],[100.2,-757.3],[105.2,-756.8],[109.2,-756.3],[113.2,-755.8],[117.3,-755.4],[121.3,-754.9],[125.4,-754.4],[129.4,-753.9],[133.4,-753.4],[138.0,-752.5],[142.5,-751.6],[146.6,-750.4],[150.8,-749.3],[154.8,-747.9],[158.9,-746.5],[162.9,-744.8],[166.9,-743.2],[171.4,-741.1],[175.9,-738.9],[180.3,-736.5],[184.6,-734.1],[188.7,-731.3],[192.8,-728.5],[196.8,-725.1],[200.8,-721.7],[203.8,-718.8],[206.8,-715.8],[209.7,-712.8],[212.7,-709.8],[215.7,-706.8],[219.1,-703.6],[222.4,-700.4],[225.8,-697.2],[229.1,-694.0],[232.5,-690.9],[235.4,-687.9],[238.4,-685.0],[241.3,-682.0],[244.3,-679.1],[247.3,-676.1],[250.2,-673.2],[253.3,-670.0],[256.4,-666.8],[259.5,-663.6],[262.5,-660.3],[265.6,-657.0],[268.6,-653.8],[271.6,-650.7],[274.7,-647.6],[277.7,-644.6],[280.7,-641.5],[283.7,-638.4],[287.1,-634.4],[290.4,-630.4],[293.8,-626.4]],"kpse":[[298.0,-621.1],[300.2,-617.8],[302.5,-614.4],[304.8,-611.1],[307.0,-607.8],[309.3,-604.4],[311.6,-601.1],[313.8,-597.8],[316.1,-594.4],[318.3,-591.1],[320.6,-587.8],[322.9,-584.4],[324.9,-580.9],[327.0,-577.4],[329.1,-573.8],[331.2,-570.3],[333.2,-566.7],[335.3,-563.2],[337.4,-559.7],[339.5,-556.1],[341.5,-552.6],[343.6,-549.0],[345.7,-545.5],[347.8,-542.0],[349.8,-538.4],[351.9,-534.9],[354.0,-531.3],[356.0,-527.8],[358.1,-524.3],[360.2,-520.7],[362.3,-517.2],[364.3,-513.6],[366.4,-510.1],[368.5,-506.6],[370.6,-503.0],[372.6,-499.5],[374.7,-495.9],[376.8,-492.4],[378.9,-488.9],[380.9,-485.3],[383.0,-481.8],[385.1,-478.2],[387.1,-474.7],[389.2,-471.2],[392.2,-468.4],[395.1,-465.6],[398.0,-462.8],[401.0,-460.0],[403.9,-457.3],[406.8,-454.5],[409.8,-451.7],[412.7,-448.9],[415.7,-446.2],[418.6,-443.4],[421.5,-440.6],[424.5,-437.8],[427.4,-435.1],[430.3,-432.3],[433.3,-429.5],[436.2,-426.7],[439.2,-423.9],[442.1,-421.2],[445.0,-418.4],[448.0,-415.6],[450.9,-412.8],[453.8,-410.1],[456.8,-407.3],[459.7,-404.5],[462.3,-401.3],[465.0,-398.1],[467.6,-394.9],[470.2,-391.7],[472.8,-388.5],[475.4,-385.3],[478.1,-382.1],[480.7,-378.9],[483.3,-375.7],[485.9,-372.5],[488.5,-369.3],[491.2,-366.1],[493.8,-362.9],[496.4,-359.7],[499.0,-356.5],[501.7,-353.3],[504.3,-350.1],[506.9,-346.9],[509.5,-343.7],[512.1,-340.5],[514.8,-337.3],[517.4,-334.1],[520.0,-330.9],[522.6,-327.7],[525.2,-324.5],[526.8,-320.7],[528.4,-317.0],[530.0,-313.2],[531.6,-309.4],[533.2,-305.6],[534.8,-301.8],[536.5,-298.0],[538.1,-294.2],[539.7,-290.4],[541.3,-286.6],[542.9,-282.8],[544.5,-279.0],[546.1,-275.2],[547.7,-271.5],[549.3,-267.7],[550.9,-263.9],[552.5,-260.1],[554.1,-256.3],[555.7,-252.5],[557.3,-248.7],[558.9,-244.9],[560.5,-241.1],[562.1,-237.3],[563.7,-233.5],[565.3,-229.7],[566.9,-225.9],[568.5,-222.2],[570.1,-218.4],[571.7,-214.6],[572.5,-210.6],[573.3,-206.5],[574.2,-202.5],[575.0,-198.5],[575.8,-194.5],[576.7,-190.5],[577.5,-186.5],[578.3,-182.5],[579.2,-178.5],[580.0,-174.4],[580.8,-170.4],[581.6,-166.4],[582.5,-162.4],[583.3,-158.4],[584.1,-154.4],[585.0,-150.4],[585.8,-146.4],[586.6,-142.3],[587.4,-138.3],[588.3,-134.3],[589.1,-130.3],[589.9,-126.3],[590.8,-122.3],[591.6,-118.3],[592.4,-114.3],[593.2,-110.2],[594.1,-106.2],[594.9,-102.2],[595.7,-98.2],[596.6,-94.2],[597.4,-90.2],[597.6,-86.1],[597.7,-82.1],[597.9,-78.0],[598.0,-73.9],[598.2,-69.9],[598.3,-65.8],[598.5,-61.7],[598.6,-57.7],[598.8,-53.6],[599.0,-49.6],[599.1,-45.5],[599.3,-41.4],[599.4,-37.4],[599.6,-33.3],[599.7,-29.3],[599.9,-25.2],[600.0,-21.1],[600.2,-17.1],[600.4,-13.0],[600.5,-9.0],[600.7,-4.9],[600.8,-0.8],[601.0,3.2],[601.1,7.3],[601.3,11.4],[601.4,15.4],[601.6,19.5],[601.8,23.5],[601.9,27.6],[602.1,31.7],[602.2,35.7],[602.4,39.8],[601.8,43.8],[601.3,47.9],[600.7,52.0],[600.2,56.0],[599.7,60.1],[599.1,64.1],[598.6,68.2],[598.0,72.3],[597.5,76.3],[596.9,80.4],[596.4,84.5],[595.8,88.5],[595.3,92.6],[594.8,96.6],[594.2,100.7],[593.7,104.8],[593.1,108.8],[592.6,112.9],[592.0,116.9],[591.5,121.0],[590.9,125.1],[590.4,129.1],[589.9,133.2],[589.3,137.2],[588.8,141.3],[588.2,145.4],[587.7,149.4],[587.1,153.5],[586.6,157.6],[586.0,161.6],[585.5,165.7],[585.0,169.7],[583.7,173.6],[582.4,177.5],[581.1,181.3],[579.8,185.2],[578.5,189.1],[577.3,193.0],[576.0,196.8],[574.7,200.7],[573.4,204.6],[572.1,208.4],[570.8,212.3],[569.5,216.2],[568.3,220.0],[567.0,223.9],[565.7,227.8],[564.4,231.6],[563.1,235.5],[561.8,239.4],[560.6,243.3],[559.3,247.1],[558.0,251.0],[556.7,254.9],[555.4,258.7],[554.1,262.6],[552.9,266.5],[551.6,270.3],[550.3,274.2],[549.0,278.1],[547.7,282.0],[546.4,285.8],[545.1,289.7],[542.8,293.1],[540.5,296.5],[538.1,299.9],[535.8,303.3],[533.4,306.7],[531.1,310.2],[528.8,313.6],[526.4,317.0],[524.1,320.4],[521.7,323.8],[519.4,327.2],[517.1,330.6],[514.7,334.0],[512.4,337.5],[510.0,340.9],[507.7,344.3],[505.4,347.7],[503.0,351.1],[500.7,354.5],[498.3,357.9],[496.0,361.3],[493.7,364.7],[491.3,368.2],[489.0,371.6],[486.6,375.0],[484.3,378.4],[482.0,381.8],[479.6,385.2]],"mill":[[348.4,-540.0],[352.2,-542.3],[355.9,-544.6],[359.6,-546.9],[363.4,-549.2],[367.1,-551.5],[370.9,-553.8],[374.6,-556.1],[378.4,-558.5],[382.0,-560.8],[385.7,-563.2],[389.4,-565.6],[393.1,-568.0],[396.6,-570.4],[400.2,-572.8],[403.7,-575.2],[407.2,-577.6],[410.7,-580.0],[414.2,-582.5],[417.7,-585.0],[421.2,-587.4],[424.6,-589.9],[428.0,-592.4],[431.4,-594.8],[434.8,-597.3],[438.2,-599.7],[441.6,-602.2],[445.0,-604.6],[448.4,-607.1],[451.8,-609.5],[455.1,-612.0],[458.4,-614.4],[461.7,-616.9],[465.0,-619.3],[468.3,-621.8],[471.7,-624.2],[475.0,-626.7],[478.5,-629.2],[481.9,-631.7],[485.4,-634.2],[488.9,-636.7],[492.4,-639.2],[495.9,-641.7],[499.4,-644.2],[502.8,-646.8],[507.4,-650.0],[512.0,-653.2],[516.9,-656.6],[520.6,-659.0],[524.2,-661.4],[527.8,-663.8],[531.4,-666.2],[535.0,-668.6],[538.6,-671.0],[542.2,-673.4],[546.2,-676.1],[550.2,-678.8],[554.2,-681.5],[558.2,-684.2],[561.5,-686.6],[564.9,-689.0],[568.3,-691.5],[571.6,-693.9],[575.0,-696.3],[578.4,-698.7],[581.7,-701.1],[585.2,-703.4],[588.7,-705.7],[592.1,-708.0],[595.6,-710.4],[599.0,-712.7],[602.5,-715.0],[606.0,-717.3],[609.4,-719.6],[612.9,-722.0],[616.7,-724.7],[620.6,-727.4],[624.4,-730.2],[627.7,-732.6],[631.0,-735.0],[634.2,-737.4],[637.5,-739.8],[640.8,-742.2],[644.1,-744.5],[647.3,-746.9],[650.6,-749.3],[654.0,-751.6],[657.3,-753.9],[660.6,-756.3],[663.9,-758.6],[667.2,-760.9],[670.5,-763.3],[673.9,-765.6],[677.7,-768.4],[681.5,-771.3],[686.9,-775.3],[690.3,-777.9],[693.6,-780.6],[697.0,-783.3],[700.4,-786.0],[703.8,-788.7],[707.1,-791.4],[710.4,-794.1],[713.7,-796.8],[716.9,-799.5],[720.2,-802.2],[725.1,-806.8],[728.1,-809.5],[731.1,-812.2],[734.1,-814.9],[737.1,-817.6],[740.1,-820.3],[743.1,-823.0],[746.1,-825.7],[749.0,-828.4],[752.0,-831.1],[755.0,-833.7],[758.0,-836.4],[761.0,-839.1],[764.0,-841.8],[767.0,-844.5],[770.0,-847.2],[773.0,-849.9],[775.9,-852.6],[778.9,-855.3],[781.9,-858.0],[784.9,-860.7],[787.9,-863.3]]}};
  /* Dec 6 2026 (the owner pt1677u): King Philip St stays down at pond level along the palace shore; kp-lakeside.js gives the new line (one smooth
     curve through the island tip, so the two King Philip St decks line up with the road) */
  if (window.FP_KP_LAKE && FP_KP_LAKE.routes && FP_KP_LAKE.routes.kpse) D.roads.kpse = FP_KP_LAKE.routes.kpse.map(p => [p[0], p[1]]);
  const W = window, LITE = !!W.JFVR_LITE, QUEST = /OculusBrowser|Quest/i.test(navigator.userAgent) || /[?&]quest=1/.test(location.search);
  const N = 385, SIZE = 4096, HALF = 2048, STEP = SIZE / (N - 1);
  const SUB = LITE ? 2 : QUEST ? 3 : 4, FS = STEP / SUB;
  const log = m => { try { console.log('legion-island: ' + m); } catch (e) {} };
  const sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
  let ST = W.FP_LEGION_ISLAND = {ready: false, tris: 0, waterTris: 0, cells: 0, bridges: [], removedRoadTris: 0, culled: 0};

  /* ---------------- geometry data: rings, centerlines ---------------- */
  const CH = Object.keys(D.ch).map(k => ({k, ring: D.ch[k].ring, cl: D.ch[k].cl, lev: D.ch[k].lev}));
  CH.forEach(c => { let a = 0; c.cum = [0]; for (let i = 1; i < c.cl.length; i++) { a += Math.hypot(c.cl[i][0] - c.cl[i - 1][0], c.cl[i][1] - c.cl[i - 1][1]); c.cum.push(a); } c.len = a; });
  let BX0 = 1e9, BX1 = -1e9, BZ0 = 1e9, BZ1 = -1e9;
  CH.forEach(c => c.ring.forEach(([x, z]) => { BX0 = Math.min(BX0, x); BX1 = Math.max(BX1, x); BZ0 = Math.min(BZ0, z); BZ1 = Math.max(BZ1, z); }));
  const PAD = 62; BX0 -= PAD; BX1 += PAD; BZ0 -= PAD; BZ1 += PAD;
  // segment buckets (32 m cells)
  const BK = 32, bk = new Map(), segs = [];
  CH.forEach(c => { for (let i = 0; i < c.ring.length - 1; i++) { const a = c.ring[i], b = c.ring[i + 1], id = segs.length; segs.push([a[0], a[1], b[0], b[1]]);
    const x0 = Math.floor(Math.min(a[0], b[0]) / BK) - 2, x1 = Math.floor(Math.max(a[0], b[0]) / BK) + 2, z0 = Math.floor(Math.min(a[1], b[1]) / BK) - 2, z1 = Math.floor(Math.max(a[1], b[1]) / BK) + 2;
    for (let i2 = x0; i2 <= x1; i2++) for (let j2 = z0; j2 <= z1; j2++) { const key = i2 * 100003 + j2; let l = bk.get(key); if (!l) bk.set(key, l = []); l.push(id); } } });
  // inside mask (1 m raster of the three polygons)
  const MW = Math.ceil(BX1 - BX0), MH = Math.ceil(BZ1 - BZ0); let mask = null;
  function buildMask() {
    const cv = document.createElement('canvas'); cv.width = MW; cv.height = MH; const g = cv.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, MW, MH); g.fillStyle = '#fff';
    CH.forEach(c => { g.beginPath(); c.ring.forEach(([x, z], i) => i ? g.lineTo(x - BX0, z - BZ0) : g.moveTo(x - BX0, z - BZ0)); g.closePath(); g.fill(); });
    const d = g.getImageData(0, 0, MW, MH).data; mask = new Uint8Array(MW * MH); for (let i = 0; i < mask.length; i++) mask[i] = d[i * 4] > 127 ? 1 : 0; }
  function inside(x, z) { const i = Math.floor(x - BX0), j = Math.floor(z - BZ0); return i >= 0 && j >= 0 && i < MW && j < MH && mask[j * MW + i] === 1; }
  function segDist(x, z) { // nearest ring distance (<= ~96 m) or 1e9
    const cx = Math.floor(x / BK), cz = Math.floor(z / BK); let best = 1e18, any = false;
    for (let i = cx - 2; i <= cx + 2; i++) for (let j = cz - 2; j <= cz + 2; j++) { const l = bk.get(i * 100003 + j); if (!l) continue;
      for (let q = 0; q < l.length; q++) { const s = segs[l[q]], dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz; let t = L2 ? ((x - s[0]) * dx + (z - s[1]) * dz) / L2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = s[0] + dx * t - x, pz = s[1] + dz * t - z, d2 = px * px + pz * pz; if (d2 < best) { best = d2; any = true; } } }
    return any ? Math.sqrt(best) : 1e9; }
  function sdf(x, z) { if (x < BX0 || x > BX1 || z < BZ0 || z > BZ1) return -999; const d = segDist(x, z); if (d > 1e8) return -999; return inside(x, z) ? d : -d; }
  function levelAt(x, z) { // water level from the nearest channel centerline (linear along its length between the two end levels)
    let bd = 1e18, bl = 16.5;
    for (const c of CH) { const P = c.cl; for (let i = 0; i < P.length; i++) { const dx = P[i][0] - x, dz = P[i][1] - z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; bl = c.lev[0] + (c.lev[1] - c.lev[0]) * (c.cum[i] / c.len); } } }
    return bl; }

  let base = null, FPW = null;
  function exShore(x, z) { const v = FPW && FPW.shore ? FPW.shore(x, z) : null; return v === null || v === undefined ? -99 : v; }
  /* carved ground */
  function carve(x, z, t0) { // returns {h, L, e} or null when untouched
    const e = sdf(x, z); if (e < -60) return null;
    const L = levelAt(x, z), S0 = L + 0.30; let h;
    if (e >= 0) { const sh = L - 1.2; h = e < 2.5 ? S0 - 0.6 * e : sh - 1.0 * sm((e - 2.5) / 10); }
    else { const d = -e, raised = t0 < S0 ? t0 + (S0 - t0) * (1 - sm((d - 3) / 19)) : t0, cut = S0 + 0.45 * Math.max(0, d - 2); h = Math.min(raised, cut); }
    const ex = exShore(x, z); if (ex > -6) h += (t0 - h) * sm((ex + 6) / 6);
    return {h, L, e}; }
  function hq(x, z) { if (x < BX0 || x > BX1 || z < BZ0 || z > BZ1) return null; const t0 = base(x, z), c = carve(x, z, t0); if (!c) return null; if (Math.abs(c.h - t0) < 1e-3 && c.e < -1) return null; c.t0 = t0; return c; }

  /* ---------------- helpers ---------------- */
  function findByName(n) { let r = null; W.W3D.root.traverse(o => { if (!r && o.name === n && o.isMesh) r = o; }); return r; }
  function ready() { const T = W.THREE, w = W.W3D; if (!(T && w && w.root && w.terrainH && w._terrainMat && w.teleportTo)) return false;
    if (!(w.terrainH(536, -718) > 5)) return false; return !!(findByName('terrain') && w.fpw); }

  /* ---------------- terrain swap + water ---------------- */
  function buildTerrain() {
    const T = W.THREE, w = W.W3D, tmesh = findByName('terrain'), tm0 = w._terrainMat, g0 = tmesh.geometry;
    const ix0 = Math.max(0, Math.floor((BX0 + HALF) / STEP)), ix1 = Math.min(N - 2, Math.ceil((BX1 + HALF) / STEP)), iz0 = Math.max(0, Math.floor((BZ0 + HALF) / STEP)), iz1 = Math.min(N - 2, Math.ceil((BZ1 + HALF) / STEP));
    const nx = (ix1 - ix0 + 1) * SUB + 1, nz = (iz1 - iz0 + 1) * SUB + 1, ox = -HALF + ix0 * STEP, oz = -HALF + iz0 * STEP;
    const H = new Float32Array(nx * nz), H0 = new Float32Array(nx * nz), LV = new Float32Array(nx * nz), SA = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = ox + i * FS, z = oz + j * FS, t0 = base(x, z), c = carve(x, z, t0), k = j * nx + i; H0[k] = t0;
      if (c) { H[k] = c.h; LV[k] = c.L; const s = 1 - sm(Math.abs(c.h - c.L) / 1.0), damp = sm((c.L + 0.25 - c.h) / 0.5); SA[k] = c.e > -30 ? s * (1 + damp) * (c.h < c.L + 1.0 ? 1 : 0) * (1 - sm((exShore(x, z) + 12) / 8)) * (c.e >= 0 ? 1 : 1 - sm((-c.e - 1) / 5)) : 0; } else { H[k] = t0; LV[k] = 0; } }
    // which coarse cells changed
    const rep = []; const cellsRep = new Uint8Array((ix1 - ix0 + 1) * (iz1 - iz0 + 1)), cw = ix1 - ix0 + 1;
    for (let cj = 0; cj <= iz1 - iz0; cj++) for (let ci = 0; ci <= ix1 - ix0; ci++) { let ch = false;
      for (let j = 0; j <= SUB && !ch; j++) for (let i = 0; i <= SUB; i++) { const k = (cj * SUB + j) * nx + ci * SUB + i; if (Math.abs(H[k] - H0[k]) > 0.01 || SA[k] > 0.01) { ch = true; break; } }
      if (ch) { cellsRep[cj * cw + ci] = 1; } }
    // dilate by one cell so the border vertices of every swapped cell are exact copies of the coarse plane
    const cr2 = new Uint8Array(cellsRep.length); for (let cj = 0; cj <= iz1 - iz0; cj++) for (let ci = 0; ci <= ix1 - ix0; ci++) if (cellsRep[cj * cw + ci]) for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = ci + di, b = cj + dj; if (a >= 0 && b >= 0 && a < cw && b <= iz1 - iz0) cr2[b * cw + a] = 1; }
    let nc = 0; for (let i = 0; i < cr2.length; i++) if (cr2[i]) nc++;
    // coarse index rebuild
    const idx = g0.index.array, keep = []; const gx = N - 1;
    for (let t = 0; t < idx.length; t += 6) { const cell = t / 6, cx = cell % gx, cz = (cell - cx) / gx; if (cx >= ix0 && cx <= ix1 && cz >= iz0 && cz <= iz1 && cr2[(cz - iz0) * cw + (cx - ix0)]) continue; for (let k = 0; k < 6; k++) keep.push(idx[t + k]); }
    const IA = g0.index.array.constructor === Uint16Array && N * N < 65536 ? Uint16Array : Uint32Array; g0.setIndex(new T.BufferAttribute(new IA(keep), 1)); if (g0.boundingSphere) g0.computeBoundingSphere();
    // fine mesh
    const P = [], U = [], NR = [], SAv = [], I = []; const map = new Int32Array(nx * nz).fill(-1);
    const hAt = (i, j) => { if (i < 0 || j < 0 || i >= nx || j >= nz) { const x = ox + i * FS, z = oz + j * FS; const t0 = base(x, z), c = carve(x, z, t0); return c ? c.h : t0; } return H[j * nx + i]; };
    const vtx = (i, j) => { const k = j * nx + i; let v = map[k]; if (v >= 0) return v; const x = ox + i * FS, z = oz + j * FS, y = H[k]; v = P.length / 3; map[k] = v; P.push(x, y, z); U.push((x + HALF) / SIZE, 1 - (z + HALF) / SIZE);
      const nxv = hAt(i - 1, j) - hAt(i + 1, j), nzv = hAt(i, j - 1) - hAt(i, j + 1), ny = 2 * FS, l = Math.hypot(nxv, ny, nzv); NR.push(nxv / l, ny / l, nzv / l); SAv.push(SA[k]); return v; };
    for (let cj = 0; cj <= iz1 - iz0; cj++) for (let ci = 0; ci <= ix1 - ix0; ci++) { if (!cr2[cj * cw + ci]) continue;
      for (let j = 0; j < SUB; j++) for (let i = 0; i < SUB; i++) { const a = ci * SUB + i, b = cj * SUB + j;
        const p00 = vtx(a, b), p10 = vtx(a + 1, b), p01 = vtx(a, b + 1), p11 = vtx(a + 1, b + 1); I.push(p00, p01, p10, p01, p11, p10); } }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(NR, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setAttribute('sand', new T.Float32BufferAttribute(SAv, 1)); geo.setIndex(I);
    geo.computeBoundingSphere();
    const bm = new T.MeshLambertMaterial({map: tm0.map, side: T.DoubleSide});
    bm.onBeforeCompile = sh => { tm0.onBeforeCompile(sh);
      sh.vertexShader = 'attribute float sand; varying float vSand;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvSand = sand;');
      sh.fragmentShader = 'varying float vSand;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{ float sS = clamp(vSand, 0.0, 1.0), sW = clamp(vSand - 1.0, 0.0, 1.0);' +
        ' float sg = texture2D(detMap, vWp.xz / 0.9).r * 0.55 + texture2D(detMap, vWp.xz / 4.0).g * 0.45;' +
        ' vec3 sc = vec3(0.335, 0.285, 0.205) * (0.9 + 0.18 * sg) * mix(1.0, 0.66, sW); diffuseColor.rgb = mix(diffuseColor.rgb, sc, sS * 0.88); }'); };
    bm.customProgramCacheKey = () => 'fplegisl1' + (tm0.customProgramCacheKey ? tm0.customProgramCacheKey() : '');
    const mesh = new T.Mesh(geo, bm); mesh.name = 'legion-island-ground'; mesh.receiveShadow = true; mesh.frustumCulled = false; w.root.add(mesh);
    ST.tris += I.length / 3; ST.cells = nc;
    // water: 2 x FS grid cells
    const WS = FS * 2, wP = [], wD = [], wN = [], wI = [], wmap = new Map();
    const wnx = Math.ceil((BX1 - BX0) / WS), wnz = Math.ceil((BZ1 - BZ0) / WS);
    const wv = (i, j) => { const key = j * (wnx + 2) + i; let v = wmap.get(key); if (v !== undefined) return v; const x = BX0 + i * WS, z = BZ0 + j * WS, L = levelAt(x, z), e = sdf(x, z); v = wP.length / 3; wmap.set(key, v); wP.push(x, L - 0.06, z); wD.push(Math.max(0, e - 1.5)); wN.push(0, 1, 0); return v; };
    const ecm = new Map(), ec = (i, j) => { const k = j * (wnx + 2) + i; let v = ecm.get(k); if (v === undefined) { v = sdf(BX0 + i * WS, BZ0 + j * WS); ecm.set(k, v); } return v; };
    for (let j = 0; j < wnz; j++) for (let i = 0; i < wnx; i++) { const cx = BX0 + (i + 0.5) * WS, cz = BZ0 + (j + 0.5) * WS; const e = Math.max(sdf(cx, cz), ec(i, j), ec(i + 1, j), ec(i, j + 1), ec(i + 1, j + 1)); if (e < -1.0) continue; if (exShore(cx, cz) > 12) continue;
      const a = wv(i, j), b = wv(i + 1, j), c = wv(i, j + 1), d = wv(i + 1, j + 1); wI.push(a, c, b, c, d, b); }
    const ew = findByName('fowling-pond-water'); const wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(wP, 3)); wg.setAttribute('normal', new T.Float32BufferAttribute(wN, 3)); wg.setAttribute('wd', new T.Float32BufferAttribute(wD, 1)); wg.setIndex(wI); wg.computeBoundingSphere();
    const wm = ew ? ew.material : new T.MeshStandardMaterial({color: 0x1c1a0b, roughness: 0.2, metalness: 0.1});
    const wmesh = new T.Mesh(wg, wm); wmesh.name = 'legion-island-water'; wmesh.receiveShadow = true; wmesh.frustumCulled = false; w.root.add(wmesh); ST.waterTris = wI.length / 3; ST.tris += wI.length / 3;
    // beach strip triangles over the carved ground are removed
    const bmsh = findByName('fowling-pond-beach'); if (bmsh && bmsh.geometry.index) { const bi = bmsh.geometry.index.array, bp = bmsh.geometry.attributes.position, nk = []; let rm = 0;
      for (let t = 0; t < bi.length; t += 3) { const x = (bp.getX(bi[t]) + bp.getX(bi[t + 1]) + bp.getX(bi[t + 2])) / 3, z = (bp.getZ(bi[t]) + bp.getZ(bi[t + 1]) + bp.getZ(bi[t + 2])) / 3;
        const q = (x < BX0 || x > BX1 || z < BZ0 || z > BZ1) ? null : carve(x, z, base(x, z)); if (q && (Math.abs(q.h - base(x, z)) > 0.05 || q.e > -1)) { rm++; continue; } nk.push(bi[t], bi[t + 1], bi[t + 2]); }
      if (rm) { bmsh.geometry.setIndex(new T.BufferAttribute(new Uint32Array(nk), 1)); ST.beachRemoved = rm; } }
  }

  /* ---------------- tree / grass cull ---------------- */
  function cullInstanced() {
    const T = W.THREE, zero = new T.Matrix4().makeScale(0, 0, 0), m4 = new T.Matrix4(), p = new T.Vector3(), ks = []; let removed = 0;
    W.W3D.root.traverse(o => { if (o.isInstancedMesh && o.count >= 8 && !(o.userData && (o.userData.legionIsland || o.userData.palais))) ks.push(o); });
    ks.forEach(o => { let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (p.x < BX0 || p.x > BX1 || p.z < BZ0 || p.z > BZ1) continue; if (m4.elements[0] === 0 && m4.elements[5] === 0) continue;
      const q = hq(p.x, p.z); if (!q) continue; if (q.e > -8 || Math.abs(q.h - q.t0) > 0.45) { o.setMatrixAt(i, zero); ch = true; removed++; } } if (ch) o.instanceMatrix.needsUpdate = true; });
    ST.culled += removed; return removed; }

  /* ---------------- bridges ---------------- */
  const BR = [];
  function dens(P, step) { return P; }
  function roadModel(name, pts) { // cumulative s, buckets
    const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const gk = new Map(); const B = 16; pts.forEach((p, i) => { const k = Math.floor(p[0] / B) * 100003 + Math.floor(p[1] / B); let l = gk.get(k); if (!l) gk.set(k, l = []); l.push(i); });
    return {name, pts, s, gk, B, len: s[s.length - 1]}; }
  function nearest(R, x, z, maxd) { // nearest polyline point -> {s, d}
    const cx = Math.floor(x / R.B), cz = Math.floor(z / R.B), r = Math.ceil(maxd / R.B); let bi = -1, bd = maxd * maxd;
    for (let i = cx - r; i <= cx + r; i++) for (let j = cz - r; j <= cz + r; j++) { const l = R.gk.get(i * 100003 + j); if (!l) continue; for (const k of l) { const dx = R.pts[k][0] - x, dz = R.pts[k][1] - z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; bi = k; } } }
    if (bi < 0) return null; // refine with the two adjacent segments
    let bs = R.s[bi], bd2 = bd; for (const o of [-1, 1]) { const k2 = bi + o; if (k2 < 0 || k2 >= R.pts.length) continue; const a = R.pts[bi], b = R.pts[k2], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2; if (t <= 0 || t >= 1) continue;
      const px = a[0] + dx * t - x, pz = a[1] + dz * t - z, dd = px * px + pz * pz; if (dd < bd2) { bd2 = dd; bs = R.s[bi] + (R.s[k2] - R.s[bi]) * t; } }
    return {s: bs, d: Math.sqrt(bd2)}; }
  function posAt(R, s) { s = Math.max(0, Math.min(R.len, s)); let lo = 0, hi = R.s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.s[m] <= s) lo = m; else hi = m; } const t = (s - R.s[lo]) / ((R.s[hi] - R.s[lo]) || 1), a = R.pts[lo], b = R.pts[hi]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return {x: a[0] + dx * t, z: a[1] + dz * t, tx: dx / l, tz: dz / l}; }
  function wetAt(x, z) { const q = hq(x, z); if (q && q.h < q.L - 0.3) return true; return exShore(x, z) > -1; }
  function levelFor(x, z) { const q = hq(x, z); if (q && q.e > -3) return q.L; const v = FPW && FPW.level ? FPW.level(x, z) : null; return v === null || v === undefined ? 16.5 : v; }
  function roadMeshes() { const out = []; W.W3D.root.traverse(o => { if (o.isMesh && /road/i.test(o.name || '') && o.geometry && o.geometry.index && o.geometry.attributes.position && !/legion-island/.test(o.name)) out.push(o); }); return out; }
  function planBridge(name, pts, MARGIN) {
    const R = roadModel(name, pts), runs = []; let cur = null;
    for (let s = 0; s <= R.len; s += 2) { const p = posAt(R, s), wet = wetAt(p.x, p.z); if (wet) { if (!cur) cur = [s, s]; else cur[1] = s; } else if (cur) { runs.push(cur); cur = null; } }
    if (cur) runs.push(cur);
    const mr = []; runs.filter(r => r[1] - r[0] >= 6).forEach(r => { const l = mr[mr.length - 1]; if (l && r[0] - l[1] < 70) l[1] = r[1]; else mr.push([r[0], r[1]]); });
    return mr.map(r => ({R, a: Math.max(0, r[0] - 4), b: Math.min(R.len, r[1] + 4), M: MARGIN})); }
  function buildBridges() {
    const T = W.THREE, w = W.W3D, meshes = roadMeshes(); const plans = []; log('road meshes ' + meshes.map(m => m.name + ':' + (m.geometry.index.count / 3 | 0)).join(','));
    Object.keys(D.roads).forEach(k => planBridge(k, D.roads[k], 48).forEach((p, i) => { p.id = k + (i ? '-' + i : ''); plans.push(p); }));
    const res = [];

    // lift / lower the remaining ribbon vertices with the carved ground so roads never sink into raised banks
    meshes.forEach(m => { const pa = m.geometry.attributes.position; let ch = false; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), z = pa.getZ(i); if (x < BX0 || x > BX1 || z < BZ0 || z > BZ1) continue; const q = hq(x, z); if (!q) continue; const d = q.h - q.t0; if (d > 0.02 || d < -0.02) { pa.setY(i, pa.getY(i) + d); ch = true; ST.liftedRoadVerts = (ST.liftedRoadVerts || 0) + 1; } } if (ch) pa.needsUpdate = true; });
    // remove road ribbon triangles in [a-M, b+M] and learn the end heights
    plans.forEach(p => { p.lo = p.a - p.M < 80 ? 0 : p.a - p.M; p.hi = p.R.len - (p.b + p.M) < 80 ? p.R.len : p.b + p.M; p.ends = {lo: [], hi: []}; p.smin = 1e9; p.smax = -1e9; });
    meshes.forEach(m => { const g = m.geometry, ia = g.index.array, pa = g.attributes.position, keep = []; let rm = 0, any = false;
      for (let t = 0; t < ia.length; t += 3) { let drop = false;
        for (const p of plans) { const cx = (pa.getX(ia[t]) + pa.getX(ia[t + 1]) + pa.getX(ia[t + 2])) / 3, cz = (pa.getZ(ia[t]) + pa.getZ(ia[t + 1]) + pa.getZ(ia[t + 2])) / 3;
          if (cx < BX0 - 900 || cx > BX1 + 900) continue; const n = nearest(p.R, cx, cz, 9); if (!n || n.s < p.lo || n.s > p.hi) continue;
          drop = true; for (let q = 0; q < 3; q++) { const vx = pa.getX(ia[t + q]), vz = pa.getZ(ia[t + q]), vy = pa.getY(ia[t + q]), nn = nearest(p.R, vx, vz, 14); if (!nn) continue; p.smin = Math.min(p.smin, nn.s); p.smax = Math.max(p.smax, nn.s); if (nn.s < p.lo + 6) p.ends.lo.push([nn.s, vy]); if (nn.s > p.hi - 6) p.ends.hi.push([nn.s, vy]); } break; }
        if (drop) { rm++; any = true; } else keep.push(ia[t], ia[t + 1], ia[t + 2]); }
      if (any) { g.setIndex(new T.BufferAttribute(new (ia.constructor)(keep), 1)); ST.removedRoadTris += rm; } });
    // build decks
    const HW = 3.5, step = LITE ? 4 : QUEST ? 3 : 2;
    const asphaltSrc = meshes.find(m => /ribbons/.test(m.name)); let asphalt;
    if (asphaltSrc) { asphalt = asphaltSrc.material.clone(); asphalt.polygonOffset = true; asphalt.polygonOffsetFactor = -24; asphalt.polygonOffsetUnits = -24; } else asphalt = new T.MeshLambertMaterial({color: 0x3a3a3c, side: T.DoubleSide});
    const struct = new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide});
    const aP = [], aU = [], aI = [], sP = [], sC = [], sI = [];
    const col = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
    const CONC = col(0xa6a39b), UND = col(0x6f6c66), RAIL = col(0x5c6166), PIER = col(0x8a8579), CURB = col(0xb8b5ac);
    function quad(P, C, I, a, b, c, d, cc) { const i0 = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) C.push(...cc); I.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); }
    function box(cx, cy, cz, sx, sy, sz, ang, cc) { const ca = Math.cos(ang), sa = Math.sin(ang); const pt = (lx, ly, lz) => [cx + lx * ca - lz * sa, cy + ly, cz + lx * sa + lz * ca]; const h = [sx / 2, sy / 2, sz / 2];
      const v = []; for (const lx of [-h[0], h[0]]) for (const ly of [-h[1], h[1]]) for (const lz of [-h[2], h[2]]) v.push(pt(lx, ly, lz)); // 0..7: x,y,z bits
      const F = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]; F.forEach(f => quad(sP, sC, sI, v[f[0]], v[f[1]], v[f[2]], v[f[3]], cc)); }
    plans.forEach(p => {
      const R = p.R; if (!(p.smin < p.smax)) { log('no ribbon removed for ' + p.id + ' (using computed range)'); p.smin = p.lo; p.smax = p.hi; }
      const s0 = Math.max(0, p.lo), s1 = Math.min(R.len, p.hi);
      const avg = a => a.length ? a.reduce((x, y) => x + y[1], 0) / a.length : null;
      const P0 = posAt(R, s0), P1 = posAt(R, s1); let yLo = avg(p.ends.lo), yHi = avg(p.ends.hi); if (yLo === null) yLo = base(P0.x, P0.z) + 0.2; if (yHi === null) yHi = base(P1.x, P1.z) + 0.2;
      let lev = 0; for (let s = p.a; s <= p.b; s += 6) { const q = posAt(R, s); lev = Math.max(lev, levelFor(q.x, q.z)); } const deckY = lev + 1.35;
      const info = {id: p.id, s0, s1, a: p.a, b: p.b, deckY, yLo, yHi, len: Math.round(p.b - p.a), pts: [], hw: HW}; const n = Math.max(2, Math.ceil((s1 - s0) / step));
      let prev = null;
      for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, q = posAt(R, s); let y;
        if (s < p.a) y = yLo + (deckY - yLo) * sm((s - s0) / Math.max(1, p.a - s0)); else if (s > p.b) y = deckY + (yHi - deckY) * sm((s - p.b) / Math.max(1, s1 - p.b)); else y = deckY;
        if (p.id === 'kpse' && s >= p.a + 20) { const u = (s - p.a - 20) / Math.max(1, s1 - p.a - 20); y = deckY + (yHi - deckY) * (0.5 * u + 0.5 * sm(u)); }   // Dec 5 (bridges-dec5): the span climbs gradually from the island to the Palace shore, so the deck meets the road at the top with no steep ramp
        const hc = hq(q.x, q.z), g = hc ? hc.h : base(q.x, q.z); y = Math.max(y, g + 0.1);
        const nx = -q.tz, nz = q.tx; info.pts.push([q.x, q.z, y, s]);
        const L = [q.x + nx * HW, y, q.z + nz * HW], Rr = [q.x - nx * HW, y, q.z - nz * HW];
        const ia = aP.length / 3; aP.push(...L, ...Rr); aU.push(0, 0.25, 1, 0.25); if (prev !== null) aI.push(prev, prev + 1, ia, ia, prev + 1, ia + 1); prev = ia;
        // slab sides + underside + curb
        const T0 = 0.85, Lc = [q.x + nx * (HW + 0.45), y, q.z + nz * (HW + 0.45)], Rc = [q.x - nx * (HW + 0.45), y, q.z - nz * (HW + 0.45)];
        info._s = info._s || []; info._s.push({L, Rr, Lc, Rc, y, q}); }
      // structure strips
      const S = info._s; for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i];
        quad(sP, sC, sI, [a.Lc[0], a.y - 0.02, a.Lc[2]], [a.L[0], a.y - 0.02, a.L[2]], [b.L[0], b.y - 0.02, b.L[2]], [b.Lc[0], b.y - 0.02, b.Lc[2]], CURB);                  // walkway strip, left
        quad(sP, sC, sI, [a.Rr[0], a.y - 0.02, a.Rr[2]], [a.Rc[0], a.y - 0.02, a.Rc[2]], [b.Rc[0], b.y - 0.02, b.Rc[2]], [b.Rr[0], b.y - 0.02, b.Rr[2]], CURB);               // right
        quad(sP, sC, sI, [a.Lc[0], a.y - 0.02, a.Lc[2]], [b.Lc[0], b.y - 0.02, b.Lc[2]], [b.Lc[0], b.y - 0.9, b.Lc[2]], [a.Lc[0], a.y - 0.9, a.Lc[2]], CONC);               // outer face L
        quad(sP, sC, sI, [a.Rc[0], a.y - 0.02, a.Rc[2]], [a.Rc[0], a.y - 0.9, a.Rc[2]], [b.Rc[0], b.y - 0.9, b.Rc[2]], [b.Rc[0], b.y - 0.02, b.Rc[2]], CONC);               // outer face R
        quad(sP, sC, sI, [a.Lc[0], a.y - 0.9, a.Lc[2]], [b.Lc[0], b.y - 0.9, b.Lc[2]], [b.Rc[0], b.y - 0.9, b.Rc[2]], [a.Rc[0], a.y - 0.9, a.Rc[2]], UND); }
      // rails + posts over the water and 12 m beyond
      const rs0 = p.a - 12, rs1 = p.id === 'kpse' ? s1 + 1 : p.b + 12; let lastPost = -99; const rh = 1.05;
      for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i], sa = a.q ? info.pts[i - 1][3] : 0, sb = info.pts[i][3]; if (sb < rs0 || sa > rs1) continue;
        for (const side of ['Lc', 'Rc']) { const A = a[side], B = b[side];
          quad(sP, sC, sI, [A[0], a.y + rh - 0.12, A[2]], [B[0], b.y + rh - 0.12, B[2]], [B[0], b.y + rh, B[2]], [A[0], a.y + rh, A[2]], RAIL);   // top rail, thin face
          quad(sP, sC, sI, [A[0], a.y + rh, A[2]], [B[0], b.y + rh, B[2]], [B[0], b.y + rh, B[2]], [A[0], a.y + rh, A[2]], RAIL);
          quad(sP, sC, sI, [A[0], a.y + 0.45, A[2]], [B[0], b.y + 0.45, B[2]], [B[0], b.y + 0.55, B[2]], [A[0], a.y + 0.55, A[2]], RAIL); }   // lower rail
        if (sb - lastPost >= 4) { lastPost = sb; for (const side of ['Lc', 'Rc']) { const B2 = b[side]; box(B2[0], b.y + rh / 2, B2[2], 0.14, rh, 0.14, Math.atan2(b.q.tz, b.q.tx), RAIL); } } }
      // piers over the water
      const pierStep = 20; for (let s = Math.ceil(p.a / pierStep) * pierStep; s <= p.b; s += pierStep) { const q = posAt(R, s); const ang = Math.atan2(q.tz, q.tx); const nxv = -q.tz, nzv = q.tx;
        let yd = info.pts.reduce((bq, q) => Math.abs(q[3] - s) < Math.abs(bq[3] - s) ? q : bq, info.pts[0])[2]; for (const o of [-HW + 1.2, HW - 1.2]) { const px = q.x + nxv * o, pz = q.z + nzv * o, hc = hq(px, pz), gy = (hc ? hc.h : base(px, pz)) - 0.6; if (yd - 0.9 - gy > 0.3) box(px, (gy + yd - 0.9) / 2, pz, 1.0, yd - 0.9 - gy, 1.0, ang, PIER); }
        box(q.x, yd - 1.15, q.z, 0.9, 0.5, HW * 2 + 0.6, ang + Math.PI / 2 * 0, PIER); }
      delete info._s; res.push(info); });
    const mk = (P, U, C, I, mat, name) => { if (!I.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); if (C) g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.setIndex(I); g.computeVertexNormals(); g.computeBoundingSphere(); const m = new T.Mesh(g, mat); m.name = name; m.frustumCulled = false; m.receiveShadow = true; m.userData.legionIsland = 1; w.root.add(m); ST.tris += I.length / 3; return m; };
    mk(aP, aU, null, aI, asphalt, 'legion-island-road-deck'); mk(sP, null, sC, sI, struct, 'legion-island-bridge-structure');
    BR.length = 0; res.forEach(r => BR.push(r)); ST.bridgePts = res.map(r => ({id: r.id, hw: r.hw, a: r.a, b: r.b, pts: r.pts})); ST.bridges = res.map(r => ({id: r.id, s0: Math.round(r.s0), s1: Math.round(r.s1), a: Math.round(r.a), b: Math.round(r.b), spanLen: r.len, deckY: +r.deckY.toFixed(2), yLo: +r.yLo.toFixed(2), yHi: +r.yHi.toFixed(2),
      start: r.pts[0].slice(0, 2).map(Math.round), end: r.pts[r.pts.length - 1].slice(0, 2).map(Math.round)}));
    // walking / driving hook
    w.gHooks = w.gHooks || []; const hook = (x, z, y, g) => {
      let out = null; const q = hq(x, z);
      if (q) { let c = q.h; if (c < q.L - 0.05) c = q.L - 0.2; out = c; }
      for (const b of BR) { if (x < b.bx0 || x > b.bx1 || z < b.bz0 || z > b.bz1) continue; let bd = 1e9, by = 0; const P = b.pts; for (let i = 0; i < P.length; i++) { const d = (P[i][0] - x) * (P[i][0] - x) + (P[i][1] - z) * (P[i][1] - z); if (d < bd) { bd = d; by = P[i][2]; } }
        if (bd < (b.hw + 0.7) * (b.hw + 0.7) + 4 && y >= by - 0.65 && (out === null || by > out)) out = by; }
      return out; };
    BR.forEach(b => { b.bx0 = 1e9; b.bx1 = -1e9; b.bz0 = 1e9; b.bz1 = -1e9; b.pts.forEach(p => { b.bx0 = Math.min(b.bx0, p[0]); b.bx1 = Math.max(b.bx1, p[0]); b.bz0 = Math.min(b.bz0, p[1]); b.bz1 = Math.max(b.bz1, p[1]); }); b.bx0 -= 8; b.bx1 += 8; b.bz0 -= 8; b.bz1 += 8; });
    hook._legionIsland = true; if (!w.gHooks.some(f => f._legionIsland)) w.gHooks.push(hook);
    const prev = w.waterLevelAt; w.waterLevelAt = (x, z) => { const a = prev ? prev(x, z) : null; if (a !== null && a !== undefined) return a; const q = hq(x, z); return q && q.h < q.L - 0.05 ? q.L : null; };
  }

  /* ---------------- spots ---------------- */
  function spots() {
    const w = W.W3D; w.spots = w.spots || {};
    const yawTo = (dx, dz) => Math.atan2(-dx, -dz) * 180 / Math.PI;
    const go = (x, y, z, yaw, pitch, fly, msg) => () => { if (!ST.ready) return setTimeout(go(x, y, z, yaw, pitch, fly, msg), 400);
      if (W.JFVR) { W.JFVR.fly = !!fly; const l = document.querySelector('#flylabel'); if (l) l.setAttribute('value', fly ? 'Fly: ON' : 'Fly: OFF'); }
      const yy = typeof y === 'function' ? y() : y; w.teleportTo(x, yy, z, yaw);
      const lc = document.querySelector('[camera]') && document.querySelector('[camera]').components['look-controls']; if (lc) lc.pitchObject.rotation.x = (pitch || 0) * Math.PI / 180;
      if (W.JFVR && W.JFVR.hud && msg) W.JFVR.hud(msg); };
    const mid = id => { const b = BR.find(r => r.id === id); if (!b) return null; const i = Math.floor(b.pts.length / 2), p = b.pts[Math.max(0, Math.min(b.pts.length - 1, i))], q = b.pts[Math.min(b.pts.length - 1, i + 3)]; return {x: p[0], z: p[1], y: p[2], yaw: yawTo(q[0] - p[0], q[1] - p[1])}; };
    const reg = () => {
      w.spots['legion-island'] = go(520, 640, -780, 0, -90, true, 'Legion Island - the Post 405 island, seen from above');
      w.spots['legion-island-aerial'] = w.spots['legion-island'];
      w.spots['legion-island-aerial-rot'] = go(520, 700, -780, 135, -90, true, 'Legion Island - aerial, turned to match the map');
      w.spots['legion-island-post'] = go(585, undefined, -668, yawTo(537 - 585, -718 + 668), 0, false, 'American Legion Post 405 on its island');
      const sp = (id, key, msg) => { w.spots[key] = () => { const m = mid(id); if (!m) return; go(m.x, m.y + 1.7, m.z, m.yaw, -4, false, msg)(); }; };
      sp('mill', 'legion-island-mill', 'Mill St bridge - the road crosses the new water to the Post');
      sp('kpnw', 'legion-island-kp-nw', 'King Philip St bridge (north-west side of the island)');
      sp('kpse', 'legion-island-kp-se', 'King Philip St bridge (south-east side, across the pond)');
      w.spots['legion-island-bridges'] = w.spots['legion-island-mill'];
    };
    reg();
    const q = (new URLSearchParams(location.search).get('spot') || '').toLowerCase();
    if (/^legion-island/.test(q)) { const f = () => { if (w.spots[q]) w.spots[q](); }; setTimeout(f, 300); setTimeout(f, 2500); setTimeout(f, 6000); }
  }

  /* ---------------- boot ---------------- */
  let tries = 0, started = false;
  const iv = setInterval(() => {
    if (++tries > 1500) { clearInterval(iv); return; }
    if (!ready()) return;
    clearInterval(iv); if (started) return; started = true; setTimeout(boot, 800);
  }, 400);
  function boot() {
    try {
      base = W.W3D.terrainH; FPW = W.W3D.fpw; buildMask();
      const t0 = performance.now(); buildTerrain(); cullInstanced();
      log('terrain+water ' + Math.round(performance.now() - t0) + ' ms, ' + ST.tris + ' tris, ' + ST.cells + ' cells');
      let k = 0; const wait = setInterval(() => { k++; const have = roadMeshes().some(m => /ribbons/.test(m.name) && m.geometry.index.count > 15000);
        if (have || k > 700) { clearInterval(wait); try { buildBridges(); } catch (e) { log('bridges failed ' + (e && e.stack || e)); } W.W3D.root.traverse(o => { if (o.isMesh && /^legion-island/.test(o.name || '')) { o.userData = o.userData || {}; o.userData.jfSolid = true; } }); ST.ready = true; spots(); cullInstanced(); setTimeout(cullInstanced, 6000); setTimeout(cullInstanced, 20000); log('ready ' + JSON.stringify(ST.bridges)); } }, 400);
    } catch (e) { log('init failed ' + (e && e.stack || e)); }
  }
  spotsEarly();
  function spotsEarly() { const q = (new URLSearchParams(location.search).get('spot') || '').toLowerCase(); if (/^legion-island/.test(q)) log('spot ' + q + ' requested'); }
})();

/* Dec 5: load the bridge fixes (Town Hall, N Main St, King Philip St parapets and descent viaduct); the root page is not edited, so this file brings the module in */
(function () { if (window.__fpBridgesDec5Loader) return; window.__fpBridgesDec5Loader = 1; const s = document.createElement("script"); s.src = "/raynham/vr/fx/bridges-dec5.js?v=3"; document.head.appendChild(s); })();
