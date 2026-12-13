(function (root) {
  'use strict';
  const lesson = (unit, topic, word) => ({ unit, topic, word });
  const part = (id, answer, explanation, review) => ({ id, answer: Array.isArray(answer) ? answer : [answer], explanation, review });
  const options = texts => texts.map((text, i) => ({ id: String(i), text }));
  const questions = [
    { id: '1.1', type: 'match', label: 'Nối câu hỏi với câu trả lời', instruction: 'Kéo câu trả lời vào ô trống ngay dưới câu hỏi. Hoặc chạm thẻ rồi chạm ô để ghép.',
      prompts: ['What time do you have breakfast?', 'Can your brother play the piano?', 'Where is your school?', 'What would you like to drink?'],
      options: options(["It's in the mountains.", "I'd like some orange juice, please.", 'I have breakfast at six forty-five.', "No, he can't. But he can play the guitar."]),
      parts: [part('a', '2', 'What time hỏi thời gian. Câu trả lời cho biết giờ ăn sáng: at six forty-five.', [lesson(2, 'What time do you…? · at + giờ', 'have breakfast')]), part('b', '3', "Can your brother…? hỏi khả năng của anh/em trai. Trả lời No, he can't.", [lesson(5, "Can…? · can / can't", 'can')]), part('c', '0', 'Where hỏi địa điểm. In the mountains cho biết vị trí trường học.', [lesson(6, 'Where is your school?', 'mountains')]), part('d', '1', "What would you like to drink? hỏi thức uống muốn dùng. Trả lời I'd like some…", [lesson(4, 'What would you like to eat/drink?', 'juice')])] },
    { id: '1.2', type: 'match', label: 'Nối câu hỏi với câu trả lời', instruction: 'Kéo câu trả lời vào ô trống ngay dưới câu hỏi. Hoặc chạm thẻ rồi chạm ô để ghép.',
      prompts: ['Where were you last summer?', 'Why do you like Art?', 'When do you have Vietnamese?', 'What day is it today?'],
      options: options(['Because I want to be a painter.', 'I have it on Mondays and Wednesdays.', 'I was in Tokyo with my family.', "It's Thursday."]),
      parts: [part('a', '2', 'Where were you…? hỏi nơi chốn trong quá khứ. I was in Tokyo… là câu trả lời phù hợp.', [lesson(10, 'Where were you…? · I was…', 'Tokyo')]), part('b', '0', 'Why hỏi lý do. Trong mẫu câu này, trả lời bằng Because I want to be a painter.', [lesson(8, 'Why…? · Because…', 'painter')]), part('c', '1', 'When do you have…? hỏi lịch học. On Mondays and Wednesdays cho biết các ngày học.', [lesson(7, 'When do you have…?', 'Vietnamese')]), part('d', '3', 'What day is it today? hỏi thứ trong tuần. Thursday là thứ Năm.', [lesson(3, 'What day is it today?', 'Thursday')])] },
    { id: '2.1', type: 'fill', label: 'Điền từ để hỏi', instruction: 'Chọn từ thích hợp: Where / When / What / Why.', bank: ['Where', 'When', 'What', 'Why'],
      rows: ['{{a}} were you yesterday afternoon? — I was at the campsite.', '{{b}} do you like Music? — Because I want to be a singer.'],
      parts: [part('a', 'Where', 'At the campsite là địa điểm, vì vậy dùng Where (ở đâu).', [lesson(10, 'Where were you yesterday?', 'campsite')]), part('b', 'Why', 'Because… nêu lý do, vì vậy câu hỏi dùng Why (tại sao).', [lesson(8, 'Why…? · Because…', 'why')])] },
    { id: '2.2', type: 'fill', label: 'Điền giới từ', instruction: 'Chọn in, on hoặc at cho mỗi chỗ trống.', bank: ['in', 'on', 'at'],
      rows: ['Our sports day is {{a}} November.', 'My sister studies at school {{b}} Fridays, and she goes to bed {{c}} nine thirty.'],
      parts: [part('a', 'in', 'Dùng in trước tháng: in November.', [lesson(9, 'in + tháng', 'November')]), part('b', 'on', 'Dùng on trước thứ trong tuần: on Fridays.', [lesson(3, 'on + thứ trong tuần', 'Friday')]), part('c', 'at', 'Dùng at trước giờ cụ thể: at nine thirty.', [lesson(2, 'at + giờ', 'thirty')])] },
    { id: '3.1', type: 'order', label: 'Sắp xếp từ thành câu', instruction: 'Chạm lần lượt các thẻ từ để tạo câu hỏi. Chạm thẻ đã chọn để lấy lại.',
      tokens: ['you', 'school', 'go', 'time', 'What', 'to', 'do', '?'],
      parts: [part('a', 'What time do you go to school?', 'Trật tự: What time + do + you + hoạt động? Go to school nghĩa là đi học.', [lesson(2, 'What time do you…?', 'go to school')])] },
    { id: '3.2', type: 'order', label: 'Sắp xếp câu hỏi số lượng', instruction: 'Chạm lần lượt các thẻ từ để tạo câu hỏi đúng.',
      tokens: ['there', 'buildings', 'at', 'school', 'How', 'your', 'are', 'many', '?'],
      parts: [part('a', 'How many buildings are there at your school?', 'Trật tự: How many + danh từ số nhiều + are there at your school?', [lesson(6, 'How many… are there…?', 'building')])] },
    { id: '4.1', type: 'choice', label: 'Tìm từ khác loại', instruction: 'Chọn từ không cùng nhóm với ba từ còn lại.', options: options(['America', 'Australian', 'Japan', 'Malaysia']),
      parts: [part('a', '1', 'America, Japan, Malaysia là tên quốc gia. Australian chỉ quốc tịch/người Úc; tên quốc gia là Australia.', [lesson(1, 'Tên quốc gia và quốc tịch', 'Australia')])] },
    { id: '4.2', type: 'choice', label: 'Tìm từ khác loại', instruction: 'Chọn từ không cùng nhóm với ba từ còn lại.', options: options(['History and Geography', 'Computer room', 'Information Technology', 'Science']),
      parts: [part('a', '1', 'Computer room là phòng máy tính. Ba phương án còn lại là tên môn học.', [lesson(7, 'Tên các môn học', 'science'), lesson(8, 'Môn học yêu thích', 'IT (information technology)'), lesson(6, 'Các phòng trong trường', 'computer room')])] },
    { id: '5.1', type: 'correct', label: 'Tìm và sửa lỗi sai', instruction: 'Chạm vào từ dùng sai, rồi nhập từ đúng vào ô bên dưới.', tokens: ['My', 'friend', 'Lucy', 'can', 'plays', 'the', 'piano,', 'but', 'she', "can't", 'swim.'], errorIndex: 4,
      corrected: "My friend Lucy can play the piano, but she can't swim.",
      parts: [part('a', 'play', 'Sau can hoặc can\'t, động từ giữ nguyên mẫu: can play, không dùng can plays.', [lesson(5, "can / can't + động từ nguyên thể", 'play the piano')])] },
    { id: '5.2', type: 'correct', label: 'Tìm và sửa lỗi sai', instruction: 'Chạm vào từ dùng sai, rồi nhập từ đúng vào ô bên dưới.', tokens: ['Where', 'was', 'you', 'last', 'weekend?', '—', 'I', 'was', 'at', 'the', 'beach.'], errorIndex: 1,
      corrected: 'Where were you last weekend? — I was at the beach.',
      parts: [part('a', 'were', 'Trong câu hỏi, chủ ngữ you đi với were. Ở câu trả lời, I đi với was.', [lesson(10, 'Where were you…? · was / were', 'last')])] },
    { id: '6.1', type: 'reading', label: 'Đọc hiểu · Đúng hay Sai?', instruction: 'Đọc đoạn văn, rồi chọn True (Đúng) hoặc False (Sai) cho từng nhận định.',
      passage: 'Hi, my name is Nam. I am from Viet Nam. Today is Tuesday. I study at school in the morning. I have four subjects today: Maths, Vietnamese, English and PE. PE is my favourite subject because I like sports and I want to be a PE teacher in the future. In the afternoon, I can ride a bike and play football with my classmates in the school playground.',
      prompts: ['Nam has five subjects on Tuesday.', 'His favourite subject is PE because he wants to be a PE teacher.'],
      choices: [options(['True · Đúng', 'False · Sai']), options(['True · Đúng', 'False · Sai'])],
      parts: [part('a', '1', 'Nam nói “I have four subjects today”: có bốn môn, không phải năm môn.', [lesson(7, 'Tên và số lượng môn học', 'maths')]), part('b', '0', 'Đoạn văn nói PE là môn yêu thích và Nam muốn trở thành giáo viên PE.', [lesson(8, 'Lý do thích môn học · because', 'PE (physical education)')])] },
    { id: '6.2', type: 'reading', label: 'Đọc hiểu · Chọn đáp án', instruction: 'Đọc hội thoại, rồi chọn câu trả lời đúng cho mỗi câu hỏi.',
      dialogue: [['Mary', 'Where were you yesterday afternoon, Peter?'], ['Peter', 'I was at the school library. I read books about animals.'], ['Mary', 'Can you come to my house this Saturday? My birthday is in October, and my party is this Saturday!'], ['Peter', "I'd love to! What would you like to eat and drink at the party?"], ['Mary', "I'd like some grapes and lemonade."]],
      prompts: ['Where was Peter yesterday afternoon?', 'What would Mary like for her birthday party?'],
      choices: [options(['At home', 'At the school library', 'At the campsite', 'At the beach']), options(['Chips and water', 'Jam and juice', 'Grapes and lemonade', 'Grapes and water'])],
      parts: [part('a', '1', 'Peter nói “I was at the school library”: bạn ấy đã ở thư viện trường.', [lesson(10, 'Hỏi địa điểm trong quá khứ', 'yesterday')]), part('b', '2', 'Mary nói “I\'d like some grapes and lemonade”: muốn nho và nước chanh.', [lesson(4, 'Đồ ăn và thức uống', 'lemonade')])] },
    { id: '7.1', type: 'look', label: 'Nhìn bảng · Hoàn thành câu', instruction: 'Xem thời gian biểu của Tom và điền giờ bằng chữ tiếng Anh.',
      table: { headers: ['Nhân vật', 'Giờ thức dậy', 'Giờ ăn sáng', 'Giờ đi học'], rows: [['Tom', '06:15', '06:30', '07:00']] },
      rows: ['Tom gets up at {{a}} in the morning.', "He goes to school at {{b}} o'clock."],
      parts: [part('a', 'six fifteen', '06:15 đọc là six fifteen theo cách đọc giờ trong bài học.', [lesson(2, 'Cách đọc giờ lẻ', 'fifteen')]), part('b', 'seven', '07:00 là seven o\'clock. Câu đã có o\'clock nên chỉ điền seven.', [lesson(2, 'Cách đọc giờ đúng', "o'clock")])] },
    { id: '7.2', type: 'look', label: 'Nhìn bảng · Hoàn thành câu', instruction: '✓: có thể làm. ✗: không thể làm. Điền từ/cụm từ phù hợp.',
      table: { headers: ['Học sinh', 'ride a bike', 'cook', 'play the guitar'], rows: [['Mai', '✓', '✗', '✓']] },
      rows: ['Mai can {{a}} and play the guitar.', 'Can Mai cook? — {{b}}, she {{c}}.'],
      parts: [part('a', 'ride a bike', 'Mai có dấu ✓ ở cột ride a bike, nghĩa là có thể đạp xe.', [lesson(5, 'can + hoạt động', 'ride a bike')]), part('b', 'No', 'Mai có dấu ✗ ở cột cook nên trả lời No.', [lesson(5, 'Trả lời câu hỏi Can…?', 'cook')]), part('c', ["can't", 'cannot'], 'Câu trả lời phủ định: No, she can\'t. Có thể viết cannot thay cho can\'t.', [lesson(5, "No, she can't.", 'can')])] },
    { id: '8.1', type: 'phonics', label: 'Ngữ âm · Tìm âm khác', instruction: 'Chọn từ có phần gạch chân phát âm khác với ba từ còn lại.',
      options: [{id:'0',text:'Japan',range:[3,4]}, {id:'1',text:'Malaysia',range:[1,2]}, {id:'2',text:'back',range:[1,2]}, {id:'3',text:'cat',range:[1,2]}],
      parts: [part('a', '1', 'Chữ a đầu tiên trong Malaysia có âm /ə/. Chữ a được gạch chân trong Japan (chữ a thứ hai), back, cat có âm /æ/.', [lesson(1, 'Phân biệt âm /æ/ và /ə/', 'Japan')])] },
    { id: '8.2', type: 'phonics', label: 'Ngữ âm · Tìm âm khác', instruction: 'Chọn từ có phần gạch chân phát âm khác. Ở đây, read dùng trong câu hiện tại “I read books every day.” và được đọc /riːd/.',
      options: [{id:'0',text:'beach',range:[1,3]}, {id:'1',text:'read',range:[1,3]}, {id:'2',text:'bread',range:[2,4]}, {id:'3',text:'teacher',range:[1,3]}],
      parts: [part('a', '2', 'Bread có ea đọc /e/. Beach, read trong câu hiện tại đã cho, và teacher có ea đọc /iː/.', [lesson(10, 'Phân biệt âm /iː/ và /e/', 'beach')])] }
  ];
  questions.push(
    { id: '9.1', type: 'image-drop', label: 'Kéo chữ vào hình · Quốc gia', source: 'Câu tự biên soạn từ kho từ vựng và ảnh đã có · Unit 1', instruction: 'Kéo thẻ tên quốc gia vào hình phù hợp. Con cũng có thể chạm thẻ chữ rồi chạm vào hình. Chạm lại ô đã ghép để đổi.',
      options: options(['Viet Nam', 'Australia', 'Japan']),
      pictures: [
        { part: 'a', image: '../board-game/images/u1-w4.webp', alt: 'Hình 1: lá cờ trắng có hình tròn đỏ, núi và hoa anh đào', prompt: "I'm from…" },
        { part: 'b', image: '../board-game/images/u1-w8.webp', alt: 'Hình 2: lá cờ đỏ có ngôi sao vàng, bạn nhỏ và công trình kiến trúc', prompt: "I'm from…" },
        { part: 'c', image: '../board-game/images/u1-w2.webp', alt: 'Hình 3: lá cờ xanh có các ngôi sao và nhà hát bên bờ nước', prompt: "I'm from…" }
      ],
      parts: [part('a', '2', 'Lá cờ trắng có hình tròn đỏ là của Japan. Câu hoàn chỉnh: I\'m from Japan.', [lesson(1, "I'm from Japan.", 'Japan')]), part('b', '0', 'Lá cờ đỏ sao vàng là của Viet Nam. Câu hoàn chỉnh: I\'m from Viet Nam.', [lesson(1, "I'm from Viet Nam.", 'Viet Nam')]), part('c', '1', 'Hình có quốc kỳ Australia và nhà hát Sydney. Câu hoàn chỉnh: I\'m from Australia.', [lesson(1, "I'm from Australia.", 'Australia')])] },
    { id: '9.2', type: 'image-drop', label: 'Kéo chữ vào hình · I can…', source: 'Câu tự biên soạn từ kho từ vựng và ảnh đã có · Unit 5', instruction: 'What can you do? Kéo cụm từ vào hình để hoàn thành câu I can… Chạm chữ rồi chạm hình cũng được nhé!',
      options: options(['ride a bike', 'play the piano', 'cook']),
      pictures: [
        { part: 'a', image: '../board-game/images/u5-w2.webp', alt: 'Hình 1: bạn nhỏ dùng chảo chuẩn bị món ăn trong bếp', prompt: 'I can…' },
        { part: 'b', image: '../board-game/images/u5-w6.webp', alt: 'Hình 2: bạn nhỏ đội mũ bảo hiểm, điều khiển xe đạp', prompt: 'I can…' },
        { part: 'c', image: '../board-game/images/u5-w5.webp', alt: 'Hình 3: bạn nhỏ ngồi trước đàn piano và đặt tay lên phím', prompt: 'I can…' }
      ],
      parts: [part('a', '2', 'Bạn nhỏ đang nấu ăn: I can cook.', [lesson(5, 'I can cook.', 'cook')]), part('b', '0', 'Bạn nhỏ đang đạp xe: I can ride a bike.', [lesson(5, 'I can ride a bike.', 'ride a bike')]), part('c', '1', 'Bạn nhỏ đang chơi đàn piano: I can play the piano.', [lesson(5, 'I can play the piano.', 'play the piano')])] }
  );
  const data = { version: 1, source: 'bo_cau_hoi_on_tap_tieng_anh_4.md', questions };
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.EP_REVIEW = data;
})(typeof window !== 'undefined' ? window : globalThis);
