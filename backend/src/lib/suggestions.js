export const FREE_DAILY_REFRESH_LIMIT = 1;

export const VALID_REGIONS = ["VN", "JP", "ABROAD", "GLOBAL"];

export const normalizeRegion = (val) =>
  VALID_REGIONS.includes(val) ? val : "VN";

export const ALLOWED_TOPICS = [
  "Học tập",
  "Đi làm",
  "Đời sống ở Nhật",
  "Du lịch",
  "Con người",
  "Cuộc sống",
  "Khác",
];

export const SUGGESTION_BANK = [
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự đi chợ hoặc siêu thị đêm ở khu mới",
    imagined: "Tưởng sẽ ngại khi không biết tên món bằng tiếng Nhật",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự phân loại và mang rác đi đổ đúng lịch khu phố",
    imagined: "Sợ nhầm ngày hoặc bị hàng xóm để ý nếu phân loại sai",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự đi khám bệnh hoặc mua thuốc ở hiệu thuốc Nhật",
    imagined: "Lo không diễn đạt được triệu chứng của mình cho bác sĩ hiểu",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự ra quầy bưu điện hoặc konbini gửi một món đồ",
    imagined: "Tưởng thủ tục sẽ rắc rối và dễ bấm nhầm máy",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu ngồi ăn một mình ở quán ramen nhỏ gần ga",
    imagined: "Nghĩ đi ăn một mình giữa quán toàn người lạ sẽ hơi ngượng",
  },
  {
    topic: "Học tập",
    title: "Lần đầu tự tay làm hoàn chỉnh một món nhỏ bằng kiến thức mới học",
    imagined: "Tưởng phải đọc hết tài liệu mới dám bắt tay vào làm",
  },
  {
    topic: "Học tập",
    title: "Lần đầu đọc hết một trang sách hoặc bài báo bằng ngoại ngữ không tra từ điển liên tục",
    imagined: "Nghĩ mình sẽ nản ngay sau vài dòng đầu tiên",
  },
  {
    topic: "Học tập",
    title: "Lần đầu giơ tay phát biểu hoặc đặt câu hỏi trước lớp",
    imagined: "Sợ câu hỏi của mình nghe ngô nghê hoặc nói vấp",
  },
  {
    topic: "Học tập",
    title: "Lần đầu tự tổng hợp lại ghi chú cả tuần bằng lời của chính mình",
    imagined: "Tưởng sẽ mất hàng giờ mà vẫn không nhớ nổi ý chính",
  },
  {
    topic: "Học tập",
    title: "Lần đầu thử học ở một quán cà phê hoặc thư viện mới thay vì ngồi ở nhà",
    imagined: "Lo đổi chỗ lạ sẽ khó tập trung hơn bình thường",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu tự trao đổi trực tiếp với quản lý về lịch làm hoặc đề xuất của mình",
    imagined: "Sợ nói thẳng sẽ bị đánh giá là khó tính hoặc phiền",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu hoàn thành một ca làm bận rộn mà vẫn giữ được bình tĩnh",
    imagined: "Tưởng đông khách là mình sẽ cuống và làm sai hết",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu chủ động hướng dẫn lại một việc nhỏ cho người mới vào",
    imagined: "Nghĩ mình còn chưa rành hết thì sao chỉ được cho ai",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu nhận tháng lương tự tay làm ra và trích riêng một khoản tiết kiệm",
    imagined: "Tưởng có lương là sẽ tiêu hết ngay trong vài ngày đầu",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu viết một email hoặc tin nhắn công việc thật chỉn chu không cần nhờ ai sửa",
    imagined: "Lo câu chữ chưa chuyên nghiệp hoặc viết chưa tự nhiên",
  },
  {
    topic: "Du lịch",
    regions: ["JP", "ABROAD"],
    title: "Lần đầu đi một chuyến tàu địa phương không xem trước bản đồ từng chặng",
    imagined: "Sợ lạc đường và mất cả buổi chiều",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu tự lên lịch trình nửa ngày đi dạo một khu phố chưa từng ghé",
    imagined: "Tưởng đi một mình không có kế hoạch kỹ sẽ chán",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu dừng lại chụp một góc trời hoặc con hẻm nhỏ thay vì chỉ chụp điểm nổi tiếng",
    imagined: "Nghĩ ảnh chụp vội ở góc bình thường chẳng có gì đặc biệt",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu dậy thật sớm đi ngắm bình minh ở công viên hoặc bờ sông gần nhà",
    imagined: "Tưởng mình không thể rời khỏi giường lúc trời còn mờ sáng",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu ghé một bảo tàng hoặc triển lãm nhỏ hoàn toàn một mình",
    imagined: "Sợ đi xem triển lãm một mình sẽ thấy trống trải",
  },
  {
    topic: "Con người",
    title: "Lần đầu chủ động bắt chuyện với một người lạ cùng lớp hoặc chỗ làm",
    imagined: "Sợ nói nhầm hoặc làm người ta thấy phiền",
  },
  {
    topic: "Con người",
    title: "Lần đầu nói lời cảm ơn thật cụ thể với một người đã giúp mình việc nhỏ",
    imagined: "Ngại nói ra vì sợ nghe hơi sến hoặc khách sáo",
  },
  {
    topic: "Con người",
    title: "Lần đầu gọi điện hỏi thăm một người bạn cũ lâu ngày chưa nói chuyện",
    imagined: "Sợ hai đứa sẽ gượng gạo vì lâu rồi không liên lạc",
  },
  {
    topic: "Con người",
    title: "Lần đầu từ chối khéo một lời rủ khi mình thật sự cần nghỉ ngơi",
    imagined: "Lo từ chối xong người khác sẽ giận hoặc nghĩ mình xa cách",
  },
  {
    topic: "Con người",
    title: "Lần đầu khen thật lòng một điểm tốt của người đối diện",
    imagined: "Ngại mở lời vì sợ họ nghĩ mình nói xã giao",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu nấu một món ăn quê nhà từ nguyên liệu tự tìm mua",
    imagined: "Tưởng hương vị sẽ không giống ở nhà chút nào",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu dọn lại toàn bộ góc bàn học và cất hết đồ không dùng trong 1 tháng",
    imagined: "Nghĩ dọn phòng sẽ mệt cả ngày và đâu lại vào đấy",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu đi ngủ sớm hơn thường lệ 1 tiếng và tắt điện thoại trước khi nằm",
    imagined: "Tưởng không lướt điện thoại sẽ trằn trọc mãi không ngủ được",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu tự thưởng cho bản thân một buổi tối không làm việc hay lo nghĩ chuyện mai",
    imagined: "Sợ nghỉ ngơi hoàn toàn một buổi tối sẽ thấy có lỗi với thời gian",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu trồng hoặc chăm một chậu cây nhỏ trên bệ cửa sổ",
    imagined: "Lo mình hậu đậu, chăm vài hôm cây lại héo mất",
  },
  // +15 Đời sống ở Nhật (tổng 20)
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự đi làm thủ tục hành chính ở khu hành chính (Shiyakusho) một mình",
    imagined: "Sợ điền nhầm giấy tờ tiếng Nhật và phải xếp hàng lại từ đầu",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự mua vé tàu Shinkansen hoặc đổi thẻ IC ở máy bán vé tự động",
    imagined: "Tưởng giao diện toàn chữ Hán sẽ khiến mình bấm nhầm tuyến",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự gọi điện đặt lịch cắt tóc hoặc nha khoa bằng tiếng Nhật",
    imagined: "Lo nghe không kịp câu hỏi qua điện thoại rồi lúng túng",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu đi tắm suối nước nóng onsen hoặc nhà tắm công cộng sento kiểu Nhật",
    imagined: "Ngại không rành quy tắc tắm và sợ nhìn lúng túng trước người lạ",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự săn đồ giảm giá cuối ngày ở siêu thị Nhật gần giờ đóng cửa",
    imagined: "Nghĩ đi giờ đó sẽ toàn người chen chúc hoặc ngại cầm đồ dán tem vàng",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự nhận bưu phẩm qua hộp giao nhận hoặc hẹn giao lại (Sai-haitatsu)",
    imagined: "Sợ không biết nhập mã bưu kiện trên màn hình giao nhận",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu đi dạo dưới tán hoa anh đào hoặc lá đỏ mùa thu cùng người dân địa phương",
    imagined: "Tưởng sẽ lạc lõng giữa lễ hội đông người toàn tiếng Nhật",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự mở tài khoản ngân hàng hoặc chuyển tiền qua cây ATM Nhật",
    imagined: "Lo bấm nhầm nút chuyển khoản khi màn hình nhiều bước",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự sửa hoặc bơm lốp xe đạp tại tiệm xe đạp gần khu nhà",
    imagined: "Ngại không biết diễn tả chỗ hỏng bằng tiếng Nhật như thế nào",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu mua một hộp cơm ekiben và ngồi ăn gọn gàng trên chuyến tàu đường dài",
    imagined: "Sợ mở hộp cơm trên tàu đông người sẽ gây mùi hoặc bất tiện",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu thử dùng máy giặt sấy công cộng ở tiệm Coin Laundry lúc trời mưa dầm",
    imagined: "Nghĩ cách chọn chế độ và bỏ xu vào máy sẽ khá rối rắm",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự đặt bàn hoặc gọi món ở quán izakaya bình dân bằng menu giấy",
    imagined: "Tưởng quán toàn chữ viết tay sẽ không đoán nổi món nào với món nào",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tham gia một lễ hội mùa hè matsuri mặc thử yukata hoặc xem pháo hoa",
    imagined: "Lo đông đúc chen lấn và tốn công chuẩn bị trang phục",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự tìm hiểu và đăng ký gói cước điện thoại hoặc wifi mới không cần nhờ bạn",
    imagined: "Sợ đọc điều khoản hợp đồng dài dòng sẽ bỏ sót phí ẩn",
  },
  {
    topic: "Đời sống ở Nhật",
    title: "Lần đầu tự đi mua đồ gia dụng ở cửa hàng 100 yên và phối gọn cho góc bếp nhỏ",
    imagined: "Nghĩ đồ rẻ khó mà làm căn phòng trông ấm cúng hơn được",
  },
  // +15 Học tập (tổng 20)
  {
    topic: "Học tập",
    title: "Lần đầu tự quay video ngắn 2 phút tự nói lại kiến thức vừa học",
    imagined: "Ngại nghe lại giọng mình và sợ nói ấp úng trước camera",
  },
  {
    topic: "Học tập",
    title: "Lần đầu thử giải một bài tập khó hoàn toàn bằng giấy bút trước khi mở gợi ý",
    imagined: "Tưởng không tra ngay đáp án thì sẽ kẹt cứng cả buổi",
  },
  {
    topic: "Học tập",
    title: "Lần đầu lập nhóm học 2 người hoặc hẹn bạn cùng ngồi học im lặng 45 phút",
    imagined: "Sợ rủ bạn học chung sẽ thành buôn chuyện hết giờ",
  },
  {
    topic: "Học tập",
    title: "Lần đầu viết một đoạn nhật ký ngắn 5 câu bằng ngoại ngữ đang học",
    imagined: "Lo sai ngữ pháp chi chít và đọc lại thấy ngô nghê",
  },
  {
    topic: "Học tập",
    title: "Lần đầu thử phương pháp Pomodoro 25 phút tập trung tuyệt đối không chạm điện thoại",
    imagined: "Nghĩ mới 10 phút là mình lại muốn mở màn hình xem thông báo",
  },
  {
    topic: "Học tập",
    title: "Lần đầu mạnh dạn gửi bài viết hoặc sản phẩm nhỏ của mình cho người có kinh nghiệm góp ý",
    imagined: "Sợ bị chê thẳng thắn làm mình tụt hết hứng thú",
  },
  {
    topic: "Học tập",
    title: "Lần đầu tự vẽ sơ đồ tư duy (mindmap) cho một chương sách dài nhiều chữ",
    imagined: "Tưởng vẽ sơ đồ sẽ mất thời gian hơn đọc chay bình thường",
  },
  {
    topic: "Học tập",
    title: "Lần đầu nghe trọn vẹn một tập podcast học thuật mà không tua nhanh",
    imagined: "Nghĩ tốc độ chậm và không có hình minh họa sẽ rất buồn ngủ",
  },
  {
    topic: "Học tập",
    title: "Lần đầu ôn lại toàn bộ các lỗi sai cũ thay vì vội học kiến thức mới",
    imagined: "Ngại nhìn lại những chỗ mình từng làm sai vì thấy hơi nản",
  },
  {
    topic: "Học tập",
    title: "Lần đầu tự đặt một dự án mini cuối tuần và hoàn thành phiên bản chạy được",
    imagined: "Sợ ý tưởng đơn giản quá chẳng bõ công bắt tay làm",
  },
  {
    topic: "Học tập",
    title: "Lần đầu học thuộc 10 từ mới bằng cách gắn vào đồ vật thật trong phòng",
    imagined: "Tưởng cách học trẻ con này chẳng giúp nhớ lâu hơn flashcards",
  },
  {
    topic: "Học tập",
    title: "Lần đầu đọc lại một bài cũ mình từng viết cách đây nửa năm để thấy mình tiến bộ",
    imagined: "Ngại mở lại đồ cũ vì sợ thấy hồi đó viết còn non nớt",
  },
  {
    topic: "Học tập",
    title: "Lần đầu thử dạy lại một khái niệm mới cho bạn bè bằng ví dụ đời thường",
    imagined: "Lo giải thích lòng vòng khiến người nghe càng rối thêm",
  },
  {
    topic: "Học tập",
    title: "Lần đầu tắt hết các tab không liên quan và chỉ mở đúng một tài liệu khi học",
    imagined: "Nghĩ đóng bớt tab sẽ khiến mình thiếu chỗ tra cứu kịp lúc",
  },
  {
    topic: "Học tập",
    title: "Lần đầu đặt câu hỏi trực tiếp sau buổi học với thầy cô hoặc diễn giả",
    imagined: "Sợ làm mất thời gian của thầy cô hoặc bị bạn bè nhìn",
  },
  // +15 Đi làm (tổng 20)
  {
    topic: "Đi làm",
    title: "Lần đầu tự ghi lại sổ tay các mẹo nhỏ giúp thao tác nhanh hơn trong ca làm",
    imagined: "Tưởng cứ làm quen tay rồi nhớ, cần gì viết ra giấy",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu chủ động xin lỗi khách hoặc đồng nghiệp ngay khi lỡ nhầm lẫn và xử lý gọn",
    imagined: "Sợ nhận lỗi thẳng sẽ bị trách nặng hơn bình thường",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu thử một ca làm vào khung giờ mới (sáng sớm hoặc tối muộn) trái thói quen",
    imagined: "Lo đồng hồ sinh học bị đảo lộn và uể oải suốt cả buổi",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu đề xuất một cách sắp xếp đồ đạc hoặc quy trình gọn hơn ở chỗ làm",
    imagined: "Ngại bị nghĩ là người mới mà thích bày vẽ thay đổi thói quen cũ",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu tự chuẩn bị cơm trưa mang theo đi làm suốt một tuần liên tục",
    imagined: "Tưởng sáng dậy sớm nấu cơm sẽ mệt và bỏ cuộc ngay hôm thứ hai",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu chủ động hỏi rõ tiêu chí đánh giá công việc từ cấp trên",
    imagined: "Sợ hỏi vậy nghe hơi tham vọng hoặc tạo áp lực không cần thiết",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu ăn mừng nhẹ sau một tuần làm việc chăm chỉ không cần đợi dịp lớn",
    imagined: "Nghĩ có mỗi tuần làm bình thường thì có gì đáng tự thưởng",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu giữ ranh giới rõ ràng: tan ca là nghỉ ngơi, không mang bực dọc về phòng",
    imagined: "Lo đầu óc vẫn sẽ tua đi tua lại chuyện ở chỗ làm tới tận khuya",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu gửi một báo cáo hoặc tổng kết công việc ngắn gọn đúng 3 gạch đầu dòng",
    imagined: "Tưởng viết ngắn quá sẽ bị hiểu nhầm là làm qua loa thiếu chi tiết",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu chủ động bắt tay làm phần việc khó nhất ngay đầu giờ làm việc",
    imagined: "Nghĩ chưa khởi động đã đụng việc khó thì dễ mất năng lượng cả ngày",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu nhận lời khen từ khách hàng hoặc đồng nghiệp và mỉm cười đón nhận trọn vẹn",
    imagined: "Quen thói xua tay khiêm tốn quá mức nên thấy hơi ngượng",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu viết lại CV hoặc hồ sơ năng lực cập nhật thêm những kỹ năng mới tích lũy",
    imagined: "Tưởng nhìn lại hành trình mình vẫn chưa có gì nổi bật để ghi",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu chủ động đổi không khí bằng cách đi bộ một đoạn về nhà sau ca làm căng thẳng",
    imagined: "Nghĩ đi làm mệt rồi chỉ muốn về thẳng nhà cho nhanh",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu nhờ đồng nghiệp giúp đỡ khi việc quá tải thay vì cố ôm hết một mình",
    imagined: "Sợ mở miệng nhờ là thể hiện mình kém năng lực",
  },
  {
    topic: "Đi làm",
    title: "Lần đầu thống kê lại số giờ làm và chi phí đi lại thật sự trong tháng",
    imagined: "Lo cộng xong con số thực tế sẽ khác xa với ước lượng trong đầu",
  },
  // +15 Du lịch (tổng 20)
  {
    topic: "Du lịch",
    regions: ["JP", "ABROAD"],
    title: "Lần đầu xuống nhầm hoặc xuống đại một trạm tàu nhỏ chỉ vì thấy khung cảnh bên ngoài đẹp",
    imagined: "Sợ tốn tiền vé và không biết quanh ga nhỏ có gì để xem",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu đi dạo dưới mưa nhẹ với chiếc ô trong suốt và nghe tiếng phố vắng",
    imagined: "Tưởng trời mưa thì ra ngoài chỉ thấy ướt át và buồn tẻ",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu tự đạp xe dọc theo bờ sông hoặc tuyến đường ven biển mới",
    imagined: "Lo đi xa mệt chân rồi lúc quay về không còn sức đạp",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu ghé một tiệm sách cũ hoặc cửa hàng đồ vintage ở khu phố lạ",
    imagined: "Nghĩ vào tiệm nhỏ mà không mua gì sẽ hơi ngại với chủ tiệm",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu ngồi ở một quán cà phê góc phố nhìn người qua lại suốt 1 tiếng không lướt điện thoại",
    imagined: "Sợ ngồi không chẳng làm gì sẽ thấy tay chân bứt rứt, chán ngắt",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu tự đóng gói ba lô gọn nhẹ chỉ bằng một túi nhỏ cho chuyến đi 2 ngày",
    imagined: "Lo bỏ bớt đồ ở nhà thì lúc đi lại thiếu thứ này thứ kia",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu đi bộ leo một con dốc hoặc ngọn đồi nhỏ ngắm toàn cảnh khu mình sống lúc hoàng hôn",
    imagined: "Tưởng leo dốc mệt nhoài mà cảnh trên đỉnh cũng bình thường",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu gửi một tấm bưu thiếp giấy từ nơi mình đi qua về cho chính mình hoặc người thân",
    imagined: "Nghĩ thời đại nhắn tin nhanh rồi còn viết bưu thiếp làm gì cho rườm rà",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu thử một món đặc sản địa phương có tên nghe lạ hoắc chưa từng ăn bao giờ",
    imagined: "Sợ hương vị không hợp khẩu vị rồi bỏ dở thấy phí",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu đi ngắm bầu trời đêm ở công viên rộng xa ánh đèn phố lớn",
    imagined: "Lo đi tối một mình ngoài công viên sẽ lạnh và hơi rờn rợn",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu đi dạo một khu chợ truyền thống lúc sáng sớm khi các quầy mới dọn hàng",
    imagined: "Tưởng đi chợ sớm sẽ ngái ngủ và chẳng mua được gì thú vị",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu tự viết ghi chú ngắn lại 3 mùi hương hoặc âm thanh đặc trưng của nơi vừa đến",
    imagined: "Nghĩ những chi tiết vụn vặt đó viết ra chẳng để làm gì",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu chọn đi một con đường vòng dài hơn bình thường để nhìn thấy hàng cây mới",
    imagined: "Sợ đi đường vòng mất thêm 15 phút là phí thời gian di chuyển",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu đứng trò chuyện hỏi đường người dân địa phương thay vì chỉ nhìn Google Maps",
    imagined: "Lo hỏi bất ngờ làm người ta giật mình hoặc mình nghe không ra hướng dẫn",
  },
  {
    topic: "Du lịch",
    title: "Lần đầu ghé thăm một ngôi chùa hoặc đền yên tĩnh giữa tuần vắng khách",
    imagined: "Nghĩ đi đền chùa phải đi dịp lễ hội đông vui mới có không khí",
  },
  // +15 Con người (tổng 20)
  {
    topic: "Con người",
    title: "Lần đầu chủ động rủ một người bạn mới đi uống nước hoặc ăn trưa riêng",
    imagined: "Sợ hai đứa ngồi riêng sẽ hết chuyện để nói và bị ngại",
  },
  {
    topic: "Con người",
    title: "Lần đầu lắng nghe trọn vẹn câu chuyện của bạn mình mà không ngắt lời khuyên bảo",
    imagined: "Tưởng nghe xong không góp ý giải pháp thì bạn sẽ thấy mình hời hợt",
  },
  {
    topic: "Con người",
    title: "Lần đầu nói thật cảm xúc của mình với người thân thay vì chỉ bảo 'con ổn'",
    imagined: "Ngại chia sẻ vì sợ làm gia đình lo lắng thêm từ xa",
  },
  {
    topic: "Con người",
    title: "Lần đầu chủ động làm hòa trước hoặc nhắn một tin hỏi nhẹ sau lần hiểu lầm nhỏ",
    imagined: "Sợ mình xuống nước trước sẽ thấy mất mặt hoặc bị bơ tin nhắn",
  },
  {
    topic: "Con người",
    title: "Lần đầu chào hỏi kèm một câu xã giao ấm áp với bác bảo vệ hoặc cô thu ngân quen mặt",
    imagined: "Nghĩ người ta gặp trăm người mỗi ngày chắc chẳng để ý lời chào của mình",
  },
  {
    topic: "Con người",
    title: "Lần đầu chia sẻ một món ăn hoặc trái cây mình mua dư cho bạn cùng phòng hoặc hàng xóm",
    imagined: "Ngại gõ cửa vì sợ món quà nhỏ quá trông hơi kỳ",
  },
  {
    topic: "Con người",
    title: "Lần đầu tham gia một buổi gặp mặt cộng đồng hoặc câu lạc bộ sở thích hoàn toàn mới",
    imagined: "Sợ tới nơi ai cũng quen biết nhau hết rồi, còn mình thì lạc lõng",
  },
  {
    topic: "Con người",
    title: "Lần đầu gửi một tin nhắn chúc mừng bất ngờ nhân dịp một thành tựu nhỏ của bạn bè",
    imagined: "Ngại nhắn đột ngột khi hai đứa không hay tương tác mỗi ngày",
  },
  {
    topic: "Con người",
    title: "Lần đầu mỉm cười nhường đường hoặc giúp người lạ xách đồ nặng lên bậc thang",
    imagined: "Lo lòng tốt bất ngờ của mình khiến người lạ thấy cảnh giác",
  },
  {
    topic: "Con người",
    title: "Lần đầu thẳng thắn nói rõ mong muốn của mình khi làm việc nhóm để mọi người hiểu nhau hơn",
    imagined: "Sợ nói thẳng dễ gây tranh cãi mất hòa khí trong nhóm",
  },
  {
    topic: "Con người",
    title: "Lần đầu viết một bức thư hoặc tin nhắn dài cảm ơn người từng dìu dắt mình giai đoạn khó",
    imagined: "Ngại viết dài vì sợ trông ủy mị hoặc không biết mở đầu từ đâu",
  },
  {
    topic: "Con người",
    title: "Lần đầu cùng gia đình hoặc bạn thân gọi video ăn chung một bữa cơm từ xa",
    imagined: "Nghĩ vừa ăn vừa nhìn màn hình sẽ hơi kỳ và vướng víu",
  },
  {
    topic: "Con người",
    title: "Lần đầu nhớ và nhắc lại đúng một sở thích nhỏ mà người bạn từng vô tình kể",
    imagined: "Tưởng những chuyện nhỏ như thế chẳng ai bận tâm tới",
  },
  {
    topic: "Con người",
    title: "Lần đầu nhận lời tham gia một hoạt động thể thao nhẹ nhàng cùng đồng nghiệp mới",
    imagined: "Sợ mình chơi dở nhất hội làm cả nhóm mất vui",
  },
  {
    topic: "Con người",
    title: "Lần đầu cho phép bản thân kết thúc một mối quan hệ xã giao khiến mình kiệt sức",
    imagined: "Lo cắt bớt liên lạc sẽ bị mang tiếng là người khó gần",
  },
  // +15 Cuộc sống (tổng 20)
  {
    topic: "Cuộc sống",
    title: "Lần đầu tự pha một ly cà phê hoặc matcha tại nhà tỉ mỉ như ngoài quán",
    imagined: "Tưởng pha ở nhà mùi vị không thể nào ngon bằng tiệm được",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu viết danh sách 3 điều nhỏ mình thấy biết ơn ngay trước khi đi ngủ",
    imagined: "Nghĩ ngày nào cũng giống nhau, đào đâu ra 3 điều mà viết",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu nấu trọn vẹn một bữa cơm đủ món mặn, canh và rau tự mình cân đối dinh dưỡng",
    imagined: "Sợ nấu một lúc nhiều món sẽ cập rập và món nguội mất ngon",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu tập giãn cơ hoặc đi bộ 20 phút buổi sáng trước khi mở tin tức mạng xã hội",
    imagined: "Tưởng sáng dậy không lướt điện thoại thì đầu óc vẫn mơ màng khó tỉnh",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu thay ga giường, giặt rèm cửa và mở toang cửa sổ đón nắng cuối tuần",
    imagined: "Ngại lỉnh kỉnh tháo lắp phơi phóng mất cả buổi sáng nghỉ ngơi",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu ghi lại toàn bộ các khoản chi lặt vặt trong 3 ngày liên tiếp không bỏ sót đồng nào",
    imagined: "Lo ghi xong nhìn tổng tiền ăn vặt sẽ thấy xót ví quá chừng",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu thử một ngày không mua đồ uống ngọt bên ngoài mà chỉ uống nước lọc và trà tự pha",
    imagined: "Nghĩ chiều buồn miệng mà không có ly trà sữa hay lon nước ngọt sẽ rất thiếu",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu tự làm một món bánh đơn giản bằng chảo hoặc nồi cơm điện tại nhà",
    imagined: "Sợ thiếu lò nướng chuyên dụng thì bánh sẽ xẹp lép hoặc cháy khét",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu ngồi xem hết một bộ phim hay mà không bấm tua nhanh hay kiểm tra điện thoại",
    imagined: "Tưởng nhịp phim chậm sẽ làm mình mất kiên nhẫn giữa chừng",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu lọc lại danh sách theo dõi mạng xã hội để giữ đúng những trang làm mình thấy bình yên",
    imagined: "Ngại bỏ theo dõi vì sợ lỡ sau này thiếu thông tin hot",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu tự khâu lại một chiếc cúc áo hoặc vá một đường chỉ nhỏ thay vì vứt đi",
    imagined: "Lo tay chân vụng về xỏ kim mãi không qua, khâu xong trông xấu",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu chuẩn bị sẵn quần áo và đồ mang theo từ tối hôm trước để sáng không vội",
    imagined: "Nghĩ sáng dậy chọn đồ nhanh cũng được, chuẩn bị trước hơi thừa",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu tắt hết đèn chói, bật một ngọn đèn vàng dịu và nghe nhạc không lời trước giờ ngủ",
    imagined: "Sợ không gian yên tĩnh quá lại khiến suy nghĩ chạy lung tung",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu thử ăn một bữa chay thanh đạm tự nấu vào ngày cuối tuần",
    imagined: "Tưởng ăn không thịt cá sẽ nhanh đói cồn cào chỉ sau hai tiếng",
  },
  {
    topic: "Cuộc sống",
    title: "Lần đầu viết một lá thư gửi cho chính mình của 6 tháng sau và cất vào một thẻ riêng tư",
    imagined: "Ngại viết cho bản thân vì không biết 6 tháng nữa mình có thấy ngượng khi đọc lại",
  },
  // +20 gợi ý riêng cho bối cảnh Việt Nam (VN)
  {
    topic: "Cuộc sống",
    regions: ["VN"],
    title: "Lần đầu dậy sớm ra chợ truyền thống tự chọn mua đồ nấu bữa cơm trưa",
    imagined: "Sợ đi chợ sáng không biết trả giá hay chọn đồ tươi ngon",
  },
  {
    topic: "Cuộc sống",
    regions: ["VN"],
    title: "Lần đầu ngồi uống cà phê sáng ở một quán vỉa hè yên tĩnh và đọc sách một mình",
    imagined: "Nghĩ ngồi quán một mình giữa phố xá tấp nập sẽ hơi lạc lõng",
  },
  {
    topic: "Cuộc sống",
    regions: ["VN"],
    title: "Lần đầu ghé một quán phở hoặc bún bình dân ăn sáng một mình trước giờ làm",
    imagined: "Ngại ăn hàng một mình rồi lại vội vàng cho xong bữa",
  },
  {
    topic: "Cuộc sống",
    regions: ["VN"],
    title: "Lần đầu đi xe buýt công cộng một tuyến mới thay vì chạy xe máy hay gọi xe công nghệ",
    imagined: "Lo lỡ bến hoặc ngồi xe buýt lâu hơn bình thường",
  },
  {
    topic: "Cuộc sống",
    regions: ["VN"],
    title: "Lần đầu mang túi vải tự đi chợ hoặc siêu thị để giảm hẳn túi nilon trong một ngày",
    imagined: "Sợ quên túi ở nhà hoặc ngại lỉnh kỉnh khi xách nhiều món",
  },
  {
    topic: "Du lịch",
    regions: ["VN"],
    title: "Lần đầu chạy xe hoặc đi bộ dạo quanh hồ hoặc công viên trung tâm lúc 6 giờ sáng",
    imagined: "Tưởng sáng sớm trời còn ngái ngủ sẽ chẳng có sức ra khỏi nhà",
  },
  {
    topic: "Du lịch",
    regions: ["VN"],
    title: "Lần đầu tự mua vé ghé thăm một bảo tàng hoặc di tích ngay trong thành phố mình ở",
    imagined: "Nghĩ chỗ gần nhà thì đi lúc nào chẳng được nên cứ lần lữa mãi",
  },
  {
    topic: "Du lịch",
    regions: ["VN"],
    title: "Lần đầu đi một cung đường ngoại ô gần thành phố trong buổi sáng cuối tuần",
    imagined: "Sợ đi gần vậy không có gì mới mẻ đáng để xách ba lô lên",
  },
  {
    topic: "Du lịch",
    regions: ["VN"],
    title: "Lần đầu tìm đến một tiệm trà hoặc khu phố cũ để ngắm kiến trúc xưa và chụp ảnh",
    imagined: "Lo đi vào khu cũ sẽ chật hẹp hoặc khó tìm chỗ gửi xe",
  },
  {
    topic: "Học tập",
    regions: ["VN"],
    title: "Lần đầu đăng ký tham gia một buổi workshop cuối tuần hoặc chia sẻ cộng đồng tại thành phố",
    imagined: "Sợ đi một mình giữa phòng toàn người lạ sẽ bị khớp",
  },
  {
    topic: "Học tập",
    regions: ["VN"],
    title: "Lần đầu đến thư viện công cộng hoặc không gian đọc sách ở địa phương ngồi học cả buổi",
    imagined: "Nghĩ tìm chỗ ngồi và làm thẻ thư viện sẽ mất nhiều thủ tục",
  },
  {
    topic: "Học tập",
    regions: ["VN"],
    title: "Lần đầu tự luyện nói tiếng Anh hoặc ngoại ngữ 15 phút với bạn bè cùng mục tiêu",
    imagined: "Ngại nói sai phát âm trước mặt người quen",
  },
  {
    topic: "Đi làm",
    regions: ["VN"],
    title: "Lần đầu chủ động hẹn một buổi cà phê trưa trò chuyện cùng đồng nghiệp phòng khác",
    imagined: "Sợ rủ đột ngột sẽ khiến người ta thấy gượng gạo",
  },
  {
    topic: "Đi làm",
    regions: ["VN"],
    title: "Lần đầu đi làm sớm hơn 20 phút để thưởng thức bữa sáng đàng hoàng gần công ty",
    imagined: "Quen ngủ nướng tới sát giờ rồi chạy vội cho kịp chấm công",
  },
  {
    topic: "Đi làm",
    regions: ["VN"],
    title: "Lần đầu chủ động trình bày ý tưởng của mình trong cuộc họp nhóm thay vì chỉ ngồi nghe",
    imagined: "Lo ý kiến chưa đủ hay hoặc bị hỏi vặn lại giữa phòng họp",
  },
  {
    topic: "Con người",
    regions: ["VN"],
    title: "Lần đầu tự tay mua một món quà nhỏ hoặc bó hoa bình dị mang về tặng ba mẹ không nhân dịp gì",
    imagined: "Ngại tặng bất ngờ vì sợ ở nhà lại hỏi sao tự nhiên bày vẽ",
  },
  {
    topic: "Con người",
    regions: ["VN"],
    title: "Lần đầu hẹn gặp lại một người bạn học cũ ở quán ăn thời sinh viên",
    imagined: "Sợ lâu không gặp ngồi xuống sẽ thiếu chuyện để nói",
  },
  {
    topic: "Con người",
    regions: ["VN"],
    title: "Lần đầu chủ động tham gia một hoạt động thiện nguyện hoặc dọn sạch góc phố cuối tuần",
    imagined: "Lo mình không quen ai trong nhóm sẽ khó hòa nhập",
  },
  {
    topic: "Cuộc sống",
    regions: ["VN"],
    title: "Lần đầu thử nấu một món đặc sản vùng miền khác tại căn bếp nhà mình",
    imagined: "Tưởng gia vị khó kiếm và nấu ra không chuẩn vị",
  },
  {
    topic: "Du lịch",
    regions: ["VN"],
    title: "Lần đầu đi ăn một quán chè hoặc ăn vặt tối khuya ở con hẻm nổi tiếng của khu phố",
    imagined: "Ngại chui vào hẻm nhỏ ban đêm và sợ đông phải đợi bàn",
  },
  // +15 gợi ý riêng cho bối cảnh Nước ngoài khác (ABROAD)
  {
    topic: "Cuộc sống",
    regions: ["ABROAD"],
    title: "Lần đầu tự đi siêu thị bản xứ đọc nhãn thành phần bằng ngoại ngữ để chọn món nấu ăn",
    imagined: "Sợ mua nhầm gia vị hoặc mất cả tiếng đứng dịch từng gói đồ",
  },
  {
    topic: "Cuộc sống",
    regions: ["ABROAD"],
    title: "Lần đầu tự tìm đến chợ Á gần khu sống mua nguyên liệu nấu một bữa cơm vị quê nhà",
    imagined: "Lo đường xa khó tìm và giá đồ nhập khẩu hơi đắt",
  },
  {
    topic: "Cuộc sống",
    regions: ["ABROAD"],
    title: "Lần đầu tự đặt lịch và đi khám sức khỏe hoặc mua thuốc tại nhà thuốc ở nước ngoài",
    imagined: "Sợ không mô tả chính xác triệu chứng bằng tiếng địa phương",
  },
  {
    topic: "Cuộc sống",
    regions: ["ABROAD"],
    title: "Lần đầu tự xử lý một thủ tục ngân hàng, bưu điện hoặc hành chính ở thành phố mới",
    imagined: "Lo nhân viên nói nhanh làm mình nghe không kịp rồi điền sai giấy tờ",
  },
  {
    topic: "Cuộc sống",
    regions: ["ABROAD"],
    title: "Lần đầu tự cắt tóc hoặc sử dụng một dịch vụ sinh hoạt địa phương không có người quen đi cùng",
    imagined: "Ngại diễn tả kiểu mình muốn khiến kết quả không như ý",
  },
  {
    topic: "Đi làm",
    regions: ["ABROAD"],
    title: "Lần đầu tham gia trò chuyện giờ nghỉ trưa cùng đồng nghiệp quốc tế bằng ngoại ngữ",
    imagined: "Sợ bắt không kịp chuyện đùa của mọi người rồi ngồi im lạc lõng",
  },
  {
    topic: "Đi làm",
    regions: ["ABROAD"],
    title: "Lần đầu tự gọi điện trao đổi với khách hàng hoặc đối tác địa phương bằng ngoại ngữ",
    imagined: "Lo nghe giọng địa phương qua điện thoại bị rè và không hiểu hết ý",
  },
  {
    topic: "Đi làm",
    regions: ["ABROAD"],
    title: "Lần đầu chủ động giới thiệu một món ăn hoặc nét văn hóa Việt Nam cho đồng nghiệp ở nước ngoài",
    imagined: "Ngại không biết khẩu vị mọi người có hợp với món mình mang theo không",
  },
  {
    topic: "Học tập",
    regions: ["ABROAD"],
    title: "Lần đầu tham gia thảo luận nhóm với bạn học quốc tế và mạnh dạn nêu góc nhìn riêng",
    imagined: "Sợ nói chậm hơn các bạn bản xứ nên bị ngắt lời giữa chừng",
  },
  {
    topic: "Học tập",
    regions: ["ABROAD"],
    title: "Lần đầu chủ động đến giờ gặp riêng giảng viên hoặc cố vấn học tập để hỏi bài",
    imagined: "Ngại hỏi những câu cơ bản sẽ bị đánh giá là chưa chuẩn bị kỹ",
  },
  {
    topic: "Du lịch",
    regions: ["ABROAD"],
    title: "Lần đầu tự bắt xe buýt hoặc tàu điện đi khám phá một thị trấn lân cận cuối tuần",
    imagined: "Sợ lỡ chuyến về muộn hoặc nhầm tuyến ở trạm trung chuyển",
  },
  {
    topic: "Du lịch",
    regions: ["ABROAD"],
    title: "Lần đầu đi dạo chợ nông sản cuối tuần (farmers market) và trò chuyện với người bán hàng địa phương",
    imagined: "Nghĩ chỉ đi xem cho biết chứ không biết mua gì mang về",
  },
  {
    topic: "Con người",
    regions: ["ABROAD"],
    title: "Lần đầu chủ động bắt chuyện làm quen với một người bạn bản xứ cùng lớp hoặc cùng khu ở",
    imagined: "Sợ khác biệt văn hóa làm hai bên nói vài câu rồi bí chủ đề",
  },
  {
    topic: "Con người",
    regions: ["ABROAD"],
    title: "Lần đầu mời bạn bè quốc tế hoặc bạn đồng hương qua phòng nấu chung một bữa tối ấm cúng",
    imagined: "Lo phòng nhỏ và nấu không kịp món khiến mọi người phải chờ",
  },
  {
    topic: "Cuộc sống",
    regions: ["ABROAD"],
    title: "Lần đầu đi dạo một mình vào buổi chiều cuối tuần để ghi nhớ tên những con đường quanh khu mới",
    imagined: "Tưởng nơi đất khách quê người đi bộ một mình sẽ thấy cô đơn lắm",
  },
];

