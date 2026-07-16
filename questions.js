// Ngân hàng câu hỏi - CHỈ nằm ở server, không bao giờ gửi đáp án đúng cho client.
// correctIndex: 0 = A, 1 = B, 2 = C, 3 = D (theo thứ tự gốc trong mảng options)
// Nội dung được biên soạn bám sát bài giảng "Bài 34: Thực vật" (KHTN 6),
// gồm đủ 4 phần: Khái quát về thực vật - Đa dạng thực vật -
// Phân loại thực vật - Vai trò của thực vật. Câu hỏi và đáp án dùng từ ngữ
// đơn giản, gần gũi, phù hợp với học sinh lớp 6.

const mcQuestions = [
  // ----- Phần 1: Khái quát về thực vật -----
  {
    id: 1,
    question: "Cơ thể của thực vật thường gồm những bộ phận chính nào?",
    options: ["Rễ, thân, lá", "Chỉ có hoa và quả", "Vỏ, lõi, tủy", "Đầu, mình, chân"],
    correctIndex: 0
  },
  {
    id: 2,
    question:
      "Nhờ quá trình nào mà cây xanh tự tạo ra chất dinh dưỡng nuôi cơ thể khi có ánh sáng mặt trời?",
    options: ["Hô hấp", "Quang hợp", "Thoát hơi nước", "Bài tiết"],
    correctIndex: 1
  },
  {
    id: 3,
    question: "Thực vật có thể sinh sản bằng những hình thức nào?",
    options: [
      "Chỉ sinh sản bằng hạt",
      "Bằng bào tử hoặc bằng hạt",
      "Chỉ sinh sản bằng bào tử",
      "Không có khả năng sinh sản"
    ],
    correctIndex: 1
  },
  {
    id: 4,
    question: "Để sinh trưởng và phát triển tốt, thực vật cần những điều kiện nào?",
    options: [
      "Chỉ cần ánh sáng",
      "Chỉ cần nước",
      "Nước, ánh sáng và chất dinh dưỡng",
      "Không cần điều kiện gì đặc biệt"
    ],
    correctIndex: 2
  },

  // ----- Phần 2: Đa dạng thực vật -----
  {
    id: 5,
    question: "Ở Việt Nam, thực vật có số lượng loài như thế nào?",
    options: [
      "Rất ít, chỉ khoảng vài chục loài",
      "Rất phong phú, với hơn 11.500 loài",
      "Chỉ có một loài duy nhất",
      "Chỉ sống được ở vùng núi cao"
    ],
    correctIndex: 1
  },
  {
    id: 6,
    question:
      "Loài cây nào sau đây thích nghi với môi trường khô hạn, ít mưa nhờ khả năng dự trữ nước trong thân mọng nước?",
    options: ["Cây xương rồng", "Cây lúa", "Cây rêu", "Cây bèo"],
    correctIndex: 0
  },
  {
    id: 7,
    question:
      "Thực vật sống ở môi trường nào thường phát triển đa dạng và mạnh nhất nhờ đất màu mỡ, mưa nhiều?",
    options: ["Nơi khô hạn, sa mạc", "Nơi ẩm ướt, nóng ẩm", "Nơi băng giá", "Nơi không có ánh sáng"],
    correctIndex: 1
  },
  {
    id: 8,
    question: "Điều nào sau đây thể hiện sự đa dạng về kích thước của thực vật?",
    options: [
      "Tất cả các loài cây đều có kích thước bằng nhau",
      "Có loài cây rất nhỏ như rêu, có loài cây khổng lồ như cây bao báp",
      "Thực vật chỉ có một kích thước cố định",
      "Chỉ có cây to mới được gọi là thực vật"
    ],
    correctIndex: 1
  },

  // ----- Phần 3: Phân loại thực vật -----
  {
    id: 9,
    question:
      "Nhóm thực vật nào không có mạch dẫn, kích thước nhỏ bé, thường sống ở nơi ẩm ướt, bóng râm?",
    options: ["Dương xỉ", "Hạt trần", "Rêu", "Hạt kín"],
    correctIndex: 2
  },
  {
    id: 10,
    question: "Dương xỉ là đại diện của nhóm thực vật có mạch, sinh sản bằng hình thức nào?",
    options: ["Hạt", "Bào tử", "Hoa", "Quả"],
    correctIndex: 1
  },
  {
    id: 11,
    question:
      "Đặc điểm nào sau đây đúng với thực vật hạt trần (ví dụ: thông, vạn tuế, bách tán)?",
    options: [
      "Có hoa và quả bao bọc hạt",
      "Chưa có hoa, quả; hạt nằm lộ trên lá noãn hở",
      "Không có mạch dẫn",
      "Chỉ sống được dưới nước"
    ],
    correctIndex: 1
  },
  {
    id: 12,
    question:
      "Trong 4 nhóm thực vật đã học, nhóm nào có số lượng loài phong phú nhất, cơ quan sinh sản là hoa và quả có chứa hạt?",
    options: ["Rêu", "Dương xỉ", "Hạt trần", "Hạt kín"],
    correctIndex: 3
  },
  {
    id: 13,
    question: "Bốn nhóm thực vật chính đã học trong bài gồm những nhóm nào?",
    options: [
      "Rêu, Dương xỉ, Hạt trần, Hạt kín",
      "Rêu, Nấm, Tảo, Vi khuẩn",
      "Cây một lá mầm và cây hai lá mầm",
      "Cây thân gỗ và cây thân cỏ"
    ],
    correctIndex: 0
  },

  // ----- Phần 4: Vai trò của thực vật -----
  {
    id: 14,
    question: "Trong quá trình quang hợp, cây xanh có vai trò gì đối với không khí?",
    options: [
      "Hấp thụ khí ôxi, thải khí cacbonic",
      "Hấp thụ khí cacbonic, thải khí ôxi",
      "Chỉ tạo ra hơi nước",
      "Không làm thay đổi thành phần không khí"
    ],
    correctIndex: 1
  },
  {
    id: 15,
    question: "Hệ rễ của thực vật có vai trò gì đối với đất?",
    options: [
      "Giữ đất, giữ nước, hạn chế xói mòn và sạt lở",
      "Làm đất nhanh bạc màu",
      "Gây ra hiện tượng sa mạc hóa",
      "Không có tác dụng gì đối với đất"
    ],
    correctIndex: 0
  },
  {
    id: 16,
    question: "Đối với con người, thực vật cung cấp những gì?",
    options: [
      "Chỉ cung cấp thức ăn",
      "Lương thực, thực phẩm, dược liệu, gỗ, sợi và nhiều nguyên liệu sản xuất",
      "Chỉ dùng để làm cảnh",
      "Chỉ dùng làm thuốc chữa bệnh"
    ],
    correctIndex: 1
  },
  {
    id: 17,
    question: "Đối với động vật, thực vật có vai trò gì?",
    options: [
      "Không có vai trò gì đối với động vật",
      "Chỉ là nơi để động vật trú mưa",
      "Là nguồn thức ăn và là nơi sinh sống, sinh sản, trú ẩn an toàn",
      "Chỉ gây hại cho động vật"
    ],
    correctIndex: 2
  },
  {
    id: 18,
    question: "Vì sao một số loài thực vật có thể gây hại cho con người?",
    options: [
      "Vì tất cả các loài cây đều có độc",
      "Vì chứa độc tố, phấn hoa gây dị ứng, hoặc có gai/nhựa gây kích ứng da",
      "Vì cây quang hợp vào ban ngày",
      "Vì cây cần ánh sáng để sống"
    ],
    correctIndex: 1
  }
];

// Câu hỏi tự luận - không có đáp án đúng cố định, giáo viên chấm thủ công.
// minWords chỉ mang tính gợi ý cho học sinh, không bắt buộc.
const essayQuestions = [
  {
    id: 101,
    question:
      "Em hãy trình bày đặc điểm cơ bản của 4 nhóm thực vật đã học (Rêu, Dương xỉ, Hạt trần, Hạt kín) và cho ví dụ mỗi nhóm.",
    minWords: 40
  },
  {
    id: 102,
    question:
      "Nêu vai trò của thực vật đối với môi trường, con người và động vật. Theo em, học sinh có thể làm gì để bảo vệ và chăm sóc cây xanh quanh mình?",
    minWords: 40
  },
  {
    id: 103,
    question:
      "Hãy kể tên 3 cây xanh mà em thường gặp quanh nhà hoặc ở trường, cho biết mỗi cây thuộc nhóm thực vật nào (Rêu, Dương xỉ, Hạt trần hay Hạt kín) và vì sao em xếp chúng vào nhóm đó.",
    minWords: 30
  }
];

module.exports = { mcQuestions, essayQuestions };
