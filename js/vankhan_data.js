// Tự sinh từ cẩm nang văn khấn của anh (tools: scratch gen.py) + các mục bổ sung. Đừng sửa tay nhiều: sửa nguồn rồi sinh lại.
export const NHOM = [["nha", "Tại nhà trọn năm"], ["chua", "Lễ chùa"], ["mo", "Tảo mộ"], ["hieu", "Hiếu sự: tang, giỗ, cải táng"], ["kinh", "Kinh tụng"], ["chung", "Nguyên tắc chung"]];
export const HANH_KHIEN = [["Tý", "Chu Vương Hành Khiển", "Thiên Ôn hành binh chi thần", "Lý Tào phán quan"], ["Sửu", "Triệu Vương Hành Khiển", "Tam Thập Lục Thương hành binh chi thần", "Khúc Tào phán quan"], ["Dần", "Ngụy Vương Hành Khiển", "Mộc Tinh hành binh chi thần", "Tiêu Tào phán quan"], ["Mão", "Trịnh Vương Hành Khiển", "Thạch Tinh hành binh chi thần", "Liễu Tào phán quan"], ["Thìn", "Sở Vương Hành Khiển", "Hỏa Tinh hành binh chi thần", "Biểu Tào phán quan"], ["Tỵ", "Ngô Vương Hành Khiển", "Thiên Hao hành binh chi thần", "Hứa Tào phán quan"], ["Ngọ", "Tần Vương Hành Khiển", "Thiên Mao hành binh chi thần", "Ngọc Tào phán quan"], ["Mùi", "Tống Vương Hành Khiển", "Ngũ Đạo hành binh chi thần", "Lâm Tào phán quan"], ["Thân", "Tề Vương Hành Khiển", "Ngũ Miếu hành binh chi thần", "Tống Tào phán quan"], ["Dậu", "Lỗ Vương Hành Khiển", "Ngũ Nhạc hành binh chi thần", "Cự Tào phán quan"], ["Tuất", "Việt Vương Hành Khiển", "Thiên Bá hành binh chi thần", "Thành Tào phán quan"], ["Hợi", "Lưu Vương Hành Khiển", "Ngũ Ôn hành binh chi thần", "Nguyễn Tào phán quan"]];
export const LE = [
{
"id": "nguyen_tac",
"nhom": "chung",
"ten": "Nguyên tắc chung khi thờ cúng",
"phu": "Chuẩn bị · lễ chay, lễ mặn · thứ tự khấn",
"tu_khoa": [
"nguyen tac",
"le chay",
"le man",
"thu tu",
"ban tho",
"bao sai",
"thap huong"
],
"muc": [
{
"t": "Chuẩn bị thân tâm và ban thờ",
"ds": [
"Thân tâm thanh tịnh: Trước khi hành lễ, gia chủ nên tắm rửa sạch sẽ, mặc trang phục kín đáo, chỉnh tề (không mặc quần đùi, áo ba lỗ). Giữ tâm thái bình hòa, tránh cãi vã hay nói lời bất kính.",
"Bao sái ban thờ: Lau dọn ban thờ bằng khăn sạch riêng biệt và nước thơm (nước đun lá bưởi, sả, gừng hoặc rượu gừng ấm), tránh xê dịch bát hương (nếu cần lau quanh chân bát hương thì giữ cố định bằng một tay).",
"Lễ vật và hương hoa: Chọn hoa tươi còn nụ, quả chín tươi ngon (tránh dùng hoa quả giả bằng nhựa). Thắp hương theo số lẻ (1 hoặc 3 nén mỗi bát hương) tượng trưng cho tính Dương kết nối tâm linh; tránh thắp số chẵn hoặc đốt quá nhiều hương gây ngột ngạt, mất an toàn."
]
},
{
"t": "Lễ chay và lễ mặn",
"ds": [
"Ban thờ Phật, Ban Tam Bảo tại chùa: Tuyệt đối chỉ dâng lễ chay thanh tịnh (hương, hoa tươi, quả ngọt, xôi chè chay, oản phẩm, nước lọc/trà). Không đặt đồ mặn, rượu thịt hay vàng mã lên ban Phật.",
"Ban Thần linh, Thổ công, Gia tiên tại nhà: Tùy điều kiện và nếp nhà có thể dâng lễ chay hoặc lễ mặn (xôi gà, giò chả, canh măng, bánh chưng, trầu cau, rượu trắng). Nếu nhà có thờ Phật chung, ban Phật đặt cao nhất và dâng đồ chay riêng; ban Thần linh và Gia tiên đặt thấp hơn mới dâng lễ mặn.",
"Tại Đền, Phủ (Thờ Thánh, Tứ Phủ): Có thể dâng lễ chay hoặc lễ mặn (đặt ở ban Công Đồng hoặc ban Ngũ Hổ, hạ ban; ban Mẫu thường dâng lễ chay thanh khiết)."
]
},
{
"t": "Thứ tự hành lễ",
"ds": [
"Tại nhà: Khấn Thần linh, Thổ công (xin phép và mời các Ngài chứng giám, dẫn lối) trước, sau đó mới khấn Gia tiên và Tiền chủ, Hậu chủ. Nếu cúng ngoài trời (như Giao thừa, Rằm tháng Bảy cúng chúng sinh), cúng ngoài trời xong mới vào nhà cúng ban thờ.",
"Tại chùa: Trình báo ở Ban Đức Ông trước, sau đó đến Lễ chính tại Ban Tam Bảo (Chính điện), Ban Đức Thánh Hiền, và cuối cùng là các ban phụ (Ban Mẫu/Tứ Phủ, Ban Vong/Nhà Tổ).",
"Tại nghĩa trang: Khấn xin phép Thần linh, Thổ địa cai quản khu vực nghĩa trang trước, kế đó dọn dẹp, bồi đắp phần mộ, rồi mới thắp hương khấn mời Chân linh Gia tiên."
]
}
],
"bai": []
},
{
"id": "soc_vong",
"nhom": "nha",
"ten": "Mùng 1 và ngày Rằm",
"phu": "Lễ Sóc Vọng hằng tháng",
"khi": [
"1",
"15"
],
"tu_khoa": [
"mung 1",
"mung mot",
"ram",
"soc vong",
"hang thang",
"than linh",
"tho cong",
"gia tien"
],
"muc": [
{
"t": "Ý nghĩa",
"ds": [
"Ý nghĩa: Tưởng nhớ nguồn cội, tạ ơn Thần linh che chở và cầu bình an, hanh thông cho tháng mới (Mùng 1) hoặc giữa tháng (Rằm)."
]
},
{
"t": "Sắm lễ",
"ds": [
"Hương thơm, hoa tươi (hoa cúc, huệ, hồng).",
"Mâm quả tươi ngon (ngũ quả hoặc 1 đến 3 loại quả tươi).",
"Nước sạch, trà sen hoặc trà nhài, trầu cau, bánh kẹo, oản (hoặc mâm cơm mặn/chay tùy tâm nguyện gia đình)."
]
}
],
"bai": [
{
"t": "Văn khấn Thần linh, Thổ công",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Đông Trù Tư Mệnh Táo Phủ Thần Quân.",
"Con kính lạy ngài Bản Gia Thổ Địa Long Mạch Tôn Thần.",
"Con kính lạy các ngài Ngũ Phương, Ngũ Thổ, Phúc Đức Chính Thần, Tiền Hậu Địa Chủ Tài Thần cùng các Tôn Thần cai quản trong xứ này.",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Nhân ngày Mùng 1 (hoặc ngày Rằm), tín chủ con thành tâm sửa biện hương hoa, lễ vật, trà quả, kim ngân, thắp nén tâm hương dâng lên trước án.",
"Chúng con thành tâm kính mời: Ngài Kim Niên Đương Cai Thái Tuế Chí Đức Tôn Thần, ngài Bản Cảnh Thành Hoàng Chư Vị Đại Vương, ngài Đông Trù Tư Mệnh Táo Phủ Thần Quân, ngài Bản Gia Thổ Địa Long Mạch, các ngài Ngũ Phương, Ngũ Thổ, Phúc Đức Tôn Thần cùng chư vị Thần Linh cai quản khu vực này cúi xin giáng lâm trước án, chứng giám lòng thành, thụ hưởng lễ vật.",
"Cầu xin các Ngài phù hộ độ trì cho gia đình chúng con luôn được mạnh khỏe, bình an, gia đạo hòa thuận, công việc hanh thông, bốn mùa không hạn ách, tám tiết hưởng an lành, sở cầu tất ứng, sở nguyện tòng tâm.",
"Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin được phù hộ độ trì.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
},
{
"t": "Văn khấn Gia tiên",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Bản Cảnh Thành Hoàng, ngài Bản Xứ Thổ Địa, ngài Bản Gia Táo Quân cùng chư vị Tôn Thần.",
"Con kính lạy Tổ Tiên, Hiển Khảo, Hiển Tỷ, chư vị Hương Linh nội ngoại họ ... (nếu cha mẹ còn sống thì đổi thành Tổ Khảo, Tổ Tỷ).",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Nhờ ơn đức Trời Đất, chư vị Tôn Thần và công đức cù lao của Tiên Tổ, hôm nay nhân ngày Mùng 1 (hoặc ngày Rằm), tín chủ con thành tâm sắm sửa hương hoa, trà quả, lễ vật thanh khiết dâng lên trước án.",
"Chúng con kính mời các cụ Cao Tằng Tổ Khảo, Cao Tằng Tổ Tỷ, Bá Thúc Huynh Đệ, Cô Di Tỷ Muội cùng chư vị Hương Linh gia tiên nội ngoại họ ... thương xót con cháu, linh thiêng hiện về chứng giám lòng thành, thụ hưởng lễ vật.",
"Tín chủ con cũng kính mời các vị Tiền Chủ, Hậu Chủ ngụ tại đất này đồng lâm án tiền, đồng lai hâm hưởng.",
"Cúi xin Tổ Tiên phù hộ độ trì cho toàn gia chúng con thân cung khang thái, trí tuệ sáng suốt, làm ăn thuận lợi, con cháu hiếu thảo, gia đình an khang thịnh vượng.",
"Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin được phù hộ độ trì.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "ong_tao",
"nhom": "nha",
"ten": "Tiễn ông Công ông Táo",
"phu": "23 tháng Chạp",
"khi": [
"23/12"
],
"tu_khoa": [
"ong cong",
"ong tao",
"tao quan",
"23 thang chap",
"ca chep"
],
"muc": [
{
"t": "Thời gian",
"ds": [
"Cúng từ trưa ngày 22 hoặc sáng ngày 23 tháng Chạp (trước 12 giờ trưa) để kịp giờ Táo Quân lên chầu trời.",
"Phóng sinh cá chép nhẹ nhàng ở nơi sông, hồ nước sạch; tuyệt đối không vứt túi ni-lông xuống nước."
]
},
{
"t": "Sắm lễ",
"ds": [
"3 bộ mũ áo và hài Táo Quân (2 nam, 1 nữ) kèm vàng thỏi hoặc tiền vàng.",
"3 con cá chép đỏ còn sống bơi khỏe trong chậu nước sạch (hoặc cá chép giấy).",
"Hương hoa tươi, trầu cau, quả tươi, rượu trắng, nước sạch.",
"Mâm cỗ mặn (gà trống luộc ngậm hoa hồng, xôi gấc, giò chả, canh măng, nem rán...) hoặc mâm cỗ chay thanh tịnh."
]
}
],
"bai": [
{
"t": "Văn khấn ông Công ông Táo",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy ngài Đông Trù Tư Mệnh Táo Phủ Thần Quân.",
"Hôm nay là ngày 23 tháng Chạp năm ... (Âm lịch).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Nhân ngày Táo Quân thăng thiên chầu Ngọc Hoàng Thượng Đế, tín chủ con thành tâm sửa biện hương hoa, lễ vật, xiêm hài áo mũ, cá chép thanh sạch, đốt nén tâm hương dâng lên trước án.",
"Chúng con kính mời ngài Đông Trù Tư Mệnh Táo Phủ Thần Quân giáng lâm trước án, chứng giám lòng thành và thụ hưởng lễ vật.",
"Cúi xin Tôn Thần gia ân xá tội cho những điều sơ suất, lỗi lầm trong năm qua của gia đình chúng con; khi lên thiên đình tâu bày những điều tốt đẹp, giúp gia đình chúng con năm mới được bình an, mạnh khỏe, hòa thuận, tài lộc hanh thông, vạn sự cát tường.",
"Chúng con lễ bạc tâm thành, cúi xin Tôn Thần soi xét chứng giám.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "tat_nien",
"nhom": "nha",
"ten": "Lễ Tất niên",
"phu": "Chiều 29 hoặc 30 Tết",
"khi": [
"cuoi_nam"
],
"tu_khoa": [
"tat nien",
"30 tet",
"29 tet",
"cuoi nam"
],
"muc": [
{
"t": "Ý nghĩa",
"ds": [
"Ý nghĩa: Nghi lễ bày tỏ lòng tri ân Trời Đất, Thần linh và kính mời Tổ tiên nội ngoại về sum vầy sum họp cùng con cháu trong những ngày Tết Nguyên Đán."
]
},
{
"t": "Sắm lễ",
"ds": [
"Mâm cỗ mặn tươm tất: Bánh chưng, gà luộc, giò thủ/giò lụa, nem rán, canh bóng/canh măng, xôi gấc.",
"Mâm ngũ quả, bình hoa tươi (hoa lay ơn, hoa cúc, hoa ly), trầu cau, trà thơm, rượu trắng, nến và vàng mã Tất niên."
]
}
],
"bai": [
{
"t": "Văn khấn Tất niên",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Kim Niên Đương Cai Thái Tuế Chí Đức Tôn Thần, ngài Bản Cảnh Thành Hoàng Chư Vị Đại Vương, ngài Đông Trù Tư Mệnh Táo Phủ Thần Quân, ngài Bản Gia Thổ Địa Long Mạch cùng chư vị Tôn Thần cai quản trong xứ này.",
"Con kính lạy Tổ Tiên, Hiển Khảo, Hiển Tỷ, chư vị Hương Linh nội ngoại họ ...",
"Hôm nay là ngày ... tháng Chạp năm ... (Âm lịch), nhằm buổi Tất Niên khép lại năm cũ, chuẩn bị đón năm mới ...",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Trước thềm năm mới, chúng con thành tâm sắm sửa hương hoa, cơm canh lễ vật, bánh chưng trà quả, thắp nén tâm hương dâng lên trước án, kính cẩn thưa trình:",
"Một năm qua đi, nhờ ơn Trời Đất che chở, Thần Linh bảo hộ, Tổ Tiên phù trì mà gia đình chúng con được bình an vô sự. Nay nhân lễ Tất Niên, chúng con kính mời chư vị Tôn Thần cùng chư vị Tiên Tổ nội ngoại, các vị Tiền Chủ Hậu Chủ đồng lai giáng lâm trước án, chứng giám lòng thành và thụ hưởng lễ vật.",
"Kính mời Gia Tiên cùng về sum họp đón xuân mới với con cháu, phù hộ độ trì cho toàn gia năm mới an khang thịnh vượng, người người mạnh khỏe, công việc thuận buồm xuôi gió, gia đạo ấm êm.",
"Chúng con lễ bạc tâm thành, cúi xin chứng giám.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "giao_thua",
"nhom": "nha",
"ten": "Lễ Giao thừa",
"phu": "Đêm Trừ tịch · ngoài trời rồi trong nhà",
"khi": [
"cuoi_nam"
],
"tu_khoa": [
"giao thua",
"tru tich",
"hanh khien",
"dem 30"
],
"muc": [
{
"t": "Trình tự",
"ds": [
"Lễ ngoài trời trước: Nghênh đón Quan Hành Khiển đương niên và tiễn đưa Quan Hành Khiển cựu niên.",
"Lễ trong nhà sau: Khấn Tôn Thần bản thổ và thỉnh Gia tiên cùng về ngự đón thời khắc đầu năm mới.",
"Gia chủ chỉnh tề y phục, mở rộng cửa nhà, thắp đèn nến sáng sủa và giữ không khí hòa ái, trang nghiêm."
]
},
{
"t": "Sắm lễ ngoài trời",
"ds": [
"1 con gà trống luộc nguyên con ngậm hoa hồng (hoặc chân giò heo luộc).",
"Bánh chưng, xôi gấc, mâm ngũ quả, bình hoa tươi, trầu cau, chén rượu, chén nước, trà thơm.",
"Bộ mũ áo, hia của quan Hành Khiển theo màu sắc hợp hành ngũ hành của năm."
]
},
{
"t": "Màu mũ áo quan Đương niên theo Thiên Can",
"ds": [
"Can Giáp, Ất (hành Mộc): Trang phục màu Xanh lá cây.",
"Can Bính, Đinh (hành Hỏa): Trang phục màu Đỏ.",
"Can Mậu, Kỷ (hành Thổ): Trang phục màu Vàng.",
"Can Canh, Tân (hành Kim): Trang phục màu Trắng.",
"Can Nhâm, Quý (hành Thủy): Trang phục màu Đen hoặc Xanh dương sẫm."
]
}
],
"hanh_khien": true,
"bai": [
{
"t": "Văn khấn Giao thừa ngoài trời",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Đức Đương Lai Hạ Sinh Di Lặc Tôn Phật.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy Ngài Cựu Niên Hành Khiển ..., Cựu Hành Binh Chi Thần ..., Cựu Phán Quan ... (tra theo năm cũ).",
"Con kính lạy Ngài Đương Niên Hành Khiển ..., Đương Niên Hành Binh Chi Thần ..., Đương Niên Phán Quan ... (tra theo năm mới).",
"Con kính lạy các ngài Ngũ Phương, Ngũ Thổ, Long Mạch, Táo Quân, Phúc Đức Chính Thần.",
"Nay là phút Giao Thừa thiêng liêng chuyển từ năm ... sang năm ...",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Nhân giờ phút Trừ Tịch, Tống Cựu Nghênh Tân, chúng con thành tâm sửa biện hương hoa, lễ vật, trà quả, đèn nến dâng lên trước án, kính cẩn bái thỉnh chư vị Tôn Thần cùng Quan Đương Niên Hành Khiển giáng lâm trước án, chứng giám lòng thành và thụ hưởng lễ vật.",
"Chúng con xin tạ ơn các Ngài năm cũ đã phù hộ cho gia đình được bình an; nay kính đón chư vị Tôn Thần năm mới, cúi xin các Ngài rủ lòng thương xót, ban phúc trừ tai, độ trì cho gia đình chúng con bước sang năm mới thân tâm an lạc, vạn sự cát tường, bốn mùa không hạn ách, tám tiết hưởng thái bình.",
"Chúng con lễ bạc tâm thành, trước án kính lễ, cúi xin được phù hộ độ trì.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
},
{
"t": "Văn khấn Giao thừa trong nhà",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Đức Đương Lai Hạ Sinh Di Lặc Tôn Phật.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, Long Mạch, Táo Quân, Bản Gia Thổ Địa cùng chư vị Tôn Thần.",
"Con kính lạy các cụ Tổ Khảo, Tổ Tỷ, Tiên Tổ nội ngoại họ ...",
"Nay là phút Giao Thừa năm ... bước sang năm ...",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Chúng con thành tâm sửa biện hương hoa, phẩm vật, trà quả, thắp nén tâm hương dâng lên trước án.",
"Kính mời chư vị Tôn Thần cùng Tổ Tiên nội ngoại linh thiêng giáng lâm trước án, chứng giám lòng thành, thụ hưởng lễ vật.",
"Cúi xin các Ngài và Tiên Tổ phù hộ độ trì cho toàn gia chúng con năm mới mạnh khỏe bình an, gia đạo hòa thuận, công danh sự nghiệp hanh thông, tài lộc tăng tiến, con cháu hiếu thảo, nguyện giữ lòng thiện lành, sống ngay thẳng để bồi đắp phúc đức cho dòng tộc.",
"Chúng con lễ bạc tâm thành, cúi xin được phù hộ độ trì.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "mung1_tet",
"nhom": "nha",
"ten": "Mùng 1 Tết Nguyên đán",
"phu": "Sáng mùng 1 tháng Giêng",
"khi": [
"1/1"
],
"tu_khoa": [
"mung 1 tet",
"tet nguyen dan",
"nguyen dan",
"tet"
],
"muc": [
{
"t": "Sắm lễ",
"ds": [
"Mâm cơm Tết tân niên trang trọng (hoặc mâm cỗ chay thanh tịnh, bánh mứt trà quả đối với các gia đình phát nguyện ăn chay đầu xuân).",
"Hương hoa thơm, trầu cau, chén nước trong, chén rượu thơm."
]
}
],
"bai": [
{
"t": "Văn khấn Mùng 1 Tết",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Đức Đương Lai Hạ Sinh Di Lặc Tôn Phật.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Đương Niên Hành Khiển, ngài Bản Cảnh Thành Hoàng, ngài Bản Xứ Thổ Địa, ngài Bản Gia Táo Quân cùng chư vị Tôn Thần.",
"Con kính lạy Tổ Khảo, Tổ Tỷ, Bá Thúc Huynh Đệ, Đường Thượng Tiên Linh và chư vị Hương Hồn nội tộc, ngoại tộc họ ...",
"Hôm nay là ngày Mùng 1 tháng Giêng năm ..., nhằm tiết Nguyên Đán đầu xuân.",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Chúng con thành tâm sắm sửa hương hoa, trà quả, phẩm vật, thắp nén tâm hương dâng lên trước án, kính mời chư vị Tôn Thần cùng Tiên Tổ nội ngoại giáng lâm trước án, chứng giám lòng thành, thụ hưởng lễ vật.",
"Đầu xuân năm mới, cúi xin chư vị Tôn Thần và Tổ Tiên phù hộ độ trì cho gia đình chúng con suốt cả năm được an khang thịnh vượng, sức khỏe dồi dào, trí tuệ hanh thông, gặp nhiều duyên lành, tránh mọi điều dữ, gia đạo hưng long.",
"Chúng con lễ bạc tâm thành, cúi xin được chứng giám.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "hoa_vang",
"nhom": "nha",
"ten": "Lễ Hóa vàng, tạ năm mới",
"phu": "Mùng 3 đến mùng 5 Tết",
"khi": [
"3/1"
],
"tu_khoa": [
"hoa vang",
"ta nam moi",
"mung 3",
"mung 4",
"mung 5"
],
"muc": [
{
"t": "Ý nghĩa và lưu ý",
"ds": [
"Báo cáo hoàn tất chuỗi ngày Tết Nguyên Đán, tạ ơn chư vị Thần linh và kính tiễn Tiên Tổ về cõi vĩnh hằng.",
"Đợi hương cháy được quá 2/3 tuần nhang mới khấn vái tạ và hạ vàng mã đem đi hóa nơi thoáng gió, an toàn phòng chống cháy nổ."
]
},
{
"t": "Sắm lễ",
"ds": [
"Mâm cỗ mặn hoặc mâm chay, đĩa bánh chưng, giò chả, đĩa ngũ quả, hoa tươi, trầu cau, tráp tiền vàng mã tạ lễ."
]
}
],
"bai": [
{
"t": "Văn khấn Hóa vàng",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, Long Mạch, Táo Quân, chư vị Tôn Thần.",
"Con kính lạy ngài Đương Niên Hành Khiển, ngài Bản Cảnh Thành Hoàng, ngài Bản Xứ Thổ Địa cùng chư vị Thần Linh cai quản xứ này.",
"Con kính lạy các cụ Tổ Khảo, Tổ Tỷ, nội ngoại Tiên Linh họ ...",
"Hôm nay là ngày mùng ... tháng Giêng năm ...",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Thành tâm sửa biện hương hoa, phẩm vật, trà tửu, kim ngân vàng bạc dâng lên trước án, kính cẩn thưa trình:",
"Tiệc xuân đã mãn, Nguyên Đán đã qua, nay chúng con xin làm lễ tạ ơn chư vị Tôn Thần và kính tiễn Tiên Linh trở về âm cảnh, đồng thời xin phép thiêu hóa kim ngân lễ vật.",
"Kính xin lưu phúc, lưu ân, phù hộ độ trì dương cơ âm trạch mọi chỗ tốt lành, cho con cháu được bách sự như ý, vạn sự bình an, tài lộc song toàn, gia đạo hưng vượng.",
"Chúng con lễ bạc tâm thành, nhất tâm kính lễ, cúi xin chứng giám.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "ram_gieng",
"nhom": "nha",
"ten": "Rằm tháng Giêng",
"phu": "Tết Nguyên Tiêu, Thượng Nguyên",
"khi": [
"15/1"
],
"tu_khoa": [
"ram thang gieng",
"nguyen tieu",
"thuong nguyen",
"ram gieng"
],
"muc": [
{
"t": "Ý nghĩa",
"ds": [
"Ý nghĩa: \"Cúng cả năm không bằng ngày Rằm tháng Giêng\", ngày đón nhận hồng ân Thiên Quan Tứ Phúc, giải trừ vận hạn cả năm."
]
},
{
"t": "Sắm lễ",
"ds": [
"Hoa thơm, trầu cau, quả chín, xôi chè chay hoặc mâm cỗ mặn thanh tao, bánh trôi nước (cầu mong mọi sự hanh thông, trôi chảy)."
]
}
],
"bai": [
{
"t": "Văn khấn Rằm tháng Giêng",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Đức Thượng Nguyên Tứ Phúc Thiên Quan Nhất Phẩm Tử Vi Đại Đế.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Bản Cảnh Thành Hoàng, ngài Bản Xứ Thổ Địa, ngài Bản Gia Táo Quân, Ngũ Phương, Long Mạch, Tài Thần.",
"Con kính lạy Cao Tằng Tổ Khảo, Cao Tằng Tổ Tỷ, thúc bá huynh đệ, cô di tỷ muội họ nội họ ngoại.",
"Hôm nay là ngày Rằm tháng Giêng năm ..., gặp tiết Nguyên Tiêu Thượng Nguyên.",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Lòng thành sửa sang hương đăng, sắm sanh lễ vật dâng lên trước án, kính mời chư vị Tôn Thần, Tiền Chủ Hậu Chủ cùng Tiên Tổ nội ngoại giáng lâm thụ hưởng lễ vật, chứng giám lòng thành.",
"Cúi xin các Ngài ban phúc trừ tai, độ trì cho gia chung chúng con năm mới được nhân khang vật thịnh, thân tâm an lạc, bốn mùa không hạn ách, tám tiết hưởng an bình.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "han_thuc",
"nhom": "nha",
"ten": "Tết Hàn thực",
"phu": "Mùng 3 tháng 3",
"khi": [
"3/3"
],
"tu_khoa": [
"han thuc",
"banh troi",
"banh chay",
"3 thang 3"
],
"muc": [
{
"t": "Sắm lễ",
"ds": [
"Bánh trôi, bánh chay (thường chuẩn bị 3 bát hoặc 5 bát mỗi loại tượng trưng cho thanh khiết).",
"Hương thơm, hoa cúc tươi, nước suối trong, trầu cau."
]
}
],
"bai": [
{
"t": "Văn khấn Tết Hàn thực",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Bản Cảnh Thành Hoàng, ngài Bản Xứ Thổ Địa, ngài Bản Gia Táo Quân cùng chư vị Tôn Thần.",
"Con kính lạy Tổ Tiên, Hiển Khảo, Hiển Tỷ, chư vị Hương Linh nội ngoại họ ...",
"Hôm nay là ngày mùng 3 tháng 3 năm ..., gặp tiết Hàn Thực.",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Tín chủ con thành tâm sắm sửa hương hoa, trầu cau, bánh trôi bánh chay thanh khiết dâng lên trước án, kính mời chư vị Tôn Thần cùng Tiên Tổ nội ngoại, Tiền Chủ Hậu Chủ giáng lâm thụ hưởng.",
"Cúi xin Tổ Tiên và chư vị Tôn Thần phù hộ độ trì cho gia đình chúng con được bình an, mạnh khỏe, hòa thuận, vạn sự tốt lành.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "doan_ngo",
"nhom": "nha",
"ten": "Tết Đoan ngọ",
"phu": "Mùng 5 tháng 5",
"khi": [
"5/5"
],
"tu_khoa": [
"doan ngo",
"diet sau bo",
"5 thang 5",
"com ruou"
],
"muc": [
{
"t": "Giờ và sắm lễ",
"ds": [
"Hành lễ vào giờ Ngọ (từ 11 giờ đến 13 giờ) hoặc vào buổi sáng sớm ngày mùng 5 tháng 5.",
"Cơm rượu nếp (nếp cẩm, nếp cái hoa vàng), bánh tro (bánh gio), đĩa mận, vải, dưa hấu tươi mát, bình hoa tươi, hương nến, nước sạch."
]
}
],
"bai": [
{
"t": "Văn khấn Tết Đoan ngọ",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Bản Cảnh Thành Hoàng, ngài Bản Xứ Thổ Địa, ngài Bản Gia Táo Quân cùng chư vị Tôn Thần.",
"Con kính lạy Tổ Tiên, Hiển Khảo, Hiển Tỷ, chư vị Hương Linh nội ngoại họ ...",
"Hôm nay là ngày mùng 5 tháng 5 năm ..., nhằm tiết Đoan Ngọ.",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Thành tâm sắm sửa hương hoa, rượu nếp, bánh tro, hoa quả đầu mùa dâng lên trước án, kính mời chư vị Tôn Thần, Tiên Tổ nội ngoại cùng Tiền Chủ Hậu Chủ tại nhà này đồng lâm án tiền, đồng lai hâm hưởng.",
"Cúi xin phù hộ độ trì cho chúng con thân cung khang thái, bản mệnh bình an, tiêu trừ bệnh tật, bốn mùa không hạn ách, tám tiết hưởng an khang thịnh vượng.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "vu_lan",
"nhom": "nha",
"ten": "Rằm tháng Bảy, lễ Vu Lan",
"phu": "Trung Nguyên · xá tội vong nhân",
"khi": [
"15/7"
],
"tu_khoa": [
"vu lan",
"ram thang bay",
"ram thang 7",
"trung nguyen",
"xa toi vong nhan",
"chung sinh",
"co hon"
],
"muc": [
{
"t": "Trình tự 3 lễ",
"ds": [
"Lễ 1 - Cúng Phật: Cúng đồ chay tịnh thanh khiết tại ban Phật (nếu có ban thờ Phật tại gia).",
"Lễ 2 - Cúng Thần linh & Gia tiên: Thực hiện trong nhà vào ban ngày hoặc đầu giờ chiều.",
"Lễ 3 - Cúng Chúng sinh (Cô hồn): Bày lễ ngoài trời (trước cổng hoặc ngoài sân) vào chiều muộn (khoảng 16 giờ đến 19 giờ). Tuyệt đối không cúng chúng sinh trong khuôn viên thờ cúng chính giữa nhà."
]
},
{
"t": "Sắm lễ cúng chúng sinh ngoài trời",
"ds": [
"12 chén nhỏ cháo hoa trắng loãng.",
"1 đĩa gạo và muối trắng (dùng để rắc tỏa 4 phương 8 hướng sau khi lễ tạ).",
"12 viên đường thẻ, bỏng ngô, khoai luộc, sắn luộc, ngô luộc, bánh kẹo đa dạng.",
"Mâm trái cây ngũ sắc, 3 ly nước sạch, 2 cây nến nhỏ, 3 nén hương thơm.",
"Quần áo chúng sinh giấy nhiều màu sắc, vàng mã giấy tiền."
]
}
],
"bai": [
{
"t": "Văn khấn Thần linh và Gia tiên",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Đức Địa Tạng Vương Bồ Tát, Đức Mục Kiền Liên Tôn Giả.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, ngài Kim Niên Đương Cai Thái Tuế, ngài Bản Cảnh Thành Hoàng, ngài Bản Xứ Thổ Địa, ngài Bản Gia Táo Quân cùng chư vị Tôn Thần.",
"Con kính lạy Tổ Khảo, Tổ Tỷ, Hiển Khảo, Hiển Tỷ, chư vị Hương Linh nội ngoại họ ...",
"Hôm nay là ngày Rằm tháng 7 năm ..., nhân tiết Trung Nguyên, mùa Vu Lan báo hiếu.",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Thành tâm sửa biện hương hoa, lễ vật, cơm canh thanh sạch dâng lên trước án.",
"Chúng con đội ơn Tam Bảo từ bi, Thần Linh che chở, công đức sinh thành dưỡng dục của Tổ Tiên, Cha Mẹ. Cúi xin chư vị Tôn Thần cùng chư vị Tiên Tổ chứng giám lòng thành, thụ hưởng lễ vật.",
"Chúng con xin nương oai lực Tam Bảo, cầu nguyện cho cửu huyền thất tổ, ông bà cha mẹ quá vãng được tăng phúc, siêu sinh tịnh độ; đồng thời phù hộ độ trì cho gia đình chúng con hiện tiền được bình an, hiếu thuận, sức khỏe dồi dào, vạn sự cát tường.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
},
{
"t": "Văn khấn cúng chúng sinh ngoài trời",
"ds": [
"Nam mô A Di Đà Phật! (3 lần)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con lạy Đức Phật A Di Đà, Bồ Tát Quán Thế Âm, Đức Đại Thánh Khải Giáo A Nan Đà Tôn Giả.",
"Con lạy ngài Bản Cảnh Thành Hoàng, Thổ Địa, Táo Phủ Thần Quân cai quản khu vực này.",
"Hôm nay là ngày ... tháng 7 năm ..., nhân tiết Trung Nguyên xá tội vong nhân.",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Chạnh lòng thương các vong linh không cửa không nhà, lang thang nơi đầu đường xó chợ, quanh năm đói rét cơ hàn, tín chủ con thành tâm sắm sửa hương hoa, cháo loãng, gạo muối, bánh kẹo, hoa quả, quần áo giấy và chút kim ngân, thỉnh mời chư vị cô hồn nam bắc đông tây, trẻ già trai gái, hữu danh vô vị, vô danh vô vị cùng lai lâm thụ hưởng lễ vật.",
"Cầu mong các vị nhận hưởng no đủ, buông bỏ oán thù, nương nhờ cửa Phật sớm được siêu thoát; phù hộ cho gia đình tín chủ chúng con được bình an vô sự, hòa thuận an khang.",
"Sau khi hương tàn, xin phép được rắc gạo muối và thiêu hóa kim ngân quần áo cho các vị.",
"Nam mô A Di Đà Phật! (3 lần)"
]
}
]
},
{
"id": "trung_thu",
"nhom": "nha",
"ten": "Tết Trung thu, Tết Cơm mới",
"phu": "Rằm tháng Tám · mùng 10 tháng Mười",
"khi": [
"15/8",
"10/10"
],
"tu_khoa": [
"trung thu",
"ram thang tam",
"com moi",
"thuong tan",
"ha nguyen",
"10 thang 10"
],
"muc": [
{
"t": "Sắm lễ",
"ds": [
"Tết Trung Thu: Hộp bánh nướng, bánh dẻo truyền thống, mâm quả mùa thu (bưởi đào, hồng đỏ, chuối tiêu, na dai...), hoa tươi ngát hương, nước chè thơm.",
"Tết Cơm Mới (10/10 Âm lịch): Nồi cơm gạo mới nấu chín thơm dẻo, đĩa xôi mới, chè nếp mới, mâm cơm mặn có gà luộc hoặc cỗ chay thanh khiết, hoa quả vụ thu đông."
]
}
],
"bai": [
{
"t": "Văn khấn Trung thu, Cơm mới",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, ngài Bản Cảnh Thành Hoàng, ngài Bản Xứ Thổ Địa, ngài Bản Gia Táo Quân cùng chư vị Tôn Thần.",
"Con kính lạy Tổ Tiên, Hiển Khảo, Hiển Tỷ, chư vị Hương Linh nội ngoại họ ...",
"Hôm nay là ngày ... tháng ... năm ..., nhân tiết Trung Thu (hoặc tiết Hạ Nguyên – Tết Cơm Mới).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Thành tâm sắm sửa hương hoa, trà quả, bánh Trung Thu (hoặc cơm gạo mới thanh sạch) dâng lên trước án, kính mời chư vị Tôn Thần cùng Tiên Tổ nội ngoại, Tiền Chủ Hậu Chủ giáng lâm chứng giám, thụ hưởng lễ vật.",
"Cúi xin phù hộ cho toàn gia chúng con bình an khỏe mạnh, mùa màng bội thu, công việc thuận lợi, con cháu ngoan ngoãn học hành tấn tới, gia đạo sum vầy hạnh phúc.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "le_chua",
"nhom": "chua",
"ten": "Đi lễ chùa",
"phu": "Ban Đức Ông · Tam Bảo · Đức Thánh Hiền · Thánh Mẫu",
"tu_khoa": [
"chua",
"le chua",
"di chua",
"tam bao",
"duc ong",
"thanh hien",
"thanh mau",
"tu phu",
"den",
"phu"
],
"muc": [
{
"t": "Quy tắc khi đi lễ chùa",
"ds": [
"Tác phong & Y phục: Ăn mặc kín đáo, lịch sự, nhã nhặn. Bước đi nhẹ nhàng, giữ giọng nói từ tốn khiêm nhường. Không cười nói ồn ào nơi tôn nghiêm, không hướng lưng vào tượng Phật tạo dáng chụp ảnh.",
"Lối đi: Đi vào bằng cửa Giả quan (cửa bên phải) và đi ra bằng cửa Không quan (cửa bên trái). Cửa Trung quan (cửa chính giữa) chỉ dành cho bậc Cao tăng Đại đức hoặc các bậc nguyên thủ trong dịp đại lễ.",
"Lễ phẩm: Tuyệt đối chỉ dâng đồ chay thanh khiết tại Ban Tam Bảo. Tiền công đức đặt trực tiếp vào hòm công đức hoặc bàn ghi phiếu của nhà chùa; không gài tiền lẻ lên tượng Phật hay tay áo Phật.",
"Thứ tự dâng lễ: Khấn trình tại Ban Đức Ông trước, sau đó qua Ban Tam Bảo (Chính điện), Ban Đức Thánh Hiền, Ban Mẫu/Tứ Phủ và Nhà Tổ."
]
}
],
"bai": [
{
"t": "Ban Đức Ông",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Kính lạy Đức Ông Tu Đạt Tôn Giả, Thập Bát Long Thần, Già Lam Chân Tể.",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch).",
"Đệ tử con tên là: ... Ngụ tại: ...",
"Cùng gia quyến thân tới cửa chùa ..., trước điện Đức Ông thành tâm kính lễ, dâng chút hương hoa phẩm vật (và tịnh tài công đức).",
"Cúi xin Đức Ông và Ngài Già Lam Chân Tể cai quản nội tự soi xét lòng thành, cho phép chúng con được vào lễ Phật, đồng thời rủ lòng che chở cho gia đình chúng con tai qua nạn khỏi, thân tâm an lạc, trẻ nhỏ khỏe mạnh thông minh, công việc hanh thông, vạn sự tốt lành.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
},
{
"t": "Ban Tam Bảo (chính điện)",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Đức Bổn Sư Thích Ca Mâu Ni Phật, Đức A Di Đà Phật, Chư Phật, Chư Đại Bồ Tát, Chư Hiền Thánh Tăng.",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch).",
"Đệ tử con tên là: ... Ngụ tại: ...",
"Thành tâm đến chốn thiền môn thanh tịnh chùa ..., chắp tay trước đại điện Tam Bảo dâng hương hoa, quả ngọt thanh tịnh, kính cẩn bạch trình:",
"Cúi xin Chư Phật, Chư Bồ Tát từ bi chứng giám, rủ lòng thương xót gia hộ cho đệ tử con cùng toàn thể gia quyến luôn được bình an, mạnh khỏe, trí tuệ sáng suốt, tiêu trừ nghiệp chướng, bệnh tật tiêu tan, gia đạo hòa thuận, công việc thuận lợi.",
"Đệ tử con xin phát nguyện quy y Tam Bảo, giữ tâm hướng thiện, lánh dữ làm lành, bồi đắp phúc đức cho bản thân và cửu huyền thất tổ.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
},
{
"t": "Ban Đức Thánh Hiền",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con cúi lạy Đức Thánh Hiền, Đại Thánh Khải Giáo A Nan Đà Tôn Giả.",
"Hôm nay là ngày ... tháng ... năm ...",
"Tín chủ con là: ... Ngụ tại: ...",
"Thành tâm tiến dâng lễ bạc, hương hoa oản quả, cúi mong Tam Bảo chứng minh, Đức Thánh Hiền chứng giám, phù hộ cho gia đình chúng con được bình an, sáng suốt, mở mang trí tuệ, gia đạo hưng long, sở cầu như ý.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
},
{
"t": "Ban Thánh Mẫu, Tứ Phủ",
"ds": [
"Nam mô A Di Đà Phật! (3 lần)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Tam Tòa Thánh Mẫu, Hội Đồng Tứ Phủ Công Đồng, Ngũ Vị Tôn Quan, Tứ Phủ Chầu Bà, Tứ Phủ Quan Hoàng, Tứ Phủ Thánh Cô, Tứ Phủ Thánh Cậu cùng Ngũ Hổ Thần Quan, Bạch Xà Thanh Xà Tướng Quân và Thần Linh Thổ Địa bản xứ.",
"Hôm nay là ngày ... tháng ... năm ...",
"Đệ tử con là: ... Ngụ tại: ...",
"Nhất tâm chí thành, sắm sửa hương hoa lễ vật dâng lên cửa Thánh. Đệ tử con người trần mắt thịt, việc âm chưa tường, việc dương chưa tỏ, nếu có điều gì sơ suất lầm lỗi cúi xin Thánh Mẫu và Hội Đồng Tứ Phủ đại xá, thương tình soi đường chỉ lối, che chở độ trì cho gia đình chúng con được mạnh khỏe, bình an, công việc thuận lợi, tai qua nạn khỏi.",
"Nam mô Vân Hương Đại Từ Tôn Bồ Tát Ma Ha Tát! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "tao_mo",
"nhom": "mo",
"ten": "Tảo mộ: Thanh Minh, Chạp mả",
"phu": "Tại nghĩa trang",
"khi": [
"thanh_minh",
"15/12"
],
"tu_khoa": [
"tao mo",
"thanh minh",
"chap ma",
"nghia trang",
"tham mo",
"mo"
],
"muc": [
{
"t": "Thời điểm và quy trình",
"ds": [
"Thời điểm thích hợp: Dịp Tết Thanh Minh (đầu tháng 3 Âm lịch) và dịp Chạp mả cuối năm (từ ngày 15 đến 29 tháng Chạp). Nên khởi hành vào buổi sáng hoặc đầu giờ chiều khi dương khí dồi dào, tránh viếng mộ lúc xế bóng hoàng hôn.",
"Quy trình chuẩn mực 4 bước:",
"Đặt lễ và thắp hương tại Ban Thần Linh, Thổ Địa của nghĩa trang (hoặc bày mâm lễ nhỏ bên cạnh mộ), đọc bài văn khấn Thần Linh Thổ Địa xin phép bao sái, dọn dẹp âm phần.",
"Dọn cỏ dại, lau chùi bia mộ, bồi đắp đất mới hoặc trám sửa phần nứt lún nếu có.",
"Bày lễ vật (hoa tươi, trầu cau, quả chín, rượu trắng, xôi gà hoặc mâm chay) trước phần bia mộ; thắp hương và thành kính đọc bài văn khấn Chân linh Gia tiên.",
"Đợi hương tàn khoảng 2/3 nén thì vái xin hóa vàng mã, dọn sạch rác xung quanh khu mộ và vái tạ trước khi ra về."
]
}
],
"bai": [
{
"t": "Văn khấn Thần linh, Thổ địa tại nghĩa trang",
"ds": [
"Nam mô A Di Đà Phật! (3 lần)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy Ngài Sơn Thần, Thổ Địa, Long Mạch, Tiền Hậu Địa Chủ cùng chư vị Thần Linh cai quản khu vực nghĩa trang nơi đây.",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Nhân tiết Thanh Minh (hoặc lễ Chạp mả cuối năm), tín chủ con thành tâm sắm sửa hương hoa, trầu cau, trà quả, lễ vật dâng lên trước án, kính cẩn thưa trình:",
"Chúng con có phần mộ của ... (ghi rõ họ tên, vai vế người đã khuất) an táng tại xứ này. Nay con cháu về thăm viếng, xin phép các ngài Thần Linh, Thổ Địa cho phép chúng con được dọn dẹp, phát quang cỏ dại, bồi đắp tu sửa phần mộ cho được khang trang sạch đẹp.",
"Cúi xin chư vị Tôn Thần chứng giám lòng thành, thụ hưởng lễ vật và tiếp tục che chở cho phần mộ của gia tiên chúng con được yên ổn, vĩnh viễn bình an, không bị xâm phạm.",
"Nam mô A Di Đà Phật! (3 lần)"
]
},
{
"t": "Văn khấn Gia tiên ngoài mộ",
"ds": [
"Nam mô A Di Đà Phật! (3 lần)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy các ngài Thần Linh, Thổ Địa cai quản nơi đây.",
"Con kính lạy Chân linh ... (Cụ, Ông, Bà, Cha, Mẹ... tên húy).",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Nhờ công ơn sinh thành dưỡng dục, nền đức cao dày của ..., nay nhân tiết Thanh Minh (hoặc dịp cuối năm Chạp mả), con cháu chúng con chạnh lòng nghĩ đến âm phần nơi đây nên thành tâm sắm sửa hương hoa, trầu cau, trà rượu, lễ vật cùng chút kim ngân dâng lên trước mộ.",
"Kính mời Chân linh ... lai lâm hiến hưởng, chứng giám lòng thành của con cháu.",
"Con cháu chúng con xin phép được sửa sang phần mộ cho thêm sạch đẹp, vững bền; đồng thời kính mời Chân linh ... (nếu đi dịp Chạp mả cuối năm thì đọc thêm: chuẩn bị cùng con cháu về nhà sum họp đón Tết Nguyên Đán).",
"Kính nguyện nhờ ơn Tam Bảo và Thần Linh phù trì cho Chân linh ... được an nghỉ thảnh thơi, âm siêu dương thái; phù hộ độ trì cho toàn thể con cháu trong dòng tộc được bình an, mạnh khỏe, hòa thuận, hanh thông.",
"Chúng con lễ bạc tâm thành, cúi xin chứng giám.",
"Nam mô A Di Đà Phật! (3 lần, 3 vái)"
]
}
]
},
{
"id": "bat_nha",
"nhom": "kinh",
"ten": "Bát Nhã Tâm Kinh",
"phu": "Ma Ha Bát Nhã Ba La Mật Đa Tâm Kinh · âm Hán Việt",
"tu_khoa": [
"bat nha",
"tam kinh",
"kinh",
"tung kinh",
"bat nha ba la mat"
],
"muc": [
{
"t": "Lưu ý",
"ds": [
"Bài kinh ngắn nhất, thường tụng khi lễ Phật tại gia, ngày Rằm, Mùng 1, lễ Vu Lan, cầu siêu.",
"Tụng chậm, rõ chữ; câu chú cuối tụng 3 lần. Nếu nhà có kinh in của chùa, ưu tiên theo bản của chùa nơi anh hay lễ.",
"Ý chính: mọi thứ (sắc, thọ, tưởng, hành, thức) đều không có tự tính cố định; thấy rõ điều đó thì vượt mọi khổ ách, tâm không còn vướng mắc, sợ hãi."
]
}
],
"bai": [
{
"t": "Ma Ha Bát Nhã Ba La Mật Đa Tâm Kinh",
"ds": [
"Quán Tự Tại Bồ Tát hành thâm Bát Nhã Ba La Mật Đa thời, chiếu kiến ngũ uẩn giai không, độ nhất thiết khổ ách.",
"Xá Lợi Tử! Sắc bất dị không, không bất dị sắc, sắc tức thị không, không tức thị sắc, thọ tưởng hành thức diệc phục như thị.",
"Xá Lợi Tử! Thị chư pháp không tướng, bất sanh bất diệt, bất cấu bất tịnh, bất tăng bất giảm.",
"Thị cố không trung vô sắc, vô thọ tưởng hành thức, vô nhãn nhĩ tỷ thiệt thân ý, vô sắc thanh hương vị xúc pháp, vô nhãn giới nãi chí vô ý thức giới, vô vô minh diệc vô vô minh tận, nãi chí vô lão tử diệc vô lão tử tận, vô khổ tập diệt đạo, vô trí diệc vô đắc, dĩ vô sở đắc cố.",
"Bồ Đề Tát Đỏa y Bát Nhã Ba La Mật Đa cố, tâm vô quái ngại, vô quái ngại cố, vô hữu khủng bố, viễn ly điên đảo mộng tưởng, cứu cánh Niết Bàn.",
"Tam thế chư Phật y Bát Nhã Ba La Mật Đa cố, đắc A Nậu Đa La Tam Miệu Tam Bồ Đề.",
"Cố tri Bát Nhã Ba La Mật Đa thị đại thần chú, thị đại minh chú, thị vô thượng chú, thị vô đẳng đẳng chú, năng trừ nhất thiết khổ, chân thật bất hư.",
"Cố thuyết Bát Nhã Ba La Mật Đa chú, tức thuyết chú viết:",
"Yết đế, yết đế, ba la yết đế, ba la tăng yết đế, Bồ Đề tát bà ha. (3 lần)"
]
}
]
},
{
"id": "tung_tai_gia",
"nhom": "kinh",
"ten": "Nghi thức tụng niệm ngắn tại gia",
"phu": "Niệm hương · Tâm kinh · Chú Vãng Sanh · Hồi hướng",
"tu_khoa": [
"vang sanh",
"vang sinh",
"hoi huong",
"niem phat",
"tung kinh tai gia",
"cau sieu",
"chu"
],
"muc": [
{
"t": "Trình tự (khoảng 10–15 phút)",
"ds": [
"Thắp hương (1 hoặc 3 nén), đứng ngay ngắn, chắp tay.",
"Niệm Phật: \"Nam mô A Di Đà Phật\" (3 lần, 3 lạy).",
"Tụng Bát Nhã Tâm Kinh (xem bài riêng).",
"Tụng Chú Vãng Sanh 3 lần (cầu siêu cho ông bà, người đã khuất).",
"Đọc bài Hồi hướng, rồi 3 lạy kết thúc.",
"Dùng cho ngày Rằm, Mùng 1, ngày giỗ, tuần 49 ngày, lễ Vu Lan; có thể tụng trước khi đọc văn khấn gia tiên."
]
}
],
"bai": [
{
"t": "Chú Vãng Sanh",
"ds": [
"Nam mô A Di Đa Bà Dạ, Đa Tha Già Đa Dạ, Đa Điệt Dạ Tha.",
"A Di Rị Đô Bà Tỳ, A Di Rị Đa Tất Đam Bà Tỳ, A Di Rị Đa Tỳ Ca Lan Đế, A Di Rị Đa Tỳ Ca Lan Đa, Già Di Nị Già Già Na, Chỉ Đa Ca Lệ Ta Bà Ha. (3 lần)"
]
},
{
"t": "Hồi hướng",
"ds": [
"Nguyện đem công đức này,",
"Hướng về khắp tất cả,",
"Đệ tử và chúng sinh,",
"Đều trọn thành Phật đạo.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
},
{
"id": "vieng_tang",
"nhom": "hieu",
"ten": "Đi viếng đám tang",
"phu": "Khách đến viếng · đoàn cơ quan đi viếng",
"tu_khoa": [
"vieng",
"dam tang",
"dam ma",
"tang le",
"phung vieng",
"le tang",
"truy dieu",
"chia buon",
"vong hoa",
"hoa tang",
"an tang"
],
"muc": [
{
"t": "Trang phục & tác phong",
"ds": [
"Áo quần tối màu (đen, xanh sẫm, trắng), kín đáo; không đeo trang sức sặc sỡ, không trang điểm đậm.",
"Tắt chuông điện thoại; nói nhỏ, không cười đùa, không chụp ảnh hay quay phim trong rạp tang.",
"Không hỏi kỹ nguyên nhân mất; chỉ chia buồn ngắn gọn, chân thành."
]
},
{
"t": "Trình tự viếng",
"ds": [
"Báo với ban lễ tang (hoặc người đón khách), gửi vòng hoa, phong bì phúng viếng; ghi sổ tang nếu có.",
"Đứng trước linh cữu, thắp 1 hoặc 3 nén hương, vái 3 vái (cả đoàn đứng thành hàng, trưởng đoàn đứng giữa).",
"Đi một vòng quanh linh cữu để nhìn mặt người mất lần cuối (theo nếp từng nơi), rồi đến bắt tay chia buồn với tang chủ.",
"Ở lại ít phút nếu là người thân; khách xã giao chào tang chủ rồi về, không ngồi lâu làm phiền."
]
},
{
"t": "Lời chia buồn mẫu",
"ds": [
"\"Gia đình tôi / Cơ quan chúng tôi vô cùng thương tiếc trước sự ra đi của bác. Xin gửi lời chia buồn sâu sắc tới anh chị và gia đình.\"",
"Phong bì ghi: \"Kính viếng\" + tên người mất (nếu biết) và tên người/đơn vị viếng."
]
},
{
"t": "Đoàn cơ quan đi viếng (việc của Nhân sự)",
"ds": [
"Xác nhận thông tin: họ tên người mất, quan hệ với CBCNV, giờ nhập quan, giờ viếng, giờ di quan, địa điểm.",
"Mức phúng viếng theo quy chế (công đoàn, cơ quan); đặt vòng hoa, băng tang ghi \"Kính viếng\" + tên đơn vị.",
"Phân công trưởng đoàn, thành phần, xe đi; báo lãnh đạo và tổ công đoàn.",
"Sau tang lễ: ghi nhận vào hồ sơ trợ cấp/phúc lợi nếu có, gửi lời thăm hỏi."
]
},
{
"t": "Kiêng kị dân gian (tham khảo)",
"ds": [
"Phụ nữ mang thai, trẻ nhỏ thường được khuyên không đến gần linh cữu.",
"Khi về, nhiều nơi rửa tay, rửa mặt hoặc hơ qua lửa trước khi vào nhà; tùy nếp nhà, không bắt buộc."
]
}
],
"bai": []
},
{
"id": "nha_co_tang",
"nhom": "hieu",
"ten": "Nhà có tang (đám hiếu)",
"phu": "Các mốc lễ sau khi mất · tính ngày 49, 100, giỗ đầu",
"tu_khoa": [
"dam hieu",
"nha co tang",
"tang",
"49 ngay",
"100 ngay",
"chung that",
"tot khoc",
"gio dau",
"tieu tuong",
"dai tuong",
"mo cua ma",
"tuan"
],
"muc": [
{
"t": "Các mốc lễ chính (miền Bắc)",
"ds": [
"Khâm liệm, nhập quan, thành phục (phát tang): trong 1–2 ngày đầu, theo giờ thầy cúng hoặc nhà chùa chọn.",
"Lễ viếng, động quan, di quan, hạ huyệt (hoặc hỏa táng): theo kế hoạch ban lễ tang.",
"Lễ 3 ngày (mở cửa mả): ngày thứ 3 sau an táng, con cháu ra mộ thắp hương, đắp thêm đất.",
"Cúng tuần: mỗi 7 ngày, 7 tuần; tuần thứ 7 là lễ 49 ngày (chung thất).",
"Lễ 100 ngày (tốt khốc): thôi khóc; từ đây cúng cơm hằng ngày có thể thôi, chuyển sang Rằm, Mùng 1.",
"Giỗ đầu (tiểu tường): đúng ngày mất âm lịch năm sau.",
"Giỗ hết (đại tường): ngày mất âm lịch năm thứ hai; sau đó làm lễ trừ phục (bỏ tang), từ đây là giỗ thường."
]
},
{
"t": "Cách tính (để tham khảo)",
"ds": [
"Phần lớn các nhà tính 49 và 100 ngày kể cả ngày mất (ngày mất là ngày thứ 1). Có nhà tính từ ngày an táng; nên hỏi thầy cúng hoặc nhà chùa của gia đình.",
"Có thể làm lễ sớm hơn 1–2 ngày, không làm muộn hơn ngày đúng.",
"Bên dưới có ô tính sẵn: nhập ngày mất để xem các mốc và thêm vào lịch."
]
},
{
"t": "Việc thường cần lo",
"ds": [
"Báo tử, khai tử tại UBND cấp xã trong 15 ngày; giữ giấy chứng tử để làm chế độ.",
"Chế độ tử tuất, mai táng phí (BHXH) nếu người mất đang tham gia hoặc hưởng lương hưu.",
"Tạ lễ, cảm ơn người đến viếng; trả lễ cho đơn vị, họ hàng.",
"Trong thời gian có tang (thường đến hết giỗ đầu hoặc giỗ hết) nhiều nhà kiêng tổ chức cưới hỏi, xông đất, đi lễ chùa cầu tài đầu năm."
]
}
],
"tinh_moc": true,
"bai": []
},
{
"id": "cai_tang",
"nhom": "hieu",
"ten": "Cải táng, chuyển mả",
"phu": "Sang cát · bốc mộ · di dời mộ",
"tu_khoa": [
"cai tang",
"chuyen ma",
"sang cat",
"boc mo",
"boc ma",
"di doi mo",
"di chuyen mo",
"xay mo"
],
"muc": [
{
"t": "Thời điểm & chuẩn bị",
"ds": [
"Thường sau khi an táng 3 năm trở lên (hung táng), vào cuối năm âm lịch (tháng 10 đến tháng Chạp) hoặc dịp Thanh Minh, khi trời khô ráo.",
"Chọn ngày giờ tốt, hợp tuổi người đứng lễ (thường là trưởng nam); tránh ngày Trùng tang, Thiên trùng, Địa trùng.",
"Làm thủ tục di chuyển với ban quản lý nghĩa trang và chính quyền cấp xã nơi có mộ cũ, mộ mới (nếu chuyển xa).",
"Chuẩn bị: tiểu sành hoặc quách, vải đỏ hoặc vàng, rượu trắng hoặc nước vang để rửa, ô che, đèn, găng tay, khẩu trang."
]
},
{
"t": "Trình tự",
"ds": [
"Khấn Thổ thần nơi mộ cũ xin phép cất bốc (bài 1), khấn vong linh (bài 2).",
"Che ô kín, không để ánh nắng chiếu trực tiếp vào hài cốt; rửa sạch, xếp vào tiểu theo thứ tự từ chân lên đầu.",
"Đưa đến nơi mới, khấn Thổ thần nơi mộ mới xin an táng (bài 3), đặt tiểu, lấp đất, thắp hương.",
"Hôm sau hoặc sau 3 ngày ra thăm mộ mới; về nhà cúng gia tiên báo đã cải táng xong."
]
},
{
"t": "Lưu ý",
"ds": [
"Phụ nữ mang thai, trẻ nhỏ, người yếu không nên trực tiếp tham gia.",
"Giữ vệ sinh: đeo găng tay, khẩu trang; rửa tay kỹ sau khi xong.",
"Nếu mộ chưa tiêu hết (còn ướt), nên dừng, lấp lại và hỏi thầy, không cố bốc."
]
}
],
"bai": [
{
"t": "Bài 1 · Khấn Thổ thần nơi mộ cũ xin cất bốc",
"ds": [
"Nam mô A Di Đà Phật! (3 lần)",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Sơn Thần, Thổ Địa, Long Mạch cùng chư vị Thần Linh cai quản khu vực này.",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Chúng con có phần mộ của ... (họ tên, vai vế người đã khuất) an táng tại đây đã lâu. Nay gia đình chọn được ngày lành, xin phép các ngài cho chúng con được khai mộ, cải táng di dời hài cốt về nơi ... cho được yên ổn, sạch sẽ.",
"Chúng con thành tâm sắm sửa hương hoa, trầu cau, lễ vật dâng lên trước án, cúi xin chư vị Tôn Thần chứng giám, cho phép và che chở để mọi việc được thuận lợi, bình an.",
"Nam mô A Di Đà Phật! (3 lần)"
]
},
{
"t": "Bài 2 · Khấn vong linh trước khi cất bốc",
"ds": [
"Nam mô A Di Đà Phật! (3 lần)",
"Con kính lạy chân linh ... (Cụ, Ông, Bà, Cha, Mẹ... tên húy).",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Con cháu chúng con được Thần Linh cho phép, nay kính cẩn khai mộ, cải táng di dời hài cốt của ... về nơi mới khang trang, sạch đẹp hơn. Kính mời chân linh ... an lòng, theo con cháu về nơi an nghỉ mới, phù hộ cho con cháu được bình an, mạnh khỏe.",
"Chúng con lễ bạc tâm thành, cúi xin chứng giám.",
"Nam mô A Di Đà Phật! (3 lần)"
]
},
{
"t": "Bài 3 · Khấn Thổ thần nơi mộ mới",
"ds": [
"Nam mô A Di Đà Phật! (3 lần)",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Sơn Thần, Thổ Địa, Long Mạch cùng chư vị Thần Linh cai quản khu vực này.",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Nay gia đình chúng con đưa hài cốt của ... về an táng tại đây. Cúi xin các ngài cho phép, che chở cho phần mộ được yên ổn, vững bền, chân linh được an nghỉ, con cháu được bình an.",
"Chúng con lễ bạc tâm thành, cúi xin chứng giám.",
"Nam mô A Di Đà Phật! (3 lần)"
]
}
]
},
{
"id": "ngay_gio",
"nhom": "hieu",
"ten": "Ngày giỗ",
"phu": "Tiên thường (hôm trước) · chính giỗ",
"tu_khoa": [
"gio",
"ngay gio",
"cung gio",
"tien thuong",
"chinh gio",
"ky nhat"
],
"muc": [
{
"t": "Lưu ý",
"ds": [
"Giỗ tính theo ngày mất âm lịch. Hôm trước ngày giỗ là lễ Tiên thường: báo cáo Thổ công, mời gia tiên về dự giỗ.",
"Sắm lễ: hương hoa, trầu cau, rượu, nước, mâm cỗ (hoặc mâm chay) tùy gia cảnh; lễ chay riêng nếu có ban Phật.",
"Khấn Thần linh, Thổ công trước rồi mới khấn gia tiên."
]
}
],
"bai": [
{
"t": "Văn khấn ngày giỗ",
"ds": [
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)",
"Con lạy chín phương Trời, mười phương Chư Phật, Chư Phật mười phương.",
"Con kính lạy Hoàng Thiên, Hậu Thổ, chư vị Tôn Thần.",
"Con kính lạy ngài Bản Cảnh Thành Hoàng, ngài Bản Xứ Thổ Địa, ngài Bản Gia Táo Quân cùng chư vị Tôn Thần.",
"Con kính lạy Tổ Tiên, Hiển Khảo, Hiển Tỷ, chư vị Hương Linh nội ngoại họ ...",
"Hôm nay là ngày ... tháng ... năm ... (Âm lịch), chính ngày giỗ của ... (Cụ, Ông, Bà, Cha, Mẹ... tên húy).",
"Tín chủ (chúng) con là: ... Ngụ tại: ...",
"Năm qua tháng lại, vừa ngày giỗ đến. Nhớ ơn sinh thành dưỡng dục, con cháu chúng con thành tâm sắm sửa hương hoa, lễ vật, cơm canh dâng lên trước án.",
"Kính mời chân linh ... cùng các cụ Tổ Tiên nội ngoại, Tiền Chủ Hậu Chủ giáng lâm trước án, chứng giám lòng thành, thụ hưởng lễ vật.",
"Cúi xin phù hộ độ trì cho con cháu được bình an, mạnh khỏe, hòa thuận, công việc hanh thông.",
"Chúng con lễ bạc tâm thành, cúi xin chứng giám.",
"Nam mô A Di Đà Phật! (3 lần, 3 lạy)"
]
}
]
}
];