const pad2 = (n) => String(n).padStart(2, "0");

export const parseTzOffsetMinutes = (rawTz) => {
  const num = Number(rawTz);
  if (!Number.isFinite(num) || Math.abs(num) > 840) return 540; // Mặc định JST (+09:00)
  return Math.round(num);
};

export const getDateKeyForTz = (tzMinutes = 540, nowMs = Date.now()) => {
  const shifted = new Date(nowMs + tzMinutes * 60000);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(
    shifted.getUTCDate()
  )}`;
};

const normalizeTitle = (s) =>
  String(s || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

const simpleHash = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const getItemRegions = (item) => {
  if (Array.isArray(item?.regions)) return item.regions;
  if (item?.topic === "Đời sống ở Nhật") return ["JP"];
  return null;
};

const isAllowedForRegion = (item, region = "VN") => {
  const safeRegion = normalizeRegion(region);
  if (safeRegion !== "JP" && item?.topic === "Đời sống ở Nhật") return false;
  const itemRegions = getItemRegions(item);
  if (safeRegion === "GLOBAL") return !itemRegions;
  return !itemRegions || itemRegions.includes(safeRegion);
};

const toPublicItem = (item) => ({
  topic: item.topic,
  title: item.title,
  imagined: item.imagined,
});

const pickSmartSuggestions = ({
  cards = [],
  excludeTitles = [],
  seedKey = "",
  region = "VN",
}) => {
  const safeRegion = normalizeRegion(region);
  const excludedSet = new Set(excludeTitles.map(normalizeTitle));
  const triedSet = new Set(cards.map((c) => normalizeTitle(c.title)));

  const topicCounts = new Map(ALLOWED_TOPICS.map((t) => [t, 0]));
  for (const c of cards) {
    const t = ALLOWED_TOPICS.includes(c.topic) ? c.topic : "Khác";
    topicCounts.set(t, (topicCounts.get(t) || 0) + 1);
  }

  const regionalBank = SUGGESTION_BANK.filter((s) =>
    isAllowedForRegion(s, safeRegion)
  );
  let pool = regionalBank.filter(
    (s) =>
      !excludedSet.has(normalizeTitle(s.title)) &&
      !triedSet.has(normalizeTitle(s.title))
  );
  if (pool.length < 3) {
    pool = regionalBank.filter(
      (s) => !excludedSet.has(normalizeTitle(s.title))
    );
  }
  if (pool.length < 3) {
    pool = [...regionalBank];
  }

  // Sắp xếp ưu tiên trải nghiệm đặc thù của vùng đang chọn + chủ đề ít thử + trộn deterministic theo seedKey
  const ranked = [...pool].sort((a, b) => {
    const aSpec =
      safeRegion !== "GLOBAL" && getItemRegions(a)?.includes(safeRegion) ? 0 : 1;
    const bSpec =
      safeRegion !== "GLOBAL" && getItemRegions(b)?.includes(safeRegion) ? 0 : 1;
    if (aSpec !== bSpec) return aSpec - bSpec;

    const countDiff =
      (topicCounts.get(a.topic) || 0) - (topicCounts.get(b.topic) || 0);
    if (countDiff !== 0) return countDiff;
    const ha = simpleHash(`${seedKey}:${a.title}`);
    const hb = simpleHash(`${seedKey}:${b.title}`);
    return ha - hb;
  });

  const picked = [];
  const usedTopics = new Set();
  for (const item of ranked) {
    if (picked.length >= 3) break;
    if (!usedTopics.has(item.topic)) {
      picked.push(toPublicItem(item));
      usedTopics.add(item.topic);
    }
  }
  for (const item of ranked) {
    if (picked.length >= 3) break;
    if (!picked.some((p) => p.title === item.title)) {
      picked.push(toPublicItem(item));
    }
  }

  return picked.slice(0, 3);
};

const extractJsonArray = (rawText) => {
  const cleaned = String(rawText || "")
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "");
  const parsed = JSON.parse(cleaned);
  if (Array.isArray(parsed)) return parsed;
  if (parsed && typeof parsed === "object") {
    if (Array.isArray(parsed.items)) return parsed.items;
    if (Array.isArray(parsed.suggestions)) return parsed.suggestions;
  }
  return null;
};

const MOOD_ANGLES = [
  "nhẹ nhàng buổi sáng trước khi bắt đầu ngày mới",
  "thư giãn buổi tối sau giờ học và làm việc",
  "khám phá một góc quen mà mình chưa từng để ý",
  "tự lập và chủ động hơn trong sinh hoạt hằng ngày",
  "kết nối ấm áp với người xung quanh",
  "vượt qua một nỗi ngại nhỏ xíu để thấy mình trưởng thành",
  "chăm chút cho không gian sống và cảm xúc cá nhân",
  "tò mò thử một thói quen mới mẻ chỉ mất 15-30 phút",
];

const REGION_PROMPTS = {
  VN: "Ngữ cảnh BẮT BUỘC: Người dùng đang sống tại VIỆT NAM. Hãy gợi ý trải nghiệm gắn với đời sống hằng ngày, phố phường, quán xá, học tập, công việc ở Việt Nam. TUYỆT ĐỐI KHÔNG nhắc đến Nhật Bản, tiếng Nhật, konbini, Shinkansen, yên Nhật hay văn hóa Nhật.",
  JP: "Ngữ cảnh BẮT BUỘC: Người dùng đang sống, học tập hoặc làm việc tại NHẬT BẢN. Có thể gợi ý trải nghiệm phù hợp đời sống ở Nhật nhưng vẫn nhẹ nhàng, gần gũi.",
  ABROAD:
    "Ngữ cảnh BẮT BUỘC: Người Việt đang sống, học tập hoặc làm việc ở NƯỚC NGOÀI (như Mỹ, Âu, Úc, Hàn Quốc, Singapore… — KHÔNG phải Nhật Bản). TUYỆT ĐỐI KHÔNG nhắc đến Nhật Bản hay tiếng Nhật.",
  GLOBAL:
    "Ngữ cảnh BẮT BUỘC: Gợi ý CHUNG cho người dùng ở bất kỳ đâu trên thế giới, không gắn với đặc thù văn hóa hay phương tiện riêng của quốc gia nào (TUYỆT ĐỐI KHÔNG nhắc đến Nhật Bản).",
};

const JAPAN_CONTEXT_REGEX =
  /nhật bản|tiếng nhật|ở nhật|kiểu nhật|người nhật|konbini|shinkansen|onsen|sento|ramen|izakaya|shiyakusho|yukata|ekiben|matsuri|100 yên|yên nhật/i;

const pickPromptVariety = (seedKey = "", region = "VN") => {
  const safeRegion = normalizeRegion(region);
  const coreTopics = ALLOWED_TOPICS.filter(
    (t) => t !== "Khác" && (safeRegion === "JP" || t !== "Đời sống ở Nhật")
  );
  const h = simpleHash(seedKey || String(Math.random()));
  const pickedTopics = [];
  let idx = h % coreTopics.length;
  for (let i = 0; i < 3; i += 1) {
    pickedTopics.push(
      coreTopics[(idx + i * (1 + (h % 2))) % coreTopics.length]
    );
  }
  const uniqueTopics = [...new Set(pickedTopics)];
  for (const t of coreTopics) {
    if (uniqueTopics.length >= 3) break;
    if (!uniqueTopics.includes(t)) uniqueTopics.push(t);
  }
  const angle = MOOD_ANGLES[(h >> 3) % MOOD_ANGLES.length];
  return {
    targetTopics: uniqueTopics.slice(0, 3),
    angle,
    variantCode: h % 10000,
  };
};

const tryGeminiSuggestions = async ({
  cards = [],
  excludeTitles = [],
  seedKey = "",
  region = "VN",
}) => {
  const apiKey = String(process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) return null;

  const safeRegion = normalizeRegion(region);
  const model = String(
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"
  ).trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const recentSummary = cards.slice(0, 8).map((c) => ({
    topic: c.topic,
    title: String(c.title || "").slice(0, 80),
  }));
  const avoidList = [...new Set([...excludeTitles, ...cards.map((c) => c.title)])]
    .filter(Boolean)
    .slice(0, 20);
  const { targetTopics, angle, variantCode } = pickPromptVariety(
    seedKey,
    safeRegion
  );

  const prompt = [
    "Bạn là trợ lý dịu dàng của ứng dụng FirstFeels (ghi lại cảm giác 'lần đầu' trước và sau khi trải nghiệm).",
    REGION_PROMPTS[safeRegion],
    "Hãy gợi ý ĐÚNG 3 trải nghiệm 'lần đầu' nhỏ bé, gần gũi, tích cực để người dùng thử hôm nay bằng tiếng Việt.",
    `3 gợi ý hôm nay BẮT BUỘC lần lượt thuộc đúng 3 chủ đề này: ${targetTopics.join(", ")}.`,
    `Góc tiếp cận gợi ý riêng cho phiên #${variantCode}: ${angle}. Hãy tránh các gợi ý rập khuôn quá phổ biến.`,
    recentSummary.length
      ? `Các lần đầu người dùng đã từng thử gần đây (chỉ tham khảo để gợi ý mới mẻ hơn): ${JSON.stringify(
          recentSummary
        )}`
      : "Người dùng mới bắt đầu, hãy gợi ý các trải nghiệm cụ thể, độc đáo nhưng dễ làm ngay hôm nay.",
    avoidList.length
      ? `KHÔNG lặp lại các tiêu đề sau: ${JSON.stringify(avoidList)}`
      : "",
    'Trả về DUY NHẤT một mảng JSON gồm 3 object có dạng: [{"topic":"...","title":"Lần đầu ...","imagined":"Tưởng/Sợ/Nghĩ ..."}].',
    "Quy tắc: title dài 25-95 ký tự bắt đầu bằng 'Lần đầu ...'; imagined là suy nghĩ/nỗi ngại trước khi làm (20-120 ký tự).",
  ]
    .filter(Boolean)
    .join("\n");

  const requestBody = JSON.stringify({
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 1.0,
      responseMimeType: "application/json",
    },
  });

  try {
    let res = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: requestBody,
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok || (res.status !== 503 && res.status !== 429)) break;
      await new Promise((r) => setTimeout(r, 450));
    }

    if (!res || !res.ok) return null;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = extractJsonArray(rawText);
    if (!Array.isArray(parsed)) return null;

    const excludedSet = new Set(excludeTitles.map(normalizeTitle));
    const allowedForRegionTopics =
      safeRegion === "JP"
        ? ALLOWED_TOPICS
        : ALLOWED_TOPICS.filter((t) => t !== "Đời sống ở Nhật");
    const valid = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      if (safeRegion !== "JP" && item.topic === "Đời sống ở Nhật") continue;
      const topic = allowedForRegionTopics.includes(item.topic)
        ? item.topic
        : "Cuộc sống";
      const title = String(item.title || "").trim().slice(0, 120);
      const imagined = String(item.imagined || "").trim().slice(0, 200);
      if (
        safeRegion !== "JP" &&
        (JAPAN_CONTEXT_REGEX.test(title) || JAPAN_CONTEXT_REGEX.test(imagined))
      ) {
        continue;
      }
      if (
        title.length >= 8 &&
        imagined.length >= 8 &&
        !excludedSet.has(normalizeTitle(title)) &&
        !valid.some((v) => normalizeTitle(v.title) === normalizeTitle(title))
      ) {
        valid.push({ topic, title, imagined });
      }
      if (valid.length >= 3) break;
    }

    return valid.length === 3 ? valid : null;
  } catch {
    return null;
  }
};

export const generatePersonalizedSuggestions = async ({
  cards = [],
  excludeTitles = [],
  seedKey = "",
  region = "VN",
}) => {
  const safeRegion = normalizeRegion(region);
  const aiItems = await tryGeminiSuggestions({
    cards,
    excludeTitles,
    seedKey,
    region: safeRegion,
  });
  if (aiItems) {
    return { items: aiItems, source: "ai", region: safeRegion };
  }
  const smartItems = pickSmartSuggestions({
    cards,
    excludeTitles,
    seedKey,
    region: safeRegion,
  });
  return { items: smartItems, source: "smart", region: safeRegion };
};
