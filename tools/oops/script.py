"""Mẫu tập 1 "The Oops Class": lời, nghĩa, người nói, cách diễn. Chưa đưa vào app.
Mỗi dòng: (người nói, câu tiếng Anh, nghĩa, độ diễn 0.4–1.0, nghỉ sau câu (giây), tiếng động sau câu hoặc None)"""
TITLE = 'The Oops Class · Episode 1: The Wrong Bag'
SCENES = [
 ('Monday morning', [
  ('nar', "It is Monday morning. Minh Nam is late. Minh Nam is always late.", "Sáng thứ Hai. Minh Nam bị muộn. Minh Nam lúc nào cũng muộn.", .5, .5, None),
  ('nam', "Where is my bag? Where is my bag?!", "Cặp của con đâu? Cặp của con đâu rồi?!", .9, .4, None),
  ('nar', "He sees a big black bag by the door. He grabs it and runs.", "Bạn thấy một chiếc cặp đen to cạnh cửa. Bạn vớ lấy rồi chạy.", .6, .2, 'run'),
  ('nam', "Bye, Dad!", "Con chào bố!", .8, .5, None),
  ('nar', "But there are two black bags in this house. One is Minh Nam's. And one is Dad's.", "Nhưng nhà này có hai chiếc cặp đen. Một chiếc của Minh Nam. Và một chiếc của bố.", .5, .9, None),
  ('nar', "Oops!", "Ối!", .8, .8, 'boing')]),
 ('Class 3A8', [
  ('nar', "This is Class 3A8. Everyone calls it the Oops Class. You will soon see why.", "Đây là lớp 3A8. Ai cũng gọi là Lớp học Ối Giời Ơi. Lát nữa bạn sẽ hiểu vì sao.", .5, .5, None),
  ('nar', "Bao Ngoc puts her pencils in a neat line. Khoa is talking to an ant.", "Bảo Ngọc xếp bút chì thành hàng ngay ngắn. Khoa đang nói chuyện với một con kiến.", .5, .3, None),
  ('nar', "Hai Anh is drawing quietly. Vu is making a funny face. And Cherry is new. She is from Canada.", "Hải Anh lặng lẽ vẽ tranh. Vũ đang làm mặt hề. Còn Cherry là bạn mới. Bạn đến từ Canada.", .5, .6, None)]),
 ('A very big pencil', [
  ('mai', "Good morning, class! Take out your pencils, please.", "Chào cả lớp! Các con lấy bút chì ra nhé.", .5, .4, None),
  ('nar', "Minh Nam puts his hand in the bag. It is cold. It is heavy. It is not a pencil.", "Minh Nam thò tay vào cặp. Nó lạnh. Nó nặng. Nó không phải bút chì.", .6, .9, None),
  ('nam', "Um... Miss Mai? My pencil is very big today.", "Ừm... Cô Mai ơi? Hôm nay bút chì của con to lắm ạ.", .6, .6, None),
  ('nar', "It is a wrench!", "Đó là một cái cờ lê!", .8, .4, 'clang'),
  ('ti', "Wow! Do you write with that, or do you fight robots?", "Oa! Cậu viết bằng cái đó, hay đánh nhau với rô-bốt?", .9, .4, None),
  ('ngoc', "Minh Nam! That is not your bag!", "Minh Nam! Đó không phải cặp của cậu!", .9, .7, None)]),
 ('A very long ruler', [
  ('mai', "It's OK, Minh Nam. Can you find a ruler?", "Không sao, Minh Nam. Con tìm được thước kẻ không?", .5, .4, None),
  ('nar', "Minh Nam pulls out a yellow tape. He pulls, and pulls, and pulls.", "Minh Nam kéo ra một cuộn thước dây màu vàng. Bạn kéo, kéo nữa, kéo mãi.", .6, .3, None),
  ('nar', "It goes past Bao Ngoc. It goes past Khoa. It goes out of the door!", "Thước đi qua Bảo Ngọc. Đi qua Khoa. Đi ra tận ngoài cửa!", .8, .4, None),
  ('khoa', "Five metres! That is the best ruler in the world!", "Năm mét! Đây là cái thước tuyệt nhất thế giới!", .9, .5, None),
  ('nar', "Then the tape flies back. And it takes Vu's hat!", "Rồi thước bay vụt trở lại. Và cuốn luôn cái mũ của Vũ!", .7, .1, 'zip'),
  ('ti', "Hey! My hat!", "Này! Mũ của tớ!", .9, .7, None)]),
 ('A funny hat', [
  ('mai', "Minh Nam, is there anything normal in that bag?", "Minh Nam ơi, trong cặp có thứ gì bình thường không con?", .6, .6, None),
  ('nar', "Minh Nam looks again. He takes out a stick with a red rubber cup.", "Minh Nam tìm lại. Bạn lấy ra một cái gậy có chụp cao su đỏ.", .5, .6, None),
  ('cherry', "Ooh! Is it a hat?", "Ồ! Đây là cái mũ à?", .8, .4, None),
  ('nar', "Cherry puts it on her head. Nobody talks. Then Hai Anh says, very quietly...", "Cherry đội nó lên đầu. Không ai nói gì. Rồi Hải Anh nói rất khẽ...", .5, .9, None),
  ('hai', "Cherry... that is for the toilet.", "Cherry ơi... cái đó để thông bồn cầu.", .4, 1.0, None),
  ('cherry', "Eeew! Yuck, yuck, yuck!", "Eo ôi! Ghê quá, ghê quá, ghê quá!", 1.0, .4, None),
  ('nam', "Don't worry! It's new! ... I think.", "Đừng lo! Đồ mới mà! ... Chắc thế.", .8, .9, 'boing')]),
 ('Meanwhile, Dad', [
  ('nar', "At the same time, Dad is at work. He fixes sinks. There is water everywhere!", "Cùng lúc đó, bố đang đi làm. Bố sửa bồn rửa. Nước tràn khắp nơi!", .6, .2, 'drip'),
  ('nar', "Dad opens his bag. He finds a dinosaur lunch box, a maths book, and one old banana.", "Bố mở cặp. Bố thấy một hộp cơm khủng long, một quyển sách Toán và một quả chuối cũ.", .5, .6, None),
  ('dad', "Oh no. I can't fix a sink with a banana!", "Ôi không. Bố không sửa bồn rửa bằng chuối được!", .9, .9, None)]),
 ('Pop!', [
  ('nar', "Back at school, there is a new problem. The classroom sink is full. The water is coming up!", "Ở trường lại có chuyện mới. Bồn rửa của lớp bị đầy. Nước đang dâng lên!", .7, .2, 'drip'),
  ('mai', "Oh dear! Who can help?", "Ôi trời! Ai giúp được đây?", .8, .5, None),
  ('nar', "Everyone looks at Minh Nam. Minh Nam looks at the funny hat.", "Cả lớp nhìn Minh Nam. Minh Nam nhìn cái mũ kỳ cục.", .5, .7, None),
  ('nam', "I can! Push, pull! Push, pull! Push...", "Con làm được ạ! Ấn, kéo! Ấn, kéo! Ấn...", .9, .1, 'pop'),
  ('nar', "The water goes down. And something wet flies out.", "Nước rút xuống. Và một thứ ướt sũng bay ra.", .6, .6, None),
  ('ti', "My sock! I looked for it all week!", "Tất của tớ! Tớ tìm nó cả tuần nay!", .9, .9, None)]),
 ('Oops, again', [
  ('nar', "Just then, Dad runs in.", "Đúng lúc đó, bố chạy vào.", .6, .3, 'run'),
  ('dad', "Minh Nam! You have my bag!", "Minh Nam! Con cầm cặp của bố rồi!", .9, .3, None),
  ('nam', "Dad! You have my banana!", "Bố! Bố cầm chuối của con rồi!", .9, .9, None),
  ('nar', "On Tuesday, Minh Nam checks his bag. Pencils? Yes. Ruler? Yes. Books? Yes.", "Thứ Ba, Minh Nam kiểm tra cặp. Bút chì? Có. Thước? Có. Sách? Có.", .5, .4, None),
  ('nam', "Ha! No oops today!", "Ha! Hôm nay không có \"ối\" nào nhé!", .9, .5, None),
  ('ngoc', "Um, Minh Nam? Look at your feet.", "Ừm, Minh Nam ơi? Nhìn chân cậu kìa.", .6, .6, None),
  ('nar', "One shoe is small and blue. The other shoe is very, very big.", "Một chiếc giày nhỏ màu xanh. Chiếc kia thì rất, rất to.", .5, .8, None),
  ('all', "Oops!", "Ối!", .9, .6, 'boing')]),
]
# Lời đọc: tên Việt viết theo âm Mỹ cho máy đọc đúng
SAY = [('Miss Mai', 'Miss My'), ('Minh Nam', 'Min Nahm'), ('Bao Ngoc', 'Bao Nawk'), ('Hai Anh', 'High Ahn'), ('Khoa', 'Kwah'), ("Vu's", "Voo's"), ('Vu ', 'Voo '),
       ('3A8', 'three A eight'), ('Um...', 'Um,'), ('Eeew!', 'Ewwww!'), ('?!', '?')]
LINES = [(si, *l) for si, (_, ls) in enumerate(SCENES) for l in ls]
def say(t):
    for a, b in SAY: t = t.replace(a, b)
    return t
if __name__ == '__main__':
    print(len(LINES), 'câu', sum(len(l[2].split()) for l in LINES), 'từ')
    assert max(len(x.split()) for l in LINES for x in l[2].replace('?', '.').replace('!', '.').split('.')) <= 22
